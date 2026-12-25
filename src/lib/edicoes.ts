import nintendo from '../data/historico.json';
import catalogue from '../data/offers.json';
import { productSlug } from '../../scripts/historico.mjs';
import { collections } from './colecoes';
import { withinBudget } from './teto.js';

export interface Pack { title: string; price: number; regularPrice: number; endsAt?: string; url: string }
export interface Edition { id: string; title: string; cover: string | null; category: string; publisher: string | null;
  checkedAt: number; prices: number[][]; genres?: string[]; details?: { released?: string; ageRating?: string };
  /** Só no Xbox. */ consoles?: string[]; /** Xbox e Steam. */ released?: string; ageRating?: string;
  /** Incluído com `npm run incluir`. */ chosen?: boolean; /** Só na Steam: o pacote que sai mais barato que o jogo. */ pack?: Pack }

const all = Object.assign({}, nintendo, ...Object.values(collections).map(store => store.history)) as Record<string, Edition>;
const onSale = new Set([
  ...catalogue.games.map(game => productSlug(game)),
  ...Object.values(collections).flatMap(store => [...store.games, ...(store.members?.games ?? [])].map(({ slug }) => slug)),
].filter((slug): slug is string => Boolean(slug)));

/** Todos os jogos com ficha, de todas as lojas, pelo endereço. O teto de páginas está em `teto.js`. */
export const editions = withinBudget(all, onSale) as Record<string, Edition>;
