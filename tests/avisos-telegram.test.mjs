import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';

const read = file => readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8');
const listed = new Set(read('eshop.txt').trim().split('\n'));
const nintendoHistory = JSON.parse(read('historico.json'));
const [slug, { id }] = Object.entries(nintendoHistory).find(([key]) => listed.has(key));
// Um jogo do índice que nunca esteve em promoção, e um ID que não é de nenhuma ficha.
const newSlug = [...listed].find(key => !nintendoHistory[key]);
const newId = '79999999999999';
const xboxGames = Object.entries(JSON.parse(read('historico-xbox.json')));
const [xboxSlug, { id: xboxId }] = xboxGames[0];
const [steamSlug, { id: steamId, prices: steamPrices }] = Object.entries(JSON.parse(read('historico-steam.json')))
  .find(([, { prices }]) => prices.at(-1)[1] > 1 && prices.at(-1)[1] < prices.at(-1)[2]);
const day = 86400000;
const start = new Date(Date.now() - day).toISOString();
const end = new Date(Date.now() + day).toISOString();
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

// Um PostgREST mínimo, com os filtros que o envio usa, e um Telegram com respostas combinadas.
function services(answers, { followed = slug, xbox = () => [], steam = () => [], page, unlink } = {}) {
  const notices = [];
  const unlinked = [];
  const asked = [];
  const agents = new Set();
  let connected = true;
  const sent = [];
  const pages = [];
  const bot = { short_description: 'texto antigo', description: '' };
  const tests = {
    eq: (value, other) => String(value) === other, is: value => value === null,
    gt: (value, other) => value > other, lt: (value, other) => value < other,
  };
  globalThis.fetch = async (input, options = {}) => {
    const url = new URL(input);
    if (url.hostname === 'api.telegram.org') {
      if (/\/[gs]etMy\w+$/.test(url.pathname)) {
        const change = JSON.parse(options.body);
        if (Object.keys(change).length) (bot.changes ??= []).push(Object.assign(bot, change) && Object.keys(change)[0]);
        return Response.json({ ok: true, result: { short_description: bot.short_description, description: bot.description } });
      }
      const answer = answers.shift();
      if (answer === null) throw new Error('sem resposta');
      sent.push(url.pathname);
      return Response.json(answer);
    }
    if (url.hostname === 'api.ec.nintendo.com') {
      const ids = url.searchParams.get('ids').split(',');
      asked.push(...ids);
      return Response.json({ country: 'BR', personalized: false, prices: ids.map(title_id => ({
        title_id, sales_status: 'onsale', regular_price: { currency: 'BRL', raw_value: '100' },
        discount_price: { currency: 'BRL', raw_value: '50', start_datetime: start, end_datetime: end },
      })) });
    }
    if (url.hostname === 'displaycatalog.mp.microsoft.com') return Response.json({ Products: xbox(url.searchParams.get('bigIds')) });
    if (url.hostname === 'api.steampowered.com') return Response.json({ response: { store_items: steam(JSON.parse(url.searchParams.get('input_json')).ids) } });
    if (url.hostname !== 'banco.test') {
      if (url.hostname === 'www.nintendo.com') {
        pages.push(url.pathname);
        agents.add(new Headers(options.headers).get('user-agent'));
        if (page) return new Response(page);
      }
      return new Response(null, { status: 404 });
    }
    if (url.pathname.endsWith('/telegram_seguimentos')) {
      return Response.json(connected ? [followed].flat().map(jogo => ({ jogo, user_id: 'u1', chat_id: 7 }))
        .filter(({ jogo }) => [null, `eq.${jogo}`].includes(url.searchParams.get('jogo'))) : []);
    }
    if (url.pathname.endsWith('/rpc/telegram_desvincular')) {
      unlinked.push(JSON.parse(options.body).p_chat);
      if (!unlink) return Response.json({ code: 'PGRST202', message: 'função ausente' }, { status: 404 });
      connected = false;
      return Response.json(true);
    }
    const matches = row => [...url.searchParams].every(([field, filter]) => {
      if (field === 'or') return row.enviado_em === null || row.enviado_em < filter.match(/"(.+)"/)[1];
      if (filter.startsWith('not.in.')) return !filter.slice(8, -1).split(',').includes(row[field]);
      const [, operator, value] = filter.match(/^(eq|is|gt|lt)\.(.*)$/) || [];
      return !operator || tests[operator](row[field], value);
    });
    if (options.method === 'POST') {
      const row = JSON.parse(options.body);
      if (notices.some(notice => notice.promocao_em === row.promocao_em && notice.jogo === row.jogo)) return Response.json([]);
      notices.push({ ...row, reservado_em: new Date().toISOString(), enviado_em: null });
      return Response.json([row], { status: 201 });
    }
    const found = notices.filter(matches);
    if (options.method === 'PATCH') found.forEach(row => Object.assign(row, JSON.parse(options.body)));
    if (options.method === 'DELETE') found.forEach(row => notices.splice(notices.indexOf(row), 1));
    return Response.json(found);
  };
  return { notices, sent, pages, bot, unlinked, asked, agents };
}

