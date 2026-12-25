import { readFile, rename, writeFile } from 'node:fs/promises';
import { gameKey, standsAlone } from '../src/lib/comparar.js';
import { awaited, changeOf, dayOf, lastDay, monthNames, plus } from '../src/lib/ps-plus.js';
import { cleanTitle, requestJson } from './loja.mjs';
import { steam } from './steam.mjs';

// Os jogos mensais do PS Plus, em src/data/ps-plus.json. A Sony anuncia os do mês seguinte em uma quarta-feira, no blog oficial
// dela, e troca na primeira terça. O blog publica o canal RSS para programas lerem, sempre com o jogo em um título próprio:
// "Dead Island 2 | PS5, PS4". Sem anúncio para esperar, nada é pedido.
// Uso: node scripts/ps-plus.mjs, ou com os meses que faltam: node scripts/ps-plus.mjs 2026-11 2026-12
const blog = 'https://blog.br.playstation.com';
/** O mês que vem, o atual e dois anteriores. */
const kept = 4;
/** O canal comum só traz os últimos dez textos. O do dia do anúncio serve quando ele já saiu de lá. @param {string} month */
const feedsFor = month => [`${blog}/feed/`, ...[-6, -7].map(days => plus(changeOf(month), days)).filter(day => day <= dayOf(new Date()))
  .map(day => `${blog}/${day.replaceAll('-', '/')}/feed/`)];

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
  .replace(/&([a-z]+);/g, (whole, name) => entities[name] ?? whole).replace(/\s+/g, ' ').trim();
const tag = (item, name) => item.match(new RegExp(`<${name}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${name}>`))?.[1] ?? '';

/** O nome sem a edição: ela não muda o jogo, e as lojas escrevem cada uma de um jeito. @param {string} text */
const shortName = text => cleanTitle(text).replace(/^Pacote multigeração d[aeo] /i, '')
  .replace(/\s+[-–—:]\s+(?:edição|pacote)\s[^|]*$/i, '').replace(/\s+(?:Standard|Cross-Gen) Edition$/i, '').replace(/\*+$/, '').trim();

/** Um anúncio do canal, ou null se o texto for outro. @param {string} item @returns {import('../src/lib/ps-plus.js').Month | null} */
export function readPost(item) {
  const title = plain(tag(item, 'title'));
  if (!/jogos mensais/i.test(title) || !/playstation\s*plus/i.test(title)) return null;
  const posted = new Date(tag(item, 'pubDate'));
  const index = monthNames.findIndex(name => new RegExp(`\\b(?:de|para)\\s+${name}\\b`, 'i').test(title));
  const source = tag(item, 'link').trim();
  if (index < 0 || Number.isNaN(posted.getTime()) || !source.startsWith(`${blog}/`)) return null;
  // O anúncio de janeiro sai em dezembro.
  const year = posted.getUTCFullYear() + (index < posted.getUTCMonth() - 1 ? 1 : 0);
  // Depois de "Última chance" vêm os jogos do mês que acaba.
  const [content] = tag(item, 'content:encoded').split(/última chance/i);
  const games = [];
  for (const [, , heading] of content.matchAll(/<(h[1-6]|strong)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const [, name, runs] = plain(heading).match(/^(.+?)\s*\|\s*(PS[45](?:\s*(?:,|e|\/)\s*PS[45])*)\b/) ?? [];
    if (name && !games.some(game => game.title === shortName(name))) games.push({ title: shortName(name), runs: [...new Set(runs.match(/PS[45]/g))].sort().reverse() });
  }
  if (games.length < 2) return null;
  // "de terça-feira, 1º de dezembro, até segunda-feira, 4 de janeiro": começa em uma terça e acaba em uma segunda.
  const days = [...plain(content).matchAll(new RegExp(`(\\d{1,2})[ºo°]?\\s+(?:de\\s+)?(${monthNames.join('|')})`, 'gi'))].map(([, day, name]) => {
    const month = monthNames.indexOf(name.toLowerCase());
    return new Date(Date.UTC(year + (month < index - 6 ? 1 : 0), month, Number(day)));
  });
  const from = days.find(day => day.getUTCDay() === 2 && day.getUTCMonth() === index);
  const until = from && days.find(day => day.getUTCDay() === 1 && day > from && day - from < 45 * 86400000);
  if (!from) return null;
  const month = `${year}-${String(index + 1).padStart(2, '0')}`;
  return { month, from: dayOf(from), until: until ? dayOf(until) : lastDay(month), source, games };
}

export const readFeed = xml => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => readPost(item)).filter(Boolean);

