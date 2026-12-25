import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productsIn, readDetails, readPrice, priceApi, store } from '../scripts/eshop.mjs';
import { activeIndexedOffers, offerCategory } from '../scripts/promocoes.mjs';

const slug = 'super-mario-odyssey-switch';
function page(prices) {
  const product = (id, values) => ({
    __typename: 'Product', nsuid: id, urlKey: slug, name: 'Super Mario Odyssey™',
    productImage: { publicId: 'store/software/switch/' + id + '/cover' },
    'prices({"personalized":false})': { currency: 'BRL', regularPrice: 329.9, ...values }
  });
  const pageProps = {
    analytics: { product: { nsuid: 'selected' } },
    initialApolloState: {
      other: product('related', { discounted: true, finalPrice: 12 }),
      current: product('selected', prices)
    }
  };
  return '<script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps } }) + '</script>';
}

test('índice limita a busca à eShop brasileira e separa as edições', () => {
  const urls = [store+slug+'/',store+slug+'/',store+'tunic-switch/',store+'tunic-switch-2/',
    store+'hardware/', 'https://example.com/falso-switch/'];
  assert.deepEqual(productsIn(urls.map(url => '<loc>'+url+'</loc>').join('')), [slug,'tunic-switch','tunic-switch-2']);
});

test('considera somente a edição selecionada e ignora outros jogos em promoção', () => {
  const full = page({discounted:false, finalPrice:329.9});
  const deal = page({discounted:true, finalPrice:164.95});
  const result = readPrice(full, slug);
  assert.equal(result.price, 329.9);
  assert.equal(result.cover, 'https://assets.nintendo.com/image/upload/c_limit,w_320/q_auto/f_auto/store/software/switch/selected/cover');
  assert.equal(readPrice(deal, slug).price, 164.95);
  assert.throws(() => readPrice(full, 'outra-edicao-switch'));
});

test('a ficha usa a classificação brasileira e os dados da edição selecionada', () => {
  const details = {
    locale: 'pt_BR', releaseDate: '2017-10-27T00:00:00.000Z', softwarePublisher: 'Nintendo',
    contentRating: { __ref: 'rating' }, supportedLanguages: ['Brazilian Portuguese'],
    productGallery: ['71002/cena', '71002/cena', '71003/outra', '71002/../fora'].map(id => ({
      publicId: 'store/software/switch/' + id, type: 'upload', resourceType: 'image',
    })),
    numberOfPlayers: { system: { label: '1–2 jogadores' } },
    playModes: [{ label: 'Modo TV' }, { label: 'Modo portátil' }],
    tags: { genres: [{ __ref: 'action' }] },
  };
  const html = (locale = 'pt_BR', extra = {}) => '<script id="__NEXT_DATA__">' + JSON.stringify({ props: { pageProps: {
    analytics: { product: { nsuid: '71002' } },
    initialApolloState: {
      related: { __typename: 'Product', nsuid: 'other', urlKey: slug, softwarePublisher: 'Outra edição' },
      selected: { __typename: 'Product', nsuid: '71002', urlKey: slug, ...details, locale, ...extra },
      base: { __typename: 'Product', nsuid: '71001', urlKey: 'zelda-switch', name: 'Zelda™: Reino' },
      rating: { system: 'CLASSIND', label: 'Livre' },
      action: { name: 'Ação' },
    },
  } } }) + '</script>';
  const result = readDetails(html(), slug);
  assert.deepEqual(result.screenshots, ['store/software/switch/71002/cena']);
  assert.equal(result.publisher, 'Nintendo');
  assert.equal(result.released, '2017-10-27');
  assert.equal(result.ageRating, 'Livre');
  assert.equal(result.players.system, '1–2 jogadores');
  assert.deepEqual(result.genres, ['Ação']);
  assert.deepEqual(result.modes, ['Modo TV', 'Modo portátil']);
  assert.throws(() => readDetails(html('en_US'), slug), /brasileira/);
  assert.equal('base' in result, false, 'um jogo não depende de outro');
  const extra = readDetails(html('pt_BR', { baseSoftware: [{ __ref: 'base' }, { __ref: 'sumiu' }, { urlKey: '../fora', name: 'Fora' }] }), slug);
  assert.deepEqual(extra.base, [{ slug: 'zelda-switch', title: 'Zelda: Reino' }]);
});

