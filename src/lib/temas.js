// Páginas de promoção que o buscador consegue ler. O filtro da vitrine só existe depois do JavaScript.
const phrases = {
  RPG: 'Jogos de RPG', Grupo: 'Jogos para grupos', Educativo: 'Jogos educativos', Aplicativo: 'Aplicativos',
};
/** Um gênero com menos jogos do que isso ainda não sustenta uma página própria. */
export const minimumGames = 20;

/** @typedef {{ slug: string, path: string, label: string, title: string, genre?: string, platform?: string, search: string }} Theme */

/** @param {string} genre @returns {Theme} */
function genreTheme(genre) {
  const slug = genre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { slug, path: `/promocoes/${slug}/`, label: genre, genre,
    title: `${phrases[/** @type {keyof typeof phrases} */ (genre)] ?? `Jogos de ${genre.toLowerCase()}`} em promoção no Switch`,
    search: new URLSearchParams({ genero: genre }).toString() };
}

/**
 * Os gêneros saem do histórico, que só cresce. Assim uma página não some quando poucas ofertas estão no ar.
 * @param {Record<string, { genres?: string[] }>} history @returns {Theme[]}
 */
export function saleThemes(history) {
  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const { genres = [] } of Object.values(history)) for (const genre of genres) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  return [
    { slug: 'switch-2', path: '/promocoes/switch-2/', label: 'Switch 2', platform: 'Switch 2',
      title: 'Jogos de Switch 2 em promoção na eShop Brasil', search: new URLSearchParams({ console: 'Switch 2' }).toString() },
    ...[...counts].filter(([, count]) => count >= minimumGames)
      .sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([genre]) => genreTheme(genre)),
  ];
}

/** @template {{ platform: string, genres: string[] }} T @param {Theme} theme @param {T[]} offers @returns {T[]} */
export const themeOffers = (theme, offers) => offers.filter(game => theme.genre
  ? game.genres.includes(theme.genre) : game.platform === theme.platform);
