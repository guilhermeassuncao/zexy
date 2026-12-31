import { matchKey, standsAlone } from './comparar.js';
import { platformOf } from './lojas.js';
import { plainName } from './vale-a-pena.js';

// "A confirmar" é o jogo de Switch 2 cujo anúncio não diz se a caixa traz cartucho ou cartão-chave.
// A ficha mostra a oferta e avisa disso (PhysicalOffer.astro).
const formats = ['Mídia física', 'Cartão-chave', 'A confirmar'];
const hosts = ['shopee.com.br', 'www.shopee.com.br', 's.shopee.com.br', 'shope.ee'];
// O link de afiliado da KaBuM! passa pela Awin. O 17729 é o número da loja lá.
const kabumLink = /^https:\/\/www\.awin1\.com\/pclick\.php\?p=\d+&a=\d+&m=17729$/;
// Os consoles em que o Zexy Engine procura a caixa de cada jogo. O PlayStation não tem página no site: a caixa dele aparece
// na página que o jogo tiver.
const consoles = ['Switch', 'Switch 2', 'Xbox', 'PS4', 'PS5'];

/** @typedef {'Shopee' | 'KaBuM!'} Store */
/**
 * O link de afiliado e a loja dele, quando ele é mesmo da Shopee ou da KaBuM!.
 * @param {unknown} link
 * @returns {{ url: string, store: Store } | null}
 */
export function storeLink(link) {
  const url = typeof link === 'string' && URL.canParse(link) ? new URL(link) : null;
  if (url && kabumLink.test(url.href)) return { url: url.href, store: 'KaBuM!' };
  return url?.protocol === 'https:' && hosts.includes(url.host) ? { url: url.href, store: 'Shopee' } : null;
}

/** O preço da KaBuM! é o do Pix. O do cartão vem à parte, quando é maior. @param {any} offer @param {Store} store */
export const cardPrice = (offer, store) => store === 'KaBuM!' && Number.isSafeInteger(offer.preco_cartao_centavos) && offer.preco_cartao_centavos > offer.preco_centavos
  ? /** @type {number} */ (offer.preco_cartao_centavos) / 100 : null;

/** Quem vende, ao lado do botão que já diz a loja: "na NegociuN" ou "na KaBuM!, no Pix". @param {{ store: Store, seller: string }} offer */
export const soldBy = ({ store, seller }) => store === 'KaBuM!' ? 'na KaBuM!, no Pix' : `na ${seller}`;
/** Quem vende, num texto sem botão: "na NegociuN, pela Shopee". @param {{ store: Store, seller: string }} offer */
export const soldAt = offer => offer.store === 'KaBuM!' ? soldBy(offer) : `${soldBy(offer)}, pela Shopee`;

/**
 * Da mais barata para a mais cara, cada vendedor uma vez. A KaBuM! também tem loja na Shopee, com os mesmos produtos: das duas, fica
 * a mais barata, e no empate, a da própria KaBuM!.
 * @template {{ price: number, store: Store, seller: string }} Offer
 * @param {Offer[]} offers
 * @param {(offer: Offer) => string} [kind] o que separa um produto do outro
 */
export function oncePerSeller(offers, kind = () => '') {
  const seen = new Set();
  return [...offers].sort((a, b) => a.price - b.price || Number(b.store === 'KaBuM!') - Number(a.store === 'KaBuM!')).filter(offer => {
    const key = `${kind(offer)} ${/^kabum\b/i.test(offer.seller) ? 'kabum' : `${offer.store} ${offer.seller}`}`;
    return !seen.has(key) && Boolean(seen.add(key));
  });
}

/**
 * Oferta aprovada no Zexy Engine, pronta para a ficha. Um campo fora do combinado esconde a oferta.
 * @param {any} offer
 * @param {number} now
 */
