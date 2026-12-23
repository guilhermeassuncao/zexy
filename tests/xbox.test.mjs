import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  endOf, productPattern, readDeal, readProductPrice, readSheet, recordXbox, slugFor, slugPattern, titleOf, trustworthy, withSlugs, withStart,
} from '../scripts/xbox.mjs';

const now = Date.parse('2026-12-22T12:00:00Z');
const image = name => ({ url: `https://store-images.s-microsoft.com/image/apps.1.2.${name}` });
const price = extra => ({ listPrice: 139.6, msrp: 349, endDateUtc: '01/07/2027 09:59:59', currency: 'BRL',
  eligibilityInfo: { eligibility: 'None' }, availabilityActions: ['Details', 'Purchase'], ...extra });
const product = (extra, ...prices) => ({
  productId: '9NB8Z7TGS7LB', title: 'NBA 2K27® Edição  Standard', publisherName: '2K', productKind: 'Game', releaseDate: '2026-09-04T00:00:00Z',
  availableOn: ['XboxOne', 'XboxSeriesX', 'PC'], categories: ['Esportes', 'Outros'], contentRating: { boardName: 'DJCTQ', rating: '18 anos' },
  images: { superHeroArt: image('larga'), boxArt: image('quadrada') }, specificPrices: { purchaseable: prices.length ? prices : [price()] }, ...extra,
});

test('lê preço, prazo em UTC e dados da promoção', () => {
  assert.deepEqual(readDeal(product(), now), {
    id: '9NB8Z7TGS7LB', title: 'NBA 2K27 Edição Standard', price: 139.6, regularPrice: 349, endsAt: '2027-01-07T09:59:59.000Z',
    cover: image('larga').url, publisher: '2K', category: 'game', consoles: ['Xbox Series X|S', 'Xbox One'], genres: ['Esporte'],
    released: '2026-09-04', ageRating: '18 anos',
  });
  assert.equal(endOf('13/40/2027 09:59:59'), null);
  assert.equal(endOf(undefined), null);
});

test('o nome perde o console repetido, mas não a versão', () => {
  for (const name of ['Jogo para XBOX One & XBOX Series X|S', 'Jogo (Xbox One e Xbox Series X|S)', 'Jogo™ for Xbox', 'Jogo']) assert.equal(titleOf(name), 'Jogo', name);
  for (const name of ['Jogo (Xbox One)', 'Jogo para Xbox Series X|S', 'Shame Legacy Xbox One Edition', 'Pacote Xbox & Windows', 'Xbox', 'Avante']) assert.equal(titleOf(name), name);
  for (const name of ['Jogo (Xbox One)', 'Jogo (Xbox Series X/S)', 'Jogo para Xbox One & Xbox Series X|S']) {
    assert.equal(withSlugs([{ id: 'AAAAAAAAAAAA', title: name }], {})[0].slug, 'jogo-xbox', name);
  }
});

test('deixa de fora o que não é uma promoção de Xbox aberta a todos', () => {
  const refused = {
    'só para PC': product({ availableOn: ['PC', 'Handheld'] }),
    'só para assinante': product({}, price({ eligibilityInfo: { eligibility: 'GamePass' } })),
    'outra moeda': product({}, price({ currency: 'USD' })),
    'sem desconto': product({}, price({ listPrice: 349 })),
    'sem prazo': product({}, price({ endDateUtc: null })),
    'prazo de séculos': product({}, price({ endDateUtc: '12/30/2799 23:59:59' })),
    'já terminou': product({}, price({ endDateUtc: '12/20/2026 09:59:59' })),
    'não pode ser comprado': product({}, price({ availabilityActions: ['Details'] })),
    'sem preço': product({ specificPrices: null }),
  };
  for (const [reason, item] of Object.entries(refused)) assert.equal(readDeal(item, now), null, reason);
});

test('o preço de assinante não esconde o preço aberto a todos', () => {
  const deal = readDeal(product({}, price({ listPrice: 99, eligibilityInfo: { eligibility: 'GamePass' } }), price()), now);
  assert.equal(deal.price, 139.6);
});

test('lançamento sem data e gênero desconhecido ficam em branco', () => {
  const deal = readDeal(product({ releaseDate: '9998-12-30T00:00:00Z', categories: ['Novidade'], contentRating: { boardName: 'ESRB', rating: 'T' } }), now);
  assert.equal('released' in deal, false);
  assert.equal('ageRating' in deal, false);
  assert.deepEqual(deal.genres, []);
});

test('o endereço é único e não muda quando a loja troca o nome do jogo', () => {
  const [first, second] = withSlugs([{ id: 'AAAAAAAAAAAA', title: 'Pokémon & Cia: Edição' }, { id: 'BBBBBBBBBBBB', title: 'Pokemon Cia Edicao' }], {});
  assert.equal(first.slug, 'pokemon-cia-edicao-xbox');
  assert.equal(second.slug, 'pokemon-cia-edicao-bbbbbbbbbbbb-xbox');
  assert.equal(withSlugs([{ id: 'AAAAAAAAAAAA', title: 'Outro nome' }], { [first.slug]: { id: 'AAAAAAAAAAAA' } })[0].slug, first.slug);
  assert.equal(slugFor('東京', 'CCCCCCCCCCCC', new Set()), 'cccccccccccc-xbox');
  assert.match(slugFor('a'.repeat(300), 'CCCCCCCCCCCC', new Set()), slugPattern);
  assert.match('9NB8Z7TGS7LB', productPattern);
});

