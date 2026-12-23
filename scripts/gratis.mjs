import { cleanTitle, requestJson, withRetry } from './loja.mjs';

// A lista de jogos grátis que a Epic publica para a própria loja, sem chave. O resto da loja dela recusa robôs.
const list = 'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=pt-BR&country=BR&allowCountries=BR';
const page = 'https://store.epicgames.com/pt-BR';

function addressOf(game) {
  const mapped = [...(game.catalogNs?.mappings ?? []), ...(game.offerMappings ?? [])].find(({ pageSlug, pageType }) => pageSlug && pageType === 'productHome');
  const slug = String(mapped?.pageSlug ?? game.productSlug ?? '').replace(/\/home$/, '');
  if (!/^[a-z0-9-]+$/.test(slug)) return `${page}/free-games`;
  return `${page}/${game.offerType === 'BUNDLE' ? 'bundles' : 'p'}/${slug}`;
}

/** Os jogos que estão de graça agora e os próximos que a loja já revelou, na ordem em que ficam disponíveis. */
export function readFreeGames(answer, now = Date.now()) {
  const games = answer?.data?.Catalog?.searchStore?.elements;
  if (!Array.isArray(games)) throw new Error('A lista de jogos grátis da Epic mudou de formato.');
  return games.flatMap(game => {
    // O jogo surpresa entra na lista sem o nome. Ele cobre o tempo entre a troca na loja e a próxima coleta.
    const secret = /mystery game/i.test(game.title);
    const title = secret ? 'Jogo surpresa' : cleanTitle(game.title ?? '');
    if (!title) return [];
    const cover = secret ? null : game.keyImages?.find(({ type, url }) => type === 'OfferImageWide' && /^https:\/\/cdn1\.epicgames\.com\/[a-zA-Z0-9._/-]+$/.test(url))?.url ?? null;
    const { promotionalOffers = [], upcomingPromotionalOffers = [] } = game.promotions ?? {};
    return [...promotionalOffers, ...upcomingPromotionalOffers].flatMap(group => group.promotionalOffers)
      .filter(({ startDate, endDate, discountSetting }) => discountSetting?.discountPercentage === 0 && Date.parse(startDate) < Date.parse(endDate) && Date.parse(endDate) > now)
      .map(({ startDate, endDate }) => ({ title, url: secret ? `${page}/free-games` : addressOf(game), cover, startsAt: startDate, endsAt: endDate }));
  }).sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.title.localeCompare(b.title));
}

export const freeGames = () => withRetry(async () => readFreeGames(await requestJson('A Epic', list)));