/**
 * O mesmo jogo em uma loja que o Zexy acompanha, para ter a capa, o preço cheio e a página. O Xbox vem primeiro, por ser console.
 * @param {string} title @param {[string, { title: string, category: string }][]} editions
 */
export function findGame(title, editions) {
  const key = (/** @type {string} */ text) => gameKey(text).replace(/ /g, '');
  const games = editions.filter(([slug, game]) => (game.category === 'game' || game.category === 'bundle') && !standsAlone(slug, game.title));
  const pick = (/** @type {(name: string) => boolean} */ test) => {
    const same = games.filter(([, game]) => test(game.title)).map(([slug]) => slug);
    return ['-xbox', '-steam', '-switch-2', '-switch'].map(suffix => same.find(slug => slug.endsWith(suffix))).find(Boolean);
  };
  const [exact, short] = [key(title), key(shortName(title))];
  // "Grounded Fully Yoked Edition" é o Grounded. "Mass Effect Legendary Edition" tem ficha própria e já saiu antes.
  const [base] = /^(\S.*?) (?:\S+ ){1,2}Edition$/i.exec(shortName(title))?.slice(1) ?? [];
  return pick(name => key(name) === exact) ?? pick(name => key(shortName(name)) === short) ?? (base && pick(name => key(name) === key(base)));
}

/** O jogo que nenhuma ficha tem: a capa e o preço vêm da Steam, quando ele existe lá. */
async function onSteam(title) {
  const { items = [] } = await requestJson('A Steam', `https://store.steampowered.com/api/storesearch/?${new URLSearchParams({ term: title, cc: 'br', l: 'portuguese' })}`);
  const same = items.find(item => item.type === 'app' && gameKey(shortName(item.name)) === gameKey(title));
  const [game] = same ? await steam.readGames([String(same.id)]) : [];
  return game?.cover ? { cover: game.cover, price: game.regularPrice } : {};
}

async function run() {
  const file = name => new URL(`../src/data/${name}`, import.meta.url);
  const read = async name => JSON.parse(await readFile(file(name), 'utf8'));
  const { months } = await read('ps-plus.json');
  const asked = process.argv.slice(2);
  if (asked.some(month => !/^20\d\d-(?:0[1-9]|1[0-2])$/.test(month))) throw new Error('Escreva cada mês assim: 2026-12.');
  const wait = awaited(months, Date.now());
  const wanted = asked.length ? asked : wait ? [wait.month] : [];
  if (!wanted.length) return console.log('Os jogos do mês do PS Plus já estão no site.');

  const fresh = [];
  for (const month of wanted) {
    for (const feed of feedsFor(month).slice(asked.length ? 1 : 0)) {
      try {
        const response = await fetch(feed, { headers: { 'User-Agent': 'ZexyGames/1.0' }, signal: AbortSignal.timeout(25000) });
        // O dia sem nenhum texto responde 404.
        if (!response.ok && response.status !== 404) throw new Error(`HTTP ${response.status}`);
        const post = response.ok && readFeed(await response.text()).find(found => found.month === month);
        if (post) { fresh.push(post); break; }
      } catch (error) {
        console.warn(`O blog da PlayStation não respondeu (${error.message}).`);
      }
    }
    if (!asked.length && !fresh.length) {
      // O mês já trocou, e o site mostra os jogos do anterior: alguém precisa olhar.
      if (wait?.late) throw new Error(`Os jogos do PS Plus de ${month} não foram achados no blog da PlayStation.`);
      return console.log(`Os jogos do PS Plus de ${month} ainda não foram anunciados.`);
    }
  }
  if (!fresh.length) throw new Error('Nenhum anúncio foi achado para esses meses.');

  const editions = Object.entries(Object.assign({}, ...await Promise.all(['historico.json', 'historico-xbox.json', 'historico-steam.json'].map(read))));
  for (const post of fresh) {
    for (const game of post.games) {
      const slug = findGame(game.title, editions);
      Object.assign(game, slug ? { slug } : await onSteam(game.title).catch(error => (console.warn(`${game.title}: ${error.message}`), {})));
    }
  }
  const all = [...fresh, ...months.filter(({ month }) => !fresh.some(post => post.month === month))].sort((a, b) => b.month.localeCompare(a.month)).slice(0, kept);
  const temp = file(`ps-plus.json.${process.pid}.tmp`);
  await writeFile(temp, `{\n  "months": [\n${all.map(month => `    ${JSON.stringify(month)}`).join(',\n')}\n  ]\n}\n`);
  await rename(temp, file('ps-plus.json'));
  console.log(`Jogos do PS Plus de ${fresh.map(({ month, games }) => `${month}: ${games.map(({ title }) => title).join(', ')}`).join('; ')}.`);
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) await run();
