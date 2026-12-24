// "A confirmar" é o jogo de Switch 2 cujo anúncio não diz se a caixa traz cartucho ou cartão-chave.
// A ficha mostra a oferta e avisa disso (PhysicalOffer.astro).
const formats = ['Mídia física', 'Cartão-chave', 'A confirmar'];
const hosts = ['shopee.com.br', 'www.shopee.com.br', 's.shopee.com.br', 'shope.ee'];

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
  const url = URL.canParse(offer.afiliado) ? new URL(offer.afiliado) : null;
  if (url?.protocol !== 'https:' || !hosts.includes(url.host)) return null;
  return {
    format: offer.formato, seller: offer.loja.trim(), price: offer.preco_centavos / 100, url: url.href,
    notes: Array.isArray(offer.avisos) ? offer.avisos.filter(note => typeof note === 'string') : [], seenAt, expiresAt,
  };
}
