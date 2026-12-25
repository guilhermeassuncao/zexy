// O que toda página de console faz: tira a oferta vencida, refaz o menor preço, soma os gastos e anima as barras.
import { animate, scene } from './cenas.js';
import { showCurrentOffers } from './ofertas.js';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
/** @param {string} selector @param {ParentNode} [root] */
const all = (selector, root = document) => /** @type {HTMLElement[]} */ ([...root.querySelectorAll(selector)]);
// Sem oferta, vale o que a página escreveu no <body>: o preço sugerido ou o último preço visto.
const fallback = /** @type {Record<string, string>} */ (document.body.dataset);
let base = Number(fallback.preco);

const form = /** @type {HTMLFormElement} */ (document.querySelector('#conta'));
function sum() {
  const chosen = all('input:checked', form).map(input => Number(input.dataset.preco));
  const total = chosen.reduce((sum, price) => sum + price, base);
  /** @type {HTMLElement} */ (form.querySelector('[data-total]')).textContent = money.format(total);
  /** @type {HTMLElement} */ (form.querySelector('[data-parte]')).style.width = `${100 * base / total}%`;
  /** @type {HTMLElement} */ (form.querySelector('[data-extra]')).textContent = chosen.length
    ? `${money.format(total - base)} além do console` : 'Só o console, sem nenhum jogo';
}
form.addEventListener('change', sum);
form.addEventListener('submit', event => event.preventDefault());
// Ao voltar para a página, o navegador devolve as caixas marcadas depois que ela carrega.
addEventListener('pageshow', sum);

function hideExpired() {
  for (const node of all('[data-some]')) node.hidden = Date.now() >= Number(node.dataset.some);
  // A promoção da loja digital acabou: o cartão volta ao preço cheio.
  for (const card of all('[data-acaba]').filter(card => Date.now() >= Number(card.dataset.acaba))) {
    for (const node of all('.deal, .prices s', card)) node.remove();
    /** @type {HTMLElement} */ (card.querySelector('.prices strong')).textContent = money.format(Number(card.dataset.cheio));
    card.removeAttribute('data-acaba');
  }
  const offers = all('[data-vence]');
  for (const offer of offers) offer.hidden = Date.now() >= Number(offer.dataset.vence);
  const left = offers.filter(offer => !offer.hidden);
  // A página publica as ofertas da mais barata para a mais cara, e a mais barata pode ser um pacote com jogo.
  const cheapest = left[0];
  base = Number((cheapest?.dataset ?? fallback).preco);
  for (const node of all('[data-menor]')) node.textContent = money.format(base);
  for (const node of all('[data-menor-rotulo]')) node.textContent = cheapest ? 'A partir de' : fallback.rotulo;
  for (const node of all('[data-menor-loja]')) node.textContent = (cheapest?.dataset ?? fallback).detalhe;
  showCurrentOffers();
  for (const node of all('[data-com-oferta]')) node.hidden = !cheapest;
  for (const node of all('[data-sem-oferta]')) node.hidden = Boolean(cheapest);
  sum();
}
hideExpired();
setInterval(hideExpired, 60000);

const bars = scene('.barras', () => all('i', /** @type {ParentNode} */ (bars.root)).forEach((bar, index) =>
  animate(bars, bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 720, index * 70, { easing: 'steps(24,start)' })));
