import { setTimeout } from 'node:timers/promises';
import { gameKey } from '../src/lib/comparar.js';
import { cleanTitle, groupPlay, requestJson, validPrice, withRetry, withSlugs } from './loja.mjs';

// A Steam responde pela API pública dela (api.steampowered.com), sem chave, com preço em reais e prazo.
const api = 'https://api.steampowered.com';
const context = { language: 'brazilian', country_code: 'BR' };
const images = 'https://shared.akamai.steamstatic.com/store_item_assets/';
const perPage = 500;
const perRequest = 100;
// Em 22/12/2026 havia 74 mil jogos em promoção. A lista vem dos mais procurados para os menos,
// e cada jogo ganha uma página no site, que tem limite de arquivos.
export const wanted = 3000;
const readLimit = 5000;
const minimumReviews = 50;
/** A Steam marca como jogo estes dois extras do SPORE, e a página deles pede o SPORE comprado lá. */
const extras = new Set(['17440', '24720']);
/** O contrário: a campanha do Halo Infinite é um jogo inteiro, e a loja a cadastra como extra do modo online, que é grátis. */
const wholeGames = new Set([1708091]);

/**
 * Jogos que a Steam só vende em um pacote com outro nome, conferidos um a um em 25/12/2026. Com mais de um jogo no pacote,
 * o site mostra o nome e a capa dele: é assim que as outras lojas chamam a trilogia do GTA e a coleção do Ninja Gaiden.
 * O que só sai em uma coleção grande, como o Yakuza 3 e o Sonic Generations, continua de fora.
 */
const soldIn = {
  1547000: 'sub/817628', 1265920: 'sub/440247', 1580790: 'sub/575623', 3328900: 'sub/1178552', 22180: 'sub/32031',
  819030: 'bundle/2711', 517630: 'bundle/12338', 1342260: 'bundle/21032',
};

/** Conteúdo sexual explícito, pela classificação que a própria loja dá ao jogo e pelas marcas de quem joga. */
const adultDescriptors = [3, 4];
const adultTags = [9130, 24904];
/**
 * A loja manda até 20 marcas, das mais votadas para as menos. As de brincadeira ficam no fim: o Cookie Clicker e o NBA 2K27
 * têm uma marca adulta lá. O gênero também é mais certo nas primeiras. As outras só servem a quem não tem nenhum nelas.
 */
const [mostTags, topTags] = [20, 8];

/** Só as marcas que dizem o gênero, com os nomes que a vitrine já usa. */
const genreOfTag = {
  19: 'Ação', 21: 'Aventura', 4106: 'Ação', 122: 'RPG', 4231: 'RPG', 4434: 'RPG', 9: 'Estratégia', 1741: 'Estratégia', 1676: 'Estratégia',
  599: 'Simulação', 12472: 'Simulação', 4328: 'Simulação', 1774: 'Tiro', 1663: 'Tiro', 3814: 'Tiro', 1664: 'Quebra-cabeça', 1625: 'Plataforma',
  5379: 'Plataforma', 5395: 'Plataforma', 699: 'Corrida', 1100687: 'Corrida', 701: 'Esporte', 1743: 'Luta', 1667: 'Terror', 3978: 'Terror',
  1666: 'Jogos de mesa', 1770: 'Jogos de mesa', 5350: 'Família', 1718: 'MOBA', 1621: 'Música', 1752: 'Música',
};
const mostGenres = 3;
const genresIn = tags => [...new Set(tags.map(id => genreOfTag[id]).filter(Boolean))].slice(0, mostGenres);

export const productUrl = id => `https://store.steampowered.com/app/${id}/`;

const adult = item => (item.content_descriptorids ?? []).some(id => adultDescriptors.includes(id)) || (item.tagids ?? []).slice(0, topTags).some(id => adultTags.includes(id));

const day = seconds => {
  const time = new Date(seconds * 1000);
  return seconds > 0 && Number.isFinite(time.getTime()) ? time.toISOString().slice(0, 10) : null;
};

