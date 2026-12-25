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
