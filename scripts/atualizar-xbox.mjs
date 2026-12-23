import { readFile, rename, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import {
  conditions, offerOf, publishedDeals, readDeal, readProductPrice, readProducts, readSheet, recordXbox, trustworthy, withSlugs, withStart,
} from './xbox.mjs';

// Coleta as ofertas do Xbox Brasil. É separada da Nintendo para uma loja com problema não segurar a outra.
const folder = new URL('../src/data/', import.meta.url);
const readData = (file, empty) => readFile(new URL(file, folder), 'utf8').then(JSON.parse).catch(error => {
  if (error.code === 'ENOENT') return empty;
  throw error;
});
async function save(file, content) {
  const temp = new URL(`${file}.${process.pid}.tmp`, folder);
  await writeFile(temp, content);
  await rename(temp, new URL(file, folder));
}
// Um registro por linha, para as mudanças poderem ser lidas no Git.
const lines = entries => entries.map(entry => `  ${entry}`).join(',\n');
const saveRecords = (file, records) => save(file, `{\n${lines(Object.entries(records)
  .map(([slug, record]) => `${JSON.stringify(slug)}: ${JSON.stringify(record)}`))}\n}\n`);

const [previous, history, sheets] = await Promise.all([
  readData('xbox.json', { games: [] }), readData('historico-xbox.json', {}), readData('fichas-xbox.json', {}),
]);
const products = await publishedDeals({ onPage: ({ page, found, total }) => { if (page % 40 === 0) console.log(`${found} de ${total} jogos do Xbox lidos.`); } });
const checkedAt = Date.now();
const read = products.map(product => readDeal(product, checkedAt)).filter(Boolean);
if (!read.length) throw new Error('Falha: nenhuma oferta válida no Xbox. Os dados publicados foram preservados.');
const deals = withStart(withSlugs(read, history), previous.games, checkedAt);

const active = new Set(deals.map(({ id }) => id));
const absent = Object.values(history).map(({ id }) => id).filter(id => !active.has(id));
const confirmed = await readProducts(absent, readProductPrice);
if (!process.argv.includes('--aceitar-vitrine') && !trustworthy(previous.games, deals, confirmed, checkedAt)) {
  throw new Error('Falha: a lista do Xbox perdeu ofertas que ainda valem. Os dados publicados foram preservados.');
}
console.log(`${deals.length} promoções ativas no Xbox, ${confirmed.size} de ${absent.length} jogos fora da lista relidos.`);

const records = () => JSON.stringify(Object.values(history).map(({ id, prices }) => [id, prices.length]));
const before = records();
recordXbox(history, deals, confirmed, checkedAt);

// As imagens de um jogo quase não mudam. Só o que ainda não tem ficha é lido.
const missing = deals.filter(({ slug }) => !sheets[slug]);
const found = await readProducts(missing.map(({ id }) => id), readSheet);
for (const { slug, id } of missing) {
  if (!found.has(id)) continue;
  const { cover, screenshots } = found.get(id);
  sheets[slug] = { id, cover, screenshots };
}

const changed = found.size > 0 || before !== records() || !isDeepStrictEqual(conditions(previous.games), conditions(deals));
if (!changed) {
  console.log('Ofertas e preços do Xbox continuam iguais. Nenhuma alteração para publicar.');
} else {
  const updatedAt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(checkedAt);
  await saveRecords('historico-xbox.json', history);
  await saveRecords('fichas-xbox.json', sheets);
  await save('xbox.json', `{"updatedAt":${JSON.stringify(updatedAt)},"checkedAt":${checkedAt},"games":[\n${
    lines(deals.map(deal => JSON.stringify(offerOf(deal))))}\n]}\n`);
  console.log(`${Object.keys(history).length} jogos de Xbox com preço registrado e ${found.size} fichas novas.`);
}
