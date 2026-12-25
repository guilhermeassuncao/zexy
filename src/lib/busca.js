import { storeOf, storePicture, stores } from './lojas.js';
import { needsGame } from './tipos.js';

// Formato dos dados que a vitrine baixa para buscar e filtrar. A leitura fica em public/seguindo.js.
// Os valores repetidos viram posições em uma lista e as capas ficam em blocos separados, porque o
// endereço de cada imagem tem um código longo que não comprime.
// Cada bloco cobre uma página da vitrine.
export const pageSize = 36;

// O arredondamento levaria um jogo de R$ 0,01 a 100%, que só vale para o que é de graça.
export const discountOf = (price, regularPrice) => Math.min(price > 0 ? 99 : 100, Math.round(100 * (1 - price / regularPrice)));

/**
 * Na eShop, há jogo pequeno com preço cheio inventado, para o desconto parecer grande: "R$ 2.250" por R$ 11,99. Preço cheio acima de
 * R$ 400 com 78% de desconto ou mais vai para o fim das ordens por desconto. Só o preço não basta: as edições completas dos jogos
 * grandes também passam de R$ 400, e a promoção delas para antes disso. No Xbox, todas elas são de jogo grande, e nada muda.
 * A mesma conta está em public/seguindo.js. @param {{ slug: string, price: number, regularPrice: number }} game
 */
export const inflated = ({ slug, price, regularPrice }) => Number(regularPrice > 400 && price / regularPrice < 0.22 && storeOf(slug) === stores.nintendo);

const nintendoCovers = 'https://assets.nintendo.com/image/upload/c_limit,w_768,q_auto,f_auto/store/software/';

const steamCover = /^https:\/\/shared\.akamai\.steamstatic\.com\/store_item_assets\/steam\/apps\/(\d+)\/(.+)$/;
const xboxCover = /^https:\/\/store-images\.s-microsoft\.com\/image\/([a-zA-Z0-9.-]+)\?/;

// As capas guardadas no site têm uma versão menor própria. Nas das lojas, basta trocar a largura.
// O link do Xbox e o da Steam usam o código do produto, que não comprime. Por isso ele também vem com a capa.
function compactCover({ id, slug, cover, smallCover }) {
  const image = cover.match(xboxCover)?.[1];
  if (image) return `x/${id}/${image}`;
  const steam = cover.match(steamCover);
  if (steam && steam[1] === id) return `s/${id}/${steam[2]}`;
  if (!/-switch(?:-2)?$/.test(slug)) return [cover, smallCover, id];
  return cover.startsWith(nintendoCovers) ? cover.slice(nintendoCovers.length) : [cover, smallCover];
}

// A primeira página de cada ordenação reúne jogos de muitos blocos. As capas dela vão junto com as ofertas.
function firstCovers(offers) {
  const covers = {};
  const games = offers.map((game, position) => ({ position, price: game.price, end: Date.parse(game.endsAt),
    discount: 100 * inflated(game) - discountOf(game.price, game.regularPrice) }));
  for (const field of ['discount', 'price', 'end']) {
    const page = games.toSorted((a, b) => a[field] - b[field] || a.position - b.position).slice(0, pageSize);
    for (const { position } of page) covers[position] = compactCover(offers[position]);
  }
  return covers;
}

