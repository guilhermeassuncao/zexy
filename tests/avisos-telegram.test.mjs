import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';

const read = file => readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8');
const listed = new Set(read('eshop.txt').trim().split('\n'));
const [slug, { id }] = Object.entries(JSON.parse(read('historico.json'))).find(([key]) => listed.has(key));
const [xboxSlug, { id: xboxId }] = Object.entries(JSON.parse(read('historico-xbox.json')))[0];
const [steamSlug, { id: steamId, prices: steamPrices }] = Object.entries(JSON.parse(read('historico-steam.json')))
  .find(([, { prices }]) => prices.at(-1)[1] > 1 && prices.at(-1)[1] < prices.at(-1)[2]);
const day = 86400000;
const start = new Date(Date.now() - day).toISOString();
const end = new Date(Date.now() + day).toISOString();
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

// Um PostgREST mínimo, com os filtros que o envio usa, e um Telegram com respostas combinadas.
function services(answers, { followed = slug, xbox = () => [], steam = () => [] } = {}) {
  const notices = [];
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
      return Response.json({ country: 'BR', personalized: false, prices: [{
        title_id: id, sales_status: 'onsale', regular_price: { currency: 'BRL', raw_value: '100' },
        discount_price: { currency: 'BRL', raw_value: '50', start_datetime: start, end_datetime: end },
      }] });
    }
    if (url.hostname === 'displaycatalog.mp.microsoft.com') return Response.json({ Products: xbox(url.searchParams.get('bigIds')) });
    if (url.hostname === 'api.steampowered.com') return Response.json({ response: { store_items: steam(JSON.parse(url.searchParams.get('input_json')).ids) } });
    if (url.hostname !== 'banco.test') {
      if (url.hostname === 'www.nintendo.com') pages.push(url.pathname);
      return new Response(null, { status: 404 });
    }
    if (url.pathname.endsWith('/telegram_seguimentos')) return Response.json([{ jogo: followed, user_id: 'u1', chat_id: 7 }]);
    const matches = row => [...url.searchParams].every(([field, filter]) => {
      const [, operator, value] = filter.match(/^(eq|is|gt|lt)\.(.*)$/) || [];
      return !operator || tests[operator](row[field], value);
    });
    if (options.method === 'POST') {
      const row = JSON.parse(options.body);
      if (notices.some(notice => notice.promocao_em === row.promocao_em)) return Response.json([]);
      notices.push({ ...row, reservado_em: new Date().toISOString(), enviado_em: null });
      return Response.json([row], { status: 201 });
    }
    const found = notices.filter(matches);
    if (options.method === 'PATCH') found.forEach(row => Object.assign(row, JSON.parse(options.body)));
    if (options.method === 'DELETE') found.forEach(row => notices.splice(notices.indexOf(row), 1));
    return Response.json(found);
  };
  return { notices, sent, pages, bot };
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
