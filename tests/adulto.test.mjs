import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adultProduct } from '../scripts/adulto.mjs';
import { productsIn, store } from '../scripts/eshop.mjs';
import { productSlug } from '../scripts/historico.mjs';
import { activeIndexedOffers } from '../scripts/promocoes.mjs';

test('jogo vendido como erótico sai pelo nome, pelo endereço ou pela editora', () => {
  for (const product of [
    { title: 'Hentai Waifu 5' }, { title: 'Mythology Waifus Mahjong' }, { title: ' Ecchi Oppai: Blend Edition' },
    { title: 'Triple Trouble: Panty Secrets' }, { title: 'Bad Girls: Wild Desire' }, { title: ' Sugoi Girls: Mighty Mecha' },
    { slug: 'hentai-girls-office-romance-switch' }, { slug: 'my-sexy-boss-office-romance-girls-switch' },
    { slug: 'hidden-pleasure-closer-and-closer-switch' }, { title: 'Very Scary Game', publisher: '17Studio' },
  ]) assert.equal(adultProduct(product), true, JSON.stringify(product));

  for (const product of [
    { title: 'The Sexy Brutale', slug: 'the-sexy-brutale-switch' }, { title: 'River City Girls', publisher: 'WayForward' },
    { title: 'SpongeBob SquarePants: Battle for Bikini Bottom - Rehydrated' }, { title: 'Jackbox Naughty Pack' },
    { title: 'Sonic Triple Trouble' }, { title: 'Pants Quest' }, { slug: 'loot-box-simulator-rpg-anime-girls-switch' },
    { title: 'Tunic', slug: 'tunic-switch', publisher: null }, {},
  ]) assert.equal(adultProduct(product), false, JSON.stringify(product));
});

test('a coleta da Nintendo recusa o jogo adulto nas ofertas e no índice da busca', () => {
  const urls = ['tunic-switch', 'hentai-waifu-5-switch', 'bad-girls-wild-desire-switch-2'].map(slug => `<loc>${store}${slug}/</loc>`);
  assert.deepEqual(productsIn(urls.join('')), ['tunic-switch']);

  const now = Date.parse('2026-12-21T18:00:00Z');
  const offer = {
    nsuid: '70010000000001', urlKey: 'tunic-switch', platform: 'Nintendo Switch', title: 'Tunic', softwarePublisher: 'Finji',
    eshopDetails: {
      currency: 'BRL', isPurchasable: true, discountPrice: 72.99, regularPrice: 145.99,
      discountPriceStart: '2026-12-21T17:00:00Z', discountPriceEnd: '2027-01-04T07:59:59Z',
    },
  };
  const games = activeIndexedOffers([
    offer,
    { ...offer, nsuid: '70010000000002', urlKey: 'hentai-waifu-5-switch', title: 'Hentai Waifu 5' },
    { ...offer, nsuid: '70010000000003', urlKey: 'very-scary-game-switch', title: 'Very Scary Game', softwarePublisher: '17Studio' },
  ], now);
  assert.deepEqual([...games.keys()], ['tunic-switch']);
});

test('os dados publicados da Nintendo não têm jogo adulto', () => {
  const read = file => readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8');
  const found = [
    ...Object.entries(JSON.parse(read('historico.json'))).filter(([slug, game]) => adultProduct({ ...game, slug })).map(([slug]) => slug),
    ...JSON.parse(read('offers.json')).games.filter(game => adultProduct({ ...game, slug: productSlug(game) })).map(productSlug),
    ...Object.keys(JSON.parse(read('fichas-nintendo.json'))).filter(slug => adultProduct({ slug })),
    ...read('eshop.txt').trim().split('\n').filter(slug => adultProduct({ slug })),
  ];
  // Depois de mudar a regra, `node scripts/tirar-adultos.mjs` limpa o que já foi coletado.
  assert.deepEqual([...new Set(found)].slice(0, 5), []);
});
