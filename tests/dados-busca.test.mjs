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
    const entry = covers[Math.floor(position / pageSize)][position % pageSize];
    assert.deepEqual(plain(expandCover(entry)), { cover, smallCover });
    if (firstCover) assert.deepEqual([firstCover, firstSmallCover], [cover, smallCover]);
  }
});
