import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { compactEditions, compactOffers, coverBlocks, discountOf, pageSize } from '../src/lib/busca.js';

// Carrega a leitura usada pela vitrine estática.
const { expandOffers, expandCover, expandEditions, pageNumbers } = runInNewContext(
  readFileSync(new URL('../public/seguindo.js', import.meta.url), 'utf8') + '\n({ expandOffers, expandCover, expandEditions, pageNumbers })',
);
const plain = value => JSON.parse(JSON.stringify(value));

test('a busca recebe os mesmos preços, prazos, gêneros e capas da coleta', () => {
  const nintendo = 'https://assets.nintendo.com/image/upload/c_limit,w_768,q_auto,f_auto/store/software/';
  const offers = Array.from({ length: pageSize + 2 }, (_, i) => ({
    slug: `jogo-${i}-switch${i % 2 ? '-2' : ''}`, title: `Jogo "${i}"`, price: (4499 + i * 100) / 100, regularPrice: (29990 + i * 100) / 100,
    endsAt: i % 3 ? '2027-01-05T07:59:59.000Z' : '2027-01-12T07:59:59.000Z',
    genres: i % 2 ? ['Ação', 'RPG'] : [], category: i % 5 ? 'game' : 'dlc',
    plans: [[], ['Game Pass Ultimate', 'EA Play'], ['Ubisoft+']][i % 3],
    cover: i ? `${nintendo}switch/7001000000000${i}/capa` : './_astro/capa.webp',
    smallCover: i ? `${nintendo.replace('w_768', 'w_384')}switch/7001000000000${i}/capa` : './_astro/capa-menor.webp',
  }));
  const games = plain(expandOffers(plain(compactOffers(offers, 1))));
  const covers = plain(coverBlocks(offers));
  assert.equal(covers.length, 2);
  assert.ok(games[0].cover, 'o menor preço já chega com a capa');
  for (const [position, { cover, smallCover, ...offer }] of offers.entries()) {
    const { discount, platform, url, cover: firstCover, smallCover: firstSmallCover, ...game } = games[position];
    assert.deepEqual(game, { position, ...offer });
    assert.equal(platform, position % 2 ? 'Switch 2' : 'Switch');
    const entry = covers[Math.floor(position / pageSize)][offer.slug];
    assert.deepEqual(plain(expandCover(entry, offer.slug)), { cover, smallCover });
    if (firstCover) assert.deepEqual([firstCover, firstSmallCover], [cover, smallCover]);
  }
});

test('o jogo mais barato só para assinantes chega marcado e com a capa certa', () => {
  const cover = 'https://store-images.s-microsoft.com/image/apps.1.2.abc?w=768&h=432&q=80&mode=crop';
  const game = slug => ({ id: '9NB8Z7TGS7LB', slug, title: slug, price: 40, regularPrice: 200, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover, smallCover: cover.replace('w=768&h=432', 'w=384&h=216') });
  const everyone = Array.from({ length: pageSize }, (_, i) => game(`jogo-${i}-xbox`));
  const member = { ...game('so-assinante-xbox'), price: 10, plans: ['Game Pass Ultimate', 'Game Pass Essential'], endsAt: null, memberOnly: true };
  const payload = plain(compactOffers(everyone, 1, [member]));
  assert.equal(payload.covers[pageSize], undefined, 'a primeira página não mostra o preço de assinante');
  const games = plain(expandOffers(payload));
  assert.equal(games.filter(({ memberOnly }) => memberOnly).length, 1);
  assert.deepEqual([games.at(-1).price, games.at(-1).endsAt, games.at(-1).plans], [10, null, member.plans]);
  assert.ok(coverBlocks([...everyone, member])[Math.floor(games.at(-1).position / pageSize)][member.slug]);
});

