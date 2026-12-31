import { readFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import { getPrice, indexPath } from './eshop.mjs';
import { readPriceHistory } from './historico.mjs';
import { collectTrackedPrices, readKnownGames, saveKnownGames } from './precos-nintendo.mjs';
import { boxTemplate, promotionSender, promotionTemplate } from './modelo-aviso-telegram.mjs';
import { offerCategory } from './promocoes.mjs';
import { cents } from './loja.mjs';
import { steam } from './steam.mjs';
import { xbox } from './xbox.mjs';
import { boxAlerts } from '../src/lib/avisos-fisicos.js';
import { storeOf, stores } from '../src/lib/lojas.js';

const { PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_DONO, TELEGRAM_WEBHOOK_SECRET, ZEXY_JOGOS_SEGUIDOS } = process.env;
if (!PUBLIC_SUPABASE_URL || !TELEGRAM_BOT_TOKEN) throw new Error('Configure a URL do Supabase e o token do bot.');

async function telegram(method, body) {
  // Preserve the reservation if the network fails after Telegram may have accepted a message.
  try {
    const multipart = body instanceof FormData;
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: multipart ? undefined : { 'Content-Type': 'application/json' },
      body: multipart ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    return await response.json();
  } catch {
    return null;
  }
}

if (process.argv.includes('--vincular-webhook')) {
  if (!TELEGRAM_WEBHOOK_SECRET) throw new Error('Configure TELEGRAM_WEBHOOK_SECRET.');
  const result = await telegram('setWebhook', {
    url: new URL('/functions/v1/telegram', PUBLIC_SUPABASE_URL).href,
    secret_token: TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ['message'],
  });
  if (!result?.ok) throw new Error('Telegram não aceitou o webhook.');
  console.log('Webhook cadastrado no Telegram.');
  process.exit(0);
}

// Os textos do bot no Telegram. Eles só são gravados quando estão diferentes destes, e uma falha aqui não segura os avisos.
const botTexts = {
  // O perfil do bot, que também aparece ao compartilhar o link dele.
  ShortDescription: ['short_description', 'Avisos de promoção dos seus jogos de Nintendo Switch, Xbox e PC (Steam) no Brasil. https://zexy.com.br/'],
  // A conversa antes de tocar em Iniciar.
  Description: ['description', 'Siga seus jogos de Nintendo Switch, Xbox e PC (Steam) no Zexy Games e receba uma mensagem quando eles entrarem em promoção no Brasil.\n\nPara conectar sua conta, abra https://zexy.com.br/como-funciona/'],
};
for (const [name, [field, text]] of Object.entries(botTexts)) {
  const current = await telegram(`getMy${name}`, {});
  if (!current?.ok || current.result[field] === text) continue;
  const saved = await telegram(`setMy${name}`, { [field]: text });
  console.log(saved?.ok ? `Texto do bot atualizado no Telegram. Antes: ${JSON.stringify(current.result[field])}` : 'O Telegram não aceitou o texto do bot.');
}

if (!SUPABASE_SECRET_KEY) throw new Error('Configure SUPABASE_SECRET_KEY para a coleta de avisos.');
const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Um aviso de exemplo de cada loja, para o dono conferir a aparência. Não lê preço nem grava aviso de ninguém.
if (process.argv.includes('--exemplo')) {
  const { sendExamples } = await import('./exemplo-aviso.mjs');
  const sent = await sendExamples({ telegram, db, owner: TELEGRAM_CHAT_DONO });
  console.log(`${sent} avisos de exemplo enviados.`);
  process.exit(sent ? 0 : 1);
}
const readData = async file => JSON.parse(await readFile(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const [index, nintendoHistory, ...others] = await Promise.all([
  readFile(indexPath, 'utf8'), readPriceHistory(),
  ...[xbox, steam].map(async store => ({ store, history: await readData(`historico-${store.key}.json`), sheets: await readData(`fichas-${store.key}.json`) })),
]);
const categories = Object.assign({}, nintendoHistory, ...others.map(({ history }) => history));
const allowed = new Set([...index.trim().split('\n'), ...others.flatMap(({ history }) => Object.keys(history))]);
const watches = new Map();
for (let start = 0; ; start += 500) {
  const { data, error } = await db.from('telegram_seguimentos').select('jogo')
    .order('jogo').order('user_id').range(start, start + 499);
  if (error) throw new Error('Falha ao consultar os jogos seguidos.');
  for (const { jogo } of data) if (allowed.has(jogo)) watches.set(jogo, null);
  if (data.length < 500) break;
}
if (!watches.size) {
  console.log('Nenhum jogo seguido com Telegram conectado.');
  process.exit(0);
}

// Os jogos que já passaram pela vitrine têm ID conhecido e são consultados em lotes. Os outros da Nintendo entram no
// lote depois da primeira leitura da página, se houver um arquivo local para guardar o ID.
const known = ZEXY_JOGOS_SEGUIDOS ? await readKnownGames(ZEXY_JOGOS_SEGUIDOS) : {};
const fromHistory = (history, sheets = {}) => [...watches.keys()].filter(slug => history[slug])
  .map(slug => ({ slug, id: history[slug].id, title: history[slug].title, cover: sheets[slug]?.cover ?? history[slug].cover }));
for (const game of await collectTrackedPrices(fromHistory({ ...known, ...nintendoHistory }))) watches.set(game.slug, game);
const unpriced = new Set();
for (const { store, history, sheets } of others) {
  const games = fromHistory(history, sheets);
  const prices = await store.readPrices(games.map(({ id }) => id));
  for (const game of games) {
    const current = prices.get(game.id);
    if (!current) {
      unpriced.add(game.slug);
      continue;
    }
    // A Steam não informa quando a promoção começou, e o prazo dela pode mudar no meio. Vale a coleta em que o
    // preço mudou. Se a coleta ainda não viu este preço, o aviso espera por ela, para não sair duas vezes.
    const [changedAt, ...last] = history[game.slug].prices.at(-1);
    const seen = last[0] === cents(current.price) && last[1] === cents(current.regularPrice);
    if (!current.endsAt || current.startsAt) watches.set(game.slug, { ...game, ...current });
    else if (seen) watches.set(game.slug, { ...game, ...current, startsAt: new Date(changedAt).toISOString() });
  }
}

// Os outros da Nintendo exigem abrir a página do jogo. O prazo garante que os avisos já confirmados saiam, e a
// ordem sorteada faz cada execução alcançar jogos diferentes.
const missing = [...watches].filter(([slug, deal]) => !deal && storeOf(slug) === stores.nintendo).map(([slug]) => slug).sort(() => Math.random() - 0.5);
const found = {};
const pagesDeadline = Date.now() + 10 * 60000;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let slug; (slug = missing.pop());) {
    if (Date.now() > pagesDeadline) {
      unpriced.add(slug);
      continue;
    }
    try {
      const game = await getPrice(slug);
      watches.set(slug, game);
      // Em promoção, a página continua sendo a fonte até o fim. O começo informado no lote pode ser outro, e o aviso sairia de novo.
      if (game.price === game.regularPrice) found[slug] = { id: game.id, title: game.title, cover: game.cover };
    } catch { unpriced.add(slug); }
    if (missing.length) await setTimeout(500);
  }
}));
if (ZEXY_JOGOS_SEGUIDOS) {
  const current = Object.fromEntries(Object.entries({ ...known, ...found }).filter(([slug]) => watches.has(slug) && !nintendoHistory[slug]));
  if (!isDeepStrictEqual(current, known)) await saveKnownGames(ZEXY_JOGOS_SEGUIDOS, current);
}

