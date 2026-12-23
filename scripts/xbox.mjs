import { setTimeout } from 'node:timers/promises';

// A loja do Xbox monta a página de ofertas com esta consulta pública, em blocos de 25 jogos.
const listing = 'https://emerald.xboxservices.com/xboxcomfd/browse?locale=pt-BR';
const channel = 'DynamicChannel.GameDeals';
const channelKey = 'BROWSE_CHANNELID=DYNAMICCHANNEL.GAMEDEALS_FILTERS=';
const products = 'https://displaycatalog.mp.microsoft.com/v7.0/products';
const productsPerRequest = 20;
// Um prazo de séculos é um preço fixo com cara de desconto.
const longestDeal = 400 * 86400000;

const consoleNames = { XboxSeriesX: 'Xbox Series X|S', XboxOne: 'Xbox One' };
/** Nomes curtos, iguais aos que a vitrine já usa. */
const genreNames = {
  'Ação e aventura': 'Ação e aventura', 'Jogos de tiros': 'Tiro', RPG: 'RPG', 'Simulação': 'Simulação', 'Corrida e voo': 'Corrida',
  'Estratégia': 'Estratégia', 'Família e crianças': 'Família', Plataforma: 'Plataforma', Luta: 'Luta', Esportes: 'Esporte',
  'Clássicos': 'Clássicos', Desafios: 'Quebra-cabeça', 'Cartas e tabuleiro': 'Jogos de mesa',
  'Arena de batalha online para vários jogadores': 'MOBA', Educativo: 'Educativo', Palavras: 'Palavras', 'Música': 'Música',
};

export const productPattern = /^[A-Z0-9]{12}$/;
export const slugPattern = /^[a-z0-9-]+-xbox$/;
export const productUrl = id => `https://www.xbox.com/pt-BR/games/store/jogo/${id}`;

/** "01/07/2027 09:59:59" vem em UTC, com o mês primeiro. */
export function endOf(text) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}:\d{2})$/.exec(text ?? '');
  const time = match ? Date.parse(`${match[3]}-${match[1]}-${match[2]}T${match[4]}Z`) : NaN;
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

// "para Xbox One e Xbox Series X|S" no fim do nome repete o que o cartão e o endereço já dizem.
const platformTail = /\s*[-–(]?\s*(?:\b(?:para|for)\s+(?:o\s+)?)?(?:\bxbox(?:\s+(?:one|series(?:\s+x)?(?:\s*[|/]\s*s)?))?\s*(?:(?:\be\b|\band\b|[&/,+])\s*)?)+\)?$/i;
const clean = text => text.replace(/[™®©]/g, '').replace(/\s+/g, ' ').trim();
const withoutPlatform = title => title.replace(platformTail, '') || title;
export function titleOf(text) {
  const title = clean(text);
  const [tail = ''] = title.match(platformTail) ?? [];
  // A loja vende algumas versões separadas para o One e para o Series, e só o nome diz qual é qual.
  return /one/i.test(tail) !== /series/i.test(tail) ? title : withoutPlatform(title);
}

const cents = value => Math.round(value * 100);

function validPrice(price, regularPrice) {
  return Number.isFinite(price) && Number.isFinite(regularPrice) && price >= 0 && regularPrice > 0 && price <= regularPrice
    && Number.isSafeInteger(cents(regularPrice));
}

const imageUrl = url => /^https:\/\/store-images\.s-microsoft\.com\/image\/[a-zA-Z0-9.-]+$/.test(url) ? url : null;
const coverOf = (images = {}) => imageUrl((images.superHeroArt ?? images.boxArt ?? images.poster)?.url);

function categoryOf({ productKind, title }) {
  if (productKind !== 'Game') return 'dlc';
  return /\b(bundle|pacote|cole[cç][aã]o|collection|trilogy|trilogia)\b/i.test(title) ? 'bundle' : 'game';
}

/** Só entra promoção em reais, com prazo, para Xbox, e que qualquer pessoa pode comprar sem assinatura. */
export function readDeal(product, now = Date.now()) {
  const { productId: id, title, publisherName, releaseDate, contentRating, availableOn = [], specificPrices } = product;
  const consoles = Object.keys(consoleNames).filter(key => availableOn.includes(key)).map(key => consoleNames[key]);
  const open = (specificPrices?.purchaseable ?? []).filter(item => item.currency === 'BRL'
    && item.eligibilityInfo?.eligibility === 'None' && item.availabilityActions?.includes('Purchase')
    && validPrice(item.listPrice, item.msrp));
  const best = open.sort((a, b) => a.listPrice - b.listPrice)[0];
  const endsAt = endOf(best?.endDateUtc);
  const ends = Date.parse(endsAt);
  if (!productPattern.test(id) || typeof title !== 'string' || !title.trim() || !consoles.length || !best
    || best.listPrice >= best.msrp || !(ends > now) || ends > now + longestDeal) return null;
  const released = typeof releaseDate === 'string' ? releaseDate.slice(0, 10) : '';
  const rating = contentRating?.boardName === 'DJCTQ' ? contentRating.rating : null;
  return {
    id, title: titleOf(title), price: best.listPrice, regularPrice: best.msrp, endsAt,
    cover: coverOf(product.images), publisher: publisherName?.trim() || null, category: categoryOf(product), consoles,
    genres: [...new Set((product.categories ?? []).flatMap(name => genreNames[name] ?? []))],
    ...(/^(19|20)\d{2}-\d{2}-\d{2}$/.test(released) && { released }),
    ...(typeof rating === 'string' && rating && { ageRating: rating }),
  };
}

