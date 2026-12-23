import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import controller from '../assets/zexy-games-icone.png';
import catalogue from '../data/offers.json';
import xboxSheets from '../data/fichas-xbox.json';
import xboxHistory from '../data/historico-xbox.json';
import xbox from '../data/xbox.json';
import { offerCategory } from '../../scripts/promocoes.mjs';
import { productUrl } from '../../scripts/xbox.mjs';
import type { Edition } from './edicoes';
import { xboxPicture } from './lojas.js';
import { filterGenres } from './temas.js';

const covers = import.meta.glob<{ default: ImageMetadata }>('../assets/capas/*.jpg', { eager: true });
const relative = (src: string) => src.replace(/^\//, './');

const discountOf = (price: number, regularPrice: number) => Math.round(100 * (1 - price / regularPrice));

export interface Offer { id: string; slug: string; title: string; url: string; platform: string; price: number; regularPrice: number;
  endsAt: string; cover: string; smallCover: string; discount: number; genres: string[]; category: string }

export const checkedAt = Math.max(catalogue.checkedAt, xbox.checkedAt);
/** O dia da coleta de cada loja. Onde as duas aparecem juntas, vale a mais antiga. */
export const updatedAt = { nintendo: catalogue.updatedAt, xbox: xbox.updatedAt, both: [catalogue.updatedAt, xbox.updatedAt].sort()[0] };

function xboxOffers(now: number, fallback: string): Offer[] {
  const editions = xboxHistory as Record<string, Edition>;
  const sheets = xboxSheets as Record<string, { id: string; cover: string | null }>;
  return xbox.games.filter(game => Date.parse(game.endsAt) > now).map(({ id, slug, price, regularPrice, endsAt }) => {
    const edition = editions[slug];
    const art = (sheets[slug]?.id === id && sheets[slug].cover) || edition.cover;
    return {
      id, slug, title: edition.title, url: productUrl(id), platform: 'Xbox', price, regularPrice, endsAt,
      cover: art ? xboxPicture(art, 768) : fallback, smallCover: art ? xboxPicture(art, 384) : fallback,
      discount: discountOf(price, regularPrice), genres: filterGenres(edition.genres ?? []), category: edition.category,
    };
  });
}

/** Um jogo de cada loja por vez, na ordem de destaque de cada uma. */
const alternate = (a: Offer[], b: Offer[]) =>
  Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean);

async function buildOffers() {
  const now = Date.now();
  const fallback = relative((await getImage({ src: controller, width: 64, format: 'png' })).src);
  return alternate(await nintendoOffers(now, fallback), xboxOffers(now, fallback));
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
    };
  }));
}

let build: ReturnType<typeof buildOffers> | undefined;
export const getOffers = () => {
  if (import.meta.env.DEV) return buildOffers();
  return build ??= buildOffers();
};
