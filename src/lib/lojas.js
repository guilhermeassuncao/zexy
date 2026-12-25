// O que muda de uma loja para outra. A plataforma sai do fim do endereço da ficha, e a loja sai dela.
/**
 * `name` e `inText` vão nas frases; `brief` cabe em títulos curtos, e `local` é ele com o país; `button` é o rótulo do cartão;
 * `color` é o fundo do símbolo, igual ao `.system-flag` do `portal.css`;
 * `console` completa "em promoção no …"; `filter` é o valor do filtro da vitrine.
 * @typedef {'nintendo' | 'xbox' | 'steam'} StoreKey
 * @typedef {{ key: StoreKey, name: string, inText: string, brief: string, local: string, link: string, button: string, icon: 'switch' | 'xbox' | 'steam', color: string,
 *   console: string, filter: string, sales: string, platforms: string[] }} Store
 */

/** @type {Record<StoreKey, Store>} */
export const stores = {
  nintendo: { key: 'nintendo', name: 'Nintendo eShop Brasil', inText: 'Nintendo eShop Brasil', brief: 'eShop', local: 'eShop Brasil', link: 'Nintendo eShop', button: 'eShop',
    icon: 'switch', color: '#e60012', console: 'Switch', filter: 'Nintendo', sales: 'Jogos de Switch em promoção no Brasil', platforms: ['Switch', 'Switch 2'] },
  xbox: { key: 'xbox', name: 'Loja Xbox Brasil', inText: 'loja Xbox Brasil', brief: 'loja Xbox', local: 'loja Xbox Brasil', link: 'loja Xbox', button: 'Loja',
    icon: 'xbox', color: '#107c10', console: 'Xbox', filter: 'Xbox', sales: 'Jogos de Xbox em promoção no Brasil', platforms: ['Xbox'] },
  steam: { key: 'steam', name: 'Steam', inText: 'Steam', brief: 'Steam', local: 'Steam', link: 'Steam', button: 'Steam',
    icon: 'steam', color: '#1b5a8c', console: 'PC', filter: 'Steam', sales: 'Jogos de PC em promoção na Steam', platforms: ['Steam'] },
};

/** Endereço de uma ficha, de qualquer loja. */
export const gamePattern = /^[a-z0-9-]+-(?:switch(?:-2)?|xbox|steam)$/;
/** @param {string} slug */
export const platformOf = slug => slug.endsWith('-steam') ? 'Steam' : slug.endsWith('-xbox') ? 'Xbox' : slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch';
/** @param {string} slug */
export const storeOf = slug => slug.endsWith('-steam') ? stores.steam : slug.endsWith('-xbox') ? stores.xbox : stores.nintendo;
/** O aparelho por extenso, para textos e fichas. @param {string} slug */
export const deviceOf = slug => storeOf(slug) === stores.nintendo ? `Nintendo ${platformOf(slug)}` : storeOf(slug).console;

const nintendoImage = /^(https:\/\/assets\.nintendo\.com\/image\/upload\/)[^/]*[_,][^/]*\/(.+)$/;
export const xboxImage = /^https:\/\/store-images\.s-microsoft\.com\/image\/[a-zA-Z0-9.-]+$/;
/** De um jogo, de um pacote ou de um conjunto. */
export const steamImage = /^https:\/\/shared\.akamai\.steamstatic\.com\/store_item_assets\/steam\/(?:apps|subs|bundles)\/[a-zA-Z0-9._/-]+\.(?:jpg|png)$/;

/**
 * Imagem de Xbox ou Steam na largura pedida. O Xbox corta pelo endereço. A Steam só guarda tamanhos prontos:
 * a captura tem dois, de 600 e de 1.920, e a capa vem como está. O original da captura chega a 3 MB e nunca é usado.
 * @param {string} url @param {number} width
 */
export function storePicture(url, width) {
  if (xboxImage.test(url)) return `${url}?w=${width}&h=${Math.round(width * 9 / 16)}&q=80&mode=crop`;
  // Nos jogos antigos, a captura tem só números no nome.
  return url.replace(/(\/(?:ss_[a-f0-9]+|\d+))\.jpg$/, `$1.${width <= 600 ? '600x338' : '1920x1080'}.jpg`);
}

/** A arte quadrada do jogo. A Nintendo guarda só o código dela, e o Xbox, o endereço. @param {string | undefined} square */
export function squareImage(square) {
  if (!square) return null;
  if (xboxImage.test(square)) return `${square}?w=1200&h=1200&q=80&mode=crop&format=jpg`;
  return /^[a-f0-9]{32}_1024$/.test(square)
    ? `https://assets.nintendo.com/image/fetch/c_fill,w_1200,h_1200,f_jpg,q_auto/https://atum-img-lp1.cdn.nintendo.net/i/c/${square}` : null;
}

/**
 * O tamanho real da imagem de compartilhamento. O Xbox e a Nintendo cortam no tamanho pedido, e a Steam tem três prontos.
 * @param {string} picture @returns {[number, number]}
 */
export function shareSize(picture) {
  if (!steamImage.test(picture)) return [1200, 630];
  if (/\/header(?:_[a-z]+)?\.jpg$/.test(picture)) return [460, 215];
  return /_2x\.jpg$/.test(picture) ? [1232, 706] : [616, 353];
}

/** A capa em JPG no tamanho do cartão de compartilhamento. @param {string | null | undefined} cover */
export function shareImage(cover) {
  if (cover && xboxImage.test(cover)) return `${cover}?w=1200&h=630&q=80&mode=crop&format=jpg`;
  if (cover && steamImage.test(cover)) return cover;
  const match = cover?.match(nintendoImage);
  return match ? `${match[1]}c_fill,w_1200,h_630,f_jpg,q_auto/${match[2]}` : null;
}
