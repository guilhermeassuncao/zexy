import { rename, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { readPriceHistory } from './historico.mjs';

const output = new URL('../src/data/igdb.local.json', import.meta.url);
const names = ['Nintendo Switch', 'Nintendo Switch 2'];
const formatCount = new Intl.NumberFormat('pt-BR');

function normalize(title) {
  return title.replace(/[™®]/g, '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function editionPlatform(slug) {
  return slug.endsWith('-switch-2') ? names[1] : names[0];
}

export function matchEditions(editions, games, platforms) {
  const byTitle = new Map();
  const byStoreSlug = new Map();
  for (const game of games) {
    const title = normalize(game.name);
    if (!byTitle.has(title)) byTitle.set(title, []);
    byTitle.get(title).push(game);
    for (const site of game.websites ?? []) {
      const slug = site.url?.match(/^https:\/\/www\.nintendo\.com\/pt-br\/store\/products\/([a-z0-9-]+)\/?$/)?.[1];
      if (!slug) continue;
      if (!byStoreSlug.has(slug)) byStoreSlug.set(slug, new Set());
      byStoreSlug.get(slug).add(game);
    }
  }

  const matched = [];
  for (const [slug, edition] of Object.entries(editions)) {
    if (edition.category !== 'game') continue;
    const platform = platforms.get(editionPlatform(slug));
    const linked = [...(byStoreSlug.get(slug) ?? [])].filter(game => game.platforms?.includes(platform));
    const released = edition.details?.released;
    const sameRelease = byTitle.get(normalize(edition.title))?.filter(game =>
      released && game.release_dates?.some(release =>
        release.platform === platform && Number.isSafeInteger(release.date) &&
        new Date(release.date * 1000).toISOString().slice(0, 10) === released,
      ),
    );
    const candidates = linked.length ? linked : sameRelease;
    if (candidates?.length === 1) matched.push({ slug, id: edition.id, game: candidates[0] });
  }
  return matched;
}

export function createEditorialData(matches, timings) {
  return Object.fromEntries(matches.flatMap(({ slug, id, game }) => {
    if (!/^https:\/\/www\.igdb\.com\/games\/[a-z0-9-]+\/?$/.test(game.url)) return [];
    const editorial = { id };
    const metrics = [];
    for (const [label, score, count] of [
      ['Média da crítica', game.aggregated_rating, game.aggregated_rating_count],
      ['Nota dos jogadores', game.rating, game.rating_count],
    ]) {
      if (!Number.isFinite(score) || score <= 0 || score > 100 || !Number.isSafeInteger(count) || count <= 0) continue;
      metrics.push({ label, value: Math.round(score), unit: '/100',
        sample: count === 1 ? '1 avaliação' : `${formatCount.format(count)} avaliações` });
    }
    if (metrics.length) editorial.ratings = [{ source: 'IGDB', scope: 'Agregado do jogo', url: game.url, metrics }];
    const time = timings.get(game.id);
    if (Number.isSafeInteger(time?.count) && time.count > 0) {
      const values = {};
      for (const [field, seconds] of [['main', time.hastily], ['extras', time.normally], ['completion', time.completely]]) {
        if (Number.isSafeInteger(seconds) && seconds > 0) values[field] = Math.max(1, Math.round(seconds / 60));
      }
      if (Object.keys(values).length) editorial.duration = { ...values, url: game.url, source: 'IGDB' };
    }
    const trailers = (game.videos ?? []).filter(video =>
      typeof video?.name === 'string' && /\btrailer\b/i.test(video.name) &&
      typeof video.video_id === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(video.video_id),
    );
    const platform = slug.endsWith('-switch-2') ? /\bswitch\s*2\b/i : /\bswitch\b(?!\s*2\b)/i;
    const general = trailers.filter(video => !/\b(?:switch|playstation|ps[45]|xbox|steam|pc|windows)\b/i.test(video.name));
    const trailer = trailers.find(video => platform.test(video.name))
      ?? general.find(video => /\b(?:launch|official)\b/i.test(video.name))
      ?? general[0];
    if (trailer) editorial.trailer = { videoId: trailer.video_id, url: game.url };
    return editorial.ratings || editorial.duration || editorial.trailer ? [[slug, editorial]] : [];
  }));
}

async function igdbClient(clientId, clientSecret) {
  const response = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' }),
  });
  if (!response.ok) throw new Error(`A Twitch recusou a autenticação (HTTP ${response.status}).`);
  const { access_token: token } = await response.json();
  if (typeof token !== 'string' || !token) throw new Error('A Twitch não retornou o token da aplicação.');

  return async function query(resource, body) {
    await setTimeout(350);
    const result = await fetch(`https://api.igdb.com/v4/${resource}`, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
      headers: { Accept: 'application/json', 'Client-ID': clientId, Authorization: `Bearer ${token}` },
      body,
    });
    if (!result.ok) throw new Error(`Consulta a ${resource} falhou (HTTP ${result.status}).`);
    const rows = await result.json();
    if (!Array.isArray(rows)) throw new Error(`Formato de ${resource} inesperado.`);
    return rows;
  };
}

