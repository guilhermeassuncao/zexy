import { readFile, rename, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { adultProduct } from './adulto.mjs';
import { conditions, includedPlans, memberOf, offerOf, record, refreshMembers, sheetOf, showcase, stillOnSale, withCategory, withoutTwins, withStart } from './loja.mjs';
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
// Além da classificação que cada loja dá, vale a mesma regra de nomes da Nintendo.
const allowed = games => games.filter(({ title }) => !adultProduct({ title }));
const listed = allowed(await store.listDeals(checkedAt));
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
const kept = stillOnSale(confirmed, known, previous.games);
const available = [...listed, ...kept];
const offers = showcase(available, previous.games, confirmed, checkedAt, { most: store.mostOffers, accept: process.argv.includes('--aceitar-vitrine') });
if (!offers) throw new Error(`Falha: a lista perdeu ofertas que ainda valem: ${name}. Os dados publicados foram preservados.`);
if (offers.length < available.length) console.log(`${available.length - offers.length} ofertas menos procuradas ficaram fora da vitrine: ${name}.`);

// Os descontos de assinante, as promoções escondidas, os jogos da própria loja e as assinaturas de cada jogo são procurados no
// catálogo uma vez por dia. Nas outras coletas, só os descontos conhecidos são relidos.
const lastMembers = previous.members ?? { checkedAt: 0, games: [] };
let catalog;
if (store.findMemberDeals && (!previous.included || checkedAt - lastMembers.checkedAt > 20 * 3600000)) {
  catalog = await store.findMemberDeals().catch(error => {
    console.warn(`A busca dos descontos de assinante parou (${error.message}) Valem os da última leitura: ${name}.`);
  });
}
const fromCatalog = catalog && allowed(catalog.deals);

// A lista de ofertas esconde alguns jogos. O que o catálogo mostra em promoção para todos também é oferta.
const listedOffers = new Set(offers.map(({ id }) => id));
offers.push(...(fromCatalog ?? []).filter(({ id, endsAt, price, regularPrice }) => endsAt && price < regularPrice && !listedOffers.has(id)));
// A página do jogo não diz em quais assinaturas ele está. A lista do catálogo diz, e a de ofertas também: sem a leitura do
// catálogo, a última só vale para quem não veio na de ofertas.
const plansOf = catalog?.plans ?? new Map(Object.entries(previous.included ?? {}).map(([slug, plans]) => [history[slug]?.id, plans]));
for (const offer of offers) if (!offer.plans && plansOf.has(offer.id) && (catalog || !inList.has(offer.id))) offer.plans = plansOf.get(offer.id);

const inOffers = new Set(offers.map(({ id }) => id));
const slugged = store.slugged([...offers, ...withoutTwins(fromCatalog ?? [], history).filter(({ id }) => !inOffers.has(id))], history);
const outsideOffers = slugged.slice(offers.length);
const deals = withStart(slugged.slice(0, offers.length), previous.games, checkedAt);
console.log(`${deals.length} promoções ativas, ${kept.length} confirmadas só na página do jogo, ${confirmed.size} de ${absent.length} jogos fora da lista relidos: ${name}.`);

// As imagens de um jogo quase não mudam. Só é lido o que ainda não tem ficha ou ficou sem capturas, que a loja pode ter ganhado.
const missing = [...deals, ...outsideOffers].filter(({ slug }) => !sheets[slug]?.screenshots.length);
const found = await store.readSheets(missing.map(({ id }) => id));
let newSheets = 0;
for (const { slug, id, cover } of missing) {
  const sheet = found.has(id) && sheetOf(id, found.get(id), cover);
  if (!sheet || (sheets[slug] && !sheet.screenshots.length)) continue;
  sheets[slug] = sheet;
  newSheets++;
}

const records = () => JSON.stringify(Object.values(history).map(({ id, category, genres, pack, prices }) => [id, category, genres, pack, prices.length]));
const before = records();
// O extra que entrou como jogo, antes de ir para a lista da loja, se corrige mesmo fora de promoção.
for (const entry of Object.values(history)) if (store.extras.has(entry.id)) entry.category = 'dlc';
record(history, [...deals, ...outsideOffers].map(deal => withCategory(deal, sheets[deal.slug])), confirmed, checkedAt);

let members;
if (fromCatalog) {
  const slugs = new Map(slugged.map(({ id, slug }) => [id, slug]));
  members = { checkedAt, games: fromCatalog.filter(({ offers }) => offers.length).map(game => memberOf({ ...game, slug: slugs.get(game.id) })) };
} else if (store.readMemberDeals) {
  const current = await store.readMemberDeals(lastMembers.games.map(({ id }) => id));
  members = { ...lastMembers, games: refreshMembers(lastMembers.games, current, checkedAt) };
}
if (members) console.log(`${members.games.length} jogos com desconto só para assinante: ${name}.`);
// Sem nenhuma leitura do catálogo até hoje, a chave fica de fora e a próxima coleta tenta de novo.
const included = catalog || previous.included ? includedPlans(history, deals, previous, catalog?.plans) : undefined;
if (included) console.log(`${Object.keys(included).length} jogos fora de promoção em alguma assinatura: ${name}.`);

if (!newSheets && before === records() && isDeepStrictEqual(conditions(previous.games), conditions(deals))
  && isDeepStrictEqual(previous.members, members) && isDeepStrictEqual(previous.included, included)) {
  console.log(`Ofertas e preços continuam iguais: ${name}. Nenhuma alteração para publicar.`);
} else {
  const updatedAt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(checkedAt);
  await saveRecords(`historico-${key}.json`, history);
  await saveRecords(`fichas-${key}.json`, sheets);
  await save(`${key}.json`, `{"updatedAt":${JSON.stringify(updatedAt)},"checkedAt":${checkedAt},"games":[\n${
    lines(deals.map(deal => JSON.stringify(offerOf(deal))))}\n]${
    members ? `,"members":{"checkedAt":${members.checkedAt},"games":[\n${lines(members.games.map(game => JSON.stringify(game)))}\n]}` : ''}${
    included ? `,"included":{\n${lines(Object.entries(included).map(([slug, plans]) => `${JSON.stringify(slug)}:${JSON.stringify(plans)}`))}\n}` : ''}}\n`);
  console.log(`${Object.keys(history).length} jogos com preço registrado e ${newSheets} fichas novas: ${name}.`);
}
