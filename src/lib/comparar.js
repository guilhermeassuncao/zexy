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

/** O nome sem o que cada loja acrescenta: marca registrada, console e edição comum. @param {string} title */
export function gameKey(title) {
  return title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/\([^)]*\b(?:xbox|windows|switch|pc)\b[^)]*\)/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\b(?:nintendo )?switch 2 edition\b/g, ' ')
    .replace(/\b(?:(?:for|para)(?: o)? )?(?:nintendo switch(?: 2)?|xbox(?: one| series)?(?: e| and)?(?: xbox)?(?: series)?(?: x s| x| s)?)$/g, ' ')
    .replace(/\b(?:standard edition|edicao (?:padrao|standard)|versao digital)\b(?: d[eo]\b)?/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

/**
 * Acha a mesma edição nas outras plataformas. Nome repetido na mesma plataforma não diz qual é qual e fica de fora.
 * @param {Record<string, { title: string, category: string }>} editions
 */
export function sameGame(editions) {
  /** @type {Map<string, Map<string, string | null>>} */
  const games = new Map();
  const keyOf = (/** @type {string} */ slug) => `${editions[slug].category}:${gameKey(editions[slug].title)}`;
  for (const slug of Object.keys(editions)) {
    if (apart.has(slug) || namesakes.has(gameKey(editions[slug].title))) continue;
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
