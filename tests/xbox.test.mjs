import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endOf, ownGame, planOrder, plansOf, productPattern, readDeal, readMemberDeal, readProductPrice, readSheet, titleOf, xbox } from '../scripts/xbox.mjs';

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
    assert.equal(xbox.slugged([{ id: 'AAAAAAAAAAAA', title: name }], {})[0].slug, 'jogo-xbox', name);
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

test('mostra em quais assinaturas o jogo já está incluído', () => {
  const [ultimate, premium, , pc, ea, ubisoft] = planOrder;
  assert.deepEqual(plansOf(['CFQ7TTC0KGQ8', 'CFQ7TTC0K6L8', 'CFQ7TTC0P85B']), [ultimate, premium, pc]);
  assert.deepEqual(plansOf(['CFQ7TTC0K6L8']), [ultimate], 'o plano antigo de console não é mais vendido');
  assert.deepEqual(plansOf(['CFQ7TTC0K5DH']), [ultimate, ea], 'o EA Play vem junto no Ultimate');
  assert.deepEqual(plansOf(['CFQ7TTC0QH5H']), [ubisoft], 'o Ubisoft+ sozinho não está no Ultimate');
  assert.deepEqual(plansOf(['CFQ7TTC10QFD']), [], 'uma assinatura desconhecida não aparece');
  assert.deepEqual(plansOf(undefined), []);
  assert.deepEqual(readDeal(product({ includedWithPassesProductIds: ['CFQ7TTC0P85B'] }), now).plans, [ultimate, premium]);
  assert.equal('plans' in readDeal(product({ includedWithPassesProductIds: [] }), now), false);
});

test('o código do produto tem doze letras ou números', () => assert.match('9NB8Z7TGS7LB', productPattern));

