import { adultProduct } from './adulto.mjs';
import { store } from './eshop.mjs';

const salePage = new URL('/pt-br/store/sales-and-deals/', store);
const pageSize = 250;
const ranges = [
  { field: 'eshopDetails.discountPrice', midpoint: 5000, scale: 100 },
  { field: 'eshopDetails.regularPrice', midpoint: 5000, scale: 100 },
  { field: 'eshopDetails.discountPriceEndTimestamp', midpoint: 2000000000, scale: 1 },
];

async function source(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000), redirect: 'error' });
  if (!response.ok) throw new Error(`A fonte da Nintendo retornou HTTP ${response.status}.`);
  return response;
}

/**
 * A busca pública da loja. A chave vem do próprio site da Nintendo, que a entrega a todo visitante.
 * @returns {Promise<{ html: string, query: (body: object) => Promise<any> }>}
 */
async function storeIndex() {
  const html = await (await source(salePage)).text();
  const bundle = html.match(/<script\b[^>]*src="(\/us\/_next\/static\/chunks\/pages\/_app-[a-f0-9]+\.js)"/i)?.[1];
  if (!bundle) throw new Error('O arquivo da busca da Nintendo não foi encontrado.');
  const client = await (await source(new URL(bundle, salePage))).text();
  const config = client.match(/appId:"([A-Z0-9]{10})",appKey:"([a-f0-9]{32})"/i);
  if (!config) throw new Error('A configuração pública da busca da Nintendo mudou.');
  const [, appId, key] = config;
  const url = `https://${appId}-dsn.algolia.net/1/indexes/store_game_pt_br/query`;

  async function query(body) {
    const response = await source(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-algolia-application-id': appId, 'x-algolia-api-key': key },
      body: JSON.stringify({ query: '', distinct: false, analytics: false, attributesToHighlight: [], ...body }),
    });
    const batch = await response.json();
    if (!Array.isArray(batch.hits) || !Number.isSafeInteger(batch.nbHits) || !Number.isSafeInteger(batch.nbPages)) {
      throw new Error('O índice da Nintendo retornou uma contagem incompleta.');
    }
    return batch;
  }
  return { html, query };
}

/** Os jogos destas editoras só existem no Switch e quase não entram em promoção. Eles têm ficha mesmo a preço cheio. */
const ownPublishers = ['Nintendo', 'The Pokémon Company', 'GAME FREAK'];

export async function publishedOffers({ includeGallery = false } = {}) {
  const { html, query } = await storeIndex();

  const attributesToRetrieve = ['objectID', 'nsuid', 'title', 'url', 'urlKey', 'platform', 'price',
    'productImage', 'softwarePublisher', 'gameGenreLabels', 'eshopDetails', 'requiresLogin',
    'requiresSubscription', 'requiresCoupon', 'topLevelFilters', 'isOnlyDlc', 'releaseDate', 'contentRating', 'playModes', 'nsoFeatures',
    ...(includeGallery ? ['productGallery'] : [])];

  async function search(page, filters) {
    const batch = await query({ page, hitsPerPage: pageSize, facetFilters: ['priceRangeFilter:Ofertas'], filters, attributesToRetrieve });
    if (batch.exhaustiveNbHits !== true) throw new Error('O índice da Nintendo retornou uma contagem incompleta.');
    return batch;
  }

  async function collect(first, filters, rangeIndex = 0, lower = 0, upper = Infinity, parent) {
    if (first.nbHits > first.nbPages * pageSize) {
      const { field, midpoint, scale } = ranges[rangeIndex];
      const middle = upper === Infinity ? Math.max(lower * 2, midpoint) : Math.floor((lower + upper) / 2);
      if (middle <= lower) {
        if (rangeIndex + 1 === ranges.length) throw new Error('Uma faixa excedeu o limite do índice da Nintendo.');
        return collect(first, filters, rangeIndex + 1, 0, Infinity, filters);
      }
      const clause = (min, max) => [parent, `${field} >= ${min / scale}`,
        max === Infinity ? '' : `${field} < ${max / scale}`].filter(Boolean).join(' AND ');
      const low = clause(lower, middle);
      const high = clause(middle, upper);
      const before = await collect(await search(0, low), low, rangeIndex, lower, middle, parent);
      const after = await collect(await search(0, high), high, rangeIndex, middle, upper, parent);
      if (before.length + after.length !== first.nbHits) throw new Error('O total de ofertas mudou durante a coleta.');
      return [...before, ...after];
    }
    const hits = [...first.hits];
    for (let page = 1; page < first.nbPages; page++) {
      const next = await search(page, filters);
      if (next.nbHits !== first.nbHits) throw new Error('O total de ofertas mudou durante a coleta.');
      hits.push(...next.hits);
    }
    if (hits.length !== first.nbHits) throw new Error('A busca da Nintendo não devolveu todas as páginas.');
    return hits;
  }

  const first = await search(0);
  const records = await collect(first);
  if (new Set(records.map(hit => hit.objectID)).size !== first.nbHits) {
    throw new Error('O índice devolveu produtos repetidos ou mudou durante a paginação.');
  }
  // Sem esta parte, só os jogos novos da Nintendo esperam a próxima leitura. As ofertas não dependem dela.
  const own = await query({ hitsPerPage: leafSize, filters: ownPublishers.map(name => `softwarePublisher:"${name}"`).join(' OR '), attributesToRetrieve })
    .then(({ hits }) => hits, error => {
      console.warn(`Os jogos da própria Nintendo não foram lidos (${error.message}).`);
      return [];
    });
  return { html, records, own };
}

