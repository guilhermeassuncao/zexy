import { boxOffer } from './consoles.js';
import { platformOf } from './lojas.js';
import { boxFinder, oncePerSeller } from './shopee.js';

// A lista das páginas de mídia física: só o que tem caixa à venda hoje, na Shopee ou na KaBuM!. Um cartão por oferta: o jogo que está nas duas lojas tem dois, um do lado do outro.

/** Os consoles com página, na ordem das abas. */
export const boxConsoles = [
  { slug: 'ps5', name: 'PS5', long: 'PS5' }, { slug: 'ps4', name: 'PS4', long: 'PS4' }, { slug: 'switch', name: 'Switch', long: 'Nintendo Switch' },
  { slug: 'switch-2', name: 'Switch 2', long: 'Nintendo Switch 2' }, { slug: 'xbox', name: 'Xbox', long: 'Xbox' },
];
/** As faixas de preço com página própria. Caixa custa mais que jogo digital: de PS5, quase nada sai por menos de R$ 100. @type {Record<string, number[]>} */
export const boxLimits = { ps5: [150, 200], xbox: [100] };
/** @param {string} [slug] @param {number} [limit] */
export const boxPath = (slug = '', limit) => slug ? `/midia-fisica/${slug}${limit ? `-ate-${limit}-reais` : ''}/` : '/midia-fisica/';
/** Cada página da mídia física, menos a de todos os consoles. */
export const boxPages = boxConsoles.flatMap(({ slug }) => [undefined, ...boxLimits[slug] ?? []].map(limit => ({ slug, limit, path: boxPath(slug, limit) })));
/** Só as ofertas que cabem no preço. @param {BoxGame[]} games @param {number} limit @returns {BoxGame[]} */
export const boxUpTo = (games, limit) => games.map(game => ({ ...game, offers: game.offers.filter(({ price }) => price <= limit) })).filter(({ offers }) => offers.length > 0);

/** @typedef {import('./shopee.js').Box} Box */
/** @typedef {{ store: import('./shopee.js').Store, seller: string, price: number, card: number | null, url: string, expiresAt: number, seenAt: number, note: string }} BoxPrice */
/** @typedef {Omit<BoxGame, 'offers'> & { offer: BoxPrice }} BoxCard */
/**
 * @typedef {{ title: string, console: string, slug: string | null, cover: string, smallCover: string, photo: boolean, genres: string[],
 *   score: number, offers: BoxPrice[] }} BoxGame
 *   `offers` vem da mais barata para a mais cara, uma por loja; `photo` diz que a imagem é a foto do anúncio, do jogo sem página no site
 */

/** O que muda a compra. O formato "a confirmar" é de quase todo jogo de Switch 2, e o aviso vai uma vez só, no fim da página. @param {Box} box */
const noteOf = ({ format, notes }) => [format === 'Cartão-chave' && 'Cartão-chave: o jogo é baixado pela internet', ...notes].filter(Boolean).join(' · ');

/** @param {Box[]} boxes @returns {BoxPrice[]} */
const pricesOf = boxes => oncePerSeller(boxes).filter((box, index, all) => all.findIndex(({ store }) => store === box.store) === index)
  .map(box => ({ store: box.store, seller: box.seller, price: box.price, card: box.card, url: box.url, expiresAt: box.expiresAt, seenAt: box.seenAt, note: noteOf(box) }));

/**
 * @param {{ found: any, guides: any, now: number, editions: Record<string, { title: string, category: string }>,
 *   sheets: Map<string, { title: string, cover: string, smallCover: string, genres: string[] }>,
 *   exclusives?: { key: string, title: string }[], scoreOf?: (slug: string, title: string) => number }} data
 *   `sheets` são os jogos com página; `exclusives`, os que só a página do PS5 tem
 * @returns {BoxGame[]}
 */
