// As contas das páginas de gift card (src/pages/gift-cards/). O servidor usa para montar a página, e o navegador, para refazer a conta.

/** Todo cartão vendido no Brasil é múltiplo de R$ 5. */
const step = 5;
/** O maior preço que a calculadora aceita, em reais. */
export const highestPrice = 3000;
export const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Os cartões de uma loja que cobrem o preço com a menor sobra. No empate, vale quem usa menos cartões.
 * @param {number} price quanto falta pagar, em reais @param {number[]} values os cartões que a loja vende
 * @returns {{ cards: number[], total: number, left: number }}
 */
export function cardsFor(price, values) {
  if (!(price > 0)) return { cards: [], total: 0, left: 0 };
  const cents = Math.round(Math.min(price, highestPrice) * 100);
  const goal = Math.ceil(cents / (step * 100));
  const units = values.map(value => value / step).sort((a, b) => b - a);
  // Para cada soma, com quantos cartões ela fecha e qual foi o último a entrar.
  /** @type {({ count: number, last: number } | null)[]} */
  const sums = [{ count: 0, last: 0 }];
  for (let sum = 1; ; sum++) {
    sums[sum] = null;
    for (const unit of units) {
      const before = sums[sum - unit];
      if (before && before.count + 1 < (sums[sum]?.count ?? Infinity)) sums[sum] = { count: before.count + 1, last: unit };
    }
    if (sum < goal || !sums[sum]) continue;
    /** @type {number[]} */
    const cards = [];
    for (let rest = sum; rest > 0; rest -= /** @type {{ last: number }} */ (sums[rest]).last) cards.push(/** @type {{ last: number }} */ (sums[rest]).last * step);
    return { cards: cards.sort((a, b) => b - a), total: sum * step, left: (sum * step * 100 - cents) / 100 };
  }
}

/**
 * O cartão que paga uma assinatura: um valor só, até três vezes, para a pessoa fazer uma compra em vez de várias.
 * Cada cartão a mais só compensa se tirar pelo menos R$ 10 da sobra.
 * @param {number} price @param {number[]} values os cartões que a loja vende
 * @returns {{ value: number, count: number, left: number } | null}
 */
export function oneValueFor(price, values) {
  const options = values.map(value => ({ value, count: Math.ceil(price / value) })).filter(({ count }) => count <= 3)
    .map(({ value, count }) => ({ value, count, left: Math.round((value * count - price) * 100) / 100 }));
  return options.sort((a, b) => a.left + 10 * a.count - (b.left + 10 * b.count))[0] ?? null;
}

/** Os cartões de uma conta por extenso: "R$ 100 + 2 de R$ 30". @param {number[]} cards */
export const cardsText = cards => [...new Set(cards)].map(value => {
  const count = cards.filter(card => card === value).length;
  return `${count > 1 ? `${count} de ` : ''}R$\u00a0${value.toLocaleString('pt-BR')}`;
}).join(' + ');

/**
 * As lojas na ordem de quem deixa menos sobra. @template {{ values: number[] }} Shop
 * @param {number} price @param {Shop[]} shops
 */
export const bestShops = (price, shops) => shops.map(shop => ({ shop, ...cardsFor(price, shop.values) }))
  .sort((a, b) => a.left - b.left || a.cards.length - b.cards.length);

/**
 * Os jogos que cabem juntos num cartão. A lista vem na ordem de destaque da loja: a cesta quer jogo conhecido e pouca sobra.
 * Um jogo que gasta mais de metade do cartão fica de fora, para a cesta não virar um jogo bom e três de enfeite.
 * @template {{ price: number }} Game
 * @param {Game[]} games @param {number} value o valor do cartão @param {number} [count] @returns {Game[] | null}
 */
export function basket(games, value, count = 4) {
  const pool = games.filter(({ price }) => price <= value / 2).slice(0, 26).map((game, rank) => ({ game, rank, cents: Math.round(game.price * 100) }));
  const limit = Math.round(value * 100);
  /** @type {{ picks: typeof pool, score: number } | null} */
  let best = null;
  /** @param {number} from @param {typeof pool} picks @param {number} spent @param {number} ranks */
  const search = (from, picks, spent, ranks) => {
    if (picks.length === count) {
      const score = 1.5 * (limit - spent) / limit + ranks / (count * pool.length);
      if (!best || score < best.score) best = { picks, score };
      return;
    }
    for (let index = from; index < pool.length; index++) {
      if (spent + pool[index].cents <= limit) search(index + 1, [...picks, pool[index]], spent + pool[index].cents, ranks + index);
    }
  };
  search(0, [], 0, 0);
  return best && /** @type {{ picks: typeof pool }} */ (best).picks.map(({ game }) => game);
}
