import { compactEditions } from '../lib/busca.js';
import { catalogueSlugs } from '../lib/catalogo';
import { editions } from '../lib/edicoes';

// A classic script also works when the static build opens via file://.
// Os jogos em oferta já chegam por ofertas.js. Aqui fica só o restante do catálogo.
export async function GET() {
  const slugs = await catalogueSlugs();
  return new Response(`window.eshopIndex=${JSON.stringify(slugs.join('\n'))};window.eshopDetails=${JSON.stringify(compactEditions(slugs, editions))};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
