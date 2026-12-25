import { platformOf } from './lojas.js';

// Jogos diferentes com o mesmo nome.
const namesakes = new Set(['work from home']);
/**
 * O mesmo nome em outro jogo: o Resident Evil 4 de 2005, os Star Wars Battlefront de 2004 e 2005, o Repentance+, que não
 * é o Repentance das outras lojas, e jogos pequenos de nome comum. A ficha deles não usa nada do jogo das outras lojas.
 */
export const apart = new Set(['resident-evil-4-switch', 'star-wars-battlefront-xbox', 'star-wars-battlefront-ii-xbox', 'the-binding-of-isaac-repentance-plus-switch-2',
  'seven-switch', 'downfall-switch', 'needle-in-a-haystack-switch', 'needle-in-a-haystack-2026-switch', 'space-wars-switch', 'parking-simulator-switch',
  'forklift-simulator-switch', 'backrooms-switch', 'dollmaker-switch']);

/** Se o nome não serve para achar o jogo em outra ficha. @param {string} slug @param {string} title */
export const standsAlone = (slug, title) => apart.has(slug) || namesakes.has(gameKey(title));

/** O nome sem o que cada loja acrescenta: marca registrada, console e edição comum. @param {string} title */
export function gameKey(title) {
  return title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/\([^)]*\b(?:xbox|windows|switch|pc)\b[^)]*\)/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\b(?:(?:nintendo )?switch 2 edition|edicao (?:nintendo )?switch 2)\b/g, ' ')
    .replace(/\b(?:(?:for|para)(?: o)? )?(?:nintendo switch(?: 2)?|xbox(?: one| series)?(?: e| and)?(?: xbox)?(?: series)?(?: x s| x| s)?)$/g, ' ')
    .replace(/\b(?:standard edition|edicao (?:padrao|standard)|versao digital)\b(?: d[eo]\b)?/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

/** O nome que acha o jogo em outra loja. O Xbox escreve "(Prévia do Jogo)" no que ainda não está pronto, e a Steam vende a campanha do Halo Infinite à parte. @param {string} title */
export const matchKey = title => gameKey(title).replace(/^halo infinite campanha$/, 'halo infinite').replace(/ (?:previa do jogo|game preview)$/, '');

/**
 * Acha a mesma edição nas outras plataformas. Uma loja chama de pacote o que a outra chama de jogo, e os dois contam como
 * jogo. O conteúdo extra e a melhoria ficam à parte. Nome repetido na mesma plataforma não diz qual é qual e fica de fora.
 * @param {Record<string, { title: string, category: string }>} editions
 */
export function sameGame(editions) {
  /** @type {Map<string, Map<string, string | null>>} */
  const games = new Map();
  const keyOf = (/** @type {string} */ slug) => {
    const { category, title } = editions[slug];
    return `${category === 'bundle' ? 'game' : category}:${matchKey(title)}`;
  };
  for (const slug of Object.keys(editions)) {
    if (standsAlone(slug, editions[slug].title)) continue;
    const key = keyOf(slug);
    const platform = platformOf(slug);
    if (!games.has(key)) games.set(key, new Map());
    const found = games.get(key);
    found?.set(platform, found.has(platform) ? null : slug);
  }
  /** @param {string} slug @returns {string[]} */
  return slug => {
    const found = games.get(keyOf(slug));
    if (!found || found.get(platformOf(slug)) !== slug) return [];
    return [...found.values()].filter(other => other !== null && other !== slug);
  };
}
