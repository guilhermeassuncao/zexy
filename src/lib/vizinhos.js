// Uma volta por todos os jogos: cada ficha mostra os quatro seguintes do mesmo gênero e do mesmo console. Assim todo jogo
// recebe links de outras fichas, e não só os mais conhecidos, que são os que aparecem nos parecidos e nas promoções.
import { filterGenres } from './temas.js';

/** @typedef {{ slug: string, title: string, name: string, platform: string, genres: string[], publisher?: string | null, age?: number }} Neighbour */

export const shownNeighbours = 4;
/** Um gênero menor do que isso repetiria os mesmos jogos em todas as fichas dele. */
const fewest = 12;

/**
 * Junta os jogos pelo gênero mais raro de cada um, que é o que mais diz como ele é, e põe lado a lado os da mesma idade e da mesma editora.
 * A ordem não depende de preço nem de promoção, para os links não mudarem a cada coleta.
 * @param {Neighbour[]} games
 */
export function neighboursIn(games) {
  /** @type {Map<string, number>} */
  const counts = new Map();
  const genresOf = new Map(games.map(({ slug, genres }) => [slug, [...new Set(filterGenres(genres))]]));
  for (const { slug, platform } of games) for (const genre of genresOf.get(slug) ?? []) counts.set(`${platform}:${genre}`, (counts.get(`${platform}:${genre}`) ?? 0) + 1);
  const count = (/** @type {string} */ platform, /** @type {string} */ genre) => counts.get(`${platform}:${genre}`) ?? 0;
  /** Os grupos que ficaram pequenos, porque quase todos do gênero têm outro mais raro. @type {Set<string>} */
  const small = new Set();
  const genreOf = (/** @type {Neighbour} */ { slug, platform }) => (genresOf.get(slug) ?? []).filter(genre => count(platform, genre) >= fewest && !small.has(`${platform}:${genre}`))
    .sort((a, b) => count(platform, a) - count(platform, b) || a.localeCompare(b, 'pt-BR'))[0] ?? '';
  const compare = new Intl.Collator('pt-BR', { numeric: true }).compare;
  const band = (/** @type {number | undefined} */ age) => age === undefined ? 3 : age <= 6 ? 0 : age <= 12 ? 1 : 2;
  const group = () => Map.groupBy(games, game => `${game.platform}:${genreOf(game)}`);
  let rings = group();
  // Quem estava em um grupo pequeno passa para o gênero seguinte, até sobrarem só grupos que enchem a linha.
  for (;;) {
    const found = [...rings].filter(([key, { length }]) => !key.endsWith(':') && length < fewest);
    if (!found.length) break;
    for (const [key] of found) small.add(key);
    rings = group();
  }
  /** @type {Map<string, { ring: Neighbour[], position: number, genre: string }>} */
  const places = new Map();
  for (const ring of rings.values()) {
    ring.sort((a, b) => band(a.age) - band(b.age) || compare(a.publisher ?? '', b.publisher ?? '') || compare(a.title, b.title) || compare(a.slug, b.slug));
    const genre = genreOf(ring[0]);
    ring.forEach((game, position) => places.set(game.slug, { ring, position, genre }));
  }
  /**
   * Os seguintes na volta. O mesmo jogo em outra edição não entra, nem o que a ficha já mostra em outra lista.
   * @param {string} slug @param {(other: Neighbour) => boolean} [allowed] @returns {{ genre: string, slugs: string[] }}
   */
  return (slug, allowed = () => true) => {
    const place = places.get(slug);
    if (!place) return { genre: '', slugs: [] };
    const { ring, position, genre } = place;
    const names = new Set([ring[position].name]);
    /** @type {string[]} */
    const slugs = [];
    for (let step = 1; step < ring.length && slugs.length < shownNeighbours; step++) {
      const other = ring[(position + step) % ring.length];
      if (names.has(other.name) || !allowed(other)) continue;
      names.add(other.name);
      slugs.push(other.slug);
    }
    // Com menos de quatro, a linha ficaria com espaço vazio.
    return { genre, slugs: slugs.length === shownNeighbours ? slugs : [] };
  };
}
