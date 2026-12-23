import { readFile, rename, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { conditions, offerOf, record, trustworthy, withStart } from './loja.mjs';
import { steam } from './steam.mjs';
import { xbox } from './xbox.mjs';

// Coleta as ofertas de uma loja: node scripts/atualizar-loja.mjs xbox
// Cada loja roda sozinha, para uma com problema não segurar as outras.
const store = { xbox, steam }[process.argv[2]];
if (!store) throw new Error('Diga a loja: xbox ou steam.');
const { key, name } = store;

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
  .map(([slug, entry]) => `${JSON.stringify(slug)}: ${JSON.stringify(entry)}`))}\n}\n`);

const [previous, history, sheets] = await Promise.all([
  readData(`${key}.json`, { games: [] }), readData(`historico-${key}.json`, {}), readData(`fichas-${key}.json`, {}),
]);
const checkedAt = Date.now();
const listed = await store.listDeals(checkedAt);
if (!listed.length) throw new Error(`Falha: nenhuma oferta válida: ${name}. Os dados publicados foram preservados.`);

const inList = new Set(listed.map(({ id }) => id));
const known = new Map(Object.values(history).map(entry => [entry.id, entry]));
const running = new Set(previous.games.filter(({ endsAt }) => Date.parse(endsAt) > checkedAt).map(({ id }) => id));
const absent = [...known.keys()].filter(id => !inList.has(id));
// Em uma loja lida só em parte, uma oferta que ainda vale depende desta leitura para continuar no site.
const confirmed = new Map([
  ...await store.readPrices(absent.filter(id => running.has(id)), { complete: Boolean(store.mostOffers) }),
  ...await store.readPrices(absent.filter(id => !running.has(id))),
]);
const kept = store.mostOffers ? [...confirmed].filter(([, { endsAt }]) => endsAt).map(([id, price]) => ({ ...known.get(id), ...price })) : [];
const offers = [...listed, ...kept].slice(0, store.mostOffers);
if (offers.length < listed.length + kept.length) console.log(`${listed.length + kept.length - offers.length} ofertas menos procuradas ficaram fora da vitrine: ${name}.`);

const deals = withStart(store.slugged(offers, history), previous.games, checkedAt);
if (!process.argv.includes('--aceitar-vitrine') && !trustworthy(previous.games, deals, confirmed, checkedAt)) {
  throw new Error(`Falha: a lista perdeu ofertas que ainda valem: ${name}. Os dados publicados foram preservados.`);
}
console.log(`${deals.length} promoções ativas, ${confirmed.size} de ${absent.length} jogos fora da lista relidos: ${name}.`);

const records = () => JSON.stringify(Object.values(history).map(({ id, prices }) => [id, prices.length]));
const before = records();
record(history, deals, confirmed, checkedAt);

// As imagens de um jogo quase não mudam. Só o que ainda não tem ficha é lido.
const missing = deals.filter(({ slug }) => !sheets[slug]);
const found = await store.readSheets(missing.map(({ id }) => id));
for (const { slug, id } of missing) {
  if (!found.has(id)) continue;
  const { cover, screenshots } = found.get(id);
  sheets[slug] = { id, cover, screenshots };
}

if (!found.size && before === records() && isDeepStrictEqual(conditions(previous.games), conditions(deals))) {
  console.log(`Ofertas e preços continuam iguais: ${name}. Nenhuma alteração para publicar.`);
} else {
  const updatedAt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(checkedAt);
  await saveRecords(`historico-${key}.json`, history);
  await saveRecords(`fichas-${key}.json`, sheets);
  await save(`${key}.json`, `{"updatedAt":${JSON.stringify(updatedAt)},"checkedAt":${checkedAt},"games":[\n${
    lines(deals.map(deal => JSON.stringify(offerOf(deal))))}\n]}\n`);
  console.log(`${Object.keys(history).length} jogos com preço registrado e ${found.size} fichas novas: ${name}.`);
}