export function boxGames({ found, guides, now, editions, sheets, exclusives = [], scoreOf = () => 0 }) {
  const boxes = boxFinder(found, guides, editions, now);
  /** O mesmo anúncio aparece na página de cada loja. @type {Map<string, { slugs: string[], console: string, boxes: Box[] }>} */
  const byAd = new Map();
  /** @type {Set<{ slugs: string[], console: string, boxes: Box[] }>} */
  const groups = new Set();
  for (const slug of Object.keys(editions)) {
    if (!sheets.has(slug)) continue;
    // A página da edição especial mostra também a caixa da comum, e a do Switch 2, a do Switch. Aqui a caixa vai só para o jogo dela.
    const own = boxes.ofPage(slug).filter(box => !box.common && !box.notes.some(note => note.startsWith('Versão de Switch')));
    for (const [name, list] of Map.groupBy(own, box => box.console)) {
      const known = [...new Set(list.flatMap(box => byAd.get(`${name} ${box.url}`) ?? []))];
      const group = known[0] ?? { slugs: [], console: name, boxes: [] };
      for (const other of known.slice(1)) {
        group.slugs.push(...other.slugs);
        group.boxes.push(...other.boxes);
        groups.delete(other);
      }
      group.slugs.push(slug);
      group.boxes.push(...list);
      groups.add(group);
      for (const box of group.boxes) byAd.set(`${name} ${box.url}`, group);
    }
  }
  const games = [...groups].map(({ slugs, console: name, boxes: list }) => {
    // A página do próprio console vale mais. Entre as outras, a de nome mais curto não traz "Edição Standard" nem "for Nintendo Switch".
    const [slug] = slugs.toSorted((a, b) => Number(platformOf(b) === name) - Number(platformOf(a) === name) || editions[a].title.length - editions[b].title.length);
    const sheet = /** @type {{ title: string, cover: string, smallCover: string, genres: string[] }} */ (sheets.get(slug));
    const offers = pricesOf(list);
    return { title: sheet.title.replace(/[™®]/g, '').trim(), console: name, slug, cover: sheet.cover, smallCover: sheet.smallCover, photo: false,
      genres: [...new Set(slugs.flatMap(other => sheets.get(other)?.genres ?? []))],
      score: Math.max(...slugs.map(other => scoreOf(other, editions[other].title))), offers };
  });
  for (const { key, title } of exclusives) {
    const offer = boxOffer(guides, 'ps5', key, now);
    if (!offer?.photo || boxes.ofGuide('ps5', key) && byAd.has(`PS5 ${boxes.ofGuide('ps5', key)?.url}`)) continue;
    const { store, seller, price, card, url, expiresAt, seenAt, photo, notes } = offer;
    games.push({ title, console: 'PS5', slug: null, cover: photo, smallCover: photo, photo: true, genres: [], score: Infinity,
      offers: [{ store, seller, price, card, url, expiresAt, seenAt, note: notes.join(' · ') }] });
  }
  return games;
}

/**
 * Os mais conhecidos primeiro. Com vários consoles, um de cada por vez, e o jogo que já apareceu espera os outros: sem isso, a
 * primeira tela teria o mesmo jogo quatro vezes. @param {BoxGame[]} games
 */
export function boxOrder(games) {
  const queues = boxConsoles.map(({ name }) => games.filter(game => game.console === name)
    .sort((a, b) => b.score - a.score || a.offers[0].price - b.offers[0].price || a.title.localeCompare(b.title, 'pt-BR')));
  /** @type {BoxGame[]} */
  const [first, repeated] = [[], []];
  const seen = new Set();
  for (let left = true; left;) {
    left = false;
    for (const queue of queues) {
      let game = queue.shift();
      while (game && seen.has(game.title.toLowerCase())) {
        repeated.push(game);
        game = queue.shift();
      }
      if (!game) continue;
      left = true;
      seen.add(game.title.toLowerCase());
      first.push(game);
    }
  }
  return [...first, ...repeated];
}

/** Um cartão por oferta. As duas do mesmo jogo ficam juntas, a mais barata antes. @param {BoxGame[]} games @returns {BoxCard[]} */
export const boxCards = games => games.flatMap(({ offers, ...game }) => offers.map(offer => ({ ...game, offer })));

/** O que a Nintendo faz não está na Steam, que é de onde sai a fama dos outros: aqui os mais procurados são ditos à mão. */
const famous = /\b(?:mario|zelda|pok[ée]mon)\b/i;
const known = /\b(?:animal crossing|donkey kong|fire emblem|kirby|luigi['’]s|metroid|minecraft|pikmin|smash bros|splatoon|star fox|xenoblade|yoshi)\b/i;
/** Quantas análises o jogo teria. @param {string} title @param {number} reviews */
export const fameOf = (title, reviews) => Math.max(reviews, famous.test(title) ? 450_000 : known.test(title) ? 150_000 : 0);

/** Os filtros da lista, no formato de components/OfferFilters.astro. @param {BoxGame[]} games @param {number} [limit] o preço máximo da página */
export const boxFilters = (games, limit = Infinity) => {
  if (!games.length) return [];
  const genres = [...new Set(games.flatMap(game => game.genres))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return [
    { key: 'store', param: 'loja', label: 'Loja', options: [['', 'Todas as lojas'], ['KaBuM!', 'KaBuM!'], ['Shopee', 'Shopee']] },
    { key: 'price', param: 'preco', label: 'Preço', options: [['', 'Qualquer preço'], ['100', 'Até R$ 100'], ['150', 'Até R$ 150'], ['200', 'Até R$ 200'], ['300', 'Até R$ 300'], ['300+', 'Acima de R$ 300']].filter(([value]) => limit === Infinity || !value || Number(value) < limit) },
    { key: 'genre', param: 'genero', label: 'Gênero', options: [['', 'Todos os gêneros'], ...genres.map(genre => [genre, genre])] },
  ].filter(({ options }) => options.length > 2);
};
