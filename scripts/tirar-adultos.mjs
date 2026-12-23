// A coleta já recusa o jogo adulto novo. Este roteiro tira os que foram coletados antes de a regra de
// `adulto.mjs` existir ou mudar: `node scripts/tirar-adultos.mjs`.
import { readFile, rename, writeFile } from 'node:fs/promises';
import { adultProduct } from './adulto.mjs';
import { indexPath } from './eshop.mjs';
import { productSlug, readPriceHistory, writePriceHistory } from './historico.mjs';

const folder = new URL('../src/data/', import.meta.url);

async function save(file, content) {
  const temp = new URL(`${file}.${process.pid}.tmp`, folder);
  await writeFile(temp, content);
  await rename(temp, new URL(file, folder));
}

const [history, offers, sheets, index] = await Promise.all([
  readPriceHistory(),
  ...['offers.json', 'fichas-nintendo.json'].map(async file => JSON.parse(await readFile(new URL(file, folder), 'utf8'))),
  readFile(indexPath, 'utf8').then(text => text.trim().split('\n')),
]);

// A ficha só tem o endereço. Ela sai junto com o jogo que a editora ou o nome já tiraram. O índice da busca
// segue o endereço e a lista de `eshop-adultos.txt`, como na coleta, que o regrava a partir da loja.
const removed = new Set([
  ...Object.entries(history).filter(([slug, game]) => adultProduct({ ...game, slug })).map(([slug]) => slug),
  ...offers.games.filter(game => adultProduct({ ...game, slug: productSlug(game) })).map(productSlug),
]);
const adult = slug => removed.has(slug) || adultProduct({ slug });

const kept = {
  history: Object.fromEntries(Object.entries(history).filter(([slug]) => !adult(slug))),
  games: offers.games.filter(game => !adult(productSlug(game))),
  sheets: Object.entries(sheets).filter(([slug]) => !adult(slug)),
  index: index.filter(slug => !adultProduct({ slug })),
};

await writePriceHistory(kept.history);
await save('offers.json', JSON.stringify({ ...offers, games: kept.games }, null, 2) + '\n');
await save('fichas-nintendo.json', `{\n${kept.sheets.map(([slug, sheet]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(sheet)}`).join(',\n')}\n}\n`);
await save('eshop.txt', kept.index.join('\n') + '\n');

console.log(`Saíram ${Object.keys(history).length - Object.keys(kept.history).length} jogos do histórico, `
  + `${offers.games.length - kept.games.length} das ofertas, ${Object.keys(sheets).length - kept.sheets.length} fichas `
  + `e ${index.length - kept.index.length} endereços do índice da busca.`);
