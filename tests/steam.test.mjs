import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkPacks, readDeal, readGame, readPrice, readSheet } from '../scripts/steam.mjs';

const now = Date.parse('2026-12-22T12:00:00Z');
const end = Date.parse('2027-01-04T18:00:00Z') / 1000;
const option = extra => ({ packageid: 35659, included_game_count: 1, final_price_in_cents: '3493', original_price_in_cents: '4990', formatted_final_price: 'R$ 34,93', formatted_original_price: 'R$ 49,90',
  active_discounts: [{ discount_amount: '1497', discount_end_date: end }], ...extra });
const item = (extra, price) => ({
  appid: 268910, success: 1, visible: true, type: 0, name: 'Cuphead™', tagids: [4026, 1685, 1625, 19, 5379], reviews: { summary_filtered: { review_count: 9000 } },
  basic_info: { publishers: [{ name: 'Studio MDHR' }] }, release: { steam_release_date: 1506693600 }, game_rating: { agency: 10, rating: '10' },
  assets: { asset_url_format: 'steam/apps/268910/${FILENAME}?t=1709068852', main_capsule: 'capsule_616x353.jpg', header: 'header.jpg' },
  best_purchase_option: option(price), ...extra,
});

test('lê preço em reais, prazo, gêneros e classificação', () => {
  assert.deepEqual(readDeal(item(), now), {
    id: '268910', title: 'Cuphead', price: 34.93, regularPrice: 49.9, endsAt: '2027-01-04T18:00:00.000Z',
    cover: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/268910/capsule_616x353.jpg',
    publisher: 'Studio MDHR', category: 'game', genres: ['Plataforma', 'Ação'], released: '2017-09-29', ageRating: '10 anos',
  });
});

test('deixa de fora o que não serve para a vitrine', () => {
  const refused = {
    'outra moeda': item({}, { formatted_final_price: '$34.93', formatted_original_price: '$49.90' }),
    'sem desconto': item({}, { final_price_in_cents: '4990' }),
    'sem prazo': item({}, { active_discounts: [{ discount_amount: '1497' }] }),
    'já terminou': item({}, { active_discounts: [{ discount_end_date: now / 1000 - 1 }] }),
    'conteúdo adulto pela loja': item({ content_descriptorids: [1, 3] }),
    'conteúdo adulto pelas marcas': item({ tagids: [19, 9130] }),
    'pouco avaliado': item({ reviews: { summary_filtered: { review_count: 3 } } }),
    'conteúdo extra': item({ type: 4 }),
    'fora da loja': item({ visible: false }),
    'só em conjunto da loja': item({}, { packageid: undefined, bundleid: 9 }),
    'só em pacote com outros jogos': item({}, { included_game_count: 3 }),
    'só as moedas do jogo': item({}, { included_game_count: 0, purchase_option_name: '200 CP' }),
    'só por mensalidade': item({}, { recurrence_info: { renewal_price_in_cents: '4894' } }),
    'sem venda': item({ best_purchase_option: undefined }),
  };
  for (const [reason, game] of Object.entries(refused)) assert.equal(readDeal(game, now), null, reason);
});

test('aceita o jogo em que a loja conta zero jogos no pacote, como os Call of Duty novos', () => {
  const coins = option({ included_game_count: 0, purchase_option_name: '200 CP', final_price_in_cents: '1120', formatted_final_price: 'R$ 11,20' });
  const game = option({ included_game_count: 0, purchase_option_name: 'Cuphead™' });
  assert.equal(readDeal(item({ best_purchase_option: coins, purchase_options: [coins, game] }), now).price, 34.93);
});

test('a capa é a de sempre, e não a arte da campanha', () => {
  const campaign = { asset_url_format: 'steam/apps/268910/${FILENAME}?t=2', main_capsule: 'abc/capsule_616x353_alt_assets_1_brazilian.jpg' };
  assert.match(readDeal(item({ assets: campaign, assets_without_overrides: item().assets }), now).cover, /\/268910\/capsule_616x353\.jpg$/);
});

test('um jogo maduro comum continua na vitrine, e a imagem de fora da Steam não entra', () => {
  assert.equal(readDeal(item({ content_descriptorids: [1, 2, 5] }), now).title, 'Cuphead');
  assert.equal(readDeal(item({ assets: { asset_url_format: '../../${FILENAME}', main_capsule: 'a.jpg' } }), now).cover, null);
});