// A busca entrega no máximo mil produtos por consulta.
const leafSize = 1000;
const coverPath = /^store\/software\/switch2?\/[a-zA-Z0-9_./-]+$/;
// Depois da faixa de preço, do console e do conteúdo extra, estas repartem o que ainda passar do limite.
const otherFacets = ['availability', 'contentRatingCode', 'dlcType', 'playerCount', 'gameGenreLabels'];

/**
 * O catálogo inteiro da loja, e não só as ofertas. A busca só conta com exatidão os grupos pequenos, e a
 * contagem dos grandes vem aproximada. Por isso o catálogo é repartido até cada parte caber em uma consulta
 * com a contagem exata: primeiro pelas características, que alcançam também o produto sem preço, e depois
 * pelo preço. A parte que nada reparte interrompe a leitura, para ela nunca sair pela metade.
 * @param {(body: object) => Promise<any>} query
 * @param {string[]} attributesToRetrieve
 */
export async function readCatalog(query, attributesToRetrieve) {
  const found = new Map();
  const all = (...clauses) => clauses.filter(Boolean).join(' AND ');
  const complete = batch => batch.exhaustiveNbHits === true && batch.hits.length === batch.nbHits;
  const keep = batch => { for (const hit of batch.hits) found.set(hit.objectID, hit); };
  const part = (filters, facet) => query({ hitsPerPage: leafSize, filters, attributesToRetrieve, facets: facet ? [facet] : [] });
  const exceeded = () => new Error('Uma parte do catálogo excedeu o limite do índice da Nintendo.');
  // Cada valor vira uma parte, e o que não tem valor nenhum vira a última. Juntas, elas cobrem o grupo inteiro.
  const parts = (parent, batch, facet) => {
    const values = Object.keys(batch.facets?.[facet] ?? {}).map(value => `${facet}:${JSON.stringify(value)}`);
    return [...values.map(value => all(parent, value)), all(parent, ...values.map(value => `NOT ${value}`))];
  };

  async function byFacets(parent, facets, priced) {
    const [facet, ...rest] = facets;
    const batch = await part(parent, facet);
    if (complete(batch)) return keep(batch);
    if (facet) {
      for (const filters of parts(parent, batch, facet)) await byFacets(filters, rest, priced);
    } else if (priced) {
      throw exceeded();
    } else {
      await byPrice(parent, 0, Infinity);
      await withoutPrice(parent, otherFacets);
    }
  }

  // O preço é em centavos. Quando um único preço ainda passa do limite, sobram as outras características.
  async function byPrice(parent, lower, upper) {
    const middle = upper === Infinity ? Math.max(lower * 2, 5000) : Math.floor((lower + upper) / 2);
    for (const [min, max] of [[lower, middle], [middle, upper]]) {
      const filters = all(parent, `price.regPrice >= ${min / 100}`, max === Infinity ? '' : `price.regPrice < ${max / 100}`);
      const batch = await part(filters);
      if (complete(batch)) keep(batch);
      else if (max - min > 1) await byPrice(parent, min, max);
      else await byFacets(filters, otherFacets, true);
    }
  }

  // O filtro de preço não alcança o produto sem preço. Depois dele, a parte só está lida quando todos os
  // produtos dela têm preço, com as duas contagens exatas. Senão ela se reparte de novo, até caber em uma consulta.
  async function withoutPrice(parent, facets) {
    const [facet, ...rest] = facets;
    const batch = await part(parent, facet);
    if (complete(batch)) return keep(batch);
    const priced = await query({ hitsPerPage: 0, filters: all(parent, 'price.regPrice >= 0') });
    if (batch.exhaustiveNbHits === true && priced.exhaustiveNbHits === true && batch.nbHits === priced.nbHits) return;
    if (!facet) throw exceeded();
    for (const filters of parts(parent, batch, facet)) await withoutPrice(filters, rest);
  }

  await byFacets('', ['priceRange', 'platform', 'hasDlc'], false);
  return [...found.values()];
}

