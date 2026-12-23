import { platformOf } from './lojas.js';

const collator = new Intl.Collator('pt-BR', { numeric: true });

/** @param {Record<string, { title: string }>} history */
export function byInitial(history) {
  /** @type {Map<string, { slug: string, title: string, platform: string }[]>} */
  const groups = new Map();
  for (const [slug, edition] of Object.entries(history)) {
    const title = edition.title.trim();
    // Ignora acentos, aspas e símbolos do começo do nome.
    const first = title.normalize('NFD').match(/[a-z0-9]/i)?.[0].toLowerCase() ?? '0';
    const initial = /\d/.test(first) ? '0-9' : first;
    if (!groups.has(initial)) groups.set(initial, []);
    groups.get(initial)?.push({ slug, title, platform: platformOf(slug) });
  }
  for (const games of groups.values()) games.sort((a, b) => collator.compare(a.title, b.title) || a.slug.localeCompare(b.slug));
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}
