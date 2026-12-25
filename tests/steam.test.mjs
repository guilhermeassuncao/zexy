import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readDeal, readGame, readPrice, readSheet } from '../scripts/steam.mjs';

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