const notices = db.from('telegram_avisos');
// Um envio pode ficar sem resposta do Telegram ou ser cortado no meio. Ele ganha uma única nova
// tentativa: um aviso repetido é raro, e um aviso perdido ninguém percebe. A data zero em
// reservado_em marca o aviso encerrado, que não deve ser tentado outra vez.
const closed = new Date(0).toISOString();
const noticeKey = notice => [notice.user_id, notice.jogo, Date.parse(notice.promocao_em)].join(' ');
const { data: unconfirmed, error: unconfirmedError } = await notices.select('user_id,jogo,promocao_em')
  .is('enviado_em', null).gt('reservado_em', closed)
  .lt('reservado_em', new Date(Date.now() - 10 * 60000).toISOString())
  .order('reservado_em', { ascending: false }).limit(500);
if (unconfirmedError) throw new Error('Falha ao consultar os avisos sem confirmação.');
const retries = new Set(unconfirmed.map(noticeKey));

async function closeNotice(notice) {
  const { data, error } = await notices.update({ reservado_em: closed }).match(notice)
    .is('enviado_em', null).gt('reservado_em', closed).select('user_id');
  if (error) throw new Error('Falha ao encerrar o aviso.');
  return data.length > 0;
}

// Quem bloqueou o bot não recebe mais nada. A conexão sai depois de cada jogo, e não no meio da lista paginada.
const blocked = new Set();
async function unlinkBlocked() {
  for (const chat of blocked) {
    const { error } = await db.rpc('telegram_desvincular', { p_chat: chat });
    // Sem a migração 202612230001, a função não existe no banco e a conexão fica como estava.
    if (error && error.code !== 'PGRST202') console.warn(`A conexão de quem bloqueou o bot não pôde ser apagada (${error.code}).`);
  }
  blocked.clear();
}

// Um registro só pode sair quando a promoção dele não volta a ser avisada. São 13 meses, contados com folga.
const expired = new Date(Date.now() - 13 * 31 * 86400000).toISOString();
const longRunning = [];

