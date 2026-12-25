/** As páginas de /assinaturas/. */
export type SubSlug = 'game-pass' | 'ps-plus' | 'nintendo-switch-online';

export interface Plan {
  name: string;
  /** Um selo curto, no plano que serve para mais gente. */ tag?: string;
  /** Para quem ele é. */ who: string;
  price: number;
  /** "por mês", "por ano". */ per: string;
  /** Os outros tempos de cobrança. */ other?: [time: string, price: number][];
  /** O que vem nele. */ has: string[];
  /** O tempo que o cartão paga, para a linha do gift card. */ pays: string;
}

export interface Subscription {
  slug: SubSlug;
  name: string;
  /** A página de gift card que paga esta assinatura (src/lib/cartoes/). */ card: 'xbox' | 'playstation' | 'nintendo';
  heading: [string, string];
  seo: { title: string; description: string };
  answer: string;
  /** O preço do topo. */ from: [value: number, per: string, detail: string];
  /** O que há de principal nela, para o cartão da página. */ summary: string;
  facts: [string, string][];
  plans: { text: string; list: Plan[]; note: string };
  table: { columns: string[]; rows: [string, ...string[]][] };
  /** O que dá para jogar em cada plano, conferido no dia. */ library?: { title: string; text: string; list: [string, string][] };
  yes: string[];
  no: string[];
  care: [string, string][];
  questions: [string, string][];
  links: [string, string][];
  sources: [string, string][];
}
