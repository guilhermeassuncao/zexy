import nintendo from '../data/historico.json';
import { collections } from './colecoes';

export interface Edition { id: string; title: string; cover: string | null; category: string; publisher: string | null;
  checkedAt: number; prices: number[][]; genres?: string[]; details?: { released?: string; ageRating?: string };
  /** Só no Xbox. */ consoles?: string[]; /** Xbox e Steam. */ released?: string; ageRating?: string }

/** Todos os jogos com ficha, de todas as lojas, pelo endereço. */
export const editions = Object.assign({}, nintendo, ...Object.values(collections).map(store => store.history)) as Record<string, Edition>;