test('o jogo de Xbox leva o link da loja junto com a capa', () => {
  const image = 'https://store-images.s-microsoft.com/image/apps.1.2.abc-def';
  const offer = { id: '9NB8Z7TGS7LB', slug: 'jogo-xbox', title: 'Jogo', price: 10, regularPrice: 20, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover: `${image}?w=768&h=432&q=80&mode=crop`, smallCover: `${image}?w=384&h=216&q=80&mode=crop` };
  const [game] = plain(expandOffers(plain(compactOffers([offer], 1))));
  assert.equal(game.platform, 'Xbox');
  assert.equal(game.url, 'https://www.xbox.com/pt-BR/games/store/jogo/9NB8Z7TGS7LB');
  assert.deepEqual([game.cover, game.smallCover], [offer.cover, offer.smallCover]);
  assert.equal(plain(expandCover(coverBlocks([offer])[0]['jogo-xbox'], 'jogo-xbox')).url, game.url);
  const withoutArt = { ...offer, cover: './_astro/a.png', smallCover: './_astro/a.png' };
  assert.deepEqual(plain(expandCover(coverBlocks([withoutArt])[0]['jogo-xbox'], 'jogo-xbox')), { cover: './_astro/a.png', smallCover: './_astro/a.png', url: game.url });
});

test('o jogo da Steam leva o link e a capa dela', () => {
  const cover = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/268910/abc/capsule_616x353.jpg';
  const offer = { id: '268910', slug: 'jogo-steam', title: 'Jogo', price: 10, regularPrice: 20, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover, smallCover: cover };
  const [game] = plain(expandOffers(plain(compactOffers([offer], 1))));
  assert.deepEqual([game.platform, game.url, game.cover, game.smallCover], ['Steam', 'https://store.steampowered.com/app/268910/', cover, cover]);
  const fallback = { ...offer, cover: './_astro/a.png', smallCover: './_astro/a.png' };
  assert.equal(plain(expandCover(coverBlocks([fallback])[0]['jogo-steam'], 'jogo-steam')).url, game.url);
});

test('só o jogo de graça mostra 100% de desconto', () => {
  const game = price => ({ slug: 'jogo-switch', title: 'Jogo', price, regularPrice: 50, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover: './_astro/a.png', smallCover: './_astro/a.png' });
  for (const [price, discount] of [[0.01, 99], [0, 100], [25, 50]]) {
    assert.equal(discountOf(price, 50), discount);
    assert.equal(expandOffers(plain(compactOffers([game(price)], 1)))[0].discount, discount);
  }
});

test('o jogo fora de promoção com ficha chega com nome, preço cheio e capa', () => {
  const nintendo = 'https://assets.nintendo.com/image/upload/c_limit,w_768,q_auto,f_auto/store/software/switch/70010000000001/capa';
  const xbox = 'https://store-images.s-microsoft.com/image/apps.1.2.abc';
  const edition = (id, cover, prices) => ({ id, title: `Jogo: ${id}`, cover, prices, checkedAt: 5 });
  const slugs = ['a-switch', 'b-switch', 'c-xbox', 'd-switch'];
  const games = plain(expandEditions(plain(compactEditions(slugs, {
    'a-switch': edition('1', nintendo, [[1, 1000, 38990], [2, 38990, 38990]]),
    'c-xbox': edition('9NB8Z7TGS7LB', xbox, [[1, 1000, 5000]]),
    'd-switch': edition('3', null, [[1, 5000, 5000]]),
  })), slugs));
  assert.deepEqual(games, [
    { slug: 'a-switch', title: 'Jogo: 1', price: 389.9, regularPrice: 389.9, checkedAt: 5, cover: nintendo },
    { slug: 'c-xbox', title: 'Jogo: 9NB8Z7TGS7LB', price: 50, regularPrice: 50, checkedAt: 5, cover: `${xbox}?w=768&h=432&q=80&mode=crop` },
    { slug: 'd-switch', title: 'Jogo: 3', price: 50, regularPrice: 50, checkedAt: 5, cover: null },
  ]);
});

test('a paginação mostra as pontas, as vizinhas e um salto só onde há mais de uma página', () => {
  const pages = (current, count) => plain(pageNumbers(current, count));
  assert.deepEqual(pages(1, 407), [1, 2, 0, 407]);
  assert.deepEqual(pages(4, 407), [1, 2, 3, 4, 5, 0, 407]);
  assert.deepEqual(pages(6, 407), [1, 0, 5, 6, 7, 0, 407]);
  assert.deepEqual(pages(404, 407), [1, 0, 403, 404, 405, 406, 407]);
  assert.deepEqual(pages(1, 4), [1, 2, 3, 4]);
});