async function withRetry(operation, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === attempts) throw error;
      await setTimeout(attempt * 3000);
    }
  }
}

async function request(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(30000), redirect: 'error' });
  if (!response.ok) throw new Error(`A loja do Xbox respondeu HTTP ${response.status}.`);
  return response.json();
}

function cursorOf(encoded) {
  if (!encoded) return { more: false };
  const { HasMore: more, TotalCount: total } = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
  return { more: more === true, total };
}

export async function publishedDeals({ pause = 100, onPage } = {}) {
  const found = new Map();
  let total;
  for (let encoded = '', page = 1; ; page++) {
    const answer = await withRetry(() => request(listing, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-ms-api-version': '1.1', 'ms-cv': `zexy.${page}` },
      body: JSON.stringify({ Filters: 'e30=', ReturnFilters: false, ChannelKeyToBeUsedInResponse: channelKey, EncodedCT: encoded, ChannelId: channel }),
    }));
    if (!Array.isArray(answer.productSummaries)) throw new Error('A lista do Xbox mudou de formato.');
    const before = found.size;
    for (const product of answer.productSummaries) found.set(product.productId, product);
    encoded = answer.channels?.[channelKey]?.encodedCT ?? '';
    const cursor = cursorOf(encoded);
    total ??= cursor.total;
    onPage?.({ page, found: found.size, total });
    if (!cursor.more) break;
    if (found.size === before) throw new Error('A lista do Xbox repetiu a mesma página.');
    await setTimeout(pause);
  }
  // O total conta também produtos que a loja não mostra: em 22/12/2026, 3.578 de 3.744 nas duas leituras.
  // Uma diferença maior quer dizer leitura cortada.
  if (!Number.isSafeInteger(total) || found.size < total * 0.9) throw new Error(`A lista do Xbox veio incompleta: ${found.size} de ${total}.`);
  return [...found.values()];
}

/** Preço de agora na página do produto, com o começo e o fim quando é uma promoção. */
export function readProductPrice(product, now = Date.now()) {
  const prices = [];
  for (const { Sku: sku, Availabilities: availabilities = [] } of product?.DisplaySkuAvailabilities ?? []) {
    if (sku?.SkuType !== 'full') continue;
    for (const { Actions: actions = [], Conditions: conditions = {}, OrderManagementData: order, Remediations: remediations } of availabilities) {
      const { ListPrice: price, MSRP: regularPrice, CurrencyCode: currency } = order?.Price ?? {};
      const platforms = conditions.ClientConditions?.AllowedPlatforms?.map(item => item.PlatformName) ?? [];
      if (currency !== 'BRL' || !actions.includes('Purchase') || remediations?.length || !platforms.includes('Windows.Xbox')
        || Date.parse(conditions.StartDate) > now || Date.parse(conditions.EndDate) <= now || !validPrice(price, regularPrice)) continue;
      const ends = Date.parse(conditions.EndDate);
      const promotion = price < regularPrice && ends <= now + longestDeal;
      prices.push({ price, regularPrice, ...(promotion && { startsAt: new Date(conditions.StartDate).toISOString(), endsAt: new Date(ends).toISOString() }) });
    }
  }
  return prices.sort((a, b) => a.price - b.price)[0] ?? null;
}

/** A arte larga com o nome do jogo e as capturas só existem na página do produto. */
export function readSheet(product) {
  const images = product?.LocalizedProperties?.[0]?.Images ?? [];
  const address = image => imageUrl(`https:${image.Uri}`);
  const wide = image => image.Width >= 1280 && image.Width > image.Height;
  const cover = images.find(image => image.ImagePurpose === 'TitledHeroArt' && wide(image));
  const screenshots = images.filter(image => image.ImagePurpose === 'Screenshot' && wide(image)).map(address).filter(Boolean);
  return { id: product.ProductId, cover: cover ? address(cover) : null, screenshots: [...new Set(screenshots)].slice(0, 6) };
}

