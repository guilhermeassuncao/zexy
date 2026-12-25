import { setTimeout } from 'node:timers/promises';
import { gameKey } from '../src/lib/comparar.js';
import { cleanTitle, requestJson, validPrice, withRetry, withSlugs } from './loja.mjs';

// A loja do Xbox monta a página de ofertas com esta consulta pública, em blocos de 25 jogos.
const listing = 'https://emerald.xboxservices.com/xboxcomfd/browse?locale=pt-BR';
const dealsChannel = 'DynamicChannel.GameDeals';
// O catálogo inteiro é lido por faixas de preço, ao mesmo tempo. A loja só aceita as faixas do filtro dela.
const priceRanges = ['0.01To10', '10To20', '20To40', '40To150', '150To200', '200To'];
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

/** As assinaturas que a loja vende, da mais completa para a mais simples. */
const planNames = {
  CFQ7TTC0KHS0: 'Game Pass Ultimate', CFQ7TTC0P85B: 'Game Pass Premium', CFQ7TTC0K5DJ: 'Game Pass Essential', CFQ7TTC0KGQ8: 'PC Game Pass',
  CFQ7TTC0K5DH: 'EA Play', CFQ7TTC0QH5H: 'Ubisoft+', CFQ7TTC0HX8W: 'GTA+',
};
export const planOrder = Object.values(planNames);
// O plano antigo "Game Pass para Console" não é mais vendido. Ele só ajuda a saber o que está no Ultimate.
const withUltimate = ['CFQ7TTC0KHS0', 'CFQ7TTC0P85B', 'CFQ7TTC0K5DJ', 'CFQ7TTC0KGQ8', 'CFQ7TTC0K5DH', 'CFQ7TTC0K6L8'];

/**
 * As assinaturas que já incluem o jogo. A lista nem sempre cita o Ultimate, mas o filtro da própria loja põe nele tudo
 * que está em outro Game Pass ou no EA Play: em 23/12/2026, os 424 jogos conferidos, sem exceção.
 */
export function plansOf(ids) {
  const included = new Set(Array.isArray(ids) ? ids : []);
  if (withUltimate.some(id => included.has(id))) included.add('CFQ7TTC0KHS0');
  return Object.keys(planNames).filter(id => included.has(id)).map(id => planNames[id]);
}

/**
 * Quem ganha cada desconto de assinante, pelo plano que a loja cita. A regra é da página de ofertas do Game Pass
 * (https://www.xbox.com/pt-BR/xbox-game-pass/deals): as ofertas do Essential valem também para o Premium e o Ultimate,
 * e o desconto de até 20% vale só para o Ultimate, o antigo plano de console e o PC Game Pass. O Ultimate inclui o EA Play.
 */
const discountPlans = {
  CFQ7TTC0KHS0: ['Game Pass Ultimate'], CFQ7TTC0K6L8: ['Game Pass Ultimate'], CFQ7TTC0KGQ8: ['PC Game Pass'],
  CFQ7TTC0P85B: ['Game Pass Ultimate', 'Game Pass Premium'], CFQ7TTC0K5DJ: ['Game Pass Ultimate', 'Game Pass Premium', 'Game Pass Essential'],
  CFQ7TTC0K5DH: ['Game Pass Ultimate', 'EA Play'], CFQ7TTC0QH5H: ['Ubisoft+'], CFQ7TTC0HX8W: ['GTA+'],
};

export const productPattern = /^[A-Z0-9]{12}$/;
export const productUrl = id => `https://www.xbox.com/pt-BR/games/store/jogo/${id}`;

/** "01/07/2027 09:59:59" vem em UTC, com o mês primeiro. */
export function endOf(text) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}:\d{2})$/.exec(text ?? '');
  const time = match ? Date.parse(`${match[3]}-${match[1]}-${match[2]}T${match[4]}Z`) : NaN;
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

