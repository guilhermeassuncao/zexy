// O que cada produto é, com as palavras que a pessoa lê. O tipo sai da coleta de cada loja.

/** @type {Record<string, string>} */
export const typeLabels = { game: 'Jogo', dlc: 'Conteúdo extra (DLC)', bundle: 'Pacote', upgrade: 'Pacote de melhoria' };

/** Os tipos presentes em uma lista, para o filtro. @param {{ category: string }[]} games */
export const categoryOptions = games => Object.entries(typeLabels).filter(([type]) => games.some(game => game.category === type));

/**
 * O que não traz o jogo, com a etiqueta do cartão. Quem compra um deles sem ter o jogo fica sem poder jogar.
 * @type {Record<string, string>}
 */
export const needsGame = { dlc: 'DLC · precisa do jogo', upgrade: 'Melhoria · precisa do jogo' };
