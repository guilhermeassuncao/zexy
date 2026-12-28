import { lastDay } from './agenda.js';
import { discountOf } from './busca.js';
import { stores } from './lojas.js';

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
 * @param {{ name: string, platform: string, store?: import('./lojas.js').Store, lastPrice: number,
 *   offer?: { price: number, regularPrice: number, endsAt: string }, record?: boolean, note?: string, requirements?: boolean, gone?: boolean }} game preços em reais;
 *   `record` diz que a oferta é o menor preço já registrado; `note` é uma frase sobre o jogo, que entra quando cabe;
 *   `requirements` diz que a ficha mostra o que o PC precisa ter; `gone`, que a loja não confirma mais o jogo
 */
export function gameSeo({ name, platform, store = stores.nintendo, lastPrice, offer, record = false, note = '', requirements = false, gone = false }) {
  const title = name.replace(/\s+/g, ' ').trim();
  const full = new RegExp(`\\b${store.console}\\b`, 'i').test(title) ? title : `${title} para ${platform}`;
  const pageTitle = firstThatFits([
    ...(requirements ? [`${full}: preço, histórico e requisitos`, `${full}: preço e requisitos`] : []),
    `${full}: preço e histórico | Zexy Games`, `${full}: preço e histórico`, `${full}: preço`, full,
  ], titleLimit);
  // O preço guardado não vale mais, e esperar uma promoção também não adianta.
  if (gone) {
    const start = `Não achamos ${full} à venda na ${store.inText}.`;
    return { title: pageTitle, shareTitle: `${title}: preço e histórico`,
      description: firstThatFits([`${start} ${note} Veja o histórico de preços e jogos parecidos.`.replace(/ {2}/g, ' '), `${start} Veja o histórico de preços.`, start], descriptionLimit) };
  }
  if (!offer) {
    const start = `Último preço de ${full} na ${store.inText}: ${money.format(lastPrice)}.`;
    return {
      title: pageTitle, shareTitle: `${title}: preço e histórico`,
      description: firstThatFits([
        ...(requirements ? [`${start} ${note} Veja o histórico, os requisitos mínimos e jogos parecidos.`.replace(/ {2}/g, ' ')] : []),
        ...(note ? [`${start} ${note} Veja o histórico e siga o jogo para saber quando baixar.`] : []),
        `${start} Veja o histórico e siga o jogo para saber quando entrar em promoção.`,
        `${start} Veja o histórico de preços.`, start,
      ], descriptionLimit),
    };
  }
  const price = money.format(offer.price);
  const discount = discountOf(offer.price, offer.regularPrice);
  const cut = discount > 0 ? `, ${discount}% de desconto` : '';
  const start = `${full} por ${price}${cut} na ${store.local} até ${day.format(lastDay(offer.endsAt))}.`;
  return {
    title: pageTitle, shareTitle: `${title} por ${price}${discount > 0 ? ` (−${discount}%)` : ''}`,
    description: firstThatFits([
      ...(record && note ? [`${start} É o menor preço já registrado no Zexy. ${note}`] : []),
      ...(record ? [`${start} É o menor preço já registrado no Zexy.`] : []),
      ...(requirements ? [`${start} ${note} Veja o histórico e os requisitos mínimos.`.replace(/ {2}/g, ' ')] : []),
      ...(note ? [`${start} ${note} Veja o histórico de preços.`] : []),
      `${start} Veja o histórico de preços e receba avisos no Telegram.`, `${start} Veja o histórico de preços.`, start,
    ], descriptionLimit),
  };
}

/**
 * A pergunta que as pessoas digitam na busca, respondida com o que o Zexy registrou.
 * @param {{ name: string, platform: string, store: import('./lojas.js').Store, checkedAt: number, points: { time: number, price: number }[],
 *   latest: { price: number, regular: number }, offer?: { price: number, regularPrice: number, endsAt: string } }} game
 *   `points` e `latest` em centavos, `offer` em reais
 */
export function priceAnswer({ name, platform, store, checkedAt, points, latest, offer }) {
  const title = name.replace(/\s+/g, ' ').trim();
  const question = `Quanto custa ${title}${new RegExp(`\\b${store.console}\\b`, 'i').test(title) ? '' : ` no ${platform}`}?`;
  const cents = (/** @type {number} */ value) => money.format(value / 100);
  const low = points.reduce((best, point) => point.price <= best.price ? point : best);
  const record = points.every(point => point.price === low.price)
    ? `O Zexy acompanha este preço desde ${day.format(Math.min(...points.map(point => point.time)))}.`
    : `O menor preço já registrado foi ${cents(low.price)}, em ${day.format(low.time)}.`;
  if (offer) {
    const until = day.format(lastDay(offer.endsAt));
    return { question, record,
      now: `Está por ${money.format(offer.price)} na ${store.local} até ${until}, com ${discountOf(offer.price, offer.regularPrice)}% de desconto. Fora da promoção, custa ${money.format(offer.regularPrice)}.`,
      ended: `A última promoção que o Zexy viu valeu até ${until}. O preço cheio era ${money.format(offer.regularPrice)}.` };
  }
  return { question, record, now: latest.price < latest.regular
    ? `A última promoção que o Zexy viu na ${store.local} foi de ${cents(latest.price)}, e já acabou. O preço cheio era ${cents(latest.regular)}.`
    : `Na última conferência, em ${day.format(checkedAt)}, custava ${cents(latest.price)} na ${store.local}.` };
}

