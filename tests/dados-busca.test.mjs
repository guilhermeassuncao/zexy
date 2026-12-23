import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { compactOffers, coverBlocks, pageSize } from '../src/lib/busca.js';

// Carrega a leitura usada pela vitrine estática.
const { expandOffers, expandCover } = runInNewContext(
  readFileSync(new URL('../public/seguindo.js', import.meta.url), 'utf8') + '\n({ expandOffers, expandCover })',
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
