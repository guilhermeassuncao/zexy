import marks from '../data/marcas.json';
import shopee from '../data/shopee.json';
import offers from '../data/consoles.json';
import { editions } from './edicoes';
import { guides } from './guias';
import { boxGames, boxOrder, fameOf, type BoxGame } from './midia-fisica.js';
import { publicOf } from './vale-a-pena.js';
import { getGames } from './vitrine';

async function build(): Promise<BoxGame[]> {
  const exclusives = (guides.find(({ slug }) => slug === 'ps5')?.boxes ?? []).flatMap(({ list }) => list);
  return boxOrder(boxGames({ found: shopee, guides: offers, now: Date.now(), editions, sheets: await getGames(), exclusives,
    scoreOf: (slug, title) => fameOf(title, publicOf(marks.jogos, { slug, title, makers: [] })?.analises ?? 0) }));
}

let games: ReturnType<typeof build> | undefined;
/** Os jogos em mídia física à venda, na ordem de destaque. */
export const getBoxGames = () => {
  if (import.meta.env.DEV) return build();
  return games ??= build();
};