test('o pacote que só tem conteúdos extras conta como DLC', () => {
  assert.equal(offerCategory('70070000030558', [], 'BUNDLE', true), 'dlc');
  assert.equal(offerCategory('70070000030558', [], 'BUNDLE', false), 'bundle', 'uma coletânea traz os jogos');
  assert.equal(offerCategory('70070000027957', ['Pacote de melhoria'], 'BUNDLE', true), 'upgrade');
  assert.equal(offerCategory('70050000034820'), 'dlc');
  assert.equal(offerCategory('70010000033131', [], 'TITLE', false), 'game');
  assert.equal(offerCategory('70010000026262', [], 'TITLE', false), 'bundle', 'o pacote com Pokémon Sword e Shield');
});

test('a prévia em arquivo pode ler o preço e a capa pela API local', async () => {
  const api = priceApi(async () => readPrice(page({discounted:false,finalPrice:329.9}),slug));
  const request = { url:'/api/preco?jogo='+slug, method:'GET', headers:{origin:'null'}, socket:{localAddress:'127.0.0.1'} };
  let headers, data;
  await api(request, {
    writeHead(status, values) { headers = values; assert.equal(status,200); },
    end(body) { data = JSON.parse(body); }
  });
  assert.equal(headers['access-control-allow-origin'], 'null');
  assert.equal(data.price,329.9);
  assert.match(data.cover, /selected\/cover$/);
});

test('dados ausentes ou inconsistentes não equivalem a um desconto', () => {
  assert.throws(() => readPrice('sem preço',slug));
  assert.throws(() => readPrice(page({currency:'USD',discounted:true,finalPrice:12}),slug));
  assert.throws(() => readPrice(page({discounted:true,finalPrice:null}),slug));
  assert.throws(() => readPrice(page({discounted:false,finalPrice:12}),slug));
});

test('filtro de ofertas aceita descontos ativos em reais e preserva as edições', () => {
  const now = Date.parse('2026-12-21T18:00:00Z');
  const offer = {
    nsuid: '70010000000001', urlKey: 'tunic-switch', platform: 'Nintendo Switch', title: 'Tunic',
    releaseDate: '2022-09-27T00:00:00.000Z', contentRating: { system: 'CLASSIND', label: '10 anos' },
    playModes: ['Modo portátil'], nsoFeatures: ['Dados salvos na nuvem'],
    eshopDetails: {
      currency: 'BRL', isPurchasable: true, discountPrice: 72.99, regularPrice: 145.99,
      discountPriceStart: '2026-12-21T17:00:00Z', discountPriceEnd: '2027-01-04T07:59:59Z',
    },
  };
  const switch2 = { ...offer, nsuid: '70010000000002', urlKey: 'tunic-switch-2', platform: 'Nintendo Switch 2' };
  const expired = { ...offer, urlKey: 'expirado-switch', eshopDetails: { ...offer.eshopDetails, discountPriceEnd: '2026-12-20T00:00:00Z' } };
  const foreign = { ...offer, urlKey: 'dolar-switch', eshopDetails: { ...offer.eshopDetails, currency: 'USD' } };
  const closed = { ...offer, urlKey: 'indisponivel-switch', eshopDetails: { ...offer.eshopDetails, isPurchasable: false } };
  const games = activeIndexedOffers([offer, switch2, expired, foreign, closed], now);
  assert.deepEqual([...games.keys()], ['tunic-switch', 'tunic-switch-2']);
  assert.equal(games.get('tunic-switch').url, `${store}tunic-switch/`);
  assert.equal(games.get('tunic-switch-2').price, 72.99);
  assert.deepEqual(games.get('tunic-switch').details, {
    released: '2022-09-27', ageRating: '10 anos', modes: ['Modo portátil'], onlineFeatures: ['Dados salvos na nuvem'],
  });
});

test('consulta uma vez por jogo e recusa produtos fora do índice', async () => {
  let calls = 0;
  const api = priceApi(async () => {
    calls++;
    return {price:100, checkedAt:Date.now()};
  });
  const check = async product => {
    let status;
    await api({url:'/api/preco?jogo='+product,method:'GET'}, {
      writeHead(code) {status = code}, end() {}
    });
    return status;
  };
  assert.deepEqual(await Promise.all([check(slug), check(slug)]), [200,200]);
  assert.equal(await check(slug),200);
  assert.equal(await check('invalido'),400);
  assert.equal(calls,1);
});