test('o preço é o do jogo sozinho, mesmo quando a loja destaca um pacote', () => {
  const alone = option({ final_price_in_cents: '3941', original_price_in_cents: '5399' });
  assert.equal(readPrice(item({ purchase_options: [option({ packageid: undefined, bundleid: 9 }), alone] }, { packageid: undefined, bundleid: 9 }), now).price, 39.41);
});

test('o preço cheio vem sem prazo', () => {
  assert.deepEqual(readPrice(item({}, { final_price_in_cents: '4990', original_price_in_cents: undefined, active_discounts: [] }), now), { price: 49.9, regularPrice: 49.9 });
  assert.equal(readPrice({ success: 2 }, now), null);
});

test('a ficha usa a capa grande e só as capturas da própria Steam', () => {
  const name = `ss_${'a'.repeat(40)}`;
  const sheet = readSheet(item({ assets: { asset_url_format: 'steam/apps/268910/${FILENAME}?t=1', main_capsule_2x: 'abc/capsule_616x353_2x.jpg' },
    screenshots: { all_ages_screenshots: [{ filename: `steam/apps/268910/${name}.jpg?t=1` }, { filename: '../fora.jpg' }] } }));
  assert.deepEqual(sheet, { id: '268910', cover: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/268910/abc/capsule_616x353_2x.jpg',
    screenshots: [`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/268910/${name}.jpg`] });
});

test('o jogo escolhido entra sem promoção, mas continua fora se não for um jogo comum', () => {
  const full = { final_price_in_cents: '4990', original_price_in_cents: undefined, formatted_final_price: 'R$ 49,90', formatted_original_price: undefined, active_discounts: undefined };
  const game = readGame(item({}, full), now);
  assert.deepEqual([game.title, game.price, game.regularPrice, game.endsAt], ['Cuphead', 49.9, 49.9, undefined]);
  assert.equal(readDeal(item({}, full), now), null, 'sem desconto, ele não vai para a vitrine');
  assert.equal(readGame(item({ type: 4 }, full), now), null);
  assert.equal(readGame(item({ content_descriptorids: [3] }, full), now), null);
});

test('o gênero sai das primeiras marcas, e das outras só quando elas não dizem nenhum', () => {
  // As oito primeiras de um jogo, sem nenhuma que diga o gênero, e a de Quebra-cabeça depois delas.
  const vague = [4182, 4166, 3859, 7368, 1742, 5716, 4305, 4726];
  assert.deepEqual(readDeal(item({ tagids: [...vague, 1664] }), now).genres, ['Quebra-cabeça']);
  assert.deepEqual(readDeal(item({ tagids: [19, ...vague.slice(1), 5350] }), now).genres, ['Ação'], 'a marca do fim da lista costuma ser brincadeira de quem joga');
});

test('a marca adulta só conta entre as oito primeiras', () => {
  const eight = [19, 4182, 4166, 3859, 7368, 1742, 5716, 4305];
  assert.equal(readDeal(item({ tagids: [...eight, 24904] }), now)?.title, 'Cuphead');
  assert.equal(readDeal(item({ tagids: [...eight.slice(1), 24904] }), now), null);
});

test('o pacote com o nome do jogo é o jogo, mesmo com a versão antiga junto', () => {
  const sold = (name, purchase_option_name, extra) => readDeal(item({ name, best_purchase_option: option({ included_game_count: 2, purchase_option_name, ...extra }) }), now);
  assert.equal(sold('Mafia II: Definitive Edition', 'Mafia II: Definitive Edition').price, 34.93);
  assert.equal(sold('Borderlands Game of the Year Enhanced', 'Borderlands GOTY Enhanced').title, 'Borderlands Game of the Year Enhanced');
  assert.equal(sold('Mafia II: Definitive Edition', 'Mafia: Trilogy'), null, 'a coleção é outra coisa');
  assert.equal(sold('Mafia II: Definitive Edition', 'Mafia II: Definitive Edition', { recurrence_info: { renewal_price_in_cents: '4894' } }), null);
  // Com o jogo sozinho à venda, o preço é o dele.
  const both = [option({ included_game_count: 2, purchase_option_name: 'Cuphead' }), option({ final_price_in_cents: '3000' })];
  assert.equal(readPrice(item({ best_purchase_option: both[0], purchase_options: both }), now).price, 30);
});

