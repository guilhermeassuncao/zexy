import { getOffers } from '../lib/vitrine';
import catalogue from '../data/offers.json';

export async function GET() {
  const offers = await getOffers();
  const records = offers.map(({ id, title, slug, price, regularPrice, endsAt, cover, genres, category, smallCover }) => [
    id, title, slug, price, regularPrice, endsAt, cover, genres, category,
    // Capa local otimizada por Astro. Nos links da Nintendo, basta trocar a largura.
    cover.startsWith('./_astro/') ? smallCover : null,
  ]);
  return new Response(`window.zexyOffers=${JSON.stringify({ checkedAt: catalogue.checkedAt, records })};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
