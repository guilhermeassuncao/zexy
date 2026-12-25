import covers from '../data/capas-nintendo.txt?raw';
import { editions } from './edicoes';
import { platformOf, storePicture } from './lojas.js';

const entries = new Map(covers.split('\n').filter(Boolean).map(line => line.split('\t') as [string, string]));

/** A capa de um jogo com ficha no site, de qualquer loja, no tamanho das listas. */
export const editionCover = (slug: string) => storePicture(editions[slug].cover!, 384).replace(/\bw_768\b/, 'w_384');

/**
 * A capa de um jogo pelo endereço dele. O da eShop não precisa ter ficha no site; o do Xbox precisa. A loja pode tirar um jogo
 * do ar de um dia para o outro: aí vem null, e a página segue sem ele.
 */
export function gameCover(slug: string, width: 384 | 768) {
  if (platformOf(slug) === 'Xbox') {
    const cover = editions[slug]?.cover;
    return cover ? storePicture(cover, width) : null;
  }
  const entry = entries.get(slug);
  return entry ? `https://assets.nintendo.com/image/upload/c_limit,w_${width},q_auto,f_auto/store/software/${entry}` : null;
}
