import { readFile, writeFile, rename } from 'node:fs/promises';
import { getPrice, store } from './eshop.mjs';
import { productSlug, readPriceHistory, savePriceHistory } from './historico.mjs';
import { collectTrackedPrices } from './precos-nintendo.mjs';
import { activeIndexedOffers, dealsFrom, offerCategory, publishedOffers } from './promocoes.mjs';

const folder = new URL('../src/data/', import.meta.url);
const highlights = JSON.parse(await readFile(new URL('destaques.json', folder), 'utf8'));
const { html, records } = await publishedOffers();
const indexed = activeIndexedOffers(records);
if (!indexed.size) throw new Error('Sem ofertas válidas. A versão anterior foi mantida.');
const remaining = new Map();
for (const game of dealsFrom(html)) {
  const slug = game.url.split('/').at(-2);
  if (indexed.has(slug)) remaining.set(slug, indexed.get(slug));
}
for (const [slug, game] of indexed) if (!remaining.has(slug)) remaining.set(slug, game);
const games = [], suggestions = [];
for (const { id, title, slug } of highlights) {
  const deal = remaining.get(slug);
  if (deal) {
    games.push({ ...deal, title });
    remaining.delete(slug);
    continue;
  }
  try {
    const current = await getPrice(slug);
    const { price, regularPrice, startsAt, endsAt, checkedAt, cover } = current;
    if (current.id !== id) throw new Error('ID do jogo divergente');
    if (price < regularPrice && Date.parse(endsAt) > Date.now()) {
      games.push({ id, title, price, regularPrice, startsAt, endsAt, cover, url: store + slug + '/',
        platform: slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch', genres: [], category: offerCategory(id) });
    } else if (price === regularPrice) {
      suggestions.push({ id, title, price, regularPrice, slug, cover, endsAt: null, checkedAt });
    }
  } catch {
    console.warn('Preço não confirmado, título omitido', slug);
  }
}
games.push(...remaining.values());
const updatedAt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const catalogue = { updatedAt, checkedAt: Date.now(), games };
const included = new Set([...games, ...suggestions].map(productSlug));
const absent = Object.entries(await readPriceHistory()).filter(([slug]) => !included.has(slug))
  .map(([slug, { id, title }]) => ({ slug, id, title }));
const confirmed = await collectTrackedPrices(absent);
const tracked = await savePriceHistory(catalogue, [...suggestions, ...confirmed]);
const listing = { ...catalogue, games: games.map(({ details, ...game }) => game) };
for (const [file, value] of [['offers', listing], ['sugestoes',suggestions]]) {
  const temp = new URL(file + '.tmp', folder);
  await writeFile(temp, JSON.stringify(value, null, 2) + '\n');
  await rename(temp, new URL(file + '.json', folder));
}
console.log(`${records.length} entradas no filtro Ofertas, ${games.length} promoções verificadas e ${suggestions.length} sugestões a preço cheio.`);
console.log(`${tracked} produtos com preço registrado no histórico.`);
console.log(`${confirmed.length} de ${absent.length} produtos fora da vitrine foram confirmados diretamente na eShop.`);
