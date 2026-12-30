import { storePhoto, valid } from './consoles.js';
import { oncePerSeller } from './shopee.js';

// As ofertas dos controles e dos acessórios, que o Zexy Engine procura todo dia (engine/controles.py e engine/acessorios.py).

/**
 * A oferta que um produto mostra. Vale primeiro a de loja no Brasil, com a de fora ao lado quando ela custa menos.
 * Num tipo de produto, como a base ou a película, cada anúncio é um produto diferente. O Engine os manda com o número de vendas, do mais
 * vendido para o menos vendido: a página mostra o primeiro e, ao lado, o mais em conta.
 * `rival` é o melhor preço da outra loja: o da Shopee, quando vale o da KaBuM!, ou o contrário.
 * @param {unknown} list as ofertas do produto, como o Zexy Engine mandou
 * @param {number} now
 */
export function shopOffer(list, now) {
  if (!Array.isArray(list)) return null;
  const offers = list.flatMap(offer => {
    const checked = valid(offer, now);
    return checked ? [{ ...checked, abroad: offer.de_fora === true, photo: storePhoto(offer.foto), from: offer.varios_precos === true,
      sold: Number.isSafeInteger(offer.vendas) ? /** @type {number} */ (offer.vendas) : null }] : [];
  });
  const kind = offers.some(({ sold }) => sold !== null);
  const cheapest = oncePerSeller(offers);
  const home = (kind ? offers : cheapest).find(({ abroad }) => !abroad);
  const away = (kind ? offers : cheapest).find(({ abroad }) => abroad);
  const main = home ?? away;
  if (!main) return null;
  if (kind) {
    const cheaper = cheapest.find(({ abroad }) => abroad === main.abroad);
    return { ...main, rival: null, other: cheaper && cheaper.price < main.price ? cheaper : null };
  }
  const rival = oncePerSeller(offers.filter(({ abroad }) => !abroad)).find(({ store }) => home && store !== home.store) ?? null;
  // O Engine põe em primeiro lugar o anúncio com a foto mais limpa.
  return { ...main, rival, photo: storePhoto(list[0]?.foto) ?? main.photo, other: home && away && away.price < home.price ? away : null };
}

/** A oferta de um controle. @param {any} data o arquivo src/data/controles.json @param {string} key a chave em src/lib/controles/modelos.ts @param {number} now */
export const padOffer = (data, key, now) => shopOffer(data?.controles?.[key], now);
/** A oferta de um acessório. @param {any} data o arquivo src/data/acessorios.json @param {string} key a chave em src/lib/acessorios/produtos.ts @param {number} now */
export const gearOffer = (data, key, now) => shopOffer(data?.acessorios?.[key], now);

/** @typedef {NonNullable<ReturnType<typeof shopOffer>>} ShopOffer */
/** @typedef {ShopOffer} PadOffer */

/**
 * O controle de um nível: o primeiro da lista que tem oferta de loja no Brasil, depois o que tem alguma oferta e, sem nenhuma, o primeiro.
 * @param {string[]} keys
 * @param {(key: string) => PadOffer | null} offerOf
 */
export const pickPad = (keys, offerOf) => keys.find(key => offerOf(key)?.abroad === false) ?? keys.find(offerOf) ?? keys[0];

/**
 * Do mais barato para o mais caro. O que está sem oferta vai para o fim.
 * @template {{ offer: ShopOffer | null }} Item
 * @param {Item[]} items
 */
export const cheapestFirst = items => [...items].sort((a, b) => (a.offer?.price ?? Number.MAX_VALUE) - (b.offer?.price ?? Number.MAX_VALUE));

/**
 * O controle do nível "Mais barato": o de menor preço de loja no Brasil. Sem nenhum, vale a regra dos outros níveis.
 * @param {string[]} keys
 * @param {(key: string) => PadOffer | null} offerOf
 */
export const cheapestPad = (keys, offerOf) =>
  cheapestFirst(keys.map(key => ({ key, offer: offerOf(key) })).filter(({ offer }) => offer?.abroad === false))[0]?.key ?? pickPad(keys, offerOf);

/** "PC e celular", para dizer onde mais o controle funciona. @param {string[]} names */
export const joined = names => new Intl.ListFormat('pt-BR').format(names);