async function run() {
  const { IGDB_CLIENT_ID: clientId, IGDB_CLIENT_SECRET: clientSecret } = process.env;
  if (!clientId || !clientSecret) throw new Error('Configure IGDB_CLIENT_ID e IGDB_CLIENT_SECRET no ambiente de importação.');
  const query = await igdbClient(clientId, clientSecret);
  const platforms = new Map((await query('platforms', 'fields id,name; where name = ("Nintendo Switch","Nintendo Switch 2");'))
    .filter(row => Number.isSafeInteger(row.id)).map(row => [row.name, row.id]));
  if (names.some(name => !platforms.has(name))) throw new Error('O IGDB não retornou as duas plataformas Nintendo.');
  const games = [];
  let cursor = 0;
  for (;;) {
    const page = await query('games', `fields id,name,url,platforms,release_dates.date,release_dates.platform,websites.url,aggregated_rating,aggregated_rating_count,rating,rating_count,videos.name,videos.video_id;
      where platforms = (${names.map(name => platforms.get(name)).join(',')}) & id > ${cursor};
      sort id asc; limit 500;`);
    if (!page.length) break;
    const last = page.at(-1).id;
    if (!Number.isSafeInteger(last) || last <= cursor) throw new Error('A paginação do IGDB não avançou.');
    games.push(...page);
    cursor = last;
  }
  const matches = matchEditions(await readPriceHistory(), games, platforms);
  if (!matches.length) throw new Error('Nenhuma edição foi associada ao IGDB. O arquivo anterior foi mantido.');
  const gameIds = [...new Set(matches.map(match => match.game.id))];
  const timings = new Map();
  for (let offset = 0; offset < gameIds.length; offset += 200) {
    const batch = gameIds.slice(offset, offset + 200);
    for (const item of await query('game_time_to_beats', `fields game_id,hastily,normally,completely,count; where game_id = (${batch.join(',')}); limit 500;`)) {
      timings.set(item.game_id, item);
    }
  }
  const data = createEditorialData(matches, timings);
  if (!Object.keys(data).length) throw new Error('Nenhuma nota, duração ou trailer recebido. O arquivo anterior foi mantido.');
  const temporary = new URL(`../src/data/igdb.local.${process.pid}.tmp`, import.meta.url);
  await writeFile(temporary, JSON.stringify(data) + '\n');
  await rename(temporary, output);
  const rows = Object.values(data);
  console.log(`${matches.length} edições vinculadas. ${rows.filter(row => row.ratings).length} têm notas, ${rows.filter(row => row.duration).length} têm duração e ${rows.filter(row => row.trailer).length} têm trailer.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch(error => { console.error(error.message); process.exitCode = 1; });
}