export function physicalOffer(offer, now) {
  if (!offer || !formats.includes(offer.formato) || typeof offer.loja !== 'string' || !offer.loja.trim()
    || !Number.isSafeInteger(offer.preco_centavos) || offer.preco_centavos <= 0) return null;
  const seenAt = Date.parse(offer.visto_em);
  const expiresAt = Date.parse(offer.vence_em);
  if (!(seenAt <= now) || !(expiresAt > now)) return null;
  const link = storeLink(offer.afiliado);
  if (!link) return null;
  return {
    format: offer.formato, seller: offer.loja.trim(), price: offer.preco_centavos / 100, ...link, card: cardPrice(offer, link.store),
    notes: Array.isArray(offer.avisos) ? offer.avisos.filter(note => typeof note === 'string') : [], seenAt, expiresAt,
    console: consoles.includes(offer.console) ? /** @type {string} */ (offer.console) : null,
  };
}

/**
 * As ofertas da ficha, uma por console em cada loja. O Engine manda a lista do jogo, com a caixa de cada console em que ele a achou.
 * Na lista, a oferta de um console que o site não conhece fica de fora. Até 24/12/2026 o Engine mandava uma oferta só,
 * sem o console, que era sempre o da página: a ficha ainda aceita esse formato, e essa oferta sai com `console: null`.
 * @param {any} entry
 * @param {number} now
 */
export function physicalOffers(entry, now) {
  if (!Array.isArray(entry)) return [physicalOffer(entry, now)].filter(offer => offer !== null);
  const seen = new Set();
  return entry.flatMap(item => {
    const offer = physicalOffer(item, now);
    const key = `${offer?.console} ${offer?.store}`;
    if (!offer?.console || seen.has(key)) return [];
    seen.add(key);
    return [offer];
  });
}

/** As páginas de console com jogos em caixa, em `caixas` de src/data/consoles.json. @type {Record<string, string>} */
const boxPages = { ps5: 'PS5' };
/**
 * O nome do jogo nas fichas, quando ele não é igual à chave da caixa no Zexy Engine (engine/caixas.py). Só valem nomes da mesma
 * edição: no PS5, Ghost of Tsushima só existe na Versão do Diretor, e o GTA V é o que o PC chama de Enhanced.
 * @type {Record<string, string[]>}
 */
const boxTitles = {
  'death-stranding-2': ['Death Stranding 2: On the Beach'],
  'ghost-of-tsushima': ['Ghost of Tsushima Versão do Diretor'],
  'grand-theft-auto-v': ['Grand Theft Auto V', 'Grand Theft Auto V Enhanced'],
  'ratchet-clank-em-uma-outra-dimensao': ['Ratchet & Clank: Em Uma Outra Dimensão'],
  'the-last-of-us-part-i': ['The Last of Us Part I', 'The Last of Us Parte I'],
  'the-last-of-us-part-ii-remastered': ['The Last of Us Part II Remastered', 'The Last of Us Parte II Remastered'],
};
/** O nome com a edição. "Hogwarts Legacy Versão Xbox One" é a edição comum. @param {string} title */
const editionKey = title => matchKey(title).replace(/ versao$/, '');
/** O anúncio que cita uma edição especial não leva o aviso de edição comum. */
const special = /\b(?:complet[ae]|deluxe|definitiv[ae]|gold|goty|game of the year|premium|ultimate)\b/i;
const switch2Edition = /\bswitch 2 edition\b|\bedição (?:nintendo )?switch 2\b/i;

/** O conteúdo extra e o nome que é de mais de um jogo ficam só com o que a busca achou para eles. @param {string} slug @param {{ title: string, category: string } | undefined} edition */
const shares = (slug, edition) => Boolean(edition) && ['game', 'bundle'].includes(/** @type {any} */ (edition).category) && !standsAlone(slug, /** @type {any} */ (edition).title);
/**
 * A chave do jogo no histórico das caixas (src/data/historico-fisico.json). As fichas que mostram as mesmas caixas têm a mesma chave.
 * @param {string} slug @param {{ title: string, category: string }} [edition]
 */
export const boxKey = (slug, edition) => edition && shares(slug, edition) ? editionKey(edition.title) : slug;

/**
 * @typedef {NonNullable<ReturnType<typeof physicalOffer>> & { console: string, special?: boolean, common?: boolean }} Box
 *   `common` diz que a ficha é de uma edição especial, e a caixa, da edição comum
 */