/** O título de uma página comum, com o nome do site quando cabe. @param {string} title */
export const siteTitle = title => firstThatFits([`${title} | Zexy Games`, title], titleLimit);

// "Edição Deluxe" ocupa o espaço de outro jogo e não ajuda quem procura pelo nome.
const special = /\b(?:edi[cç][aã]o|edition|deluxe|ultimate|pacote|bundle|pack)\b/i;

/**
 * Descrição de uma página de promoções. Entram até quatro jogos em destaque, os que couberem.
 * @param {string} start @param {string[]} titles na ordem da página
 */
export function listDescription(start, titles) {
  const list = new Intl.ListFormat('pt-BR');
  const text = (/** @type {string[]} */ names) => names.length ? `${start} Tem ${list.format(names)}.` : start;
  /** @type {string[]} */
  const chosen = [];
  for (const title of titles) {
    const name = title.replace(/\s+/g, ' ').trim();
    if (chosen.length < 4 && name.length > 2 && !special.test(name) && !chosen.includes(name) && text([...chosen, name]).length <= descriptionLimit) chosen.push(name);
  }
  return text(chosen);
}

const site = 'https://zexy.com.br';

/** Caminho da página, do início até ela. @param {[name: string, path: string][]} steps */
export const breadcrumbSchema = steps => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [['Zexy Games', '/'], ...steps].map(([name, path], index) => ({
    '@type': 'ListItem', position: index + 1, name, item: site + path,
  })),
});

/** Quem faz o site. Vai na página inicial e na Sobre, com o mesmo nome e o mesmo símbolo. */
export const organizationSchema = {
  '@context': 'https://schema.org', '@type': 'Organization', '@id': `${site}/#zexy`, name: 'Zexy Games', alternateName: 'Zexy', url: `${site}/`,
  logo: `${site}/favicon.png`, description: 'Projeto independente que mostra promoções e histórico de preços de jogos no Brasil.',
};

/** A lista de jogos de uma página, na ordem em que aparecem. @param {{ title: string, slug: string }[]} games */
export const listSchema = games => games.length ? {
  '@context': 'https://schema.org', '@type': 'ItemList', numberOfItems: games.length,
  itemListElement: games.map(({ title, slug }, index) => ({
    '@type': 'ListItem', position: index + 1, name: title.replace(/\s+/g, ' ').trim(), url: `${site}/jogos/${slug}/`,
  })),
} : null;

/** Quanto tempo sem conferência indica que a loja parou de vender o jogo. */
const staleAfter = 14 * 86400_000;

/**
 * Destaques para a ficha de um jogo sem parecidos. O ID decide onde a escolha começa,
 * para que as fichas não apontem todas para os mesmos jogos e cada uma repita os seus a cada publicação.
 * @template {{ id: string, title: string }} Game
 * @param {Game[]} games @param {string} id @param {number} [count]
 */
export function pickHighlights(games, id, count = 4) {
  let hash = 0;
  for (const letter of id) hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
  /** @type {Game[]} */
  const chosen = [];
  for (let step = 0; step < games.length && chosen.length < count; step++) {
    const game = games[(hash + step) % games.length];
    if (game.id !== id && !chosen.some(({ title }) => title === game.title)) chosen.push(game);
  }
  return chosen;
}

/**
 * Preço no formato que os buscadores leem. Sem oferta, o preço só vai quando é o cheio:
 * o valor de uma promoção que já acabou enganaria quem busca. O jogo que a loja parou de vender deixa de ser
 * conferido, e também fica de fora: `checkedAt` é a última conferência dele, e `newestCheck`, a mais nova da loja.
 * @param {{ id: string, slug: string, name: string, description: string, image: string | null, square?: string | null, publisher?: string | null,
 *   genres?: string[], store: string, seller?: string, lastPrice: number, lastRegular: number, offer?: { price: number, endsAt: string },
 *   checkedAt?: number, newestCheck?: number, preorder?: boolean }} game
 */
export function productSchema({ id, slug, name, description, image, square, publisher, genres, store, seller = stores.nintendo.name, lastPrice, lastRegular, offer, checkedAt = 0, newestCheck = checkedAt, preorder = false }) {
  if (newestCheck - checkedAt > staleAfter) return null;
  const price = offer ? offer.price : lastPrice === lastRegular ? lastPrice : null;
  if (price === null || !image) return null;
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: name.replace(/\s+/g, ' ').trim(), description,
    // A quadrada vem primeiro: é o formato da miniatura no resultado da busca.
    image: square ? [square, image] : image, sku: id,
    url: `${site}/jogos/${slug}/`,
    ...(publisher && { brand: { '@type': 'Brand', name: publisher } }),
    ...(genres?.length && { category: genres.join(', ') }),
    offers: {
      '@type': 'Offer', url: store, price: price.toFixed(2), priceCurrency: 'BRL', availability: `https://schema.org/${preorder ? 'PreOrder' : 'InStock'}`,
      ...(offer && { priceValidUntil: new Date(offer.endsAt).toISOString() }),
      seller: { '@type': 'Organization', name: seller },
    },
  };
}
