import checked from '../data/listas.json' with { type: 'json' };
import texts from '../data/vale-a-pena.json' with { type: 'json' };
import { apart, gameKey } from './comparar.js';
import { summaryKey } from './detalhes.js';
import { looseKey, own, sameMaker } from './parecidos.js';

// O texto "Vale a pena jogar?" dos jogos mais famosos, escrito para o Zexy. Ele vale para todas as lojas e edições.
/**
 * @typedef {{ nome: string, vale: string, sim: string[], nao: string[], antes: string | null,
 *   marcas?: string[] }} Worth `marcas` só vem no jogo que não está na Steam, e serve para achar os parecidos
 */
const known = /** @type {Record<string, Worth>} */ (texts);
const sameAs = /** @type {Record<string, string>} */ (checked.mesmoJogo);

/** Fichas com o nome igual ao de outro jogo, e o nome certo: os antigos usam o que a Steam dá a eles, e nos de "+" o sinal some do nome. @type {Record<string, string>} */
const renamed = {
  'resident-evil-4-switch': 'resident evil 4 2005', 'star-wars-battlefront-ii-xbox': 'star wars battlefront ii classic 2005', 'star-wars-battlefront-xbox': 'star wars battlefront classic 2004',
  'picross-s-plus-switch': 'picross s plus', 'hatsune-miku-logic-paint-s-plus-switch': 'hatsune miku logic paint s plus', 'hatsune-miku-logic-paint-s-xbox': 'hatsune miku logic paint s plus',
};
/** O nome do jogo, sem a edição: o mesmo que serve para achar o resumo. @param {string} title @param {string} [slug] */
export const summaryName = (title, slug = '') => renamed[slug] ?? summaryKey(title);
/** O nome do jogo, sem a edição e com as exceções ligadas à mão. @param {string} title @param {string} [slug] */
export const plainName = (title, slug = '') => {
  const name = summaryName(title, slug);
  return own(sameAs, name) ?? name;
};
/** O que está guardado com o nome do jogo ou, sem ele, com o nome sem "Remastered". @template T @param {Record<string, T>} data @param {string} name @returns {T | undefined} */
export const byName = (data, name) => own(data, name) ?? own(data, looseKey(name));
/** Um pacote com texto próprio, como "Cuphead & The Delicious Last Course", vale antes do texto do jogo. @param {string} title @param {string} [slug] */
export const worthOf = (title, slug = '') => own(known, summaryName(title, slug)) ?? byName(known, plainName(title, slug));

/** Fichas em que a Steam só conhece outro jogo de mesmo nome, ou a versão refeita por outra empresa. As marcas de lá não servem. */
const unknown = new Set(['delirium-switch', 'backrooms-premium-edition-switch', 'flashback-switch', 'flashback-xbox', 'clothing-store-simulator-switch']);

/** @typedef {{ marcas: number[], gostaram: number, analises: number, empresas: string[] }} Public o que a Steam sabe do jogo, em src/data/marcas.json */
/** Com tantas análises, o nome é de um jogo conhecido, e a editora diferente é só a da versão de console. */
const famous = 10000;
/**
 * O que a Steam sabe do jogo de uma ficha de qualquer loja, pelo nome. Existem jogos diferentes com o mesmo nome: os que já
 * foram vistos ficam de fora (`apart`), e a nota só pode aparecer com `confere`, que pede a mesma empresa ou um jogo conhecido.
 * @param {Record<string, Public>} data @param {{ slug: string, title: string, makers: (string | null | undefined)[] }} game
 */
export function publicOf(data, { slug, title, makers }) {
  const found = unknown.has(slug) || (apart.has(slug) && !renamed[slug]) ? undefined : byName(data, plainName(title, slug));
  return found && { ...found, confere: found.analises >= famous || sameMaker(found.empresas, makers) || Boolean(worthOf(title, slug)) };
}
/** O nome para um título de seção. A edição ficaria comprida e estranha ali: "Jogos parecidos com Hades Edição Deluxe". @param {string} title @param {string} [slug] */
export const headingName = (title, slug) => worthOf(title, slug)?.nome ?? (summaryKey(title) === gameKey(title) && title.length <= 46 ? title.replace(/\s+/g, ' ').trim() : null);
