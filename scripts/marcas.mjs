import { readFile, rename, writeFile } from 'node:fs/promises';
import { summaryKey } from '../src/lib/detalhes.js';
import { company, looseKey } from '../src/lib/parecidos.js';
import { requestJson, withRetry } from './loja.mjs';

// As marcas que o público da Steam dá a cada jogo ("Mundo Aberto", "Metroidvania"), em src/data/marcas.json.
// Elas dizem quais jogos são parecidos, inclusive nas versões de Switch e de Xbox, que são achadas pelo nome.
// Uso: node scripts/marcas.mjs. Leva por volta de um minuto, e uma vez por semana basta: as marcas quase não mudam.
const api = 'https://api.steampowered.com';
const context = { language: 'brazilian', country_code: 'BR' };
const perPage = 500;
/** A lista vem dos mais procurados para os menos. Depois disso, quase nenhum jogo tem marcas. */
const wanted = 30000;
const atOnce = 4;
const mostTags = 20;
const fewestReviews = 10;

/**
 * Junta as marcas aos nomes dos nossos jogos. O nome repetido fica com o jogo mais avaliado.
 * `empresas` são o estúdio e a editora: com o nome igual, a ficha só confia nestes dados quando a empresa também é a mesma.
 * @param {object[]} items da Steam @param {Set<string>} wantedNames os nomes dos jogos do site
 */
export function matchTags(items, wantedNames) {
  const games = {};
  const ranked = items.map(item => ({ item, count: item.reviews?.summary_filtered?.review_count ?? 0 }))
    .filter(({ item, count }) => count >= fewestReviews && item.tags?.length >= 5).sort((a, b) => b.count - a.count);
  const add = (name, { item, count }) => {
    if (Object.hasOwn(games, name) || !wantedNames.has(name)) return;
    const { developers = [], publishers = [] } = item.basic_info ?? {};
    games[name] = { marcas: item.tags.toSorted((a, b) => b.weight - a.weight).slice(0, mostTags).map(({ tagid }) => tagid),
      gostaram: item.reviews.summary_filtered.percent_positive, analises: count,
      empresas: [...new Set([...developers, ...publishers].map(({ name }) => company(name)).filter(name => name.length > 1))] };
  };
  for (const entry of ranked) add(summaryKey(entry.item.name), entry);
  // "The Witcher 3: Wild Hunt — Remastered" é o The Witcher 3 das outras lojas. O nome igual tem preferência.
  for (const entry of ranked) add(looseKey(summaryKey(entry.item.name)), entry);
  return games;
}

async function run() {
  const folder = new URL('../src/data/', import.meta.url);
  const read = async file => JSON.parse(await readFile(new URL(file, folder), 'utf8'));
  const ours = new Set();
  for (const history of ['historico.json', 'historico-xbox.json', 'historico-steam.json']) {
    for (const { title, category } of Object.values(await read(history))) if (category === 'game' || category === 'bundle') ours.add(summaryKey(title));
  }
  const { response: list } = await withRetry(() => requestJson('A Steam', `${api}/IStoreService/GetTagList/v1/?language=brazilian`));
  const names = new Map((list?.tags ?? []).map(({ tagid, name }) => [tagid, name.trim()]));
  if (names.size < 100) throw new Error('A lista de marcas da Steam veio incompleta.');

  const pages = Array.from({ length: wanted / perPage }, (_, page) => page * perPage)[Symbol.iterator]();
  const items = new Map();
  await Promise.all(Array.from({ length: atOnce }, async () => {
    for (const start of pages) {
      const input = { query: { start, count: perPage, sort: 12, filters: { released_only: true, type_filters: { include_games: true } } }, context,
        data_request: { include_basic_info: true, include_reviews: true, include_tag_count: mostTags } };
      const { response } = await withRetry(async () => {
        const answer = await requestJson('A Steam', `${api}/IStoreQueryService/Query/v1/?${new URLSearchParams({ input_json: JSON.stringify(input) })}`);
        if (!(answer.response?.store_items?.length > perPage / 2)) throw new Error('A lista da Steam veio incompleta.');
        return answer;
      });
      for (const item of response.store_items) items.set(item.appid, item);
    }
  }));

  const games = matchTags([...items.values()], ours);
  const total = Object.keys(games).length;
  if (total < 2000) throw new Error(`Só ${total} jogos com marcas. Os dados de antes foram mantidos.`);
  const used = new Set(Object.values(games).flatMap(({ marcas }) => marcas));
  const rows = Object.entries(games).sort(([a], [b]) => a.localeCompare(b)).map(([name, game]) => `    ${JSON.stringify(name)}: ${JSON.stringify(game)}`);
  const output = new URL('marcas.json', folder);
  const temp = new URL(`${output.href}.${process.pid}.tmp`);
  await writeFile(temp, `{\n  "lidoEm": "${new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format()}",\n  "nomes": ${JSON.stringify(Object.fromEntries([...names].filter(([id]) => used.has(id))))},\n  "jogos": {\n${rows.join(',\n')}\n  }\n}\n`);
  await rename(temp, output);
  console.log(`${total} jogos com marcas, de ${ours.size} nomes no site e ${items.size} lidos na Steam.`);
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) await run();