test('lançamento sem data e gênero desconhecido ficam em branco', () => {
  const deal = readDeal(product({ releaseDate: '9998-12-30T00:00:00Z', categories: ['Novidade'], contentRating: { boardName: 'ESRB', rating: 'T' } }), now);
  assert.equal('released' in deal, false);
  assert.equal('ageRating' in deal, false);
  assert.deepEqual(deal.genres, []);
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

test('mostra o que cada assinatura paga a menos que todo mundo', () => {
  const price = (ListPrice, plan, EndDate = '2026-12-29T09:59:59Z', extra = {}) => ({ Actions: ['Purchase'], OrderManagementData: { Price: { ListPrice, MSRP: 200, CurrencyCode: 'BRL' } },
    Conditions: { StartDate: '2026-12-16T20:00:00Z', EndDate, ClientConditions: { AllowedPlatforms: [{ PlatformName: 'Windows.Xbox' }] } },
    ...(plan && { Remediations: [{ Type: 'Upsell', BigId: plan }] }), ...extra });
  const read = (...Availabilities) => readMemberDeal({ DisplaySkuAvailabilities: [{ Sku: { SkuType: 'full' }, Availabilities }] }, now);
  const forever = '9998-12-30T00:00:00Z';
  const [ultimate, premium, essential, pc, ea] = planOrder;
  const endsAt = '2026-12-29T09:59:59.000Z';
  assert.deepEqual(read(price(200, null, forever), price(40, 'CFQ7TTC0K5DJ')),
    { price: 200, regularPrice: 200, offers: [{ plans: [ultimate, premium, essential], price: 40, endsAt }] }, 'a oferta do Essential vale também para os planos acima dele');
  assert.deepEqual(read(price(200, null, forever), price(160, 'CFQ7TTC0K6L8', forever), price(160, 'CFQ7TTC0KGQ8', forever)).offers,
    [{ plans: [ultimate, pc], price: 160 }], 'o desconto da biblioteca não vale para o Premium nem para o Essential');
  assert.deepEqual(read(price(200, null, forever), price(180, 'CFQ7TTC0K5DH', forever), price(40, 'CFQ7TTC0K5DJ')).offers,
    [{ plans: [ultimate, premium, essential], price: 40, endsAt }, { plans: [ea], price: 180 }], 'cada plano fica com o menor preço dele');
  assert.deepEqual(read(price(100, null), price(160, 'CFQ7TTC0K6L8', forever)).offers, [], 'uma promoção para todos melhor que a do assinante');
  assert.deepEqual(read(price(200, null, forever), price(0, 'CFQ7TTC0P85B')).offers, [], 'jogo incluído não é desconto');
  assert.deepEqual(read(price(200, null, forever), price(20, 'CFQ7TTC10QFD')).offers, [], 'uma assinatura desconhecida não aparece');
  assert.equal(read(price(150, null, forever, { AffirmationId: 'X' })), null, 'um preço que pede uma assinatura não é o preço para todos');
});

test('a ficha usa a arte com o nome do jogo e só capturas largas', () => {
  const picture = (ImagePurpose, name, Width = 1920) => ({ ImagePurpose, Uri: `//store-images.s-microsoft.com/image/apps.1.${name}`, Width, Height: 1080 });
  const sheet = readSheet({ ProductId: 'A', LocalizedProperties: [{ Images: [picture('Screenshot', 'a'), picture('TitledHeroArt', 'capa'),
    picture('Screenshot', 'em-pe', 720), picture('Screenshot', 'a'), { ...picture('Screenshot', 'x'), Uri: '//exemplo.test/x' }] }] });
  assert.deepEqual(sheet, { id: 'A', cover: 'https://store-images.s-microsoft.com/image/apps.1.capa', screenshots: ['https://store-images.s-microsoft.com/image/apps.1.a'] });
});

test('o que não traz o jogo é reconhecido pelo nome', () => {
  const category = (title, productKind = 'Game') => readDeal(product({ title, productKind }), now).category;
  for (const title of ['Jogo: Deluxe Upgrade', 'Atualização para a Edição Premium', 'Pacote de Atualização Deluxe', 'Passe com Atualizacao']) assert.equal(category(title), 'upgrade', title);
  assert.equal(category('Mapas novos', 'Durable'), 'dlc');
  assert.equal(category('Pacote de Expansões do Jogo'), 'dlc');
  assert.equal(category('Pacote do Jogo + DLC'), 'bundle', 'este traz o jogo');
  assert.equal(category('Upgraded Heroes'), 'game');
  // O extra que a loja cadastra como jogo, sem nada no nome que o entregue.
  assert.equal(readDeal(product({ productId: '9PL14MJJ8N0P', title: "Grounded 2: Founder's Pack" }), now).category, 'dlc');
});

test('o pacote só de conteúdos extras é marcado, e uma leitura que falha não acusa ninguém', async () => {
  const bundle = (id, ...items) => ({ ProductId: id, ProductKind: 'Game', DisplaySkuAvailabilities: [
    { Sku: { SkuType: 'full', Properties: { BundledSkus: items.map(BigId => ({ BigId })) } } }, { Sku: { SkuType: 'trial', Properties: { BundledSkus: [{ BigId: 'TESTE' }] } } },
  ] });
  const store = { SIMPLES: { ProductId: 'SIMPLES', ProductKind: 'Game' }, EXTRAS: bundle('EXTRAS', 'MAPA', 'ROUPA'), COMPLETO: bundle('COMPLETO', 'SIMPLES', 'MAPA'),
    CORTADO: bundle('CORTADO', 'MAPA', 'SUMIU'), MAPA: { ProductId: 'MAPA', ProductKind: 'Durable' }, ROUPA: { ProductId: 'ROUPA', ProductKind: 'Consumable' } };
  const asked = [];
  const read = async (ids, reader) => {
    asked.push(...ids);
    return new Map(ids.filter(id => store[id]).map(id => [id, reader(store[id])]));
  };
  const sheets = await xbox.readSheets(['SIMPLES', 'EXTRAS', 'COMPLETO', 'CORTADO'], read);
  assert.deepEqual([...sheets].filter(([, sheet]) => sheet.onlyExtras).map(([id]) => id), ['EXTRAS']);
  assert.deepEqual(Object.keys(sheets.get('SIMPLES')), ['id', 'cover', 'screenshots']);
  assert.ok(!asked.includes('TESTE'), 'a versão de teste não conta');

  // A segunda leitura, a dos itens, para no meio.
  const failing = async (ids, reader, { onFailure } = {}) => {
    onFailure?.();
    return read(onFailure ? ids.filter(id => id === 'SIMPLES') : ids, reader);
  };
  const partial = await xbox.readSheets(['SIMPLES', 'EXTRAS', 'COMPLETO'], failing);
  assert.deepEqual([...partial.keys()], ['SIMPLES'], 'o pacote sem resposta fica para a próxima coleta');
});

test('o jogo da Microsoft tem ficha mesmo sem promoção', () => {
  const game = (publisher, category = 'game') => ownGame({ publisher, category });
  for (const name of ['Xbox Game Studios', 'Xbox Game Studio', 'XBOX GAMES STUDIOS', 'Microsoft Studios', 'Mojang']) assert.equal(game(name), true, name);
  for (const name of ['2K', 'Microsoftware', 'Editora do Xbox', undefined]) assert.equal(game(name), false, String(name));
  assert.equal(game('Xbox Game Studios', 'dlc'), false);
});

test('um jogo escolhido pelo código entra com o preço e a data da loja', async t => {
  const id = '9NB8Z7TGS7LB';
  const data = listed => ({ Products: [{ ProductId: id, MarketProperties: [{ OriginalReleaseDate: '2026-11-19T05:00:00Z' }],
    DisplaySkuAvailabilities: [{ Sku: { SkuType: 'full' }, Availabilities: [{ Actions: listed ? ['Purchase'] : ['Details'],
      OrderManagementData: { Price: { ListPrice: 449.9, MSRP: 449.9, CurrencyCode: 'BRL' } },
      Conditions: { StartDate: '2026-01-01T00:00:00Z', EndDate: '9998-12-30T00:00:00Z', ClientConditions: { AllowedPlatforms: [{ PlatformName: 'Windows.Xbox' }] } } }] }] }] });
  const page = `<script>window.__PRELOADED_STATE__ = ${JSON.stringify({ core2: { products: { productSummaries: { [id]: product({ title: 'Grand Theft Auto VI', releaseDate: '0001-01-01T00:00:00Z' }) } } } })};</script>`;
  let listed = true;
  t.mock.method(globalThis, 'fetch', async url => new Response(String(url).includes('displaycatalog') ? JSON.stringify(data(listed)) : page));
  const [{ title, price, regularPrice, endsAt, released, category }, ...others] = await xbox.readGames([id]);
  assert.deepEqual([title, price, regularPrice, endsAt, released, category, others.length], ['Grand Theft Auto VI', 449.9, 449.9, undefined, '2026-11-19', 'game', 0]);
  listed = false;
  assert.deepEqual(await xbox.readGames([id]), [], 'o que não está à venda fica de fora');
});

test('a leitura do catálogo traz as assinaturas também de quem está a preço cheio', async t => {
  const [listed, plain] = ['9NB8Z7TGS7LB', 'BZQTQH0MZ90H'];
  const products = [product({ productId: listed, title: 'Psychonauts 2', includedWithPassesProductIds: ['CFQ7TTC0KGQ8'] }), product({ productId: plain, title: 'Fable' })];
  const encodedCT = Buffer.from(JSON.stringify({ HasMore: false, TotalCount: products.length })).toString('base64');
  const page = id => ({ ProductId: id, DisplaySkuAvailabilities: [{ Sku: { SkuType: 'full' }, Availabilities: [{ Actions: ['Purchase'],
    OrderManagementData: { Price: { ListPrice: 299, MSRP: 299, CurrencyCode: 'BRL' } },
    Conditions: { StartDate: '2026-01-01T00:00:00Z', EndDate: '9998-12-30T00:00:00Z', ClientConditions: { AllowedPlatforms: [{ PlatformName: 'Windows.Xbox' }] } } }] }] });
  t.mock.method(globalThis, 'fetch', async (url, { body } = {}) => new Response(JSON.stringify(String(url).includes('displaycatalog')
    ? { Products: [listed, plain].filter(id => String(url).includes(id)).map(page) }
    : { productSummaries: products, channels: { [JSON.parse(body).ChannelKeyToBeUsedInResponse]: { encodedCT } } })));
  const { deals, plans } = await xbox.findMemberDeals();
  assert.deepEqual(deals, [], 'nenhum dos dois está em promoção');
  assert.deepEqual([...plans], [[listed, plansOf(['CFQ7TTC0KGQ8'])]]);
});
