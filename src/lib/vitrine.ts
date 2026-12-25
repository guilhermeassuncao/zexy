import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import controller from '../assets/zexy-games-icone.png';
import catalogue from '../data/offers.json';
import { store as nintendoStore } from '../../scripts/eshop.mjs';
import { offerCategory } from '../../scripts/promocoes.mjs';
import { discountOf } from './busca.js';
import { collections } from './colecoes';
import { editions } from './edicoes';
import { byInitial } from './indice.js';
import { platformOf, storeOf, storePicture, type StoreKey } from './lojas.js';
import { filterGenres, genresOf } from './temas.js';

const covers = import.meta.glob<{ default: ImageMetadata }>('../assets/capas/*.jpg', { eager: true });
const relative = (src: string) => src.replace(/^\//, './');

export interface Offer { id: string; slug: string; title: string; url: string; platform: string; price: number; regularPrice: number;
  endsAt: string; cover: string; smallCover: string; discount: number; genres: string[]; category: string;
  /** As assinaturas que já incluem o jogo. */ plans: string[] }
/** Um jogo mais barato só para quem assina um dos `plans`. Sem data, a loja não informa até quando vale. */
export type MemberOffer = Omit<Offer, 'endsAt'> & { endsAt: string | null; memberOnly: true }

/** Um jogo de qualquer lista da vitrine. Sem data, ele está fora de promoção ou a loja não informa o prazo. */
export type ListedGame = Omit<Offer, 'endsAt'> & { endsAt: string | null;
  /** Nas listas de `listas.js`, por que o jogo está ali e como dá para jogar junto. */ note?: string; modes?: string[];
  /** Só quem assina um dos `plans` paga este preço. */ memberOnly?: true };

const others = Object.entries(collections);
/** O dia e a hora da coleta mais nova entre as lojas. */
export const checkedAt = Math.max(catalogue.checkedAt, ...others.map(([, store]) => store.checkedAt));
/** A publicação, que vai no endereço dos arquivos da lista para o navegador não juntar dados de duas coletas. */
export const release = process.env.GITHUB_SHA?.slice(0, 12) ?? checkedAt;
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

async function nintendoArt(id: string, cover: string) {
  const src = covers[`../assets/capas/${id}.jpg`]?.default;
  if (!src) return { cover, smallCover: cover.replace(/\bw_768\b/, 'w_384') };
  return {
    cover: relative((await getImage({ src, width: 768, format: 'webp', quality: 82 })).src),
    smallCover: relative((await getImage({ src, width: 384, format: 'webp', quality: 80 })).src),
  };
}

function nintendoOffers(now: number, fallback: string): Promise<Offer[]> {
  return Promise.all(catalogue.games.filter(game => Date.parse(game.endsAt) > now).map(async game => {
    const { id, title, url, platform, price, regularPrice, endsAt } = game;
    const slug = url.split('/').at(-2)!;
    const category = 'category' in game ? game.category : offerCategory(id);
    return {
      id, title, url, platform, price, regularPrice, endsAt, ...await nintendoArt(id, game.cover || fallback),
      discount: discountOf(price, regularPrice),
      genres: genresOf(slug, { title, category, genres: game.genres || [] }), category, slug,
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

/** Os jogos com ficha que estão fora de promoção, pelo endereço e com o preço cheio. */
async function fullPriceGames(slugs: string[]): Promise<ListedGame[]> {
  const fallback = await fallbackCover();
  return Promise.all(slugs.map(async slug => {
    const { id, title, cover, prices, genres = [], category } = editions[slug];
    const [, last, regular] = prices.at(-1)!;
    const price = (regular || last) / 100;
    const store = storeOf(slug).key;
    const art = store === 'nintendo' ? await nintendoArt(id, cover || fallback)
      : { cover: cover ? storePicture(cover, 768) : fallback, smallCover: cover ? storePicture(cover, 384) : fallback };
    return { id, slug, title, url: store === 'nintendo' ? `${nintendoStore}${slug}/` : collections[store].url(id), platform: platformOf(slug),
      price, regularPrice: price, endsAt: null, ...art, discount: 0, genres: filterGenres(genresOf(slug, { title, category, genres })), category, plans: [] };
  }));
}

/** Todos os jogos com ficha, pelo endereço, em promoção ou não. */
async function buildGames(): Promise<Map<string, ListedGame>> {
  const offers = await getOffers();
  const onSale = new Set(offers.map(({ slug }) => slug));
  const others = await fullPriceGames(Object.keys(editions).filter(slug => !onSale.has(slug)));
  return new Map([...offers, ...others].map(game => [game.slug, game]));
}

let games: ReturnType<typeof buildGames> | undefined;
export const getGames = () => {
  if (import.meta.env.DEV) return buildGames();
  return games ??= buildGames();
};

/** Os mesmos jogos, por letra, em ordem alfabética. */
async function buildLetters(): Promise<[string, ListedGame[]][]> {
  const games = await getGames();
  return byInitial(editions).map(([initial, names]) => [initial, names.map(({ slug }) => games.get(slug)!).filter(Boolean)]);
}

let letters: ReturnType<typeof buildLetters> | undefined;
export const getLetters = () => {
  if (import.meta.env.DEV) return buildLetters();
  return letters ??= buildLetters();
};