/** A pasta das imagens de um jogo, de um pacote ou de um conjunto. */
const imagePath = /^steam\/(?:apps\/\d+|subs\/\d+|bundles\/\d+\/[a-z0-9]+)\/\$\{FILENAME\}/;
/** O nome do arquivo já muda quando a imagem muda, e o "?t=" só serve para o navegador da loja. */
function imageUrl(item, name) {
  // Durante uma campanha, a loja troca a arte por um anúncio com data. A de sempre vem separada.
  const assets = item.assets_without_overrides ?? item.assets;
  const [path, file] = [assets?.asset_url_format, assets?.[name]];
  if (!file || !imagePath.test(path ?? '')) return null;
  const url = images + path.replace('${FILENAME}', file).replace(/\?.*$/, '');
  return /^[a-zA-Z0-9._/-]+$/.test(url.slice(images.length)) ? url : null;
}

const pathOf = ({ packageid, bundleid }) => bundleid ? `bundle/${bundleid}` : `sub/${packageid}`;
/** Uma mensalidade não é a compra do jogo. */
const forSale = option => (option?.packageid || option?.bundleid) && !option.recurrence_info
  && (Number(option.final_price_in_cents) > 0 || option.original_price_in_cents);
/** Só o jogo inteiro, comprado uma vez. Um conjunto tem outro preço, com o mesmo nome.
 * Nos Call of Duty novos, a loja conta zero jogos no pacote: ali vale a opção que leva o nome do jogo, e não a das moedas dele. */
const alone = (option, name) => option.packageid && !option.bundleid
  && (option.included_game_count === 1 || (option.included_game_count === 0 && Boolean(name) && option.purchase_option_name === name));
/** O pacote com o nome do jogo é o jogo, mesmo quando traz também a versão antiga: o do Mafia II: Definitive Edition vem com o original. */
const nameOf = text => gameKey(text ?? '').replace(/\bgoty\b/g, 'game of the year');
const sameName = (option, name) => option.included_game_count > 1 && nameOf(name) !== '' && nameOf(option.purchase_option_name) === nameOf(name);

/** A opção de compra que vale como o preço do jogo. */
function optionOf(item) {
  const options = [item.best_purchase_option, ...(item.purchase_options ?? [])].filter(forSale);
  const chosen = soldIn[item.appid];
  return chosen ? options.find(option => pathOf(option) === chosen)
    : options.find(option => alone(option, item.name)) ?? options.find(option => sameName(option, item.name));
}

/** O preço de uma opção de compra. O fim só vem quando é uma promoção. */
function priceOf(option, now) {
  const price = Number(option?.final_price_in_cents) / 100;
  const regularPrice = Number(option?.original_price_in_cents ?? option?.final_price_in_cents) / 100;
  // A loja da região errada responderia em outra moeda, com o mesmo formato de número.
  if (!(option?.formatted_original_price ?? option?.formatted_final_price)?.startsWith('R$') || !validPrice(price, regularPrice)) return null;
  const ends = (option.active_discounts ?? []).map(discount => discount.discount_end_date * 1000).filter(end => end > now);
  const endsAt = price < regularPrice && ends.length ? new Date(Math.min(...ends)).toISOString() : null;
  return { price, regularPrice, ...(endsAt && { endsAt }) };
}

/** Uma diferença de centavos não paga a linha na ficha. O pacote precisa sair por 90% do preço do jogo, ou menos. */
const wellBelow = 0.9;
/**
 * O pacote com mais de um jogo que sai mais barato que o jogo sozinho. O Metal Gear Solid V custa R$ 129,00, e com o
 * Ground Zeroes junto sai por R$ 59,40. O pacote de um jogo só fica de fora: em geral é a melhoria para quem já tem o
 * jogo, ou o passe de um amigo.
 */
function cheaperPack({ purchase_options: options = [] }, { price }, now) {
  const [best] = options.filter(option => forSale(option) && option.included_game_count > 1).map(option => ({ option, found: priceOf(option, now) }))
    .filter(({ found }) => found?.price > 0 && found.price <= price * wellBelow)
    .sort((a, b) => a.found.price - b.found.price || b.option.included_game_count - a.option.included_game_count);
  return best && { title: cleanTitle(best.option.purchase_option_name), ...best.found, url: `https://store.steampowered.com/${pathOf(best.option)}/` };
}

