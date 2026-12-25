/** Os aparelhos que têm página em /controles/. */
export type DeviceSlug = 'switch' | 'xbox' | 'ps5' | 'pc' | 'celular';

/** Um controle. As ofertas usam a mesma chave no Zexy Engine (engine/controles.py). */
export interface Pad {
  name: string;
  brand: string;
  /** Como ele liga em cada aparelho. Aparelho que falta aqui é aparelho em que a fabricante não diz que ele funciona. */
  works: Partial<Record<DeviceSlug, string>>;
  stick: 'Comum' | 'Hall effect' | 'TMR' | 'Não informada';
  /** Botões atrás. */ back?: number;
  dock?: boolean;
  gyro?: string;
  /** Liga o Switch 2 de longe, segundo a fabricante ou quem testou. */ wakes?: true;
  /** O nome que as lojas usam, quando não é o da marca. */ alias?: string;
  /** O preço sugerido no Brasil, para quando não há oferta. */ suggested?: number;
  /** De onde veio a compatibilidade. */ source: string;
}

export interface Level {
  /** Os controles deste nível, em ordem de preferência: aparece o primeiro que tem oferta. No nível mais barato, aparece o de menor preço. */ pads: string[];
  /** Um texto só ou, quando os controles são diferentes, um para cada um. */ text: string | Record<string, string>;
}

export interface Device {
  slug: DeviceSlug;
  name: string;
  short: string;
  /** "no Xbox", "no PC". */ on: string;
  /** O título da página, com a parte em destaque separada. */ heading: [string, string];
  seo: { title: string; description: string };
  answer: string;
  facts: [string, string][];
  originals: { title: string; text: string; pads: [key: string, text: string][] };
  brands: { name: string; text: string; tip?: string; levels: [Level, Level, Level] }[];
  /** Sem marca paralela, o que dizer no lugar. */ instead?: { title: string; text: string[] };
  others: { text: string; pads: [key: string, text: string][] };
  care: [string, string][];
  questions: [string, string][];
  links: [string, string][];
  sources: [string, string][];
}