test('o começo da promoção é a primeira coleta que viu o preço', () => {
  const deal = { id: 'A', price: 10, regularPrice: 20, endsAt: '2027-01-07T09:59:59.000Z' };
  const [first] = withStart([deal], [], now);
  assert.equal(first.startsAt, new Date(now).toISOString());
  assert.equal(withStart([deal], [first], now + 1000)[0].startsAt, first.startsAt);
  assert.equal(withStart([{ ...deal, price: 9 }], [first], now + 1000)[0].startsAt, new Date(now + 1000).toISOString());
});

test('uma lista pela metade é recusada, e o fim confirmado das ofertas é aceito', () => {
  const previous = Array.from({ length: 10 }, (_, i) => ({ id: String(i), endsAt: '2027-01-07T09:59:59.000Z' }));
  assert.equal(trustworthy(previous, previous.slice(2), new Map(), now), true);
  assert.equal(trustworthy(previous, previous.slice(3), new Map(), now), false);
  const ended = new Map([['0', { price: 20, regularPrice: 20 }]]);
  assert.equal(trustworthy(previous, previous.slice(3), ended, now), true);
  assert.equal(trustworthy(previous, [], new Map(), Date.parse('2027-02-01T00:00:00Z')), true);
});

test('o histórico guarda só mudanças de preço e não troca o jogo de um endereço', () => {
  const deal = { ...readDeal(product(), now), slug: 'nba-2k27-xbox' };
  const history = recordXbox({}, [deal], new Map(), now);
  recordXbox(history, [deal], new Map(), now + 1000);
  assert.deepEqual(history['nba-2k27-xbox'].prices, [[now, 13960, 34900]]);
  assert.equal(history['nba-2k27-xbox'].checkedAt, now + 1000);
  recordXbox(history, [], new Map([[deal.id, { price: 349, regularPrice: 349, checkedAt: now + 2000 }]]), now + 2000);
  assert.deepEqual(history['nba-2k27-xbox'].prices.at(-1), [now + 2000, 34900, 34900]);
  assert.throws(() => recordXbox(history, [{ ...deal, id: 'ZZZZZZZZZZZZ' }], new Map(), now + 3000), /outro jogo/);
});

test('a página do produto dá o preço de agora para Xbox', () => {
  const availability = (ListPrice, extra = {}, EndDate = '9998-12-30T00:00:00Z') => ({ Actions: ['Purchase'], OrderManagementData: { Price: { ListPrice, MSRP: 100, CurrencyCode: 'BRL' } },
    Conditions: { StartDate: '2026-12-16T20:00:00.0000000Z', EndDate, ClientConditions: { AllowedPlatforms: [{ PlatformName: 'Windows.Xbox' }] } }, ...extra });
  const page = (...availabilities) => ({ DisplaySkuAvailabilities: [{ Sku: { SkuType: 'full' }, Availabilities: availabilities }] });
  assert.deepEqual(readProductPrice(page(availability(100), availability(40, {}, '2027-01-07T09:59:59.0000000Z')), now),
    { price: 40, regularPrice: 100, startsAt: '2026-12-16T20:00:00.000Z', endsAt: '2027-01-07T09:59:59.000Z' });
  assert.deepEqual(readProductPrice(page(availability(40)), now), { price: 40, regularPrice: 100 }, 'sem prazo de verdade, não é promoção');
  assert.deepEqual(readProductPrice(page(availability(100), availability(10, { Remediations: [{ Type: 'Game Pass' }] })), now), { price: 100, regularPrice: 100 });
  assert.equal(readProductPrice(page(availability(40, { Actions: ['Details'] })), now), null);
  assert.equal(readProductPrice({}, now), null);
});

test('a ficha usa a arte com o nome do jogo e só capturas largas', () => {
  const picture = (ImagePurpose, name, Width = 1920) => ({ ImagePurpose, Uri: `//store-images.s-microsoft.com/image/apps.1.${name}`, Width, Height: 1080 });
  const sheet = readSheet({ ProductId: 'A', LocalizedProperties: [{ Images: [picture('Screenshot', 'a'), picture('TitledHeroArt', 'capa'),
    picture('Screenshot', 'em-pe', 720), picture('Screenshot', 'a'), { ...picture('Screenshot', 'x'), Uri: '//exemplo.test/x' }] }] });
  assert.deepEqual(sheet, { id: 'A', cover: 'https://store-images.s-microsoft.com/image/apps.1.capa', screenshots: ['https://store-images.s-microsoft.com/image/apps.1.a'] });
});
