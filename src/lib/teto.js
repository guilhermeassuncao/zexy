/**
 * A hospedagem aceita 20 mil arquivos, e cada jogo com ficha é um arquivo. Acima do teto, perdem a página primeiro os
 * conteúdos extras sem oferta e depois os jogos sem oferta cujo preço mudou há mais tempo. Uma oferta ativa sempre tem
 * página. O histórico guarda todos, e os avisos continuam.
 */
export const mostEditions = 18000;

export function withinBudget(editions, active, most = mostEditions) {
  const slugs = Object.keys(editions);
  if (slugs.length <= most) return editions;
  const changedAt = slug => editions[slug].prices.at(-1)?.[0] ?? 0;
  const rank = slug => active.has(slug) ? 0 : editions[slug].category === 'game' ? 1 : 2;
  const kept = new Set(slugs.sort((a, b) => rank(a) - rank(b) || changedAt(b) - changedAt(a)).slice(0, most));
  for (const slug of active) if (slug in editions) kept.add(slug);
  return Object.fromEntries(Object.entries(editions).filter(([slug]) => kept.has(slug)));
}
