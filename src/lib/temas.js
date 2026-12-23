import { storeOf, stores } from './lojas.js';

// Páginas de promoção que o buscador consegue ler. O filtro da vitrine só existe depois do JavaScript.
const phrases = {
  RPG: 'Jogos de RPG', Grupo: 'Jogos para grupos', Educativo: 'Jogos educativos', Aplicativo: 'Aplicativos', MOBA: 'Jogos MOBA',
  'Jogos de mesa': 'Jogos de mesa', 'Família': 'Jogos para a família', 'Clássicos': 'Jogos clássicos', Palavras: 'Jogos de palavras',
};
/** Um gênero com menos jogos do que isso ainda não sustenta uma página própria. */
export const minimumGames = 20;

/** @typedef {{ slug: string, path: string, label: string, title: string, store: import('./lojas.js').Store, genre?: string, platform?: string, search: string }} Theme */

/** O Xbox junta ação e aventura em um gênero só. No filtro, o jogo aparece nos dois. @param {string[]} genres */
export const filterGenres = genres => genres.flatMap(genre => genre === 'Ação e aventura' ? ['Ação', 'Aventura'] : genre);

/** O nome da plataforma no filtro da vitrine, que reúne o Switch e o Switch 2. @param {import('./lojas.js').Store} store */
const consoleFilter = store => store === stores.xbox ? 'Xbox' : 'Nintendo';

/** @param {string} genre @param {import('./lojas.js').Store} store @returns {Theme} */
function genreTheme(genre, store) {
  const name = genre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const slug = store === stores.xbox ? `xbox-${name}` : name;
  return { slug, path: `/promocoes/${slug}/`, label: genre, store, genre,
    title: `${phrases[/** @type {keyof typeof phrases} */ (genre)] ?? `Jogos de ${genre.toLowerCase()}`} em promoção no ${store.console}`,
    search: new URLSearchParams({ console: consoleFilter(store), genero: filterGenres([genre])[0] }).toString() };
}

/**
 * Os gêneros saem do histórico, que só cresce. Assim uma página não some quando poucas ofertas estão no ar.
 * @param {Record<string, { genres?: string[] }>} history @returns {Theme[]}
 */
export function saleThemes(history) {
  const counts = { nintendo: new Map(), xbox: new Map() };
  let xboxGames = 0;
  for (const [slug, { genres = [] }] of Object.entries(history)) {
    const store = storeOf(slug);
    if (store === stores.xbox) xboxGames++;
    for (const genre of genres) counts[store.key].set(genre, (counts[store.key].get(genre) ?? 0) + 1);
  }
  const genresOf = (/** @type {import('./lojas.js').Store} */ store) => [...counts[store.key]].filter(([, count]) => count >= minimumGames)
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([genre]) => genreTheme(genre, store));
  return [
    { slug: 'switch-2', path: '/promocoes/switch-2/', label: 'Switch 2', store: stores.nintendo, platform: 'Switch 2',
      title: 'Jogos de Switch 2 em promoção na eShop Brasil', search: new URLSearchParams({ console: 'Switch 2' }).toString() },
    ...genresOf(stores.nintendo),
    ...(xboxGames >= minimumGames ? [/** @type {Theme} */ ({ slug: 'xbox', path: '/promocoes/xbox/', label: 'Xbox', store: stores.xbox, platform: 'Xbox',
      title: 'Jogos de Xbox em promoção no Brasil', search: new URLSearchParams({ console: 'Xbox' }).toString() })] : []),
    ...genresOf(stores.xbox),
  ];
}

/** @template {{ platform: string, genres: string[] }} T @param {Theme} theme @param {T[]} offers @returns {T[]} */
export function themeOffers(theme, offers) {
  if (!theme.genre) return offers.filter(game => game.platform === theme.platform);
  const genres = filterGenres([theme.genre]);
  return offers.filter(game => (game.platform === 'Xbox') === (theme.store === stores.xbox) && genres.every(genre => game.genres.includes(genre)));
}