let runs = 0;
async function run() {
  Object.assign(process.env, { PUBLIC_SUPABASE_URL: 'https://banco.test', SUPABASE_SECRET_KEY: 'teste', TELEGRAM_BOT_TOKEN: 'teste' });
  await import(`../scripts/avisos-telegram.mjs?execucao=${++runs}`);
  const code = process.exitCode;
  process.exitCode = undefined;
  return code;
}
const minutesPass = (notices, minutes) => notices.forEach(notice => {
  if (Date.parse(notice.reservado_em)) notice.reservado_em = new Date(Date.now() - minutes * 60000).toISOString();
});

test('um aviso sem resposta do Telegram ganha uma única nova tentativa', async () => {
  const { notices, sent, pages } = services([null, { ok: false, error_code: 502 }]);
  assert.equal(await run(), 1);
  assert.equal(await run(), undefined, 'a reserva recente ainda pode ter sido entregue');
  minutesPass(notices, 30);
  assert.equal(await run(), 1);
  assert.equal(sent.length, 1);
  minutesPass(notices, 30);
  await run();
  assert.equal(sent.length, 1, 'não insiste depois da segunda tentativa');
  assert.deepEqual(pages, [], 'um jogo com ID conhecido não exige abrir a página da loja');
});

test('a nova tentativa entregue e o envio recusado encerram o aviso', async () => {
  for (const answers of [[null, { ok: true }], [{ ok: false, error_code: 403 }]]) {
    const { notices, sent } = services(answers);
    await run();
    minutesPass(notices, 30);
    await run();
    minutesPass(notices, 30);
    await run();
    assert.equal(sent.length, 1);
  }
});

test('os textos do bot citam as três lojas, cabem no Telegram e só são gravados quando mudam', async () => {
  const { bot } = services([{ ok: true }]);
  await run();
  await run();
  assert.deepEqual(bot.changes, ['short_description', 'description']);
  for (const text of [bot.short_description, bot.description]) assert.match(text, /Nintendo Switch, Xbox e PC \(Steam\)/);
  assert.ok(bot.short_description.length <= 120 && bot.description.length <= 512);
});

test('um token recusado não encerra os avisos', async () => {
  for (const error_code of [401, 404]) {
    const { notices, sent } = services([{ ok: false, error_code }, { ok: true }]);
    await assert.rejects(run(), /recusou o token/);
    assert.deepEqual(notices, []);
    await run();
    assert.equal(sent.length, 2, 'o aviso sai quando o token volta a valer');
  }
});

const xboxProduct = (ListPrice, EndDate = end) => ({ ProductId: xboxId, DisplaySkuAvailabilities: [{ Sku: { SkuType: 'full' }, Availabilities: [{
  Actions: ['Purchase'], OrderManagementData: { Price: { ListPrice, MSRP: 100, CurrencyCode: 'BRL' } },
  Conditions: { StartDate: start, EndDate, ClientConditions: { AllowedPlatforms: [{ PlatformName: 'Windows.Xbox' }] } },
}] }] });