/**
 * A caixa mais barata de cada jogo em cada console, na Shopee e na KaBuM!. Junta as duas buscas do Zexy Engine: a do nome de cada ficha
 * (src/data/shopee.json) e a dos jogos que a página do PS5 cita (src/data/consoles.json). As fichas de mesmo nome mostram as
 * mesmas caixas. A edição especial sem caixa própria mostra a da edição comum do mesmo jogo, com o aviso.
 * @param {any} found o arquivo src/data/shopee.json @param {any} guides o arquivo src/data/consoles.json
 * @param {Record<string, { title: string, category: string }>} editions todas as fichas do site @param {number} now
 */
export function boxFinder(found, guides, editions, now) {
  /** Pelo nome com a edição. @type {Map<string, Box[]>} */
  const byEdition = new Map();
  /** Só as caixas da edição comum, pelo nome do jogo. @type {Map<string, Box[]>} */
  const byGame = new Map();
  /** @param {string} title @param {Box[]} boxes @param {string} [slug] */
  const add = (title, boxes, slug) => {
    const [edition, game] = [editionKey(title), plainName(title, slug)];
    byEdition.set(edition, [...byEdition.get(edition) ?? [], ...boxes]);
    if (edition === game) byGame.set(game, [...byGame.get(game) ?? [], ...boxes]);
  };
  /** Por console, a mais barata de cada loja, com a de menor preço na frente. @param {Box[]} [boxes] @returns {Box[]} */
  const cheapest = (boxes = []) => consoles.flatMap(name => {
    const sorted = oncePerSeller(boxes.filter(box => box.console === name));
    return sorted.filter((box, index) => sorted.findIndex(({ store }) => store === box.store) === index);
  });
  /** A oferta sem console, do formato antigo, é do console da ficha. @param {string} slug @returns {Box[]} */
  const own = slug => physicalOffers(found?.ofertas?.[slug], now).map(offer => ({ ...offer, console: offer.console ?? platformOf(slug) }))
    .filter(box => consoles.includes(box.console));

  /** As que não dividem a caixa com ficha nenhuma. @type {Map<string, Box[]>} */
  const alone = new Map();
  for (const slug of Object.keys(found?.ofertas ?? {})) {
    if (shares(slug, editions[slug])) add(editions[slug].title, own(slug), slug);
    else alone.set(slug, own(slug));
  }
  const titlesOf = (/** @type {string} */ key) => boxTitles[key] ?? [key.replaceAll('-', ' ')];
  for (const [page, name] of Object.entries(boxPages)) for (const [key, offer] of Object.entries(guides?.caixas?.[page] ?? {})) {
    // Essa busca não manda o formato nem o console: é sempre disco, e do console da página.
    const box = physicalOffer({ ...offer, formato: 'Mídia física', console: name }, now);
    if (box) for (const title of titlesOf(key)) add(title, [{ ...box, console: name, special: special.test(offer.titulo) }]);
  }

  return {
    /** As caixas de uma ficha: por console, uma de cada loja, com a mais barata na frente. @param {string} slug @returns {Box[]} */
    ofPage(slug) {
      if (!shares(slug, editions[slug])) return cheapest(own(slug));
      const { title } = editions[slug];
      const [edition, game] = [editionKey(title), plainName(title, slug)];
      const same = cheapest(byEdition.get(edition));
      const common = edition === game ? [] : cheapest(byGame.get(game)).filter(box => !same.some(other => other.console === box.console))
        .map(box => ({ ...box, common: true }));
      return cheapest([...same, ...common]).map(box => {
        const note = box.console === 'Switch' && switch2Edition.test(title) ? 'Versão de Switch: roda no Switch 2, sem as melhorias desta edição'
          : box.common && !box.special && 'Caixa da edição comum';
        return note ? { ...box, notes: [...box.notes, note] } : box;
      });
    },
    /** Todas as caixas de hoje, pela chave do jogo em `boxKey`. @returns {[string, Box[]][]} */
    all: () => [...byEdition, ...alone].map(([key, boxes]) => [key, cheapest(boxes)]),
    /** A caixa de um jogo citado na página de um console. @param {string} page @param {string} key a chave do jogo em consoles.json @returns {Box | undefined} */
    ofGuide: (page, key) => cheapest(titlesOf(key).flatMap(title => byEdition.get(editionKey(title)) ?? [])).find(box => box.console === boxPages[page]),
  };
}
