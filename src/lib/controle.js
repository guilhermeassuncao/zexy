import { shopeePhoto, valid } from './consoles.js';

// As ofertas dos controles, que o Zexy Engine procura todo dia (engine/controles.py), para as páginas de /controles/.

/**
 * A oferta que um controle mostra. Vale primeiro a de loja no Brasil, com a de fora ao lado quando ela custa menos.
 * @param {any} data o arquivo src/data/controles.json
 * @param {string} key a chave do controle em src/lib/controles/modelos.ts
 * @param {number} now
 */
export function padOffer(data, key, now) {
  const list = data?.controles?.[key];
  if (!Array.isArray(list)) return null;
  const offers = list.flatMap(offer => {
    const checked = valid(offer, now);
    return checked ? [{ ...checked, abroad: offer.de_fora === true, photo: shopeePhoto(offer.foto) }] : [];
  }).sort((a, b) => a.price - b.price);
  const home = offers.find(({ abroad }) => !abroad);
  const abroad = offers.find(({ abroad }) => abroad);
  const main = home ?? abroad;
  if (!main) return null;
  // O Engine põe em primeiro lugar o anúncio com a foto mais limpa.
  const photo = shopeePhoto(list[0]?.foto) ?? main.photo;
  return { ...main, photo, other: home && abroad && abroad.price < home.price ? abroad : null };
}

/** @typedef {NonNullable<ReturnType<typeof padOffer>>} PadOffer */

/**
 * O controle de um nível: o primeiro da lista que tem oferta de loja no Brasil, depois o que tem alguma oferta e, sem nenhuma, o primeiro.
 * @param {string[]} keys
 * @param {(key: string) => PadOffer | null} offerOf
 */
export const pickPad = (keys, offerOf) => keys.find(key => offerOf(key)?.abroad === false) ?? keys.find(offerOf) ?? keys[0];

/** "PC e celular", para dizer onde mais o controle funciona. @param {string[]} names */
export const joined = names => new Intl.ListFormat('pt-BR').format(names);
