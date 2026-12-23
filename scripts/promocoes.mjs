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

export async function publishedOffers({ includeGallery = false } = {}) {
  const html = await (await source(salePage)).text();
  const bundle = html.match(/<script\b[^>]*src="(\/us\/_next\/static\/chunks\/pages\/_app-[a-f0-9]+\.js)"/i)?.[1];
  if (!bundle) throw new Error('O arquivo da busca da Nintendo não foi encontrado.');
  const client = await (await source(new URL(bundle, salePage))).text();
  const config = client.match(/appId:"([A-Z0-9]{10})",appKey:"([a-f0-9]{32})"/i);
  if (!config) throw new Error('A configuração pública da busca da Nintendo mudou.');
  const [, appId, key] = config;
  const url = `https://${appId}-dsn.algolia.net/1/indexes/store_game_pt_br/query`;

  async function search(page, filters) {
    const response = await source(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-algolia-application-id': appId, 'x-algolia-api-key': key },
      body: JSON.stringify({
        query: '', page, hitsPerPage: pageSize, distinct: false, analytics: false,
        facetFilters: ['priceRangeFilter:Ofertas'], filters,
        attributesToRetrieve: ['objectID', 'nsuid', 'title', 'url', 'urlKey', 'platform', 'price',
          'productImage', 'softwarePublisher', 'gameGenreLabels', 'eshopDetails', 'requiresLogin',
          'requiresSubscription', 'requiresCoupon', 'topLevelFilters', 'releaseDate', 'contentRating', 'playModes', 'nsoFeatures',
          ...(includeGallery ? ['productGallery'] : [])],
        attributesToHighlight: [],
      }),
    });
    const batch = await response.json();
    if (!Array.isArray(batch.hits) || !Number.isSafeInteger(batch.nbHits)
        || !Number.isSafeInteger(batch.nbPages) || batch.exhaustiveNbHits !== true) {
      throw new Error('O índice da Nintendo retornou uma contagem incompleta.');
    }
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
  return { html, records };
}

export function activeIndexedOffers(records, now = Date.now()) {
  const offers = new Map();
  for (const item of records) {
    const { nsuid, title, urlKey: slug, eshopDetails, productImage } = item;
    if (typeof slug !== 'string' || typeof title !== 'string' || !title.trim()) continue;
    const platform = slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch';
    const { currency, discountPrice: price, regularPrice, discountPriceStart: startsAt,
      discountPriceEnd: endsAt, isPurchasable } = eshopDetails || {};
    if (!/^7\d{13}$/.test(nsuid) || !/^[a-z0-9-]+-switch(-2)?$/.test(slug)
        || item.platform !== `Nintendo ${platform}` || item.requiresLogin || item.requiresSubscription
        || item.requiresCoupon || currency !== 'BRL' || isPurchasable !== true || !Number.isFinite(price)
        || !Number.isFinite(regularPrice) || price < 0 || price >= regularPrice
        || Date.parse(startsAt) > now || !(Date.parse(endsAt) > now)
        || adultProduct({ title, slug, publisher: item.softwarePublisher })) continue;
    const cover = typeof productImage === 'string' && /^store\/software\/switch2?\/[a-zA-Z0-9_./-]+$/.test(productImage)
      && !productImage.includes('..') ? `https://assets.nintendo.com/image/upload/c_limit,w_768,q_auto,f_auto/${productImage}` : null;
    const details = {};
    if (typeof item.releaseDate === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(item.releaseDate)
      && Number.isFinite(Date.parse(item.releaseDate))) details.released = item.releaseDate.slice(0, 10);
    if (item.contentRating?.system === 'CLASSIND' && typeof item.contentRating.label === 'string') details.ageRating = item.contentRating.label;
    for (const [field, labels] of [['modes', item.playModes], ['onlineFeatures', item.nsoFeatures]]) {
      if (Array.isArray(labels) && labels.length && labels.every(label => typeof label === 'string')) details[field] = labels;
    }
    offers.set(slug, { id: String(nsuid), title: title.replace(/[™®]/g, ''), platform, price, regularPrice,
      startsAt, endsAt, url: `${store}${slug}/`, cover, publisher: item.softwarePublisher || null,
      genres: item.gameGenreLabels || [], category: offerCategory(nsuid, item.topLevelFilters, eshopDetails.productType),
      ...(Object.keys(details).length ? { details } : {}) });
  }
  return offers;
}

export function offerCategory(nsuid, labels = [], productType) {
  if (labels?.includes('Pacote de melhoria')) return 'upgrade';
  if (productType === 'ADD_ON_CONTENT' || String(nsuid).startsWith('7005')) return 'dlc';
  if (productType === 'BUNDLE' || String(nsuid).startsWith('7007')) return 'bundle';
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
        || !item.name || !/^store\/software\/switch2?\/[a-zA-Z0-9_./-]+$/.test(image) || image.includes('..')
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