/** Preço de agora do jogo, com o pacote que sai mais barato que ele em `pack`, quando existe. */
export function readPrice(item, now = Date.now()) {
  if (item?.success !== 1 || !item.visible || item.is_free || adult(item)) return null;
  const current = priceOf(optionOf(item), now);
  const pack = current && cheaperPack(item, current, now);
  return current && { ...current, ...(pack && { pack }) };
}

/** O jogo com o preço de agora, em promoção ou não. */
export function readGame(item, now = Date.now()) {
  const current = readPrice(item, now);
  const tags = item?.tagids ?? [];
  if (!current || (item.type !== 0 && !wholeGames.has(item.appid)) || !item.name?.trim()) return null;
  const option = optionOf(item);
  // O nome e a capa do pacote, no lugar dos de um dos jogos dele. A capa entra em `checkPacks`.
  const several = item.appid in soldIn && option.included_game_count > 1;
  const released = day(item.release?.original_release_date || item.release?.steam_release_date);
  const { agency, rating } = item.game_rating ?? {};
  // 10 é o código da classificação indicativa brasileira.
  const ageRating = agency !== 10 ? null : rating === 'l' ? 'Livre' : /^1[02468]$/.test(rating) ? `${rating} anos` : rating === '6' ? '6 anos' : null;
  return {
    id: String(item.appid), title: cleanTitle(several ? option.purchase_option_name : item.name), ...current,
    cover: imageUrl(item, 'main_capsule') ?? imageUrl(item, 'header'),
    publisher: item.basic_info?.publishers?.[0]?.name?.trim() || null, category: extras.has(String(item.appid)) ? 'dlc' : several ? 'bundle' : 'game',
    genres: genresIn(genresIn(tags.slice(0, topTags)).length ? tags.slice(0, topTags) : tags),
    ...(released && { released }), ...(ageRating && { ageRating }),
  };
}

/** Só a promoção com prazo, de um jogo que já tem opiniões. */
export function readDeal(item, now = Date.now()) {
  const game = readGame(item, now);
  return game?.endsAt && (item.reviews?.summary_filtered?.review_count ?? 0) >= minimumReviews ? game : null;
}

/**
 * A ficha usa a capa grande, quando existe, e as capturas liberadas para todas as idades. O arquivo de um jogo antigo tem
 * só números no nome. O de `soldIn` fica com a capa do pacote, que vem com a oferta.
 */
export function readSheet(item) {
  if (item?.success !== 1) return null;
  const screenshots = (item.screenshots?.all_ages_screenshots ?? []).map(({ filename }) => images + String(filename).replace(/\?.*$/, ''))
    .filter(url => /^https:\/\/shared\.akamai\.steamstatic\.com\/store_item_assets\/steam\/apps\/[a-zA-Z0-9/]+\/(?:ss_[a-f0-9]+|\d+)\.jpg$/.test(url));
  return { id: String(item.appid), cover: item.appid in soldIn ? null : imageUrl(item, 'main_capsule_2x'), screenshots: [...new Set(screenshots)].slice(0, 6) };
}

/** Os códigos da Steam para o português do Brasil e para o de Portugal. */
const [brazilian, european] = [22, 11];
const deckStatus = { 2: 'playable', 3: 'verified' };

