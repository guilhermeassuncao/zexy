import checked from '../data/listas.json';
import nintendoFacts from '../data/detalhes-nintendo.json';
import steamFacts from '../data/detalhes-steam.json';
import xboxFacts from '../data/detalhes-xbox.json';
import type { Facts } from './detalhes.js';
import { editions } from './edicoes';
import { lists as definitions, type Catalog, type List } from './listas.js';
import { getSeries } from './series';
import { getGames, type ListedGame } from './vitrine';

// As listas de `listas.js` com os jogos, os preços e as capas do dia.
export type FullList = List & { games: ListedGame[]; onSale: number };

const catalog: Catalog = {
  editions, facts: { ...nintendoFacts, ...xboxFacts, ...steamFacts } as Record<string, Facts>, scores: checked.notasSwitch,
  dubbed: new Set(checked.dublados), coop: new Set(checked.coopSwitch), today: new Date().toISOString().slice(0, 10),
};

async function buildLists(): Promise<FullList[]> {
  const known = await getGames();
  return definitions.map(list => {
    const games = list.picks(catalog).flatMap(({ slug, note, modes }) => known.has(slug) ? [{ ...known.get(slug)!, note, ...(list.modes && { modes }) }] : []);
    return { ...list, games, onSale: games.filter(game => game.price < game.regularPrice).length };
  });
}

let lists: ReturnType<typeof buildLists> | undefined;
export const getLists = () => {
  if (import.meta.env.DEV) return buildLists();
  return lists ??= buildLists();
};

/** Os cartões que levam às listas e às séries. Cada um mostra três capas, e nenhuma se repete entre os cartões. */
export async function getListCards() {
  const all = [
    ...(await getSeries()).map(({ path, label, games, start }) => ({ path, label, total: games.length,
      covers: [...start.map(({ game }) => game), ...games].map(({ name, smallCover }) => ({ name, cover: smallCover })) })),
    ...(await getLists()).map(({ path, label, games }) => ({ path, label, total: games.length, covers: games.slice(0, 60).map(({ title, smallCover }) => ({ name: title, cover: smallCover })) })),
  ];
  const used = new Set<string>();
  const cards = all.map(({ covers, ...card }) => {
    const chosen = covers.filter(({ name }) => !used.has(name)).slice(0, 3);
    for (const { name } of chosen) used.add(name);
    return { ...card, covers: chosen.map(({ cover }) => cover) };
  });
  // As listas são mais procuradas que as séries e vêm primeiro, mas quem tem poucas capas para escolher escolhe antes.
  return [...cards.filter(({ path }) => path.startsWith('/listas/')), ...cards.filter(({ path }) => path.startsWith('/series/'))];
}