export async function publishedCatalog() {
  const { query } = await storeIndex();
  return readCatalog(query, ['objectID', 'urlKey', 'title', 'productImage', 'softwarePublisher']);
}

/**
 * A capa de cada produto do catálogo, pelo endereço dele na loja. Fica só o fim do endereço da imagem,
 * que é o que muda de um jogo para outro.
 * @returns {Map<string, string>}
 */
export function catalogCovers(records) {
  const covers = new Map();
  for (const { urlKey: slug, title, productImage: image, softwarePublisher: publisher } of records) {
    if (typeof slug !== 'string' || !/^[a-z0-9-]+-switch(-2)?$/.test(slug)) continue;
    if (typeof image !== 'string' || !coverPath.test(image) || image.includes('..')) continue;
    if (adultProduct({ title, slug, publisher })) continue;
    covers.set(slug, image.slice('store/software/'.length));
  }
  return covers;
}

/** O que o índice diz do produto, menos o preço. Fica de fora o que não é do Switch ou pede assinatura ou cupom. */
function describe(item) {
  const { nsuid, title, urlKey: slug, eshopDetails, productImage } = item;
  if (typeof slug !== 'string' || typeof title !== 'string' || !title.trim()) return null;
  const platform = slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch';
  if (!/^7\d{13}$/.test(nsuid) || !/^[a-z0-9-]+-switch(-2)?$/.test(slug)
    || item.platform !== `Nintendo ${platform}` || item.requiresLogin || item.requiresSubscription
    || item.requiresCoupon || adultProduct({ title, slug, publisher: item.softwarePublisher })) return null;
  const cover = typeof productImage === 'string' && coverPath.test(productImage)
    && !productImage.includes('..') ? `https://assets.nintendo.com/image/upload/c_limit,w_768,q_auto,f_auto/${productImage}` : null;
  const details = {};
  if (typeof item.releaseDate === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(item.releaseDate)
    && Number.isFinite(Date.parse(item.releaseDate))) details.released = item.releaseDate.slice(0, 10);
  if (item.contentRating?.system === 'CLASSIND' && typeof item.contentRating.label === 'string') details.ageRating = item.contentRating.label;
  for (const [field, labels] of [['modes', item.playModes], ['onlineFeatures', item.nsoFeatures]]) {
    if (Array.isArray(labels) && labels.length && labels.every(label => typeof label === 'string')) details[field] = labels;
  }
  return { slug, id: String(nsuid), title: title.replace(/[™®]/g, ''), platform, url: `${store}${slug}/`, cover, publisher: item.softwarePublisher || null,
    genres: item.gameGenreLabels || [], category: offerCategory(nsuid, item.topLevelFilters, eshopDetails?.productType, item.isOnlyDlc),
    ...(Object.keys(details).length ? { details } : {}) };
}

