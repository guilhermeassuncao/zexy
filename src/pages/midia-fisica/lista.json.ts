import type { APIRoute } from 'astro';
import { soldBy } from '../../lib/shopee.js';
import { boxCards } from '../../lib/midia-fisica.js';
import { getBoxGames } from '../../lib/montar-midia-fisica';

// A lista inteira, que src/scripts/midia-fisica.js busca depois que a página abre. O HTML traz só os primeiros cartões.
export const GET: APIRoute = async () => new Response(JSON.stringify(boxCards(await getBoxGames()).map(({ score, offer, ...game }) => ({
  ...game, cover: game.cover.replace(/^\.\//, '/'), smallCover: game.smallCover.replace(/^\.\//, '/'),
  store: offer.store, price: offer.price, url: offer.url, expiresAt: offer.expiresAt, note: offer.note, by: soldBy(offer) }))), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