// "para Xbox One e Xbox Series X|S" no fim do nome repete o que o cartão e o endereço já dizem.
const platformTail = /\s*[-–(]?\s*(?:\b(?:para|for)\s+(?:o\s+)?)?(?:\bxbox(?:\s+(?:one|series(?:\s+x)?(?:\s*[|/]\s*s)?))?\s*(?:(?:\be\b|\band\b|[&/,+])\s*)?)+\)?$/i;
const withoutPlatform = title => title.replace(platformTail, '') || title;
export function titleOf(text) {
  const title = cleanTitle(text);
  const [tail = ''] = title.match(platformTail) ?? [];
  // A loja vende algumas versões separadas para o One e para o Series, e só o nome diz qual é qual.
  return /one/i.test(tail) !== /series/i.test(tail) ? title : withoutPlatform(title);
}

const imageUrl = url => /^https:\/\/store-images\.s-microsoft\.com\/image\/[a-zA-Z0-9.-]+$/.test(url) ? url : null;
const coverOf = (images = {}) => imageUrl((images.superHeroArt ?? images.boxArt ?? images.poster)?.url);

// Toda edição com um destes nomes pede o jogo, em geral com "requer o jogo base" no texto da loja: conferido nos 3.456
// títulos do histórico em 24/12/2026. O pacote sem um nome assim é reconhecido pelo que traz dentro, em `readSheets`.
const upgrade = /\b(?:upgrade|atualiza[cç][aã]o)\b/i;
/** A loja cadastra como jogo este extra, que não abre sem o jogo: o Founder's Pack do Grounded 2 só traz visuais, livro de arte e trilha. */
const extras = new Set(['9PL14MJJ8N0P']);

function categoryOf({ productId, productKind, title }) {
  if (upgrade.test(title)) return 'upgrade';
  if (productKind !== 'Game' || extras.has(productId) || /\bpacote de expans/i.test(title)) return 'dlc';
  return /\b(bundle|pacote|cole[cç][aã]o|collection|trilogy|trilogia)\b/i.test(title) ? 'bundle' : 'game';
}

/** O que a lista diz do jogo, menos o preço. Um produto que não é para Xbox fica de fora. */
export function describe(product) {
  const { productId: id, title, publisherName, releaseDate, contentRating, availableOn = [] } = product;
  const consoles = Object.keys(consoleNames).filter(key => availableOn.includes(key)).map(key => consoleNames[key]);
  if (!productPattern.test(id) || typeof title !== 'string' || !title.trim() || !consoles.length) return null;
  const released = typeof releaseDate === 'string' ? releaseDate.slice(0, 10) : '';
  const rating = contentRating?.boardName === 'DJCTQ' ? contentRating.rating : null;
  return {
    id, title: titleOf(title), cover: coverOf(product.images), publisher: publisherName?.trim() || null, category: categoryOf(product), consoles,
    genres: [...new Set((product.categories ?? []).flatMap(name => genreNames[name] ?? []))],
    ...(/^(19|20)\d{2}-\d{2}-\d{2}$/.test(released) && { released }),
    ...(typeof rating === 'string' && rating && { ageRating: rating }),
  };
}

/** Só entra promoção em reais, com prazo, para Xbox, e que qualquer pessoa pode comprar sem assinatura. */
export function readDeal(product, now = Date.now()) {
  const { specificPrices } = product;
  const game = describe(product);
  const open = (specificPrices?.purchaseable ?? []).filter(item => item.currency === 'BRL'
    && item.eligibilityInfo?.eligibility === 'None' && item.availabilityActions?.includes('Purchase')
    && validPrice(item.listPrice, item.msrp));
  const best = open.sort((a, b) => a.listPrice - b.listPrice)[0];
  const endsAt = endOf(best?.endDateUtc);
  const ends = Date.parse(endsAt);
  if (!game || !best || best.listPrice >= best.msrp || !(ends > now) || ends > now + longestDeal) return null;
  const plans = plansOf(product.includedWithPassesProductIds);
  return { ...game, price: best.listPrice, regularPrice: best.msrp, endsAt, ...(plans.length && { plans }) };
}

const request = (url, options) => requestJson('A loja do Xbox', url, options);