let sent = 0;
let rejected = 0;
let uncertain = 0;

/**
 * Manda um aviso a quem segue a ficha, uma vez para cada pessoa.
 * `jogo` e `promocao_em` dizem qual é o aviso: quem já o recebeu, mesmo por outra ficha, não recebe de novo.
 */
async function deliver({ slug, jogo = slug, promocao_em, end, send }) {
  for (let offset = 0; end > Date.now(); offset += 500) {
    const { data: subscribers, error } = await db.from('telegram_seguimentos').select('user_id,chat_id')
      .eq('jogo', slug).order('user_id').range(offset, offset + 499);
    if (error) throw new Error('Falha ao carregar os destinatários dos avisos.');
    for (const { user_id, chat_id } of subscribers) {
      if (end <= Date.now()) break;
      const notice = { user_id, jogo, promocao_em };
      const { data, error: reserveError } = await notices.upsert(notice, {
        ignoreDuplicates: true, onConflict: 'user_id,jogo,promocao_em',
      }).select('user_id');
      if (reserveError) throw new Error('Falha ao reservar o aviso.');
      if (!data.length && !(retries.has(noticeKey(notice)) && await closeNotice(notice))) continue;

      const result = await send(chat_id);
      if (result?.ok) {
        const { error: markError } = await notices.update({ enviado_em: new Date().toISOString() }).match(notice);
        if (markError) throw new Error('Aviso enviado, mas a confirmação não pôde ser salva.');
        sent++;
      } else if (result?.ok === false && result.error_code < 500) {
        // O Telegram responde assim quando o token do bot não vale mais. Nenhum aviso pode ser dado como encerrado.
        if ([401, 404].includes(result.error_code)) {
          await notices.delete().match(notice);
          throw new Error('Falha: o Telegram recusou o token do bot. Os avisos ficam para a próxima execução.');
        }
        rejected++;
        if (result.error_code === 429) {
          const { error: releaseError } = await notices.delete().match(notice);
          if (releaseError) throw new Error('Falha ao reagendar o aviso.');
          await unlinkBlocked();
          console.log(`${sent} avisos enviados. Limite do Telegram atingido, a próxima coleta continuará.`);
          process.exit(0);
        }
        await closeNotice(notice);
        if (result.error_code === 403) blocked.add(chat_id);
      } else {
        uncertain++;
      }
    }
    if (subscribers.length < 500) break;
  }
  await unlinkBlocked();
}

for (const [slug, game] of watches) {
  if (!game || game.price >= game.regularPrice) continue;
  const end = Date.parse(game.endsAt);
  const start = Date.parse(game.startsAt);
  if (!(end > Date.now()) || start > Date.now()) continue;
  const promotion = new Date(Number.isFinite(start) ? start : end).toISOString();
  if (promotion < expired) longRunning.push(slug);
  const { category = offerCategory(game.id) } = categories[slug] ?? {};
  const sendPromotion = promotionSender(telegram, promotionTemplate(slug, { ...game, category }), game);
  await deliver({ slug, promocao_em: promotion, end, send: sendPromotion });
}

// O menor preço da mídia física, com as ofertas e o histórico que a coleta publicou. Eles saem depois dos avisos das lojas.
for (const { slug, title, box, record, key } of boxAlerts([...watches.keys()], { found: await readData('shopee.json'), guides: await readData('consoles.json'),
  editions: categories, history: await readData('historico-fisico.json'), now: Date.now() })) {
  const { id, cover } = categories[slug];
  const game = { id, cover: others.map(({ sheets }) => sheets[slug]?.cover).find(Boolean) ?? cover };
  await deliver({ slug, jogo: key, promocao_em: record.since, end: box.expiresAt, send: promotionSender(telegram, boxTemplate(slug, title, box, record), game) });
}

let cleanup = notices.delete().lt('promocao_em', expired).or(`enviado_em.is.null,enviado_em.lt."${expired}"`);
if (longRunning.length) cleanup = cleanup.not('jogo', 'in', `(${longRunning})`);
const { error: cleanupError } = await cleanup;
if (cleanupError) console.warn(`Os registros antigos de avisos não puderam ser apagados (${cleanupError.code}).`);

console.log(`${sent} avisos enviados, ${rejected} recusados, ${uncertain} sem confirmação e ${unpriced.size} jogos sem preço verificado.`);
if (uncertain || unpriced.size === watches.size) process.exitCode = 1;
// Uma loja inteira sem resposta não pode passar por normal só porque as outras responderam.
for (const store of Object.values(stores)) {
  const followed = [...watches.keys()].filter(slug => storeOf(slug) === store);
  if (followed.length < 3 || followed.some(slug => !unpriced.has(slug))) continue;
  console.error(`Falha: nenhum dos ${followed.length} jogos seguidos da ${store.inText} teve o preço verificado.`);
  process.exitCode = 1;
}
