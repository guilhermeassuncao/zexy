import { getImage } from 'astro:assets';

const arts = import.meta.glob<{ default: ImageMetadata }>('../../assets/cartoes/{cartao,cenario}-*.webp', { eager: true });

/** O desenho de um gift card ou o cenário da página dele. */
export const artOf = (kind: 'cartao' | 'cenario', slug: string) => arts[`../../assets/cartoes/${kind}-${slug}.webp`].default.src;

/** O cenário no tamanho dos cartões pequenos: o grande só vai no topo da própria página. */
export const smallScenery = async (slug: string) => (await getImage({ src: arts[`../../assets/cartoes/cenario-${slug}.webp`].default, width: 780, format: 'webp' })).src;
