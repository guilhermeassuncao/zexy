import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import { getPrice, indexPath, store } from './eshop.mjs';
import { dealsFrom } from './promocoes.mjs';

const { PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET } = process.env;
if (!PUBLIC_SUPABASE_URL || !TELEGRAM_BOT_TOKEN) throw new Error('Configure a URL do Supabase e o token do bot.');

async function telegram(method, body) {
  // Preserve the reservation if the network fails after Telegram may have accepted a message.
  try {
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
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

if (!SUPABASE_SECRET_KEY) throw new Error('Configure SUPABASE_SECRET_KEY para a coleta de avisos.');
const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const allowed = new Set((await readFile(indexPath, 'utf8')).trim().split('\n'));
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

try {
  const response = await fetch('https://www.nintendo.com/pt-br/store/sales-and-deals/', {
    signal: AbortSignal.timeout(12000), redirect: 'error',
  });
  if (response.ok) {
    for (const game of dealsFrom(await response.text())) {
      const slug = game.url.split('/').at(-2);
      if (watches.has(slug)) watches.set(slug, game);
    }
  }
} catch {
  console.warn('Vitrine indisponível. Os jogos seguidos serão consultados individualmente.');
}

const missing = [...watches].filter(([, deal]) => !deal).map(([slug]) => slug);
let unavailable = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let slug; (slug = missing.pop());) {
    try { watches.set(slug, await getPrice(slug)); }
    catch { unavailable++; }
  }
}));

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });
const notices = db.from('telegram_avisos');
let sent = 0;
let rejected = 0;
let uncertain = 0;

for (const [slug, game] of watches) {
  if (!game || game.price >= game.regularPrice) continue;
  const end = Date.parse(game.endsAt);
  const start = Date.parse(game.startsAt);
  if (!(end > Date.now()) || start > Date.now()) continue;
  const promotion = new Date(Number.isFinite(start) ? start : end).toISOString();
  const platform = slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch';
  const percent = Math.round(100 * (1 - game.price / game.regularPrice));
  const message = [
    `${game.title} · ${platform}`,
    `${currency.format(game.price)} (${percent}% de desconto)`,
    `Oferta até ${date.format(end)}`,
    store + slug + '/',
  ].join('\n');

  for (let offset = 0; end > Date.now(); offset += 500) {
    const { data: subscribers, error } = await db.from('telegram_seguimentos').select('user_id,chat_id')
      .eq('jogo', slug).order('user_id').range(offset, offset + 499);
    if (error) throw new Error('Falha ao carregar os destinatários dos avisos.');
    for (const { user_id, chat_id } of subscribers) {
      if (end <= Date.now()) break;
      const notice = { user_id, jogo: slug, promocao_em: promotion };
      const { data, error: reserveError } = await notices.upsert(notice, {
        ignoreDuplicates: true, onConflict: 'user_id,jogo,promocao_em',
      }).select('user_id');
      if (reserveError) throw new Error('Falha ao reservar o aviso.');
      if (!data.length) continue;

      const result = await telegram('sendMessage', {
        chat_id, text: message, link_preview_options: { is_disabled: true },
      });
      if (result?.ok) {
        const { error: markError } = await notices.update({ enviado_em: new Date().toISOString() }).match(notice);
        if (markError) throw new Error('Aviso enviado, mas a confirmação não pôde ser salva.');
        sent++;
      } else if (result?.ok === false && result.error_code < 500) {
        rejected++;
        if (result.error_code === 429) {
          const { error: releaseError } = await notices.delete().match(notice);
          if (releaseError) throw new Error('Falha ao reagendar o aviso.');
          console.log(`${sent} avisos enviados. Limite do Telegram atingido, a próxima coleta continuará.`);
          process.exit(0);
        }
      } else {
        uncertain++;
      }
    }
    if (subscribers.length < 500) break;
  }
}

console.log(`${sent} avisos enviados, ${rejected} recusados, ${uncertain} sem confirmação e ${unavailable} jogos sem preço verificado.`);
if (uncertain || unavailable === watches.size) process.exitCode = 1;
