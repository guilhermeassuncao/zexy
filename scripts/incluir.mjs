import { readFile, rename, writeFile } from 'node:fs/promises';
import { getGame } from './eshop.mjs';
import { record, sheetOf, withCategory } from './loja.mjs';
import { offerCategory } from './promocoes.mjs';
import { readPriceHistory, recordPrices, writePriceHistory } from './historico.mjs';
import { steam } from './steam.mjs';
import { xbox } from './xbox.mjs';

// Cria a ficha de jogos escolhidos à mão, mesmo sem promoção: node scripts/incluir.mjs nintendo|xbox|steam <código>...
// O código é o fim do endereço do jogo na loja: "super-mario-odyssey-switch", "9NP019G7NZXT" ou "374320".
// Depois disso, a coleta relê o preço do jogo todo dia, como o de qualquer outro. A marca `chosen` segura a página dele (teto.js).
const [key, ...codes] = process.argv.slice(2);
const store = { nintendo: null, xbox, steam }[key];
if (store === undefined || !codes.length) throw new Error('Uso: node scripts/incluir.mjs nintendo|xbox|steam <código>...');

const folder = new URL('../src/data/', import.meta.url);
const file = name => new URL(`${name}-${key}.json`, folder);
const read = async name => JSON.parse(await readFile(file(name), 'utf8'));
async function save(name, records) {
  const temp = new URL(`${name}-${key}.${process.pid}.tmp`, folder);
  await writeFile(temp, `{\n${Object.entries(records).map(([slug, entry]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(entry)}`).join(',\n')}\n}\n`);
  await rename(temp, file(name));
}

/** Uma página por jogo, duas de cada vez. */
async function includeNintendo() {
  const [history, sheets] = await Promise.all([readPriceHistory(), read('fichas')]);
  const missing = codes.filter(slug => !history[slug]);
  const added = [];
  const next = async () => {
    for (let slug; (slug = missing.shift());) {
      try {
        const { cover, details, ...price } = await getGame(slug);
        const { released, ageRating, modes, onlineFeatures } = details;
        recordPrices(history, { games: [] }, [{
          slug, ...price, cover: cover?.replace('c_limit,w_320/q_auto/f_auto/', 'c_limit,w_768,q_auto,f_auto/'), category: offerCategory(price.id),
          publisher: details.publisher, genres: details.genres, details: { ...(released && { released }), ...(ageRating && { ageRating }), modes, onlineFeatures },
        }]);
        history[slug].chosen = true;
        sheets[slug] ??= { id: details.id, screenshots: details.screenshots };
        added.push(slug);
      } catch (error) {
        console.warn(`${slug} ficou de fora (${error.message}).`);
      }
    }
  };
  await Promise.all([next(), next()]);
  await writePriceHistory(history);
  await save('fichas', Object.fromEntries(Object.entries(sheets).sort(([a], [b]) => a.localeCompare(b))));
  return added;
}

async function includeFrom({ readGames, readSheets, slugged }) {
  const [history, sheets] = await Promise.all([read('historico'), read('fichas')]);
  const known = new Set(Object.values(history).map(({ id }) => id));
  const games = slugged(await readGames(codes.filter(id => !known.has(id))), history);
  const images = await readSheets(games.map(({ id }) => id));
  for (const { slug, id, cover } of games) if (images.has(id)) sheets[slug] ??= sheetOf(id, images.get(id), cover);
  // Sem as imagens, o jogo fica para a próxima vez: a coleta não volta para buscar a ficha de quem não está em promoção.
  const ready = games.filter(({ slug }) => sheets[slug]).map(game => withCategory(game, sheets[game.slug]));
  record(history, ready, new Map(), Date.now());
  for (const { slug } of ready) history[slug].chosen = true;
  await save('historico', history);
  await save('fichas', sheets);
  const found = new Set(ready.map(({ id }) => id));
  for (const id of codes) if (!known.has(id) && !found.has(id)) console.warn(`${id} ficou de fora: não está à venda no Brasil, ou a loja não respondeu.`);
  if (ready.some(({ price, regularPrice }) => price < regularPrice)) console.warn(`Tem jogo em promoção. Rode npm run ${key} antes de publicar, para a oferta aparecer.`);
  return ready.map(({ slug }) => slug);
}

const added = store ? await includeFrom(store) : await includeNintendo();
console.log(`${added.length} fichas novas:\n${added.join('\n')}`);
