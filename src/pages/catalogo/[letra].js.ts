import type { APIContext } from 'astro';
import { compactList } from '../../lib/busca.js';
import { checkedAt, getLetters, type ListedGame } from '../../lib/vitrine';

// O restante da lista de cada letra, que a página só pede quando a pessoa filtra, ordena ou avança.
export async function getStaticPaths() {
  return (await getLetters()).map(([letra, games]) => ({ params: { letra }, props: { games } }));
}

export function GET({ props }: APIContext<{ games: ListedGame[] }>) {
  return new Response(`window.zexyOffers=${JSON.stringify(compactList(props.games, checkedAt))};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
