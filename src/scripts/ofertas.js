// Cada quadro com `data-ofertas` traz uma lista de [fim, ...textos] (currentOffers, em src/lib/consoles.js), da oferta mais
// barata até o preço sem oferta, que não tem fim. Aqui aparece a primeira que ainda vale.
export function showCurrentOffers() {
  for (const box of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-ofertas]'))) {
    /** @type {[number | null, ...string[]][]} */
    const list = JSON.parse(/** @type {string} */ (box.dataset.ofertas));
    const [, ...texts] = /** @type {[number | null, ...string[]]} */ (list.find(([end]) => !end || Date.now() < end));
    box.querySelectorAll('[data-texto]').forEach((node, index) => { node.textContent = texts[index]; });
  }
}
