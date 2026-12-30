import { cheapestFirst, gearOffer, padOffer } from '../controle.js';
import { soldAt } from '../shopee.js';

/**
 * O que a conta do console mostra em um gasto. Vale o preço que o site tem hoje; sem ele, vale o escrito no guia (`price`), que fica como
 * reserva para quando a oferta vencer com a página aberta. Só entra oferta de loja no Brasil: a de fora demora e pode pagar imposto.
 * @param {import('./tipos').Cost} cost
 * @param {{ pads: unknown, gear: unknown, game?: { full: number, sale?: { price: number, regularPrice: number, endsAt: string, discount: number } } }} today
 *   controles.json, acessorios.json e, se o gasto for um jogo com ficha, o preço dele
 * @param {number} now
 */
export function costToday(cost, { pads, gear, game }, now) {
  const offers = (cost.offers ?? []).flatMap(key => {
    const offer = padOffer(pads, key, now) ?? gearOffer(gear, key, now);
    // No produto vendido por tipo, o cartão mostra o mais vendido e traz o mais em conta ao lado.
    return [offer, offer?.other].flatMap(found => found?.abroad === false ? [{ key, offer: found }] : []);
  });
  const [best] = cheapestFirst(offers);
  // Com chave de oferta, o preço escrito é de uma loja, e não da fabricante: a pessoa precisa saber disso.
  const later = cost.offers ? 'Preço visto em loja brasileira' : '';
  if (best) {
    const { price, from, expiresAt } = best.offer;
    return { price, reserve: cost.price, until: expiresAt, source: `${from ? 'A partir desse preço n' : 'N'}${soldAt(best.offer).slice(1)}`, later,
      href: `${cost.page}#${best.key}`, action: 'Ver oferta' };
  }
  const reserve = game?.full ?? cost.price;
  const href = cost.game && game ? `/jogos/${cost.game}/` : cost.page ?? null;
  const action = cost.game && game ? 'Ver o jogo' : cost.offers ? 'Ver opções' : 'Ver planos';
  if (game?.sale) return { price: game.sale.price, reserve: game.sale.regularPrice, until: Date.parse(game.sale.endsAt), source: `Em promoção, com ${game.sale.discount}% de desconto`, later: '', href, action };
  return { price: reserve, reserve, until: null, source: later, later, href, action };
}
