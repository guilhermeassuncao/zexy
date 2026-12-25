// Os filtros da vitrine, na ordem da tela. `param` é o nome no endereço, o mesmo que public/portal.js lê e grava.

/**
 * As plataformas em que há jogo de cada gênero. Cada loja usa os próprios nomes, e a vitrine esconde o que daria zero.
 * A leitura fica em `genreFits`, de public/seguindo.js. @param {{ platform: string, genres: string[] }[]} games
 */
export function genrePlatforms(games) {
  /** @type {Record<string, string[]>} */
  const found = {};
  for (const { platform, genres } of games) for (const genre of genres) if (!(found[genre] ??= []).includes(platform)) found[genre].push(platform);
  return found;
}

/**
 * @param {{ genres?: string[], categories?: string[][], plans?: string[], modes?: string[][], fullPrice?: boolean, memberOffers?: number }} lists
 *   as opções que mudam com as ofertas do dia; `modes` só vai na lista de jogar junto, `fullPrice` diz que a lista traz jogos fora de
 *   promoção, e `memberOffers` conta as ofertas que só quem assina paga
 */
export const filterGroups = ({ genres = [], categories = [], plans = [], modes = [], fullPrice = false, memberOffers = 0 } = {}) => [
  { key: 'platform', param: 'console', label: 'Plataforma', options: [['all', 'Todas as plataformas'], ['Nintendo', 'Switch e Switch 2'], ['Switch', 'Nintendo Switch'], ['Switch 2', 'Nintendo Switch 2'], ['Xbox', 'Xbox'], ['Steam', 'PC (Steam)']] },
  ...(modes.length ? [{ key: 'mode', param: 'modo', label: 'Como jogar', options: [['', 'De qualquer jeito'], ...modes] }] : []),
  { key: 'discount', param: 'desconto', label: 'Desconto', options: [...(fullPrice ? [['', 'Com ou sem desconto'], ['1', 'Só em promoção']] : [['', 'Qualquer desconto']]), ['25', '25% ou mais'], ['50', '50% ou mais'], ['75', '75% ou mais'], ['90', '90% ou mais']] },
  { key: 'genre', param: 'genero', label: 'Gênero', options: [['', 'Todos os gêneros'], ...genres.map(genre => [genre, genre])] },
  { key: 'plan', param: 'assinatura', label: 'Assinatura no Xbox', options: [['', 'Sem assinatura'], ...plans.map(plan => [plan, plan])],
    note: memberOffers > 0 ? `Quem assina tem mais ${memberOffers.toLocaleString('pt-BR')} ${memberOffers === 1 ? 'oferta' : 'ofertas'}. Escolha o seu plano.` : '' },
  { key: 'category', param: 'tipo', label: 'Tipo de produto', options: [['', 'Todos os tipos'], ...categories] },
  { key: 'price', param: 'preco', label: 'Preço', options: [['', 'Qualquer preço'], ['20', 'Até R$ 20'], ['50', 'Até R$ 50'], ['100', 'Até R$ 100'], ['200', 'Até R$ 200'], ['200+', 'Acima de R$ 200']] },
];

/**
 * Se o jogo cabe no gênero, no preço e no desconto com que a página abre. É a conta de `matchingGames`, de public/portal.js.
 * @param {{ genres: string[], price: number, discount: number }} game @param {Record<string, { value: string }>} chosen
 */
export const fitsChosen = ({ genres, price, discount }, { genre, price: limit, discount: least }) => (!genre?.value || genres.includes(genre.value))
  && (!limit?.value || (limit.value === '200+' ? price > 200 : price <= Number(limit.value))) && (!least?.value || discount >= Number(least.value));

/**
 * O que está escolhido em um endereço como "console=Xbox&preco=50", com o texto de cada escolha.
 * @param {string} search @param {ReturnType<typeof filterGroups>} groups @returns {Record<string, { value: string, label: string }>}
 */
export function chosenFilters(search, groups) {
  const params = new URLSearchParams(search);
  return Object.fromEntries(groups.flatMap(({ key, param, options }) => {
    const option = options.find(([value]) => value === params.get(param));
    return option ? [[key, { value: option[0], label: option[1] }]] : [];
  }));
}
