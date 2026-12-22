import index from '../data/eshop.txt?raw';
import history from '../data/historico.json';
import { getOffers } from '../lib/vitrine';

// A classic script also works when the static build opens via file://.
// Os jogos em oferta já chegam por ofertas.js. Aqui fica só o restante do catálogo.
export async function GET() {
  const offered = new Set((await getOffers()).map(game => game.slug));
  const slugs = index.trim().split('\n').filter(slug => !offered.has(slug)).sort();
  const withDetails = slugs.flatMap((slug, position) => Object.hasOwn(history, slug) ? [position] : []);
  return new Response(`window.eshopIndex=${JSON.stringify(slugs.join('\n'))};window.eshopDetails=${JSON.stringify(withDetails)};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