export function activeIndexedOffers(records, now = Date.now()) {
  const offers = new Map();
  for (const item of records) {
    const { currency, discountPrice: price, regularPrice, discountPriceStart: startsAt,
      discountPriceEnd: endsAt, isPurchasable } = item.eshopDetails || {};
    if (currency !== 'BRL' || isPurchasable !== true || !Number.isFinite(price)
      || !Number.isFinite(regularPrice) || price < 0 || price >= regularPrice
      || Date.parse(startsAt) > now || !(Date.parse(endsAt) > now)) continue;
    const product = describe(item);
    if (!product) continue;
    const { slug, id, title, platform, ...rest } = product;
    offers.set(slug, { id, title, platform, price, regularPrice, startsAt, endsAt, ...rest });
  }
  return offers;
}

/** Os jogos que ainda não têm ficha, sem os conteúdos extras e os pacotes. O preço vem depois, da consulta de preços. */
export const gamesWithoutPage = (records, history) => records.map(describe).filter(product => product?.category === 'game' && !history[product.slug]);

/** `onlyExtras` é a marca da loja para o que vem sem o jogo. Um passe de temporada, por exemplo, ela chama de pacote. */
export function offerCategory(nsuid, labels = [], productType, onlyExtras = false) {
  if (labels?.includes('Pacote de melhoria')) return 'upgrade';
  if (onlyExtras || productType === 'ADD_ON_CONTENT' || String(nsuid).startsWith('7005')) return 'dlc';
  // O código do pacote com Pokémon Sword e Shield é de jogo comum.
  if (productType === 'BUNDLE' || String(nsuid).startsWith('7007') || String(nsuid) === '70010000026262') return 'bundle';
  return 'game';
}

export function dealsFrom(html, now = Date.now()) {
  const script = html.match(/<script\b[^>]*id="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/);
  if (!script) throw new Error('A página da Nintendo não contém a lista de promoções.');
  const deals = new Map();
  function visit(item) {
    if (!item || typeof item !== 'object') return;
    if (!item.nsuid || !item.urlKey || !item.prices) {
      Object.values(item).forEach(visit);
      return;
    }
    const { nsuid: id, urlKey: slug, prices, eshopDetails, productImage } = item;
    const { regularPrice, finalPrice: price, currency, discounted } = prices;
    const platform = slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch';
    const endsAt = eshopDetails?.discountPriceEnd;
    const image = productImage?.publicId;
    if (!/^7\d{13}$/.test(id) || !/^[a-z0-9-]+-switch(-2)?$/.test(slug)
        || item.locale !== 'pt_BR' || item.platform !== 'Nintendo ' + platform
        || item.requiresSubscription || item.requiresLogin || item.requiresCoupon
        || !item.name || !coverPath.test(image) || image.includes('..')
        || currency !== 'BRL' || discounted !== true || !Number.isFinite(price)
        || !Number.isFinite(regularPrice) || price < 0 || price >= regularPrice
        || !(Date.parse(endsAt) > now) || Date.parse(eshopDetails.discountPriceStart) > now) return;
    deals.set(slug, {
      id: String(id), title: item.name.replace(/[™®]/g, ''), platform, price, regularPrice,
      startsAt: eshopDetails.discountPriceStart ?? null, endsAt,
      url: store + slug + '/', cover: 'https://assets.nintendo.com/image/upload/c_limit,w_768/q_auto/f_auto/' + image,
      publisher: item.softwarePublisher || null, released: item.releaseDate?.slice(0,10) || null,
      genres: item.gameGenreLabels || [],
    });
  }
  visit(JSON.parse(script[1]).props.pageProps);
  return [...deals.values()];
}
