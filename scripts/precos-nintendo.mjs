import { setTimeout } from 'node:timers/promises';

const endpoint = 'https://api.ec.nintendo.com/v1/price';
const batchSize = 50;

function amount(price) {
  if (price?.currency !== 'BRL' || typeof price.raw_value !== 'string' ||
    !/^\d+(\.\d{1,2})?$/.test(price.raw_value)) return null;
  const value = Number(price.raw_value);
  return Number.isSafeInteger(Math.round(value * 100)) ? value : null;
}

export function batchPrices(payload, ids, checkedAt) {
  if (payload?.country !== 'BR' || payload.personalized !== false || !Array.isArray(payload.prices)) {
    throw new Error('Resposta inesperada da Nintendo eShop Brasil.');
  }
  const allowed = new Set(ids);
  const seen = new Set();
  const prices = new Map();
  for (const product of payload.prices) {
    const id = String(product?.title_id);
    if (!allowed.has(id) || seen.has(id)) throw new Error('ID inesperado ou duplicado na consulta de preços.');
    seen.add(id);

    if (product.sales_status !== 'onsale') continue;
    const regularPrice = amount(product.regular_price);
    if (!regularPrice) continue;
    const discount = product.discount_price;
    if (!discount) {
      prices.set(id, { price: regularPrice, regularPrice, checkedAt });
      continue;
    }
    const price = amount(discount);
    const starts = Date.parse(discount.start_datetime);
    const ends = Date.parse(discount.end_datetime);
    if (price === null || price >= regularPrice || !Number.isFinite(starts) ||
      !Number.isFinite(ends) || starts > checkedAt || ends <= checkedAt) continue;
    prices.set(id, { price, regularPrice, checkedAt, startsAt: discount.start_datetime, endsAt: discount.end_datetime });
  }
  return prices;
}

export async function collectTrackedPrices(products) {
  const ids = [...new Set(products.map(product => product.id))];
  const found = new Map();
  for (let offset = 0; offset < ids.length; offset += batchSize) {
    const batch = ids.slice(offset, offset + batchSize);
    const url = new URL(endpoint);
    url.search = new URLSearchParams({ country: 'BR', lang: 'pt', ids: batch.join(',') });
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(15000), redirect: 'error', cache: 'no-store',
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const checkedAt = Date.now();
      for (const [id, price] of batchPrices(await response.json(), batch, checkedAt)) found.set(id, price);
    } catch (error) {
      console.warn(`Consulta de preços interrompida após ${offset} de ${ids.length} IDs (${error.message}).`);
      break;
    }
    if (offset + batchSize < ids.length) await setTimeout(300);
  }
  return products.flatMap(product => {
    const price = found.get(product.id);
    return price ? [{ ...product, ...price }] : [];
  });
}
