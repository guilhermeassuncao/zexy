import type { APIContext } from 'astro';
import { getOffers } from '../../lib/vitrine';
import { coverBlocks } from '../../lib/busca.js';

export async function getStaticPaths() {
  return coverBlocks(await getOffers()).map((covers, block) => ({ params: { bloco: String(block) }, props: { covers } }));
}

export function GET({ params, props }: APIContext) {
  return new Response(`(window.zexyCovers??={})[${params.bloco}]=${JSON.stringify(props.covers)};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
