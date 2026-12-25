// As páginas de controles: tira a oferta vencida e deixa o aviso no lugar dela.
import './cenas.js';
import { showCurrentOffers } from './ofertas.js';

function hideExpired() {
  for (const link of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-some]'))) link.hidden = Date.now() >= Number(link.dataset.some);
  for (const card of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.controle[data-vence]'))) {
    const over = Date.now() >= Number(card.dataset.vence);
    /** @type {HTMLElement} */ (card.querySelector('.com-oferta')).hidden = over;
    /** @type {HTMLElement} */ (card.querySelector('.falta')).hidden = !over;
  }
  showCurrentOffers();
}
hideExpired();
setInterval(hideExpired, 60000);