const trilogy = extra => item({ appid: 1547000, name: 'Grand Theft Auto: San Andreas – The Definitive Edition',
  best_purchase_option: option({ packageid: 817628, included_game_count: 3, purchase_option_name: 'Grand Theft Auto: The Trilogy – The Definitive Edition' }), ...extra });
const packCover = { asset_url_format: 'steam/subs/817628/${FILENAME}?t=3', main_capsule: 'capsule_616x353.jpg' };

test('o jogo que só sai em um pacote entra com o nome e a capa do pacote', async () => {
  const deal = readDeal(trilogy(), now);
  assert.deepEqual([deal.id, deal.title, deal.category, deal.price], ['1547000', 'Grand Theft Auto: The Trilogy – The Definitive Edition', 'bundle', 34.93]);
  assert.equal(readDeal(trilogy({ best_purchase_option: option({ packageid: 9, included_game_count: 3, purchase_option_name: 'Outro pacote' }) }), now), null);
  await checkPacks([[deal.id, deal]], async paths => {
    assert.deepEqual(paths, ['sub/817628']);
    return new Map([['sub/817628', { assets: packCover }]]);
  });
  assert.equal(deal.cover, 'https://shared.akamai.steamstatic.com/store_item_assets/steam/subs/817628/capsule_616x353.jpg');
  assert.equal(readSheet(trilogy({ assets: { asset_url_format: 'steam/apps/1547000/${FILENAME}', main_capsule_2x: 'a_2x.jpg' } })).cover, null, 'a capa da ficha é a da oferta');
});

const definitive = extra => option({ packageid: 132479, included_game_count: 2, purchase_option_name: 'METAL GEAR SOLID V: The Definitive Experience',
  final_price_in_cents: '2000', original_price_in_cents: '9900', formatted_final_price: 'R$ 20,00', formatted_original_price: 'R$ 99,00', ...extra });
const withOptions = (...options) => readPrice(item({ purchase_options: [option(), ...options] }), now);

test('mostra o pacote com mais jogos que sai mais barato que o jogo sozinho', () => {
  assert.deepEqual(withOptions(definitive()).pack, { title: 'METAL GEAR SOLID V: The Definitive Experience', price: 20, regularPrice: 99, endsAt: '2027-01-04T18:00:00.000Z', url: 'https://store.steampowered.com/sub/132479/' });
  assert.equal(withOptions(definitive({ packageid: undefined, bundleid: 77 })).pack.url, 'https://store.steampowered.com/bundle/77/');
  assert.equal(withOptions(definitive(), definitive({ packageid: 5, final_price_in_cents: '1500' })).pack.price, 15, 'vale o mais barato');
  // A melhoria para quem já tem o jogo e o passe do amigo são pacotes de um jogo só.
  assert.equal(withOptions(definitive({ included_game_count: 1 })).pack, undefined);
  assert.equal(withOptions(definitive({ final_price_in_cents: '3300' })).pack, undefined, 'centavos a menos não pagam a linha');
  assert.equal(withOptions(definitive({ recurrence_info: {} })).pack, undefined);
});

test('o pacote que não traz o jogo, ou que a loja não confirma, não aparece', async () => {
  const check = async read => {
    const game = withOptions(definitive());
    await checkPacks([['268910', game]], read);
    return game.pack?.price;
  };
  const answer = (...apps) => async () => new Map([['sub/132479', { included_items: { included_apps: apps.map(appid => ({ appid })) } }]]);
  assert.equal(await check(answer(268910, 311340)), 20);
  assert.equal(await check(answer(311340)), undefined);
  assert.equal(await check(async () => new Map()), undefined);
  assert.equal(await check(async () => { throw new Error('sem resposta'); }), undefined);
});

test('a captura de um jogo antigo, com um nome só de números, também vale', () => {
  const sheet = readSheet(item({ screenshots: { all_ages_screenshots: [{ filename: 'steam/apps/70/0000002354.jpg?t=1' }, { filename: 'steam/apps/70/capa.jpg' }] } }));
  assert.deepEqual(sheet.screenshots, ['https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/70/0000002354.jpg']);
});

test('a campanha do Halo Infinite é um jogo, mesmo cadastrada como extra do modo grátis', () => {
  assert.equal(readGame(item({ appid: 1708091, name: 'Halo Infinite (Campanha)', type: 4 }), now).category, 'game');
  assert.equal(readGame(item({ type: 4 }), now), null, 'os outros extras continuam fora');
});
