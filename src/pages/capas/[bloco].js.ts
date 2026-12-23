import type { APIContext } from 'astro';
import catalogueCovers from '../../data/capas-nintendo.txt?raw';
import { catalogCoverBlocks, coverBlocks } from '../../lib/busca.js';
import { catalogueSlugs } from '../../lib/catalogo';
import { getMemberOffers, getOffers } from '../../lib/vitrine';

// Os blocos das ofertas têm número. Os do restante do catálogo levam um "c" na frente.
export async function getStaticPaths() {
  const offers = coverBlocks([...await getOffers(), ...await getMemberOffers()]);
  const catalogue = catalogCoverBlocks(catalogueCovers, await catalogueSlugs());
  return [
    ...offers.map((covers, block) => ({ params: { bloco: String(block) }, props: { covers } })),
    ...catalogue.map((covers, block) => ({ params: { bloco: `c${block}` }, props: { covers } })),
  ];
}

export function GET({ params, props }: APIContext) {
  return new Response(`(window.zexyCovers??={})[${JSON.stringify(params.bloco)}]=${JSON.stringify(props.covers)};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
