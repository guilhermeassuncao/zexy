import { readFileSync } from 'node:fs';
import { adultProduct } from './adulto.mjs';
import { groupPlay } from './loja.mjs';

export const store = 'https://www.nintendo.com/pt-br/store/products/';
export const indexPath = new URL('../src/data/eshop.txt', import.meta.url);

export function productsIn(xml) {
  const products = new Set();
  for (const [, url] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (!url.startsWith(store) || !url.endsWith('/')) continue;
    const slug = url.slice(store.length, -1);
    if (/^[a-z0-9-]+-switch(?:-2)?$/.test(slug) && !adultProduct({ slug })) products.add(slug);
  }
  return [...products];
}

function readProduct(html, slug) {
  const data = html.match(/<script\b[^>]*id="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/);
  if (!data) throw new Error('Página sem dados da loja');
  const { analytics, initialApolloState } = JSON.parse(data[1]).props.pageProps;
  // Related products also have prices. Bind both the edition and the page URL.
  const game = Object.values(initialApolloState).find(item => item?.__typename === 'Product'
    && item.nsuid && item.nsuid === analytics.product?.nsuid && item.urlKey === slug);
  return { game, entities: initialApolloState };
}

export function readPrice(html, slug) {
  const { game } = readProduct(html, slug);
  const prices = game?.['prices({"personalized":false})'];
  if (prices?.currency !== 'BRL' || !Number.isFinite(prices.regularPrice)
    || prices.regularPrice <= 0 || !Number.isFinite(prices.finalPrice)
    || prices.finalPrice < 0 || prices.finalPrice > prices.regularPrice
    || prices.discounted !== (prices.finalPrice < prices.regularPrice)) {
    throw new Error('Preço brasileiro indisponível para esta edição');
  }
  const image = game.productImage?.publicId;
  const discount = game['eshopDetails({"personalized":false})'];
  const cover = /^store\/software\/switch2?\/[a-zA-Z0-9_./-]+$/.test(image) && !image.includes('..')
    ? 'https://assets.nintendo.com/image/upload/c_limit,w_320/q_auto/f_auto/' + image : null;
  return {
    cover,
    id: String(game.nsuid), title: game.name.replace(/[™®]/g, ''), price: prices.finalPrice, regularPrice: prices.regularPrice,
    startsAt: discount?.discountPriceStart ?? null,
    endsAt: discount?.discountPriceEnd ?? null,
    checkedAt: Date.now(),
  };
}

function sourceLabels(items, entities) {
  if (!Array.isArray(items)) return [];
  return [...new Set(items.map(item => {
    const entry = item?.__ref ? entities[item.__ref] : item;
    return entry?.label || entry?.name;
  }).filter(label => typeof label === 'string' && label.trim()))];
}

export function storeScreenshots(gallery, id, cover) {
  const images = Array.isArray(gallery) ? gallery : [];
  return [...new Set(images
    .filter(asset => asset?.resourceType === 'image' && (asset.type == null || asset.type === 'upload'))
    .map(asset => asset.publicId)
    .filter(path => /^store\/software\/switch2?\/\d+\/[a-zA-Z0-9_-]+$/.test(path)
      && path.split('/')[3] === String(id) && path !== cover))];
}

export function readDetails(html, slug) {
  const { game, entities } = readProduct(html, slug);
  if (!game || game.locale !== 'pt_BR') throw new Error('Edição brasileira indisponível');
  const rating = entities[game.contentRating?.__ref] ?? game.contentRating;
  const players = game.numberOfPlayers;
  const label = entry => entry?.label || null;
  const base = baseGames(game, entities);
  return {
    id: String(game.nsuid),
    screenshots: storeScreenshots(game.productGallery, game.nsuid, game.productImage?.publicId),
    released: typeof game.releaseDate === 'string' && Number.isFinite(Date.parse(game.releaseDate)) ? game.releaseDate.slice(0, 10) : null,
    publisher: game.softwarePublisher || null,
    genres: sourceLabels(game.tags?.genres, entities),
    ageRating: rating?.system === 'CLASSIND' ? rating.label : null,
    players: {
      system: game.playerCountDescription || label(players?.system),
      local: label(players?.local), online: label(players?.online),
    },
    modes: sourceLabels(game.playModes, entities),
    onlineFeatures: sourceLabels(game.nsoFeatures, entities),
    portugueseBR: game.supportedLanguages?.includes('Brazilian Portuguese') === true,
    switch2Compatibility: game.compatibility?.caption || null,
    ...(base.length && { base }),
  };
}

/** O tamanho do arquivo em cada console. A loja usa os nomes de fábrica: HAC é o Switch, e BEE, o Switch 2. */
const romPlatform = slug => slug.endsWith('-switch-2') ? 'BEE' : 'HAC';
/** O campo livre da loja às vezes só repete "1 Player" ou "Um jogador". */
const company = /[2-9]|\d{2}|multi|co-?op|online|jogadores|players/i;
/** O limite de jogadores. Com "2+" e sem o máximo, a loja diz que dá para jogar em grupo, e não até quantos. */
const most = players => players?.max ? players.max > 1 && players.max : players?.min > 1 || /^(?:[2-9]|\d{2,})\+$/.test(players?.label ?? '');

/** O que a página da loja diz do jogo e a lista de ofertas não traz: idioma, jogadores, tamanho e estúdio. */
export function readFacts(html, slug) {
  const { game } = readProduct(html, slug);
  if (!game || game.locale !== 'pt_BR') throw new Error('Edição brasileira indisponível');
  const languages = game.supportedLanguages ?? [];
  const labels = items => sourceLabels(items, {}).filter(label => !/^\d+$/.test(label));
  const ways = game.tags?.waysToPlay ?? [];
  const codes = new Set(ways.map(({ code }) => code));
  const { system, local, online } = game.numberOfPlayers ?? {};
  // A competição online (ONLINE_BATTLE) fica de fora: a loja também marca assim o jogo que só tem placar.
  const [same, near, remote] = [most(system) || codes.has('SHARING'), most(local) || codes.has('LOCAL_CONNECTION'), most(online)];
  const size = Number(game.softwareDetails?.romSizes?.find(({ platform }) => platform === romPlatform(slug))?.totalRomSize);
  // Alguns jogos dizem "um jogador" no campo e o contrário no texto. O "só" depende de nada mais falar em companhia.
  const alone = system?.min === 1 && !system.label?.includes('+') && !same && !near && !remote && !ways.length && !company.test(game.playerCountDescription ?? '')
    && !groupPlay.test(game.description ?? '') && !(game.nsoFeatures ?? []).some(({ code }) => /PLAY/.test(code ?? ''));
  const square = game['productImage({"shape":"square"})']?.url?.match(/atum-img-lp1\.cdn\.nintendo\.net\/i\/c\/([a-f0-9]{32}_1024)$/)?.[1];
  return {
    id: String(game.nsuid),
    ...(languages.length && { portuguese: languages.includes('Brazilian Portuguese') }),
    ...(languages.includes('Portuguese') && !languages.includes('Brazilian Portuguese') && { european: true }),
    ...(alone && { alone }), ...(same && { same }), ...(near && { near }),
    ...((remote || codes.has('ONLINE_COOP')) && { online: remote || true }),
    ...(codes.has('ONLINE_COOP') && { coop: ['online'] }),
    ...(game.softwareDeveloper?.trim() && { developer: game.softwareDeveloper.trim() }),
    ...(size > 0 && { size }),
    ...(labels(game.tags?.features).length && { style: labels(game.tags.features) }),
    ...(square && { square }),
  };
}

/** O jogo que a pessoa precisa ter para usar um conteúdo extra. Um passe pode servir a mais de um jogo. */
function baseGames(game, entities) {
  return (game.baseSoftware ?? []).map(item => entities[item?.__ref] ?? item).filter(base => base?.name
    && /^[a-z0-9-]+-switch(?:-2)?$/.test(base.urlKey)).map(base => ({ slug: base.urlKey, title: base.name.replace(/[™®]/g, '').trim() }));
}

async function productPage(slug) {
  const response = await fetch(store + slug + '/', { headers: { 'User-Agent': 'ZexyGames/1.0 (+https://zexy.com.br)' }, signal: AbortSignal.timeout(12000), redirect: 'error' });
  if (!response.ok) throw new Error('Loja temporariamente indisponível');
  return response.text();
}

export async function getPrice(slug) {
  return readPrice(await productPage(slug), slug);
}

export async function getDetails(slug) {
  return readDetails(await productPage(slug), slug);
}

export async function getFacts(slug) {
  return readFacts(await productPage(slug), slug);
}

/** O preço e a ficha, em uma leitura só. */
export async function getGame(slug) {
  const html = await productPage(slug);
  return { ...readPrice(html, slug), details: readDetails(html, slug) };
}

export function priceApi(lookup = getPrice) {
  const allowed = new Set(readFileSync(indexPath, 'utf8').trim().split('\n'));
  const cache = new Map();
  const pending = new Map();
  return async (request, response, next) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname !== '/api/preco') return next();
    const slug = url.searchParams.get('jogo');
    const send = (status, data) => {
      const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
      // Allow the file:// preview to read this public, allowlisted product endpoint only.
      if (request.headers?.origin === 'null' && request.socket?.localAddress === '127.0.0.1') {
        headers['access-control-allow-origin'] = 'null';
      }
      response.writeHead(status, headers);
      response.end(JSON.stringify(data));
    };
    if (request.method !== 'GET' || !allowed.has(slug)) return send(400, { error: 'Produto inválido' });
    const cached = cache.get(slug);
    if (cached && Date.now() - cached.checkedAt < 3600000
      && (!cached.endsAt || Date.parse(cached.endsAt) > Date.now())) return send(200, cached);
    if (!pending.has(slug)) {
      if (pending.size >= 6) return send(429, { error: 'Tente mais tarde' });
      pending.set(slug, lookup(slug).finally(() => pending.delete(slug)));
    }
    try {
      const price = await pending.get(slug);
      cache.set(slug, price);
      send(200, price);
    } catch {
      send(503, { error: 'Não foi possível conferir o preço' });
    }
  };
}