/** A Steam manda alguns nomes com os sinais em código: "Rabbit &amp; Bear". */
const decode = text => text.replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** O que a página da loja diz do jogo e a lista de ofertas não traz. `tagNames` dá o nome de cada marca em português. */
export function readFacts(item, tagNames = new Map()) {
  if (item?.success !== 1) return null;
  const languages = (item.supported_languages ?? []).filter(({ supported }) => supported);
  const portuguese = languages.find(({ elanguage }) => elanguage === brazilian);
  const modes = new Set(item.categories?.supported_player_categoryids ?? []);
  const has = (...ids) => ids.some(id => modes.has(id));
  // 39 e 38 são a cooperação na mesma tela e pela internet; 24 e 37, a disputa na mesma tela; 36, a disputa pela internet; 20, o MMO; 27, o grupo entre plataformas.
  const names = (item.tags ?? []).toSorted((a, b) => b.weight - a.weight).map(({ tagid }) => tagNames.get(tagid)?.trim()).filter(Boolean);
  // Jogos antigos dizem só "multijogador" (1) e "cooperativo" (9). Se é pela internet, quem conta é a marca do público.
  const online = has(38, 36, 20, 27) || (has(1, 9) && names.includes('Cooperativo On-line'));
  const coop = [...(has(39) ? ['same'] : []), ...(has(38) ? ['online'] : []), ...(has(9) && !has(39, 38) ? [online ? 'online' : 'same'] : [])];
  const { percent_positive: percent, review_count: count } = item.reviews?.summary_filtered ?? {};
  const style = names.slice(0, 8);
  const developer = decode(item.basic_info?.developers?.[0]?.name ?? '').trim();
  const about = (item.full_description_bbcode ?? '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ');
  const deck = deckStatus[item.platforms?.steam_deck_compat_category];
  return {
    id: String(item.appid),
    ...(languages.length && { portuguese: portuguese
      ? ['menus', ...(portuguese.subtitles ? ['legendas'] : []), ...(portuguese.full_audio ? ['voz'] : [])] : false }),
    ...(!portuguese && languages.some(({ elanguage }) => elanguage === european) && { european: true }),
    ...(modes.size === 1 && has(2) && !groupPlay.test(about) && { alone: true }), ...(has(39, 24, 37) && { same: true }), ...(online && { online }),
    ...(has(1, 9) && !online && !has(39, 24, 37) && { group: true }),
    ...(coop.length && { coop }), ...(has(27) && { cross: true }),
    ...(developer && { developer }), ...(style.length && { style }), ...(deck && { deck }),
    ...(count >= minimumReviews && percent >= 0 && { rating: { percent, count } }),
  };
}

/** Uma resposta vazia ou curta conta como falha: tomada como verdade, tiraria do site ofertas que ainda valem. */
const call = (path, input, atLeast = 1) => withRetry(async () => {
  const { response } = await requestJson('A Steam', `${api}/${path}/v1/?${new URLSearchParams({ input_json: JSON.stringify(input) })}`);
  if (!(response?.store_items?.length >= atLeast)) throw new Error('A resposta da Steam veio incompleta.');
  return response;
});

/** O que a loja precisa mandar para montar um jogo. */
const gameData = { include_basic_info: true, include_release: true, include_reviews: true, include_assets: true, include_assets_without_overrides: true,
  include_tag_count: mostTags, include_ratings: true, include_all_purchase_options: true };

export async function publishedDeals({ pause = 500 } = {}) {
  const found = new Map();
  for (let start = 0, total = readLimit; start < Math.min(total, readLimit); start += perPage) {
    const { metadata, store_items: items } = await call('IStoreQueryService/Query', {
      query: { start, count: perPage, sort: 12, filters: { released_only: true, type_filters: { include_games: true },
        price_filters: { min_discount_percent: 1, exclude_free_items: true } } },
      context, data_request: gameData,
    });
    for (const item of items) found.set(item.appid, item);
    total = metadata?.total_matching_records;
    if (!(total > 0)) throw new Error('A lista da Steam veio sem o total de jogos.');
    await setTimeout(pause);
  }
  return [...found.values()];
}

/** Lê os jogos em lotes. Uma falha no meio não perde o que já foi lido, a não ser que a leitura precise ser completa. */
export async function readItems(ids, read, data = {}, { pause = 300, complete = false } = {}) {
  const found = new Map();
  for (let offset = 0; offset < ids.length; offset += perRequest) {
    const batch = ids.slice(offset, offset + perRequest);
    try {
      const { store_items: items } = await call('IStoreBrowseService/GetItems', { ids: batch.map(id => ({ appid: Number(id) })), context, data_request: data }, batch.length);
      const checkedAt = Date.now();
      for (const item of items) {
        const result = batch.includes(String(item.appid)) && read(item, checkedAt);
        if (result) found.set(String(item.appid), { ...result, checkedAt });
      }
    } catch (error) {
      if (complete) throw error;
      console.warn(`Leitura dos jogos da Steam interrompida após ${offset} de ${ids.length} (${error.message}).`);
      break;
    }
    if (offset + perRequest < ids.length) await setTimeout(pause);
  }
  return found;
}

