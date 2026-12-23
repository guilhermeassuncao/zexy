import index from '../data/eshop.txt?raw';
import { editions } from '../lib/edicoes';
import { storeOf, stores } from '../lib/lojas.js';
import { getOffers } from '../lib/vitrine';

// A classic script also works when the static build opens via file://.
// Os jogos em oferta já chegam por ofertas.js. Aqui fica só o restante do catálogo.
export async function GET() {
  const offered = new Set((await getOffers()).map(game => game.slug));
  // O índice da Nintendo tem todo o catálogo. Das outras lojas, entram os jogos que já passaram por uma promoção.
  const catalogue = new Set([...index.trim().split('\n'), ...Object.keys(editions).filter(slug => storeOf(slug) !== stores.nintendo)]);
  const slugs = [...catalogue].filter(slug => !offered.has(slug)).sort();
  const withDetails = slugs.flatMap((slug, position) => Object.hasOwn(editions, slug) ? [position] : []);
  return new Response(`window.eshopIndex=${JSON.stringify(slugs.join('\n'))};window.eshopDetails=${JSON.stringify(withDetails)};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