/** Lê as páginas dos produtos em lotes. Uma falha no meio não perde o que já foi lido. */
export async function readProducts(ids, read, { pause = 200 } = {}) {
  const found = new Map();
  for (let offset = 0; offset < ids.length; offset += productsPerRequest) {
    const batch = ids.slice(offset, offset + productsPerRequest);
    const url = new URL(products);
    url.search = new URLSearchParams({ bigIds: batch.join(','), market: 'BR', languages: 'pt-br', 'MS-CV': 'zexy.1' });
    try {
      const { Products: answer = [] } = await withRetry(() => request(url));
      const checkedAt = Date.now();
      for (const product of answer) {
        const result = batch.includes(product.ProductId) && read(product, checkedAt);
        if (result) found.set(product.ProductId, { ...result, checkedAt });
      }
    } catch (error) {
      console.warn(`Leitura dos produtos do Xbox interrompida após ${offset} de ${ids.length} (${error.message}).`);
      break;
    }
    if (offset + productsPerRequest < ids.length) await setTimeout(pause);
  }
  return found;
}

export function slugFor(title, id, taken) {
  const name = title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90).replace(/-$/, '');
  const slug = `${name || 'jogo'}-xbox`;
  return name && !taken.has(slug) ? slug : `${name ? `${name}-` : ''}${id.toLowerCase()}-xbox`;
}

/** Dá a cada jogo o endereço que ele já tinha. O nome na loja pode mudar, e o link do Zexy não. */
export function withSlugs(deals, history) {
  const known = new Map(Object.entries(history).map(([slug, { id }]) => [id, slug]));
  const taken = new Set(known.values());
  return deals.map(deal => {
    const slug = known.get(deal.id) ?? slugFor(withoutPlatform(clean(deal.title)), deal.id, taken);
    taken.add(slug);
    return { ...deal, slug };
  });
}

/** A loja não informa quando a promoção começou. Vale a primeira coleta em que o Zexy viu este preço. */
export function withStart(deals, previous, checkedAt) {
  const before = new Map(previous.map(deal => [deal.id, deal]));
  return deals.map(deal => {
    const last = before.get(deal.id);
    const same = last && last.price === deal.price && last.regularPrice === deal.regularPrice && Date.parse(last.endsAt) > checkedAt;
    return { ...deal, startsAt: same ? last.startsAt : new Date(checkedAt).toISOString() };
  });
}

/** O que muda na oferta. O nome, a capa e o resto ficam no histórico, pelo mesmo endereço. */
export const offerOf = ({ id, slug, price, regularPrice, startsAt, endsAt }) => ({ id, slug, price, regularPrice, startsAt, endsAt });

/** Uma lista pela metade tiraria do site ofertas que ainda valem. */
export function trustworthy(previous, deals, confirmed, now) {
  const active = new Set(deals.map(({ id }) => id));
  const valid = previous.filter(({ endsAt }) => Date.parse(endsAt) > now);
  const lost = valid.filter(({ id }) => !active.has(id) && !(confirmed.get(id)?.price >= confirmed.get(id)?.regularPrice));
  return lost.length <= valid.length * 0.2;
}

export const conditions = deals => Object.fromEntries(deals.map(({ id, price, regularPrice, endsAt }) => [id, [price, regularPrice, endsAt]]));

/** Guarda só as mudanças de preço, em centavos. Um jogo que some da loja não ganha preço nenhum. */
export function recordXbox(history, deals, confirmed, checkedAt) {
  const add = (entry, price, regularPrice, time) => {
    const last = entry.prices.at(-1);
    if (!last || last[1] !== cents(price) || last[2] !== cents(regularPrice)) entry.prices.push([time, cents(price), cents(regularPrice)]);
    entry.checkedAt = time;
  };
  for (const { slug, id, price, regularPrice, title, cover, publisher, category, consoles, genres, released, ageRating } of deals) {
    if (!slugPattern.test(slug) || !validPrice(price, regularPrice)) throw new Error(`Registro inválido do Xbox: ${id}`);
    if (history[slug] && history[slug].id !== id) throw new Error(`O endereço ${slug} já é de outro jogo.`);
    const entry = history[slug] = {
      ...history[slug], id, title, cover: cover ?? history[slug]?.cover ?? null, category, publisher, genres, consoles,
      ...(released && { released }), ...(ageRating && { ageRating }), checkedAt, prices: history[slug]?.prices ?? [],
    };
    add(entry, price, regularPrice, checkedAt);
  }
  for (const entry of Object.values(history)) {
    const current = confirmed.get(entry.id);
    if (current && current.checkedAt > entry.checkedAt) add(entry, current.price, current.regularPrice, current.checkedAt);
  }
  return history;
}
