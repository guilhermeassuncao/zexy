import checked from '../data/listas.json';
import needs from '../data/requisitos-steam.json';
import xbox from '../data/xbox.json';
import nintendoFacts from '../data/detalhes-nintendo.json';
import steamFacts from '../data/detalhes-steam.json';
import xboxFacts from '../data/detalhes-xbox.json';
import type { Facts } from './detalhes.js';
import { editions } from './edicoes';
import { letterOrder, listTabs, lists as definitions, nameOf, waitingFor, type Catalog, type List } from './listas.js';
import type { Requirements } from './requisitos.js';
import { getTops, tops } from './melhores';
import { getSeries } from './series';
import { getGames, getLetters, type ListedGame } from './vitrine';

// As listas de `listas.js` com os jogos, os preços e as capas do dia.
/** `total` conta cada jogo uma vez, mesmo com um cartão para cada loja e edição. */
export type FullList = List & { games: ListedGame[]; total: number; onSale: number };

const catalog: Catalog = {
  plans: { ...Object.fromEntries((xbox.games as { slug: string; plans?: string[] }[]).flatMap(({ slug, plans }) => plans ? [[slug, plans]] : [])), ...xbox.included },
  needs: needs as Record<string, Requirements>,
  editions, facts: { ...nintendoFacts, ...xboxFacts, ...steamFacts } as Record<string, Facts>, scores: checked.notasSwitch,
  dubbed: new Set(checked.dublados), coop: new Set(checked.coopSwitch), today: new Date().toISOString().slice(0, 10),
  voiced: new Set(checked.dubladosSwitch), coopPeople: checked.pessoasNoCoop, sameAs: checked.mesmoJogo,
  packs: new Set(checked.pacotes), hidden: new Set(checked.foraDasListas), mixed: new Set(checked.foraDosMelhores),
};

async function buildLists(): Promise<FullList[]> {
  const known = await getGames();
  return definitions.map(list => {
    const games = list.picks(catalog).flatMap(({ slug, note, modes }) => {
      if (!known.has(slug)) return [];
      // Quem ainda não pode jogar precisa saber disso antes de qualquer outra coisa.
      const release = waitingFor(catalog, slug)?.split('-').reverse().join('/');
      return [{ ...known.get(slug)!, note: release ? `Pré-venda, sai em ${release}` : note, ...(list.tabs && { modes }),
        // Nesta lista a nota já diz os planos, e o cartão repetiria "Incluído no Game Pass".
        ...(list.tabs === listTabs.pass && { plans: [] }) }];
    });
    const count = (some: ListedGame[]) => new Set(some.map(({ slug }) => nameOf(catalog, slug))).size;
    return { ...list, games, total: count(games), onSale: count(games.filter(game => game.price < game.regularPrice)) };
  });
}

/** As páginas dos melhores jogos: as três de loja, a do PS5, a do ano e a de todos os tempos. */
export const bestPages = [...definitions.filter(({ group }) => group === 'melhores'), ...tops].map(({ path, short }) => ({ path, short }));

let lists: ReturnType<typeof buildLists> | undefined;
export const getLists = () => {
  if (import.meta.env.DEV) return buildLists();
  return lists ??= buildLists();
};

export interface Letter { initial: string; /** Os mais conhecidos primeiro. */ games: ListedGame[]; /** De A a Z. */ sorted: ListedGame[]; names: string[]; total: number }

/** As páginas de A a Z. Quem procura "jogos com V" quer nomes que conhece, e a ordem alfabética começava pelos desconhecidos. */
async function buildFamousLetters(): Promise<Letter[]> {
  const known = await getGames();
  return (await getLetters()).map(([initial, sorted]) => {
    const { slugs, names, total } = letterOrder(sorted.map(({ slug }) => slug), catalog);
    return { initial, sorted, games: slugs.map(slug => known.get(slug)!), names, total };
  });
}

let letters: ReturnType<typeof buildFamousLetters> | undefined;
export const getFamousLetters = () => {
  if (import.meta.env.DEV) return buildFamousLetters();
  return letters ??= buildFamousLetters();
};

/** Os cartões que levam às listas e às séries. Cada um mostra três capas, ou menos na série curta, e nenhuma se repete. A série que só existe no PS5 não tem capa. */
export async function getListCards() {
  const all = [
    ...(await getSeries()).map(({ path, label, games, packs, start, timeline }) => ({ path, label, total: games.length || (timeline?.branches.flatMap(branch => branch.games).length ?? 0),
      covers: [...start.map(({ game }) => game), ...games, ...packs].map(({ name, smallCover }) => ({ name, cover: smallCover })) })),
    ...(await getLists()).map(({ path, label, games, total }) => ({ path, label, total, covers: games.slice(0, 60).map(({ title, smallCover }) => ({ name: title, cover: smallCover })) })),
    ...(await getTops()).map(({ path, label, games }) => ({ path, label, total: games.length, covers: games.flatMap(({ name, cover }) => cover ? [{ name, cover }] : []) })),
  ];
  const used = new Set<string>();
  const cards = all.map(({ covers, ...card }) => {
    const chosen = covers.filter(({ name }, index) => !used.has(name) && covers.findIndex(other => other.name === name) === index).slice(0, 3);
    for (const { name } of chosen) used.add(name);
    return { ...card, covers: chosen.map(({ cover }) => cover) };
  });
  // As listas são mais procuradas que as séries e vêm primeiro, mas quem tem poucas capas para escolher escolhe antes.
  return [...cards.filter(({ path }) => path.startsWith('/listas/')), ...cards.filter(({ path }) => path.startsWith('/series/'))];
}
