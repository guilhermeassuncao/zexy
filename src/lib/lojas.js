// O que muda de uma loja para outra. A plataforma sai do fim do endereço da ficha, e a loja sai dela.
/** @typedef {{ key: 'nintendo' | 'xbox', name: string, inText: string, brief: string, link: string, icon: 'switch' | 'xbox', console: string }} Store */

/** @type {Record<'nintendo' | 'xbox', Store>} */
export const stores = {
  nintendo: { key: 'nintendo', name: 'Nintendo eShop Brasil', inText: 'Nintendo eShop Brasil', brief: 'eShop', link: 'Nintendo eShop', icon: 'switch', console: 'Switch' },
  xbox: { key: 'xbox', name: 'Loja Xbox Brasil', inText: 'loja Xbox Brasil', brief: 'loja Xbox', link: 'loja Xbox', icon: 'xbox', console: 'Xbox' },
};

/** Endereço de uma ficha, de qualquer loja. */
export const gamePattern = /^[a-z0-9-]+-(?:switch(?:-2)?|xbox)$/;
/** @param {string} slug */
export const platformOf = slug => slug.endsWith('-xbox') ? 'Xbox' : slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch';
/** @param {string} slug */
export const storeOf = slug => slug.endsWith('-xbox') ? stores.xbox : stores.nintendo;

const nintendoImage = /^(https:\/\/assets\.nintendo\.com\/image\/upload\/)[^/]*[_,][^/]*\/(.+)$/;
export const xboxImage = /^https:\/\/store-images\.s-microsoft\.com\/image\/[a-zA-Z0-9.-]+$/;

/** As lojas redimensionam as próprias imagens pelo endereço. @param {string} url @param {number} width */
export const xboxPicture = (url, width) => `${url}?w=${width}&h=${Math.round(width * 9 / 16)}&q=80&mode=crop`;

/** A capa em JPG no tamanho do cartão de compartilhamento. @param {string | null | undefined} cover */
export function shareImage(cover) {
  if (cover && xboxImage.test(cover)) return `${cover}?w=1200&h=630&q=80&mode=crop&format=jpg`;
  const match = cover?.match(nintendoImage);
  return match ? `${match[1]}c_fill,w_1200,h_630,f_jpg,q_auto/${match[2]}` : null;
}
