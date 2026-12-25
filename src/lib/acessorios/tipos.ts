/** As páginas de /acessorios/. */
export type GearSlug = 'ps5' | 'ssd-ps5' | 'ps4' | 'xbox' | 'switch-2' | 'switch';
/** O desenho que entra no lugar da foto quando não há oferta (artes.ts). */
export type GearArt = 'ssd' | 'hd-externo' | 'memoria' | 'headset' | 'base' | 'volante' | 'estojo';

/** Um acessório. As ofertas usam a mesma chave no Zexy Engine (engine/acessorios.py). */
export interface Product {
  name: string;
  art: GearArt;
  /** O que a pessoa precisa saber antes de comprar. */ facts: [label: string, value: string][];
  /** O espaço, em TB, para mostrar quanto sai cada 1 TB. */ tb?: number;
  source?: [name: string, url: string];
}

export interface Group {
  id: string;
  icon: 'copy' | 'pad' | 'sound' | 'bag' | 'star' | 'search' | 'tv';
  title: string;
  text: string;
  /** Um aviso curto depois dos produtos, em HTML. */ tip?: string;
  /** Mostra do mais barato para o mais caro, e não na ordem da lista: para quando qualquer um serve e o preço muda muito. */ byPrice?: boolean;
  /** Os produtos. Com mais de uma chave, aparece o mais barato delas. */ picks: [key: string | string[], text: string][];
}

export interface GearPage {
  slug: GearSlug;
  name: string;
  short: string;
  /** "no PS5". */ on: string;
  /** O que há de principal na página, para o cartão dela. */ summary: string;
  heading: [string, string];
  seo: { title: string; description: string };
  answer: string;
  facts: [string, string][];
  groups: Group[];
  /** O passo a passo, quando montar assusta. */ steps?: { title: string; text: string; list: [string, string][]; tip: string };
  works: [string, string][];
  fails: [string, string][];
  care: [string, string][];
  questions: [string, string][];
  links: [string, string][];
  sources: [string, string][];
}
