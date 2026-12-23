import { storeOf, stores } from './lojas.js';

// Páginas de promoção que o buscador consegue ler. O filtro da vitrine só existe depois do JavaScript.
const phrases = {
  RPG: 'Jogos de RPG', Grupo: 'Jogos para grupos', Educativo: 'Jogos educativos', Aplicativo: 'Aplicativos', MOBA: 'Jogos MOBA',
  'Jogos de mesa': 'Jogos de mesa', Terror: 'Jogos de terror', 'Família': 'Jogos para a família', 'Clássicos': 'Jogos clássicos', Palavras: 'Jogos de palavras',
};
/** Um gênero com menos jogos do que isso ainda não sustenta uma página própria. */
export const minimumGames = 20;

/** @typedef {{ slug: string, path: string, label: string, title: string, store: import('./lojas.js').Store, genre?: string, platform?: string, search: string }} Theme */

/** O Xbox junta ação e aventura em um gênero só. No filtro, o jogo aparece nos dois. @param {string[]} genres */
export const filterGenres = genres => genres.flatMap(genre => genre === 'Ação e aventura' ? ['Ação', 'Aventura'] : genre);

/** @param {string} genre @param {import('./lojas.js').Store} store @returns {Theme} */
function genreTheme(genre, store) {
  const name = genre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const slug = store === stores.nintendo ? name : `${store.key}-${name}`;
  return { slug, path: `/promocoes/${slug}/`, label: genre, store, genre,
    title: `${phrases[/** @type {keyof typeof phrases} */ (genre)] ?? `Jogos de ${genre.toLowerCase()}`} em promoção no ${store.console}`,
    search: new URLSearchParams({ console: store.filter, genero: filterGenres([genre])[0] }).toString() };
}

/**
 * Os gêneros saem do histórico, que só cresce. Assim uma página não some quando poucas ofertas estão no ar.
 * @param {Record<string, { genres?: string[] }>} history @returns {Theme[]}
 */
export function saleThemes(history) {
  const all = Object.values(stores);
  /** @type {Record<string, Map<string, number>>} */
  const counts = Object.fromEntries(all.map(({ key }) => [key, new Map()]));
  const games = Object.fromEntries(all.map(({ key }) => [key, 0]));
  for (const [slug, { genres = [] }] of Object.entries(history)) {
    const store = storeOf(slug);
    games[store.key]++;
    for (const genre of genres) counts[store.key].set(genre, (counts[store.key].get(genre) ?? 0) + 1);
  }
  const genresOf = (/** @type {import('./lojas.js').Store} */ store) => [...counts[store.key]].filter(([, count]) => count >= minimumGames)
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([genre]) => genreTheme(genre, store));
  return [
    { slug: 'switch-2', path: '/promocoes/switch-2/', label: 'Switch 2', store: stores.nintendo, platform: 'Switch 2',
      title: 'Jogos de Switch 2 em promoção na eShop Brasil', search: new URLSearchParams({ console: 'Switch 2' }).toString() },
    ...genresOf(stores.nintendo),
    ...all.filter(store => store !== stores.nintendo).flatMap(store => [
      ...(games[store.key] >= minimumGames ? [/** @type {Theme} */ ({ slug: store.key, path: `/promocoes/${store.key}/`, label: store.filter, store,
        platform: store.platforms[0], title: store.sales, search: new URLSearchParams({ console: store.filter }).toString() })] : []),
      ...genresOf(store),
    ]),
  ];
}

/** @template {{ platform: string, genres: string[] }} T @param {Theme} theme @param {T[]} offers @returns {T[]} */
export function themeOffers(theme, offers) {
  if (!theme.genre) return offers.filter(game => game.platform === theme.platform);
  const genres = filterGenres([theme.genre]);
  return offers.filter(game => theme.store.platforms.includes(game.platform) && genres.every(genre => game.genres.includes(genre)));
}
