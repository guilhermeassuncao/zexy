import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFreeGames } from '../scripts/gratis.mjs';

const now = Date.parse('2026-12-22T17:00:00Z');
const offer = (startDate, endDate, discountPercentage = 0) => [{ promotionalOffers: [{ startDate, endDate, discountSetting: { discountPercentage } }] }];
const game = extra => ({
  title: 'Dungeon Clawler', productSlug: 'dungeon-clawler-e9f16f', catalogNs: { mappings: [] }, offerMappings: [],
  keyImages: [{ type: 'OfferImageWide', url: 'https://cdn1.epicgames.com/spt-assets/abc/capa.png' }],
  promotions: { promotionalOffers: offer('2026-12-22T16:00:00.000Z', '2026-12-23T16:00:00.000Z'), upcomingPromotionalOffers: [] }, ...extra,
});
const read = (...elements) => readFreeGames({ data: { Catalog: { searchStore: { elements } } } }, now);

test('traz o jogo grátis de agora e o próximo, com prazo e link da loja', () => {
  const next = game({ title: 'Outro Jogo', productSlug: null, catalogNs: { mappings: [{ pageSlug: 'outro-jogo', pageType: 'productHome' }] },
    promotions: { promotionalOffers: [], upcomingPromotionalOffers: offer('2026-12-23T16:00:00.000Z', '2026-12-30T16:00:00.000Z') } });
  assert.deepEqual(read(next, game()), [
    { title: 'Dungeon Clawler', url: 'https://store.epicgames.com/pt-BR/p/dungeon-clawler-e9f16f', cover: 'https://cdn1.epicgames.com/spt-assets/abc/capa.png',
      startsAt: '2026-12-22T16:00:00.000Z', endsAt: '2026-12-23T16:00:00.000Z' },
    { title: 'Outro Jogo', url: 'https://store.epicgames.com/pt-BR/p/outro-jogo', cover: 'https://cdn1.epicgames.com/spt-assets/abc/capa.png',
      startsAt: '2026-12-23T16:00:00.000Z', endsAt: '2026-12-30T16:00:00.000Z' },
  ]);
});

test('o jogo surpresa aparece sem o nome falso nem a arte de espera', () => {
  const [secret] = read(game({ title: 'Mystery Game 8 - Holiday Sale 2026', productSlug: '[]' }));
  assert.deepEqual([secret.title, secret.url, secret.cover], ['Jogo surpresa', 'https://store.epicgames.com/pt-BR/free-games', null]);
});

test('desconto comum e promoção encerrada ficam de fora', () => {
  assert.deepEqual(read(
    game({ promotions: { promotionalOffers: offer('2026-12-22T16:00:00.000Z', '2026-12-29T16:00:00.000Z', 50) } }),
    game({ promotions: { promotionalOffers: offer('2026-12-15T16:00:00.000Z', '2026-12-22T16:00:00.000Z') } }),
    game({ promotions: null }),
  ), []);
});

test('sem página conhecida, o link vai para a lista de grátis, e formato novo para a coleta', () => {
  assert.equal(read(game({ productSlug: '[]' }))[0].url, 'https://store.epicgames.com/pt-BR/free-games');
  assert.equal(read(game({ offerType: 'BUNDLE' }))[0].url, 'https://store.epicgames.com/pt-BR/bundles/dungeon-clawler-e9f16f');
  assert.equal(read(game({ keyImages: [{ type: 'OfferImageWide', url: 'https://exemplo.test/a.png' }] }))[0].cover, null);
  assert.throws(() => readFreeGames({}), /mudou de formato/);
});
