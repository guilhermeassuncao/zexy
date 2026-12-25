import { readFile, rename, writeFile } from 'node:fs/promises';
import { store } from './eshop.mjs';

const file = new URL('../src/data/historico.json', import.meta.url);
const keyPattern = /^[a-z0-9-]+-switch(?:-2)?$/;
const brasilDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });

export function observations(prices, checkedAt) {
  const latest = prices.at(-1);
  if (checkedAt > latest[0] && brasilDate.format(checkedAt) !== brasilDate.format(latest[0])) {
    // A confirmed reread of the same price can mark the last day we actually checked.
    return [...prices, [checkedAt, latest[1], latest[2]]];
  }
  return prices;
}

export function priceTimeline(prices, checkedAt, archive = []) {
  const firstDate = brasilDate.format(prices[0][0]);
  const older = archive
    .filter(record => !record.correctionUrl && /^\d{4}-\d{2}-\d{2}$/.test(record.date) && record.date < firstDate)
    .map(reference => ({
      time: Date.parse(reference.date + 'T12:00:00Z'),
      price: reference.price,
      regular: reference.regular,
      reference,
    }))
    .filter(point => Number.isFinite(point.time) && Number.isSafeInteger(point.price) && point.price >= 0)
    .sort((a, b) => a.time - b.time);
  return [...older, ...observations(prices, checkedAt).map(([time, price, regular]) => ({
    time, price, regular, reference: undefined,
  }))];
}

/**
 * @param {import('../src/lib/editorial').PriceObservation[]} timeline Registros em ordem cronológica.
 * @param {number} price Preço da oferta em centavos.
 * @param {number} offerStart Início da promoção informado pela eShop.
 */
export function compareOfferPrice(timeline, price, offerStart) {
  if (!Number.isFinite(offerStart)) return null;

  const startDay = brasilDate.format(offerStart);
  let previousLow;
  let lastPriorPrice = price;
  let lowerRecorded;
  let hadSale = false;
  for (const point of timeline) {
    if (point.price < price && (!lowerRecorded || point.price <= lowerRecorded.price)) lowerRecorded = point;
    // A fonte antiga confirma o dia, mas não a ordem de preços dentro daquele dia.
    if (point.time >= offerStart || (point.reference && point.reference.date >= startDay)) continue;
    if (!previousLow || point.price <= previousLow.price) previousLow = point;
    hadSale ||= Boolean(point.reference) || point.price < point.regular;
    lastPriorPrice = point.price;
  }

  if (lowerRecorded) return { kind: 'was-lower', point: lowerRecorded };
  if (!previousLow) return null;
  // Quem só foi visto a preço cheio não tem promoção anterior com que comparar.
  if (price < previousLow.price) return hadSale ? { kind: 'new-low', point: previousLow } : null;
  if (lastPriorPrice > price) return { kind: 'back-to-low', point: previousLow };
  return null;
}

export function productSlug(product) {
  const slug = product.slug ?? product.url?.slice(store.length, -1);
  if (!keyPattern.test(slug) || (product.url && product.url !== `${store}${slug}/`)) return null;
  return slug;
}

// We store confirmed changes in cents. An unchanged price moves the verification date,
// and a missing product never creates a price or a sale end on its own.
export function recordPrices(history, catalogue, suggestions) {
  for (const product of [...catalogue.games, ...suggestions]) {
    const slug = productSlug(product);
    const checkedAt = product.checkedAt ?? catalogue.checkedAt;
    if (!slug || !/^7\d{13}$/.test(product.id) || !product.title
      || !Number.isSafeInteger(checkedAt) || checkedAt <= 0
      || !Number.isFinite(product.price) || product.price < 0
      || !Number.isFinite(product.regularPrice) || product.regularPrice <= 0
      || product.price > product.regularPrice) {
      throw new Error(`Registro de preço inválido: ${product.id || slug || 'produto sem ID'}`);
    }
    const price = Math.round(product.price * 100);
    const regular = Math.round(product.regularPrice * 100);
    const previous = history[slug];
    if (previous && previous.id !== product.id) {
      throw new Error(`O endereço ${slug} passou a apontar para outra edição.`);
    }
    if (previous && checkedAt <= previous.checkedAt) continue;

    const prices = previous?.prices ?? [];
    const last = prices.at(-1);
    if (!last || last[1] !== price || last[2] !== regular) prices.push([checkedAt, price, regular]);
    const details = product.details ? { ...previous?.details, ...product.details } : previous?.details;
    history[slug] = {
      id: product.id,
      title: product.title,
      cover: product.cover || previous?.cover || null,
      category: product.category || previous?.category || 'game',
      publisher: product.publisher || previous?.publisher || null,
      genres: product.genres?.length ? product.genres : previous?.genres ?? [],
      checkedAt,
      prices,
      ...(details ? { details } : {}),
      ...(previous?.chosen && { chosen: true }),
    };
  }
  return history;
}

export async function savePriceHistory(catalogue, suggestions) {
  const history = await readPriceHistory();
  recordPrices(history, catalogue, suggestions);
  await writePriceHistory(history);
  return Object.keys(history).length;
}

export async function writePriceHistory(history) {
  const temp = new URL(`../src/data/historico.${process.pid}.tmp`, import.meta.url);
  // Keep each product on its own line so updates can be reviewed in git.
  const rows = Object.entries(history).map(([slug, product]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(product)}`);
  await writeFile(temp, `{\n${rows.join(',\n')}\n}\n`);
  await rename(temp, file);
}

export async function readPriceHistory() {
  return readFile(file, 'utf8').then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT') return {};
    throw error;
  });
}
