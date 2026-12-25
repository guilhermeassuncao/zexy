import { matchKey, standsAlone } from './comparar.js';
import { platformOf } from './lojas.js';
import { plainName } from './vale-a-pena.js';

// "A confirmar" é o jogo de Switch 2 cujo anúncio não diz se a caixa traz cartucho ou cartão-chave.
// A ficha mostra a oferta e avisa disso (PhysicalOffer.astro).
const formats = ['Mídia física', 'Cartão-chave', 'A confirmar'];
const hosts = ['shopee.com.br', 'www.shopee.com.br', 's.shopee.com.br', 'shope.ee'];
// Os consoles em que o Zexy Engine procura a caixa de cada jogo. O PlayStation não tem página no site: a caixa dele aparece
// na página que o jogo tiver.
const consoles = ['Switch', 'Switch 2', 'Xbox', 'PS4', 'PS5'];

/**
 * O link de afiliado, quando ele é mesmo da Shopee.
 * @param {unknown} link
 */
export function shopeeLink(link) {
  const url = typeof link === 'string' && URL.canParse(link) ? new URL(link) : null;
  return url?.protocol === 'https:' && hosts.includes(url.host) ? url.href : null;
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
  const url = shopeeLink(offer.afiliado);
  if (!url) return null;
  return {
    format: offer.formato, seller: offer.loja.trim(), price: offer.preco_centavos / 100, url,
    notes: Array.isArray(offer.avisos) ? offer.avisos.filter(note => typeof note === 'string') : [], seenAt, expiresAt,
    console: consoles.includes(offer.console) ? /** @type {string} */ (offer.console) : null,
  };
}

/**
 * As ofertas da ficha, uma por console. O Engine manda a lista do jogo, com a caixa de cada console em que ele a achou.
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
    if (!offer?.console || seen.has(offer.console)) return [];
    seen.add(offer.console);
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

/**
 * @typedef {NonNullable<ReturnType<typeof physicalOffer>> & { console: string, special?: boolean, common?: boolean }} Box
 *   `common` diz que a ficha é de uma edição especial, e a caixa, da edição comum
 */

/**
 * A caixa mais barata de cada jogo em cada console. Junta as duas buscas do Zexy Engine: a do nome de cada ficha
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
  /** A mais barata de cada console. @param {Box[]} [boxes] @returns {Box[]} */
  const cheapest = (boxes = []) => consoles.flatMap(name => boxes.filter(box => box.console === name).sort((a, b) => a.price - b.price).slice(0, 1));
  /** A oferta sem console, do formato antigo, é do console da ficha. @param {string} slug @returns {Box[]} */
  const own = slug => physicalOffers(found?.ofertas?.[slug], now).map(offer => ({ ...offer, console: offer.console ?? platformOf(slug) }))
    .filter(box => consoles.includes(box.console));
  /** O conteúdo extra e o nome que é de mais de um jogo ficam só com o que a busca achou para eles. @param {string} slug */
  const shares = slug => ['game', 'bundle'].includes(editions[slug]?.category) && !standsAlone(slug, editions[slug].title);

  for (const slug of Object.keys(found?.ofertas ?? {})) if (shares(slug)) add(editions[slug].title, own(slug), slug);
  const titlesOf = (/** @type {string} */ key) => boxTitles[key] ?? [key.replaceAll('-', ' ')];
  for (const [page, name] of Object.entries(boxPages)) for (const [key, offer] of Object.entries(guides?.caixas?.[page] ?? {})) {
    // Essa busca não manda o formato nem o console: é sempre disco, e do console da página.
    const box = physicalOffer({ ...offer, formato: 'Mídia física', console: name }, now);
    if (box) for (const title of titlesOf(key)) add(title, [{ ...box, console: name, special: special.test(offer.titulo) }]);
  }

  return {
    /** As caixas de uma ficha, uma por console. @param {string} slug @returns {Box[]} */
    ofPage(slug) {
      if (!shares(slug)) return cheapest(own(slug));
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
    /** A caixa de um jogo citado na página de um console. @param {string} page @param {string} key a chave do jogo em consoles.json @returns {Box | undefined} */
    ofGuide: (page, key) => cheapest(titlesOf(key).flatMap(title => byEdition.get(editionKey(title)) ?? [])).find(box => box.console === boxPages[page]),
  };
}