test('um jogo de Xbox seguido avisa uma vez por promoção, com o preço da loja dele', async () => {
  const asked = [];
  const { notices, sent, pages } = services([{ ok: true }, { ok: true }], { followed: xboxSlug, xbox: ids => { asked.push(ids); return [xboxProduct(40)]; } });
  assert.equal(await run(), undefined);
  assert.equal(await run(), undefined);
  assert.equal(sent.length, 1);
  assert.deepEqual(asked, [xboxId, xboxId]);
  assert.deepEqual([notices[0].jogo, notices[0].promocao_em], [xboxSlug, start]);
  assert.deepEqual(pages, [], 'a Nintendo não é consultada por um jogo de Xbox');
});

test('sem promoção no Xbox não há aviso, e sem resposta da loja a execução falha', async () => {
  for (const [products, code] of [[[xboxProduct(100)], undefined], [[xboxProduct(40, '2799-12-30T00:00:00Z')], undefined], [[], 1]]) {
    const { sent, pages } = services([], { followed: xboxSlug, xbox: () => products });
    assert.equal(await run(), code);
    assert.deepEqual([sent, pages], [[], []]);
  }
});

test('um jogo da Steam seguido avisa uma vez por promoção, mesmo quando o prazo muda', async () => {
  const [changedAt, price, regularPrice] = steamPrices.at(-1);
  const game = (final, days) => ({ appid: Number(steamId), success: 1, visible: true, best_purchase_option: { packageid: 1, included_game_count: 1,
    final_price_in_cents: String(final), original_price_in_cents: String(regularPrice), formatted_final_price: 'R$ 1,00',
    active_discounts: [{ discount_end_date: Math.floor(Date.now() / 1000) + days * 86400 }] } });
  let answer = game(price, 1);
  const { notices, sent, pages } = services([{ ok: true }, { ok: true }], { followed: steamSlug, steam: () => [answer] });
  assert.equal(await run(), undefined);
  answer = game(price, 5);
  assert.equal(await run(), undefined);
  assert.deepEqual([sent.length, notices[0].jogo, Date.parse(notices[0].promocao_em)], [1, steamSlug, changedAt]);
  answer = game(price - 1, 5);
  assert.equal(await run(), undefined);
  assert.equal(sent.length, 1, 'um preço que a coleta ainda não viu espera por ela');
  assert.deepEqual(pages, []);
});

test('uma loja inteira sem preço faz a execução falhar, mesmo com as outras respondendo', async t => {
  const errors = t.mock.method(console, 'error', () => {});
  const games = count => [slug, ...xboxGames.slice(0, count).map(([key]) => key)];
  const silent = services([{ ok: true }], { followed: games(3) });
  assert.equal(await run(), 1);
  assert.equal(silent.sent.length, 1, 'o aviso da loja que respondeu sai do mesmo jeito');
  assert.deepEqual(errors.mock.calls.map(call => call.arguments), [['Falha: nenhum dos 3 jogos seguidos da loja Xbox Brasil teve o preço verificado.']]);
  services([{ ok: true }], { followed: games(2) });
  assert.equal(await run(), undefined, 'um ou dois jogos podem só ter saído da loja');
  services([{ ok: true }], { followed: games(3), xbox: () => [xboxProduct(100)] });
  assert.equal(await run(), undefined, 'um jogo com preço basta');
});

const pageOf = (finalPrice, key = newSlug) => `<script id="__NEXT_DATA__">${JSON.stringify({ props: { pageProps: {
  analytics: { product: { nsuid: newId } },
  initialApolloState: { game: { __typename: 'Product', nsuid: newId, urlKey: key, name: 'Jogo novo',
    'prices({"personalized":false})': { currency: 'BRL', regularPrice: 100, finalPrice, discounted: finalPrice < 100 },
    'eshopDetails({"personalized":false})': { discountPriceStart: start, discountPriceEnd: end } } },
} } })}</script>`;

