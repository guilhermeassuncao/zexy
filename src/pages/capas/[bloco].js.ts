import type { APIContext } from 'astro';
import { getOffers } from '../../lib/vitrine';
import { coverBlocks } from '../../lib/busca.js';
import catalogue from '../../data/offers.json';

export async function getStaticPaths() {
  return coverBlocks(await getOffers()).map((covers, block) => ({ params: { bloco: String(block) }, props: { covers } }));
}

export function GET({ params, props }: APIContext) {
  const payload = JSON.stringify({ checkedAt: catalogue.checkedAt, covers: props.covers });
  return new Response(`(window.zexyCovers??={})[${params.bloco}]=${payload};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
