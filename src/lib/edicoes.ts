import nintendo from '../data/historico.json';
import xbox from '../data/historico-xbox.json';

export interface Edition { id: string; title: string; cover: string | null; category: string; publisher: string | null;
  checkedAt: number; prices: number[][]; genres?: string[]; details?: { released?: string; ageRating?: string };
  /** Só no Xbox. */ consoles?: string[]; released?: string; ageRating?: string }

/** Todos os jogos com ficha, das duas lojas, pelo endereço. */
export const editions = { ...nintendo, ...xbox } as Record<string, Edition>;