/** Os pacotes destes endereços, com a capa e os jogos de cada um. */
async function readPacks(paths) {
  const found = new Map();
  for (let offset = 0; offset < paths.length; offset += perRequest) {
    const ids = paths.slice(offset, offset + perRequest).map(path => path.split('/')).map(([kind, id]) => ({ [kind === 'sub' ? 'packageid' : 'bundleid']: Number(id) }));
    const { store_items: items } = await call('IStoreBrowseService/GetItems', { ids, context, data_request: { include_assets: true, include_included_items: true } });
    // 1 é o pacote, e 2, o conjunto. Um pacote e um conjunto podem ter o mesmo número.
    for (const item of items) if (item.success === 1) found.set(`${item.item_type === 2 ? 'bundle' : 'sub'}/${item.id}`, item);
  }
  return found;
}

/**
 * Confere os pacotes mais baratos: a loja às vezes mostra na página do jogo um pacote em que ele não vem, e sem a resposta
 * dela a ficha fica sem a linha. O jogo de `soldIn` ganha a capa do pacote.
 * @param {[string, object][]} games o código e o que foi lido de cada jogo
 */
export async function checkPacks(games, read = readPacks) {
  const pathIn = ({ url }) => new URL(url).pathname.slice(1, -1);
  const sold = games.filter(([id, { category }]) => category === 'bundle' && id in soldIn);
  const paths = [...new Set([...games.flatMap(([, { pack }]) => pack ? [pathIn(pack)] : []), ...sold.map(([id]) => soldIn[id])])];
  const packs = paths.length ? await read(paths).catch(error => {
    console.warn(`Os pacotes da Steam não foram conferidos (${error.message})`);
    return new Map();
  }) : new Map();
  const brings = (pack, id) => pack && !adult(pack) && pack.included_items?.included_apps?.some(({ appid }) => String(appid) === id);
  for (const [id, game] of games) if (game.pack && !brings(packs.get(pathIn(game.pack)), id)) delete game.pack;
  for (const [id, game] of sold) game.cover = imageUrl(packs.get(soldIn[id]) ?? {}, 'main_capsule') ?? game.cover;
}

/** Lê os jogos em lotes, já com os pacotes conferidos. */
async function readWithPacks(ids, read, data, options) {
  const found = await readItems(ids, read, data, options);
  await checkPacks([...found]);
  return found;
}

/** O que a coleta e os avisos usam desta loja. */
export const steam = {
  key: 'steam', name: 'Steam', extras,
  slugged: (deals, history) => withSlugs(deals, history, 'steam'),
  // Um jogo que saiu da lista dos mais procurados continua no site enquanto a promoção dele valer, até este total.
  mostOffers: 3800,
  async listDeals(checkedAt) {
    const items = await publishedDeals();
    const deals = items.map(item => readDeal(item, checkedAt)).filter(Boolean).slice(0, wanted);
    await checkPacks(deals.map(deal => [deal.id, deal]));
    return deals;
  },
  readPrices: (ids, options) => readWithPacks(ids, readPrice, { include_all_purchase_options: true, include_tag_count: topTags }, options),
  readGames: async ids => [...(await readWithPacks(ids, readGame, gameData)).values()],
  async readFacts(ids) {
    const { response } = await withRetry(() => requestJson('A Steam', `${api}/IStoreService/GetTagList/v1/?language=brazilian`));
    const names = new Map((response?.tags ?? []).map(({ tagid, name }) => [tagid, name]));
    if (names.size < 100) throw new Error('A lista de marcas da Steam veio incompleta.');
    return readItems(ids, item => readFacts(item, names), { include_basic_info: true, include_supported_languages: true, include_reviews: true,
      include_platforms: true, include_full_description: true, include_tag_count: 12 });
  },
  readSheets: ids => readItems(ids, readSheet, { include_assets: true, include_assets_without_overrides: true, include_screenshots: true }),
};