function cursorOf(encoded) {
  if (!encoded) return { more: false };
  const { HasMore: more, TotalCount: total } = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
  return { more: more === true, total };
}

// Sem pedir uma ordem, a loja corta o fim da lista: em 23/12/2026 vieram 3.394 de 3.746 ofertas, contra 3.574 nesta.
const byPopularity = { orderby: { id: 'orderby', choices: [{ id: 'MostPopular desc' }] } };

/** Lê uma lista da loja até o fim: um canal, como o de ofertas, ou o catálogo com um filtro. */
async function listProducts({ channel = '', filters = {}, pause = 100, deadline = Infinity, onPage } = {}) {
  const channelKey = `BROWSE_CHANNELID=${channel.toUpperCase()}_FILTERS=`;
  const encodedFilters = Buffer.from(JSON.stringify({ ...filters, ...byPopularity })).toString('base64');
  const found = new Map();
  let total;
  for (let encoded = '', page = 1; ; page++) {
    if (Date.now() > deadline) throw new Error('A lista do Xbox passou do tempo.');
    const answer = await withRetry(() => request(listing, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-ms-api-version': '1.1', 'ms-cv': `zexy.${page}` },
      body: JSON.stringify({ Filters: encodedFilters, ReturnFilters: false, ChannelKeyToBeUsedInResponse: channelKey, EncodedCT: encoded, ChannelId: channel }),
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

/** Todos os preços de agora na página do produto, para quem assina e para quem não assina. */
function currentPrices(product, now) {
  const prices = [];
  for (const { Sku: sku, Availabilities: availabilities = [] } of product?.DisplaySkuAvailabilities ?? []) {
    if (sku?.SkuType !== 'full') continue;
    for (const { Actions: actions = [], Conditions: conditions = {}, OrderManagementData: order, Remediations: remediations = [], AffirmationId: affirmation } of availabilities) {
      const { ListPrice: price, MSRP: regularPrice, CurrencyCode: currency } = order?.Price ?? {};
      const platforms = conditions.ClientConditions?.AllowedPlatforms?.map(item => item.PlatformName) ?? [];
      if (currency !== 'BRL' || !actions.includes('Purchase') || !platforms.includes('Windows.Xbox')
        || Date.parse(conditions.StartDate) > now || Date.parse(conditions.EndDate) <= now || !validPrice(price, regularPrice)) continue;
      prices.push({ price, regularPrice, starts: Date.parse(conditions.StartDate), ends: Date.parse(conditions.EndDate),
        plans: remediations.map(({ BigId: plan }) => plan), open: !remediations.length && !affirmation });
    }
  }
  return prices.sort((a, b) => a.price - b.price);
}

/** O preço para todos, com o começo e o fim quando é uma promoção. */
export function readProductPrice(product, now = Date.now()) {
  const best = currentPrices(product, now).find(({ open }) => open);
  if (!best) return null;
  const { price, regularPrice, starts, ends } = best;
  const promotion = price < regularPrice && ends <= now + longestDeal;
  return { price, regularPrice, ...(promotion && { startsAt: new Date(starts).toISOString(), endsAt: new Date(ends).toISOString() }) };
}

/**
 * O preço para todos e, em `offers`, o que cada plano paga a menos. Preço zero é o jogo incluído na assinatura, e não
 * um desconto. Um desconto sem data de fim, ou com um prazo de séculos, fica sem `endsAt`.
 */
export function readMemberDeal(product, now = Date.now()) {
  const everyone = readProductPrice(product, now);
  if (!everyone) return null;
  const best = new Map();
  for (const { price, ends, plans } of currentPrices(product, now)) {
    if (price <= 0 || price >= everyone.price) continue;
    for (const plan of plans.flatMap(id => discountPlans[id] ?? [])) if (!best.has(plan)) best.set(plan, { price, ends });
  }
  const offers = [];
  for (const plan of planOrder.filter(name => best.has(name))) {
    const { price, ends } = best.get(plan);
    const endsAt = ends <= now + longestDeal ? new Date(ends).toISOString() : undefined;
    const same = offers.find(offer => offer.price === price && offer.endsAt === endsAt);
    if (same) same.plans.push(plan);
    else offers.push({ plans: [plan], price, ...(endsAt && { endsAt }) });
  }
  return { ...everyone, offers: offers.sort((a, b) => a.price - b.price) };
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

/** "Cooperação online (2-8)" vira 8. Sem o número, vale só o "tem". */
const limitOf = text => text === undefined ? 0 : Number(/\((?:\d+\s*-\s*)?(\d+)\)/.exec(text)?.[1] ?? 1);
const xboxStyle = { ConsoleGen9Optimized: 'Otimizado para Series X|S', '120fps': '120 quadros por segundo', '60fps': '60 quadros por segundo',
  Capability4k: '4K', RayTracing: 'Ray tracing' };
const fewestRatings = 20;
/** A loja marca "um jogador" em jogos que também têm modo em grupo, e só a descrição conta. */
const company = /co-?op|cooperativ|multi-?jogador|multi-?player|(?:seus|com) amigos/i;

// A loja cadastra como jogo o livro de arte, a trilha sonora, os extras digitais, o programa que abre o jogo e o ambiente de teste.
const companion = /\bart ?book\b|soundtrack|sound and art|trilha sonora|livro de arte|historia e arte|content viewer|\blauncher\b|\bart pack\b|digital extras|bonus contents|\bttrpg\b|\btest (?:branch|environment)\b/;
const versionWords = /\b(?:(?:xbox )?series x s|xbox one|xbox|x s|windows|pc|versao|version|edicao|edition|standard|deluxe|definitive|definitiva|ultimate|enhanced|para|for|game preview)\b/g;

/** Os jogos diferentes de um pacote. A versão de cada console e a edição maior contam como o mesmo jogo. @param {string[]} titles */
export const gamesIn = titles => new Set(titles.map(gameKey).filter(name => !companion.test(name))
  .map(name => name.replace(versionWords, ' ').replace(/\s+/g, ' ').trim()));

/** Os produtos que a página traz: o dela e os que ela cita. */
function productsOf(html, id) {
  const state = /window\.__PRELOADED_STATE__\s*=\s*(\{.*?\});?\s*(?:window\.|<\/script>)/s.exec(html)?.[1];
  const products = state && JSON.parse(state).core2?.products?.productSummaries;
  if (products?.[id]?.productId !== id) throw new Error('A página do Xbox veio sem o produto.');
  return products;
}

/** A loja marca o State of Decay: YOSE como jogo em grupo pela internet, e ele é só para uma pessoa. */
const wrongModes = new Set(['C4HXGZ1X0881']);
/** E marca como cooperativo na mesma tela o Stick Fight, que é só de luta de um contra o outro. */
const onlyVersus = new Set(['C135285K8B33']);

/** O que só a página do produto diz: idiomas, jogadores, tamanho, estúdio e nota. */
export function readFacts(html, id) {
  const products = productsOf(html, id);
  const product = products[id];
  const languages = product.languagesSupported ?? {};
  const speaks = code => { const { isInterfaceSupported: menus, areSubtitlesSupported: subtitles, isAudioSupported: voice } = languages[code] ?? {};
    return [...(menus ? ['menus'] : []), ...(subtitles ? ['legendas'] : []), ...(voice ? ['voz'] : [])]; };
  const listed = Object.keys(languages).some(code => speaks(code).length);
  const portuguese = speaks('pt-BR');
  const abilities = wrongModes.has(id) ? { SinglePlayer: '' } : product.capabilities ?? {};
  const limit = (...keys) => Math.max(0, ...keys.map(key => limitOf(abilities[key])));
  // O cooperativo não pode ter mais gente que o total no console. Quando a loja diz isso, vale o menor: o Terraria aceita 4, e não 8.
  const [together, total] = [limitOf(abilities.XblLocalCoop), limitOf(abilities.XblLocalMultiPlayer)];
  const same = total > 1 && together > total ? total : limit('XblLocalCoop', 'XblLocalMultiPlayer', 'SharedSplitScreen');
  const online = limit('XblOnlineCoop', 'XblOnlineMultiPlayer') || ('XboxLiveCrossGenMP' in abilities ? 1 : 0);
  const coop = [...('XblLocalCoop' in abilities && !onlyVersus.has(id) ? ['same'] : []), ...('XblOnlineCoop' in abilities ? ['online'] : [])];
  const cross = 'XblCrossPlatformMultiPlayer' in abilities || 'XblCrossPlatformCoop' in abilities;
  const style = Object.keys(xboxStyle).filter(key => key in abilities).map(key => xboxStyle[key]);
  // Em um pacote com jogos diferentes, o tamanho e o "um jogador" da página são de um deles, e não de todos.
  const several = gamesIn((product.bundledProductIds ?? []).map(code => products[code]).filter(item => item?.productKind === 'Game')
    .map(item => item.title ?? '')).size > 1;
  const { averageRating: score, ratingCount: count, maxInstallSize: size, developerName: developer, images } = product;
  const square = images?.boxArt?.width === images?.boxArt?.height ? imageUrl(images?.boxArt?.url) : null;
  return {
    id,
    ...(listed && { portuguese: portuguese.length ? portuguese : false }),
    ...(!portuguese.length && speaks('pt-PT').length && { european: true }),
    ...('SinglePlayer' in abilities && !several && !same && !online && !cross && !company.test(product.description ?? '') && { alone: true }),
    ...(wrongModes.has(id) && { corrected: true }),
    ...(same && { same: same > 1 ? same : true }), ...(online && { online: online > 1 ? online : true }),
    ...(coop.length && { coop }), ...(coop.includes('same') && together > 1 && together < same && { coopSame: together }), ...(cross && { cross }),
    ...(developer?.trim() && { developer: developer.trim() }), ...(size > 0 && !several && { size }), ...(style.length && { style }),
    ...(count >= fewestRatings && score > 0 && { rating: { score, count } }), ...(square && { square }),
  };
}

async function productPage(id) {
  const response = await fetch(productUrl(id), { headers: { 'User-Agent': 'ZexyGames/1.0 (+https://zexy.com.br)' }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`A loja do Xbox respondeu HTTP ${response.status}.`);
  return response.text();
}

export const getFacts = async id => readFacts(await productPage(id), id);

/** O código de cada item de um pacote. */
export const bundledItems = product => [...new Set((product.DisplaySkuAvailabilities ?? []).filter(({ Sku: sku }) => sku?.SkuType === 'full')
  .flatMap(({ Sku: sku }) => sku.Properties?.BundledSkus ?? []).map(({ BigId: id }) => id))];

/**
 * As fichas, com a marca do pacote que só tem conteúdos extras. A loja o vende como jogo, e quem não tem o jogo só
 * descobre depois de pagar. A ficha é lida uma vez só: se a loja falhar ao dizer o que são os itens, o pacote fica sem
 * ficha, para ser lido de novo na próxima coleta. O item que não está à venda no Brasil deixa o pacote sem a marca.
 */
async function readSheets(ids, read = readProducts) {
  const sheets = await read(ids, product => ({ ...readSheet(product), items: bundledItems(product) }));
  let failed = false;
  const kinds = await read([...new Set([...sheets.values()].flatMap(({ items }) => items))], ({ ProductKind: kind }) => ({ kind }),
    { onFailure: () => { failed = true; } });
  const unread = items => failed && items.some(item => !kinds.has(item));
  return new Map([...sheets].filter(([, { items }]) => !unread(items)).map(([id, { items, ...sheet }]) => [id, {
    ...sheet, ...(items.length && items.every(item => kinds.has(item) && kinds.get(item).kind !== 'Game') && { onlyExtras: true }),
  }]));
}

/** Lê as páginas dos produtos em lotes. Uma falha no meio não perde o que já foi lido. */
export async function readProducts(ids, read, { pause = 200, onFailure } = {}) {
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
      onFailure?.();
      break;
    }
    if (offset + productsPerRequest < ids.length) await setTimeout(pause);
  }
  return found;
}

/** O jogo da própria Microsoft tem ficha mesmo a preço cheio. */
export const ownGame = ({ category, publisher }) => category === 'game' && /^(?:microsoft|mojang|xbox games? studios?)\b/i.test(publisher ?? '');

/**
 * Procura, no catálogo inteiro, os jogos que saem mais baratos para quem assina, os que estão em promoção para todos e os da
 * própria Microsoft, que podem vir sem desconto nenhum. Só os primeiros trazem algo em `offers`. A loja não tem uma lista
 * deles: em 23/12/2026, eram 151 em 14 mil jogos de console. A lista de promoções abertas existe, mas esconde algumas. Leva
 * uns 6 minutos, e por isso a coleta faz uma vez por dia. Em `plans` vão as assinaturas do catálogo inteiro, pelo código.
 * Depois de `budget`, ela desiste, para o prazo da coleta não derrubar também as promoções abertas.
 */
async function findMemberDeals({ budget = 9 * 60000, workers = 4 } = {}) {
  const deadline = Date.now() + budget;
  const lists = await Promise.all(priceRanges.map(id =>
    listProducts({ filters: { Price: { id: 'Price', choices: [{ id }] } }, deadline })));
  const games = new Map(lists.flat().flatMap(product => {
    const game = describe(product);
    const plans = plansOf(product.includedWithPassesProductIds);
    return game ? [[game.id, { ...game, ...(plans.length && { plans }) }]] : [];
  }));
  const ids = [...games.keys()];
  let read = 0;
  const found = await Promise.all(Array.from({ length: workers }, (_, worker) =>
    readProducts(ids.filter((_, position) => position % workers === worker), (product, checkedAt) => {
      if (checkedAt > deadline) throw new Error('A busca passou do tempo.');
      read++;
      const deal = readMemberDeal(product, checkedAt);
      return deal && (deal.offers.length || deal.endsAt || ownGame(games.get(product.ProductId))) ? deal : null;
    })));
  if (read < ids.length * 0.95) throw new Error(`Só ${read} de ${ids.length} páginas do Xbox foram lidas.`);
  console.log(`${read} jogos do catálogo do Xbox conferidos para achar os descontos de assinante.`);
  return {
    deals: found.flatMap(prices => [...prices]).map(([id, deal]) => ({ ...games.get(id), ...deal })),
    plans: new Map([...games].flatMap(([id, { plans }]) => plans ? [[id, plans]] : [])),
  };
}

/** Os jogos destes códigos, com o preço de agora. O que não está à venda no Brasil fica de fora. */
async function readGames(ids) {
  const prices = await readProducts(ids, (product, checkedAt) => {
    const price = readProductPrice(product, checkedAt);
    const released = product.MarketProperties?.[0]?.OriginalReleaseDate?.slice(0, 10);
    return price && { ...price, released };
  });
  const games = [];
  for (const [id, { released, ...price }] of prices) {
    try {
      const game = describe({ ...productsOf(await withRetry(() => productPage(id)), id)[id], releaseDate: released });
      if (game) games.push({ ...game, ...price });
    } catch (error) {
      console.warn(`A página de ${id} não foi lida (${error.message}).`);
    }
  }
  return games;
}

/** O console no fim do nome não entra no endereço. */
const slugged = (deals, history) => withSlugs(deals, history, 'xbox', ({ title }) => withoutPlatform(title));

/** O que a coleta e os avisos usam desta loja. */
export const xbox = {
  key: 'xbox', name: 'Xbox', extras, slugged,
  async listDeals(checkedAt) {
    const products = await listProducts({ channel: dealsChannel, onPage: ({ page, found, total }) => { if (page % 40 === 0) console.log(`${found} de ${total} jogos do Xbox lidos.`); } });
    return products.map(product => readDeal(product, checkedAt)).filter(Boolean);
  },
  readPrices: ids => readProducts(ids, readProductPrice),
  readGames,
  readSheets,
  findMemberDeals,
  readMemberDeals: ids => readProducts(ids, readMemberDeal),
};
