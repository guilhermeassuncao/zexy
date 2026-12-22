const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const day = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' });

/** O Google costuma cortar o que passa disso. */
export const titleLimit = 60;
export const descriptionLimit = 160;

/** @param {string[]} options @param {number} limit */
const firstThatFits = (options, limit) => options.find(text => text.length <= limit) ?? options.at(-1) ?? '';

/**
 * Textos da ficha para a busca e para o link compartilhado. O preço fica fora do título,
 * porque o buscador pode demorar a ler a página de novo; na descrição ele vai com a data final.
 * @param {{ name: string, platform: string, lastPrice: number,
 *   offer?: { price: number, regularPrice: number, endsAt: string } }} game preços em reais
 */
export function gameSeo({ name, platform, lastPrice, offer }) {
  const title = name.replace(/\s+/g, ' ').trim();
  const full = /\bswitch\b/i.test(title) ? title : `${title} para ${platform}`;
  const pageTitle = firstThatFits([
    `${full}: preço e histórico | Zexy Games`, `${full}: preço e histórico`, `${full}: preço`, full,
  ], titleLimit);
  if (!offer) {
    const start = `Último preço de ${full} na Nintendo eShop Brasil: ${money.format(lastPrice)}.`;
    return {
      title: pageTitle, shareTitle: `${title}: preço e histórico`,
      description: firstThatFits([
        `${start} Veja o histórico e siga o jogo para saber quando entrar em promoção.`, `${start} Veja o histórico de preços.`, start,
      ], descriptionLimit),
    };
  }
  const price = money.format(offer.price);
  const discount = Math.round(100 * (1 - offer.price / offer.regularPrice));
  const cut = discount > 0 ? `, ${discount}% de desconto` : '';
  const start = `${full} por ${price}${cut} na eShop Brasil até ${day.format(new Date(offer.endsAt))}.`;
  return {
    title: pageTitle, shareTitle: `${title} por ${price}${discount > 0 ? ` (−${discount}%)` : ''}`,
    description: firstThatFits([
      `${start} Veja o histórico de preços e receba avisos no Telegram.`, `${start} Veja o histórico de preços.`, start,
    ], descriptionLimit),
  };
}

/** Pede à Nintendo a capa em JPG no tamanho do cartão de compartilhamento. @param {string | null} cover */
export function shareImage(cover) {
  const match = cover?.match(/^(https:\/\/assets\.nintendo\.com\/image\/upload\/)[^/]*[_,][^/]*\/(.+)$/);
  return match ? `${match[1]}c_fill,w_1200,h_630,f_jpg,q_auto/${match[2]}` : null;
}

const site = 'https://zexy.com.br';

/** Caminho da página, do início até ela. @param {[name: string, path: string][]} steps */
export const breadcrumbSchema = steps => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [['Zexy Games', '/'], ...steps].map(([name, path], index) => ({
    '@type': 'ListItem', position: index + 1, name, item: site + path,
  })),
});

/**
 * Preço no formato que os buscadores leem. Sem oferta, o preço só vai quando é o cheio:
 * o valor de uma promoção que já acabou enganaria quem busca.
 * @param {{ id: string, slug: string, name: string, description: string, image: string | null, publisher?: string | null,
 *   genres?: string[], store: string, lastPrice: number, lastRegular: number, offer?: { price: number, endsAt: string } }} game
 */
export function productSchema({ id, slug, name, description, image, publisher, genres, store, lastPrice, lastRegular, offer }) {
  const price = offer ? offer.price : lastPrice === lastRegular ? lastPrice : null;
  if (price === null || !image) return null;
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: name.replace(/\s+/g, ' ').trim(), description, image, sku: id,
    url: `${site}/jogos/${slug}/`,
    ...(publisher && { brand: { '@type': 'Brand', name: publisher } }),
    ...(genres?.length && { category: genres.join(', ') }),
    offers: {
      '@type': 'Offer', url: store, price: price.toFixed(2), priceCurrency: 'BRL', availability: 'https://schema.org/InStock',
      ...(offer && { priceValidUntil: new Date(offer.endsAt).toISOString() }),
      seller: { '@type': 'Organization', name: 'Nintendo eShop Brasil' },
    },
  };
}
