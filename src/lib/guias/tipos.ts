import type { Store } from '../lojas.js';

/**
 * Um jogo mostrado com capa. `slug` é o endereço dele na loja digital. O preço vem da ficha do site quando o jogo tem uma;
 * sem ficha, vale o `price` daqui.
 */
export interface GuideGame { slug: string; title: string; note: string; price?: number }

/** Um jogo que o site só mostra em caixa, com a foto e o preço da Shopee. `key` é a chave dele em src/data/consoles.json. */
export interface GuideBox { key: string; title: string; note: string }

/** O texto de uma cena animada. `items` são as escolhas que a pessoa pode tocar. */
export interface GuideScene { title: string; text: string; items?: [name: string, text: string][]; tip?: string }

/** Um gasto além do console. O preço do dia vem das ofertas do site (custos.js). */
export interface Cost {
  name: string; note: string;
  /** Vale quando o site não tem o preço do dia. */ price: number;
  chosen?: boolean;
  /** As chaves das ofertas em controles.json ou acessorios.json. Vale a mais barata, e a `page` é a que mostra todas elas. */ offers?: string[];
  /** O endereço da ficha, quando o gasto é um jogo que tem uma. */ game?: string;
  /** Para onde levar quem quer saber mais. */ page?: string;
}

/** O texto de uma página de console. Todo número daqui foi conferido na fonte em `checkedOn`. */
export interface ConsoleGuide {
  /** O endereço da página e a chave das ofertas (src/lib/consoles.js). */ slug: string;
  name: string;
  /** A loja digital do console no site. O PlayStation não tem. */ store: Store | null;
  /** O filtro da vitrine. */ platform: string;
  seo: { title: string; description: string };
  answer: string;
  /** O preço que a fabricante sugere hoje no Brasil, em reais, por modelo, com o nome que o Engine dá ao modelo. O primeiro vale para a conta. */
  suggested: Record<string, number>;
  /** De quando é o preço sugerido, se ele for antigo. Entra no aviso das ofertas. */ suggestedNote?: string;
  /** O que dizer no quadro sem oferta quando o preço sugerido é antigo e o de loja já é outro. */ fairPrice?: string;
  /** Para quando não há preço sugerido hoje: o menor preço de aparelho novo visto fora das ofertas do site, com o dia (AAAA-MM-DD). */
  seen?: { price: number; model: string; on: string; where: string };
  checkedOn: string;
  facts: [label: string, value: string][];
  pros: [title: string, text: string][];
  cons: [title: string, text: string][];
  yes: string[];
  no: string[];
  games: { title: string; text: string; list: GuideGame[]; /** Sem preço: o destaque é outro. */ plain?: boolean }[];
  /** Jogos em caixa, para o console sem loja digital no site. Só aparece o que tem oferta no dia. */
  boxes?: { title: string; text: string; list: GuideBox[] }[];
  /** Os textos das cenas animadas. */ scenes?: Record<string, GuideScene>;
  /** Quantos jogos cabem: o espaço livre de cada modelo e o tamanho de jogos conhecidos, em GB. */
  space?: { title: string; text: string; models: { name: string; free: number }[]; games: { name: string; size: number }[]; tip: string };
  costs: Cost[];
  compare: {
    title: string; text: string[]; ours: string; other: string;
    /** O modelo do lado de cá, quando a página fala de mais de um e a comparação é só com ele. */ oursModel?: string;
    /** Onde buscar o preço do outro console em src/data/consoles.json. */ otherOffer?: { page: string; model: string };
    /** `size` é o tamanho da barra, de 0 a 1. `best` diz qual lado ganha na linha. */
    rows: { label: string; ours: [text: string, size: number]; other: [text: string, size: number]; best: 'ours' | 'other' }[];
  };
  /** O que vem na caixa. */ box: string[];
  versions: { intro: string; list: { name: string; text: string; cover?: string }[]; tip: string };
  care: [title: string, text: string][];
  questions: [question: string, answer: string][];
  sources: [name: string, url: string][];
  art: string;
}

/** Prende o "R$" ao número, para o preço nunca quebrar no meio da linha. */
export const glue = (value: unknown): unknown => typeof value === 'string' ? value.replaceAll('R$ ', 'R$\u00a0')
  : Array.isArray(value) ? value.map(glue)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, glue(item)])) : value;

export const consoleGuide = (guide: ConsoleGuide): ConsoleGuide => ({ ...glue(guide) as ConsoleGuide, store: guide.store });
