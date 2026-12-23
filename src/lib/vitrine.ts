import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import controller from '../assets/zexy-games-icone.png';
import catalogue from '../data/offers.json';
import { offerCategory } from '../../scripts/promocoes.mjs';
import { collections } from './colecoes';
import { platformOf, storePicture, type StoreKey } from './lojas.js';
import { filterGenres } from './temas.js';

const covers = import.meta.glob<{ default: ImageMetadata }>('../assets/capas/*.jpg', { eager: true });
const relative = (src: string) => src.replace(/^\//, './');

const discountOf = (price: number, regularPrice: number) => Math.round(100 * (1 - price / regularPrice));

export interface Offer { id: string; slug: string; title: string; url: string; platform: string; price: number; regularPrice: number;
  endsAt: string; cover: string; smallCover: string; discount: number; genres: string[]; category: string;
  /** As assinaturas que já incluem o jogo. */ plans: string[] }

const others = Object.entries(collections);
/** O dia e a hora da coleta mais nova entre as lojas. */
export const checkedAt = Math.max(catalogue.checkedAt, ...others.map(([, store]) => store.checkedAt));
/** O dia da coleta de cada loja. Onde todas aparecem juntas, vale a mais antiga. */
export const updatedAt = { nintendo: catalogue.updatedAt, ...Object.fromEntries(others.map(([key, store]) => [key, store.updatedAt])) } as Record<StoreKey, string>;
export const oldestUpdate = Object.values(updatedAt).sort()[0];

function storeOffers({ games, history, sheets, url }: typeof collections[keyof typeof collections], now: number, fallback: string): Offer[] {
  return games.filter(game => Date.parse(game.endsAt) > now).map(({ id, slug, price, regularPrice, endsAt, plans = [] }) => {
    const edition = history[slug];
    const art = (sheets[slug]?.id === id && sheets[slug].cover) || edition.cover;
    // A capa grande da Steam pesa quatro vezes mais e não aparece melhor no cartão.
    const card = platformOf(slug) === 'Steam' ? edition.cover : art;
    return {
      id, slug, title: edition.title, url: url(id), platform: platformOf(slug), price, regularPrice, endsAt,
      cover: card ? storePicture(card, 768) : fallback, smallCover: card ? storePicture(card, 384) : fallback,
      discount: discountOf(price, regularPrice), genres: filterGenres(edition.genres ?? []), category: edition.category, plans,
    };
  });
}

/** Um jogo de cada loja por vez, na ordem de destaque de cada uma. */
const alternate = (...lists: Offer[][]) =>
  Array.from({ length: Math.max(...lists.map(list => list.length)) }, (_, i) => lists.map(list => list[i])).flat().filter(Boolean);

async function buildOffers() {
  const now = Date.now();
  const fallback = relative((await getImage({ src: controller, width: 64, format: 'png' })).src);
  return alternate(await nintendoOffers(now, fallback), ...others.map(([, store]) => storeOffers(store, now, fallback)));
}

function nintendoOffers(now: number, fallback: string): Promise<Offer[]> {
  return Promise.all(catalogue.games.filter(game => Date.parse(game.endsAt) > now).map(async game => {
    const { id, title, url, platform, price, regularPrice, endsAt } = game;
    const src = covers[`../assets/capas/${id}.jpg`]?.default;
    const cover = src ? relative((await getImage({ src, width: 768, format: 'webp', quality: 82 })).src) : game.cover || fallback;
    const smallCover = src ? relative((await getImage({ src, width: 384, format: 'webp', quality: 80 })).src)
      : cover.replace(/\bw_768\b/, 'w_384');
    return {
      id, title, url, platform, price, regularPrice, endsAt, cover, smallCover,
      discount: discountOf(price, regularPrice),
      genres: game.genres || [],
      category: 'category' in game ? game.category : offerCategory(id),
      slug: url.split('/').at(-2)!,
      plans: [],
    };
  }));
}

let build: ReturnType<typeof buildOffers> | undefined;
export const getOffers = () => {
  if (import.meta.env.DEV) return buildOffers();
  return build ??= buildOffers();
};
