import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import controller from '../assets/zexy-games-icone.png';
import catalogue from '../data/offers.json';
import { offerCategory } from '../../scripts/promocoes.mjs';

const covers = import.meta.glob<{ default: ImageMetadata }>('../assets/capas/*.jpg', { eager: true });
const relative = (src: string) => src.replace(/^\//, './');

async function buildOffers() {
  const now = Date.now();
  const fallback = relative((await getImage({ src: controller, width: 64, format: 'png' })).src);
  return Promise.all(catalogue.games.filter(game => Date.parse(game.endsAt) > now).map(async game => {
    const { id, title, url, platform, price, regularPrice, endsAt } = game;
    const src = covers[`../assets/capas/${id}.jpg`]?.default;
    const cover = src ? relative((await getImage({ src, width: 768, format: 'webp', quality: 82 })).src) : game.cover || fallback;
    const smallCover = src ? relative((await getImage({ src, width: 384, format: 'webp', quality: 80 })).src)
      : cover.replace(/\bw_768\b/, 'w_384');
    return {
      id, title, url, platform, price, regularPrice, endsAt, cover, smallCover,
      discount: Math.round(100 * (1 - price / regularPrice)),
      genres: game.genres || [],
      category: 'category' in game ? game.category : offerCategory(id),
      slug: url.split('/').at(-2)!,
    };
  }));
}

let build: ReturnType<typeof buildOffers> | undefined;
export const getOffers = () => {
  if (import.meta.env.DEV) return buildOffers();
  return build ??= buildOffers();
};