test('o jogo que nunca esteve em promoção tem a página aberta uma vez só, e o arquivo estragado não atrapalha', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'zexy-avisos-'));
  const file = join(folder, 'seguidos.json');
  t.after(() => { delete process.env.ZEXY_JOGOS_SEGUIDOS; rmSync(folder, { recursive: true }); });
  t.mock.method(console, 'warn', () => {});

  const without = services([], { followed: newSlug, page: pageOf(100) });
  await run();
  await run();
  assert.equal(without.pages.length, 2, 'sem a variável, tudo continua como era');
  assert.deepEqual([...without.agents], ['ZexyGames/1.0 (+https://zexy.com.br)']);

  process.env.ZEXY_JOGOS_SEGUIDOS = file;
  for (const content of [null, '{"cortado', '[]', 'null', JSON.stringify({ [newSlug]: { id: 'x' } })]) {
    if (content !== null) writeFileSync(file, content);
    const { pages, asked, sent } = services([{ ok: true }], { followed: newSlug, page: pageOf(100) });
    assert.equal(await run(), undefined);
    assert.deepEqual([pages.length, asked, sent.length], [1, [], 0]);
    assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { [newSlug]: { id: newId, title: 'Jogo novo', cover: null } });
    assert.equal(await run(), undefined);
    assert.deepEqual([pages.length, asked, sent.length], [1, [newId], 1], 'a promoção chega pelo lote');
  }
  assert.deepEqual(readdirSync(folder), ['seguidos.json']);

  services([{ ok: true }], { followed: slug });
  await run();
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), {}, 'quem ninguém mais segue sai do arquivo');

  const onSale = services([{ ok: true }], { followed: newSlug, page: pageOf(50) });
  await run();
  await run();
  assert.deepEqual([onSale.pages.length, onSale.sent.length], [2, 1], 'a promoção vista na página continua nela até acabar');

  process.env.ZEXY_JOGOS_SEGUIDOS = join(folder, 'pasta-que-nao-existe', 'seguidos.json');
  services([], { followed: newSlug, page: pageOf(100) });
  assert.equal(await run(), undefined, 'não conseguir gravar não derruba os avisos');
});

test('quem bloqueou o bot é desconectado, e sem a função no banco nada muda', async () => {
  const followed = [slug, xboxSlug];
  const xbox = () => [xboxProduct(40)];
  const blocked = { ok: false, error_code: 403 };
  const before = services([blocked, blocked], { followed, xbox });
  assert.equal(await run(), undefined);
  assert.deepEqual([before.sent.length, before.unlinked, before.notices.length], [2, [7, 7], 2]);
  const after = services([blocked], { followed, xbox, unlink: true });
  assert.equal(await run(), undefined);
  assert.deepEqual([after.sent.length, after.unlinked], [1, [7]]);
  const other = services([{ ok: false, error_code: 400 }, { ok: false, error_code: 400 }], { unlink: true });
  await run();
  assert.deepEqual(other.unlinked, [], 'outra recusa não desconecta ninguém');
});

test('registros com mais de 13 meses saem, menos os de uma promoção que ainda vale', async () => {
  const ago = days => new Date(Date.now() - days * day).toISOString();
  const row = (jogo, promotion, sentAt) => ({ user_id: 'u1', jogo, promocao_em: ago(promotion), reservado_em: sentAt ? ago(sentAt) : new Date(0).toISOString(), enviado_em: sentAt ? ago(sentAt) : null });
  const { notices, sent } = services([{ ok: true }]);
  notices.push(row('antigo-switch', 500, 500), row('recusado-switch', 500), row('recente-switch', 390, 390), row('recusado-novo-switch', 20), row('enviado-ha-pouco-switch', 500, 30));
  await run();
  assert.equal(sent.length, 1);
  assert.deepEqual(notices.map(({ jogo }) => jogo), ['recente-switch', 'recusado-novo-switch', 'enviado-ha-pouco-switch', slug]);

  const product = xboxProduct(40);
  product.DisplaySkuAvailabilities[0].Availabilities[0].Conditions.StartDate = ago(500);
  const long = services([{ ok: true }, { ok: true }], { followed: xboxSlug, xbox: () => [product] });
  long.notices.push(row(xboxSlug, 500, 499));
  long.notices[0].promocao_em = product.DisplaySkuAvailabilities[0].Availabilities[0].Conditions.StartDate;
  await run();
  await run();
  assert.deepEqual([long.sent.length, long.notices.length], [0, 1], 'apagar este registro repetiria o aviso');
});
