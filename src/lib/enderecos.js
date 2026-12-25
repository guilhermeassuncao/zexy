/**
 * O endereço de uma página do site, a partir do caminho até a raiz: "./", "../../" ou "/".
 * Os que começam com ponto levam o `index.html`, para o site montado abrir também direto do disco, e a publicação o
 * retira. Com "/", só dá para abrir pelo servidor, e o endereço já sai limpo.
 * @param {string} base @param {string} [path] como "jogos/hades-switch/"
 */
export const pageLink = (base, path = '') => base === '/' ? `/${path}` : `${base}${path}index.html`;

/** Um arquivo do site montado, como "/_astro/capa.webp" ou "./_astro/capa.webp". @param {string} base @param {string} src */
export const assetLink = (base, src) => src.replace(/^\.?\//, base);
