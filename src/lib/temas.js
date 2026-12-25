import { storeOf, stores } from './lojas.js';

// Páginas de promoção que o buscador consegue ler. O filtro da vitrine só existe depois do JavaScript.
const phrases = {
  RPG: 'Jogos de RPG', Grupo: 'Jogos para grupos', Educativo: 'Jogos educativos', Aplicativo: 'Aplicativos', MOBA: 'Jogos MOBA',
  'Jogos de mesa': 'Jogos de mesa', Terror: 'Jogos de terror', 'Família': 'Jogos para a família', 'Clássicos': 'Jogos clássicos', Palavras: 'Jogos de palavras',
};
/** Um gênero com menos jogos do que isso ainda não sustenta uma página própria. */
export const minimumGames = 20;

/** As faixas de preço com página. A de R$ 50 do Switch é o guia, que já existia nesse endereço. */
const priceLimits = [20, 50];
export const switchGuide = '/guias/jogos-switch-ate-50-reais/';
const bigDiscount = 75;
/** O que é a eShop e como ela funciona no Brasil. */
export const eshopGuide = '/guias/nintendo-eshop/';

/**
 * Cada página mostra um recorte só: um console, um gênero, um preço máximo ou um desconto mínimo. Sem recorte, é a loja inteira.
 * @typedef {{ slug: string, path: string, label: string, title: string, store: import('./lojas.js').Store,
 *   genre?: string, platform?: string, maxPrice?: number, minDiscount?: number, search: string }} Theme
 */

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

/** @param {import('./lojas.js').Store} store @returns {Theme[]} */
function valueThemes(store) {
  const name = store.console === 'PC' ? 'steam' : store.console.toLowerCase();
  const games = store === stores.steam ? 'Jogos da Steam' : `Jogos de ${store.console}`;
  const page = (/** @type {string} */ ending) => ({ slug: `${name}-${ending}`, path: `/promocoes/${name}-${ending}/`, store });
  return [
    ...priceLimits.filter(limit => store !== stores.nintendo || limit !== 50).map(limit => ({
      ...page(`ate-${limit}-reais`), label: `Até R$ ${limit}`, title: `${games} em promoção até R$ ${limit}`, maxPrice: limit,
      search: new URLSearchParams({ console: store.filter, preco: String(limit) }).toString() })),
    { ...page('maiores-descontos'), label: `${bigDiscount}% ou mais`, title: `${games} com ${bigDiscount}% de desconto ou mais`, minDiscount: bigDiscount,
      search: new URLSearchParams({ console: store.filter, desconto: String(bigDiscount) }).toString() },
  ];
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
  /** @param {import('./lojas.js').Store} store @param {string} platform @param {string} title @returns {Theme} */
  const consoleTheme = (store, platform, title) => {
    const slug = platform.toLowerCase().replace(' ', '-');
    return { slug, path: `/promocoes/${slug}/`, label: platform, store, platform, title, search: new URLSearchParams({ console: platform }).toString() };
  };
  return all.filter(({ key }) => games[key] >= minimumGames).flatMap(store => [
    ...(store === stores.nintendo ? [
      // Quem procura "promoções eshop" quer a loja, e não um dos dois consoles.
      { slug: 'eshop', path: '/promocoes/eshop/', label: 'Toda a eShop', store, title: 'Promoções da Nintendo eShop Brasil', search: new URLSearchParams({ console: store.filter }).toString() },
      consoleTheme(store, 'Switch 2', 'Jogos de Switch 2 em promoção na eShop Brasil'),
      consoleTheme(store, 'Switch', 'Jogos de Nintendo Switch em promoção no Brasil'),
    ] : [consoleTheme(store, store.platforms[0], store.sales)]),
    ...valueThemes(store),
    ...genresOf(store),
  ]);
}

/** Os endereços e os rótulos dos menus. O guia ocupa o lugar da página de até R$ 50 do Switch. @param {Theme[]} themes */
export const themeLinks = themes => themes.flatMap(({ path, label, store, maxPrice }) => [
  { path, label }, ...(store === stores.nintendo && maxPrice === priceLimits[0] ? [{ path: switchGuide, label: 'Até R$ 50' }] : []),
]);

/** Os mesmos links, em grupos com título, para o menu longo da página inicial. @param {Theme[]} themes */
export const themeLinkGroups = themes => [
  { title: 'Plataforma', links: themeLinks(themes.filter(theme => !theme.genre && !theme.maxPrice && !theme.minDiscount)) },
  { title: 'Preço e desconto', links: themeLinks(themes.filter(theme => theme.maxPrice || theme.minDiscount)) },
  { title: 'Gênero', links: themeLinks(themes.filter(theme => theme.genre)) },
].filter(group => group.links.length > 0);

/** @template {{ platform: string, genres: string[], price: number, discount: number }} T @param {Theme} theme @param {T[]} offers @returns {T[]} */
export function themeOffers({ store, platform, genre, maxPrice = Infinity, minDiscount = 0 }, offers) {
  const platforms = platform ? [platform] : store.platforms;
  const genres = genre ? filterGenres([genre]) : [];
  return offers.filter(game => platforms.includes(game.platform) && game.price <= maxPrice && game.discount >= minDiscount
    && genres.every(name => game.genres.includes(name)));
}

/**
 * A ordem dessas páginas. Na vitrine entram também DLC e pacotes, e aqui os jogos completos vêm primeiro. Em ordem de
 * desconto, os primeiros seriam jogos de preço cheio inflado: a página dos maiores descontos começa por quem mais
 * baixou em reais. Nas outras vale o destaque da vitrine. A mesma conta está em public/seguindo.js.
 * @param {boolean} [bySaving]
 * @returns {(a: { category: string, price: number, regularPrice: number }, b: { category: string, price: number, regularPrice: number }) => number}
 */
export const themeOrder = bySaving => (a, b) => Number(b.category === 'game') - Number(a.category === 'game')
  || (bySaving ? (b.regularPrice - b.price) - (a.regularPrice - a.price) : 0);