/** As ofertas só para assinantes vão no fim da lista, e `members` diz onde elas começam. */
export function compactOffers(offers, checkedAt, memberOffers = []) {
  const lists = { endings: new Map(), genres: new Map(), categories: new Map(), plans: new Map() };
  // Poucos jogos estão em uma assinatura. Só eles entram aqui, pela posição.
  const plan = {};
  const indexIn = (list, value) => {
    if (!list.has(value)) list.set(value, list.size);
    return list.get(value);
  };
  const columns = { slugs: [], titles: [], prices: [], regularPrices: [], ending: [], genre: [], category: [] };
  for (const [position, game] of [...offers, ...memberOffers].entries()) {
    if (game.plans.length) plan[position] = indexIn(lists.plans, game.plans.join('|'));
    columns.slugs.push(game.slug);
    columns.titles.push(game.title);
    columns.prices.push(Math.round(game.price * 100));
    columns.regularPrices.push(Math.round(game.regularPrice * 100));
    columns.ending.push(indexIn(lists.endings, game.endsAt));
    columns.genre.push(game.genres.map(genre => indexIn(lists.genres, genre)));
    columns.category.push(indexIn(lists.categories, game.category));
  }
  return {
    checkedAt, members: offers.length, ...columns, plan, covers: firstCovers(offers),
    endings: [...lists.endings.keys()], genres: [...lists.genres.keys()], categories: [...lists.categories.keys()],
    plans: [...lists.plans.keys()].map(plans => plans.split('|')),
  };
}

/**
 * Uma lista própria, de uma letra ou de `listas.js`, com a capa de todos os jogos, sem blocos. A linha do cartão e os modos
 * de jogar junto se repetem muito, e também viram posições.
 */
export function compactList(games, checkedAt) {
  const notes = [...new Set(games.map(({ note }) => note))];
  const modes = [...new Set(games.map(game => game.modes?.join('|')))];
  return { ...compactOffers(games, checkedAt), covers: games.map(compactCover),
    ...(notes.some(Boolean) && { notes, note: games.map(({ note }) => notes.indexOf(note)) }),
    ...(modes.some(Boolean) && { modes: modes.map(list => list?.split('|') ?? []), mode: games.map(game => modes.indexOf(game.modes?.join('|'))) }) };
}

/**
 * Os jogos fora de promoção que têm ficha: posição no índice, nome, preço cheio em centavos, dia da consulta e capa.
 * Quando a oferta acabou depois da última leitura, o preço que vale é o cheio. O tipo só vai no que pede outro jogo.
 */
export function compactEditions(slugs, editions) {
  return slugs.flatMap((slug, position) => {
    if (!Object.hasOwn(editions, slug)) return [];
    const { id, title, cover, prices, checkedAt, category } = editions[slug];
    const [, price, regularPrice] = prices.at(-1);
    const art = cover && compactCover({ id, slug, cover: storePicture(cover, 768), smallCover: storePicture(cover, 384) });
    return [[position, title, regularPrice || price, checkedAt, art || 0, ...(needsGame[category] ? [category] : [])]];
  });
}

// A capa é achada pelo jogo, e não pela posição: uma nova publicação durante a visita muda as posições.
export function coverBlocks(offers) {
  return Array.from({ length: Math.ceil(offers.length / pageSize) }, (_, block) => Object.fromEntries(
    offers.slice(block * pageSize, (block + 1) * pageSize).map(game => [game.slug, compactCover(game)])));
}

// A capa dos jogos da Nintendo que não têm ficha fica em blocos à parte, que só a busca pede.
// O bloco sai do endereço do jogo, e não da posição: assim ele não muda quando o catálogo ganha um jogo.
// A mesma conta está em public/seguindo.js.
export const catalogBlockCount = 256;

export function catalogBlock(slug) {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i += 1) hash = Math.imul(hash ^ slug.charCodeAt(i), 16777619);
  return (hash >>> 0) % catalogBlockCount;
}

/**
 * O jogo com ficha também entra: a lista de quem a pessoa segue abre sem o catálogo, e pede a capa daqui.
 * @param {string} covers Uma linha por jogo: o endereço dele, uma tabulação e o fim do endereço da capa.
 * @param {string[]} slugs Os jogos fora da vitrine.
 */
export function catalogCoverBlocks(covers, slugs) {
  const wanted = new Set(slugs);
  const blocks = Array.from({ length: catalogBlockCount }, () => ({}));
  for (const line of covers.split('\n')) {
    const [slug, cover] = line.split('\t');
    if (cover && wanted.has(slug)) blocks[catalogBlock(slug)][slug] = cover;
  }
  return blocks;
}
