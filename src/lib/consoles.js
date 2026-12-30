import { cardPrice, oncePerSeller, soldAt, storeLink } from './shopee.js';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Os consoles que têm página, na ordem do menu. As ofertas usam a mesma chave no Zexy Engine (engine/consoles.py). */
export const consolePages = ['switch-2', 'switch', 'ps5', 'xbox-series-x', 'xbox-series-s'];

/** O pedaço de endereço de um nome: "Switch padrão" vira "switch-padrao". @param {string} name */
export const kebab = name => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Uma oferta do Zexy Engine com os campos combinados e no prazo, ou nada. @param {any} offer @param {number} now */
export function valid(offer, now) {
  const link = storeLink(offer?.afiliado);
  const seenAt = Date.parse(offer?.visto_em);
  const expiresAt = Date.parse(offer?.vence_em);
  if (!link || !(seenAt <= now) || !(expiresAt > now) || typeof offer.loja !== 'string' || !offer.loja.trim()
    || !Number.isSafeInteger(offer.preco_centavos) || offer.preco_centavos <= 0) return null;
  return {
    seller: /** @type {string} */ (offer.loja.trim()), price: offer.preco_centavos / 100, ...link, card: cardPrice(offer, link.store), seenAt, expiresAt,
    notes: /** @type {string[]} */ (Array.isArray(offer.avisos) ? offer.avisos.filter((/** @type {unknown} */ note) => typeof note === 'string') : []),
  };
}

/**
 * As ofertas de um console, da mais barata para a mais cara. O Zexy Engine só manda aparelho novo de loja de confiança.
 * Uma oferta com campo fora do combinado, ou vencida, fica de fora.
 * @param {any} data o arquivo src/data/consoles.json
 * @param {string} slug
 * @param {number} now
 */
export function consoleOffers(data, slug, now) {
  const list = data?.consoles?.[slug];
  if (!Array.isArray(list)) return [];
  return oncePerSeller(list.flatMap(offer => {
    const checked = valid(offer, now);
    if (!checked || typeof offer.modelo !== 'string') return [];
    // O Engine manda "A confirmar" quando há um pacote e o título não diz qual é o jogo.
    const unknown = offer.jogo === 'A confirmar';
    const game = typeof offer.jogo === 'string' && !unknown ? /** @type {string} */ (offer.jogo) : null;
    const bundle = game ? `com ${game}` : unknown ? 'em pacote (veja no anúncio o que vem junto)' : null;
    return [{ ...checked, model: /** @type {string} */ (offer.modelo), game, bundle }];
  }), ({ model, bundle }) => `${model} ${bundle}`);
}

const photo = /^https:\/\/cf\.shopee\.com\.br\/file\/[A-Za-z0-9_-]+$/;
const kabumPhoto = /^https:\/\/images\d{0,2}\.kabum\.com\.br\/produtos\/fotos\/[\w./-]+\.(?:jpe?g|png|webp)$/;
/** A foto do anúncio, no tamanho do cartão. A KaBuM! só tem um tamanho. @param {unknown} url */
export const storePhoto = url => typeof url !== 'string' ? null : photo.test(url) ? `${url}@resize_w450_nl.webp` : kabumPhoto.test(url) ? url : null;

/**
 * A oferta de um jogo em caixa, com a foto da loja, para o console que não tem loja digital no site.
 * @param {any} data o arquivo src/data/consoles.json
 * @param {string} slug
 * @param {string} key a chave do jogo no Zexy Engine (engine/caixas.py)
 * @param {number} now
 */
export function boxOffer(data, slug, key, now) {
  const offer = data?.caixas?.[slug]?.[key];
  const checked = valid(offer, now);
  const picture = storePhoto(offer?.foto);
  return checked && picture ? { ...checked, photo: picture } : null;
}

/**
 * O que um quadro de preço mostra agora e depois que cada oferta vencer, para src/scripts/ofertas.js: [fim, rótulo, preço, detalhe].
 * @param {ReturnType<typeof consoleOffers>} offers
 * @param {{ price: number, label: string, detail: string }} fallback
 * @returns {[number | null, string, string, string][]}
 */
export const currentOffers = (offers, fallback) => [
  ...offers.map(({ expiresAt, game, bundle, price, seller, store }) => /** @type {[number, string, string, string]} */ (
    [expiresAt, game ? 'Com jogo, a partir de' : bundle ? 'Em pacote, a partir de' : 'A partir de', money.format(price), soldAt({ seller, store })])),
  [null, fallback.label, money.format(fallback.price), fallback.detail]];

/**
 * O que mostrar quando não há oferta: o preço sugerido ou, sem ele, o último preço visto.
 * @param {import('./guias/tipos.ts').ConsoleGuide} guide
 */
export function priceWithoutOffer(guide) {
  const suggested = Object.values(guide.suggested)[0];
  if (suggested) return { price: suggested, label: 'Preço sugerido', detail: 'Sem oferta de loja de confiança agora' };
  const { price, where, on } = /** @type {NonNullable<typeof guide.seen>} */ (guide.seen);
  return { price, label: 'Novo, visto a', detail: `${where}, em ${on.split('-').reverse().slice(0, 2).join('/')}. Sem oferta de loja de confiança agora` };
}
