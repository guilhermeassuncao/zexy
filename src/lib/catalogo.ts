import index from '../data/eshop.txt?raw';
import { editions } from './edicoes';
import { storeOf, stores } from './lojas.js';
import { getOffers } from './vitrine';

/**
 * Os jogos que a busca alcança fora da vitrine, em ordem alfabética.
 * O índice da Nintendo tem todo o catálogo. Das outras lojas, entram os jogos que já passaram por uma promoção.
 */
export async function catalogueSlugs() {
  const offered = new Set((await getOffers()).map(game => game.slug));
  const catalogue = new Set([...index.trim().split('\n'), ...Object.keys(editions).filter(slug => storeOf(slug) !== stores.nintendo)]);
  return [...catalogue].filter(slug => !offered.has(slug)).sort();
}
