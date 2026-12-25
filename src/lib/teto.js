/**
 * O jogo que o site foi buscar sem depender de oferta: o do `npm run incluir`, que leva a marca `chosen`, e o que entrou a
 * preço cheio. O preço dele quase nunca muda, e sem isto ele seria o primeiro a perder a página.
 * @param {{ chosen?: boolean, category?: string, prices: number[][] }} edition
 */
export const wasChosen = ({ chosen, category, prices: [[, price, regular]] }) => Boolean(chosen) || (category === 'game' && price === regular);

/**
 * A hospedagem aceita 20 mil arquivos, e cada jogo com ficha é um arquivo. Acima do teto, perdem a página primeiro os
 * conteúdos extras sem oferta e depois os jogos sem oferta cujo preço mudou há mais tempo. Os escolhidos (`wasChosen`) são
 * os últimos a sair, e uma oferta ativa sempre tem página. O histórico guarda todos, e os avisos continuam.
 */
export const mostEditions = 18000;

export function withinBudget(editions, active, most = mostEditions) {
  const slugs = Object.keys(editions);
  if (slugs.length <= most) return editions;
  const changedAt = slug => editions[slug].prices.at(-1)?.[0] ?? 0;
  const rank = slug => active.has(slug) ? 0 : wasChosen(editions[slug]) ? 1 : editions[slug].category === 'game' ? 2 : 3;
  const kept = new Set(slugs.sort((a, b) => rank(a) - rank(b) || changedAt(b) - changedAt(a)).slice(0, most));
  for (const slug of active) if (slug in editions) kept.add(slug);
  return Object.fromEntries(Object.entries(editions).filter(([slug]) => kept.has(slug)));
}
