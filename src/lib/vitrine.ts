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
/** Um jogo mais barato só para quem assina um dos `plans`. Sem data, a loja não informa até quando vale. */
export type MemberOffer = Omit<Offer, 'endsAt'> & { endsAt: string | null; memberOnly: true }

const others = Object.entries(collections);
/** O dia e a hora da coleta mais nova entre as lojas. */
export const checkedAt = Math.max(catalogue.checkedAt, ...others.map(([, store]) => store.checkedAt));
/** O dia da coleta de cada loja. Onde todas aparecem juntas, vale a mais antiga. */
export const updatedAt = { nintendo: catalogue.updatedAt, ...Object.fromEntries(others.map(([key, store]) => [key, store.updatedAt])) } as Record<StoreKey, string>;
export const oldestUpdate = Object.values(updatedAt).sort()[0];

type Store = typeof collections[keyof typeof collections];
type Price = Pick<Offer, 'id' | 'slug' | 'price' | 'regularPrice'> & { endsAt: string | null; plans?: string[] };
const active = ({ endsAt }: { endsAt?: string | null }, now: number) => !endsAt || Date.parse(endsAt) > now;

function storeOffers<Ends extends string | null>({ history, sheets, url }: Store, prices: (Price & { endsAt: Ends })[], now: number, fallback: string) {
  return prices.filter(game => active(game, now)).map(({ id, slug, price, regularPrice, endsAt, plans = [] }) => {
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

const fallbackCover = async () => relative((await getImage({ src: controller, width: 64, format: 'png' })).src);

async function buildOffers() {
  const now = Date.now();
  const fallback = await fallbackCover();
  return alternate(await nintendoOffers(now, fallback), ...others.map(([, store]) => storeOffers(store, store.games, now, fallback)));
}

/** Jogos que só estão mais baratos para quem assina. Eles aparecem quando a pessoa escolhe a assinatura dela no filtro. */
async function buildMemberOffers(): Promise<MemberOffer[]> {
  const now = Date.now();
  const fallback = await fallbackCover();
  const open = new Set((await getOffers()).map(({ slug }) => slug));
  return others.flatMap(([, store]) => {
    const prices = (store.members?.games ?? []).filter(({ slug }) => !open.has(slug) && store.history[slug]).flatMap(({ id, slug, price: regularPrice, offers }) => {
      const best = offers.find(offer => active(offer, now) && offer.price < regularPrice);
      return best ? [{ id, slug, price: best.price, regularPrice, endsAt: best.endsAt ?? null, plans: best.plans }] : [];
    });
    return storeOffers(store, prices, now, fallback).map(offer => ({ ...offer, memberOnly: true as const }));
  }).sort((a, b) => b.discount - a.discount);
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

let members: ReturnType<typeof buildMemberOffers> | undefined;
export const getMemberOffers = () => {
  if (import.meta.env.DEV) return buildMemberOffers();
  return members ??= buildMemberOffers();
};
