// Os filtros da vitrine, na ordem da tela. `param` é o nome no endereço, o mesmo que public/portal.js lê e grava.

/**
 * @param {{ genres?: string[], categories?: string[][], plans?: string[], modes?: string[][], fullPrice?: boolean }} lists as opções que mudam
 *   com as ofertas do dia; `modes` só vai na lista de jogar junto, e `fullPrice` diz que a lista traz jogos fora de promoção
 */
export const filterGroups = ({ genres = [], categories = [], plans = [], modes = [], fullPrice = false } = {}) => [
  { key: 'platform', param: 'console', label: 'Plataforma', options: [['all', 'Todas as plataformas'], ['Nintendo', 'Switch e Switch 2'], ['Switch', 'Nintendo Switch'], ['Switch 2', 'Nintendo Switch 2'], ['Xbox', 'Xbox'], ['Steam', 'PC (Steam)']] },
  ...(modes.length ? [{ key: 'mode', param: 'modo', label: 'Como jogar', options: [['', 'De qualquer jeito'], ...modes] }] : []),
  { key: 'discount', param: 'desconto', label: 'Desconto', options: [...(fullPrice ? [['', 'Com ou sem desconto'], ['1', 'Só em promoção']] : [['', 'Qualquer desconto']]), ['25', '25% ou mais'], ['50', '50% ou mais'], ['75', '75% ou mais'], ['90', '90% ou mais']] },
  { key: 'genre', param: 'genero', label: 'Gênero', options: [['', 'Todos os gêneros'], ...genres.map(genre => [genre, genre])] },
  { key: 'plan', param: 'assinatura', label: 'Assinatura no Xbox', options: [['', 'Todos os jogos'], ...plans.map(plan => [plan, plan])] },
  { key: 'category', param: 'tipo', label: 'Tipo de produto', options: [['', 'Todos os tipos'], ...categories] },
  { key: 'price', param: 'preco', label: 'Preço', options: [['', 'Qualquer preço'], ['20', 'Até R$ 20'], ['50', 'Até R$ 50'], ['100', 'Até R$ 100'], ['200', 'Até R$ 200'], ['200+', 'Acima de R$ 200']] },
];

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
