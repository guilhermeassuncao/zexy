// As cenas do Switch 2: os três modos de jogar, o controle que vira mouse e o cartucho ao lado do cartão-chave.
import './cena-modos.js';
import { animate, clear, fade, scene, take } from './cenas.js';

/** @param {string} selector @param {ParentNode} [root] @returns {any} */
const one = (selector, root = document) => root.querySelector(selector);
/** @param {string} selector @param {ParentNode} [root] @returns {any[]} */
const all = (selector, root = document) => [...root.querySelectorAll(selector)];

const slider = one('#posicao');
const mouse = scene('.mouse-art', playMouse, { restored: () => {
  move(slider.value);
  return slider.value !== slider.defaultValue;
} });
/** @param {number} value de 0 a 100 */
function move(value) {
  const offset = value - 50;
  one('.track .right').style.transform = `translate(${offset * 7}%,-55%) rotate(-90deg) scaleX(.69)`;
  one('.mouse-art .i-cursor').style.transform = `translateX(${offset * 8}%)`;
}
function playMouse() {
  clear(mouse);
  slider.value = 50;
  move(50);
  const offsets = [0, .22, .5, .8, 1];
  const values = [0, 0, 38, -37, 0];
  const timing = { easing: 'steps(75)' };
  animate(mouse, '.track .right', values.map((value, i) => ({ offset: offsets[i],
    transform: i === 0 ? 'translate(0,-70%) rotate(0deg) scaleX(1)' : `translate(${value * 7}%,-55%) rotate(-90deg) scaleX(.69)` })), 4000, 0, timing);
  animate(mouse, '.i-cursor', values.map((value, i) => ({ offset: offsets[i], transform: `translateX(${value * 8}%)` })), 4000, 0, timing);
}
slider.addEventListener('input', () => {
  take(mouse);
  clear(mouse);
  move(slider.value);
});
one('#mouse .rever').addEventListener('click', () => {
  take(mouse);
  playMouse();
});

// As duas mídias entram juntas, e a espera do download aparece ao lado do jogo que já abriu.
const cards = scene('#midia .duas', playCards, { share: .58 });
function playCards() {
  clear(cards);
  for (const card of all('.media', cards.root)) animate(cards, card, [{ transform: 'translateY(0)' }, { transform: 'translateY(108%)' }], 600, 480, { easing: 'steps(14)' });
  for (const label of all('.steps', cards.root)) fade(cards, label, 0, 1, 180, 1080);
  fade(cards, '.cartucho .game', 0, 1, 200, 1120);
  fade(cards, '.cartao-chave .game', 0, 1, 200, 3640);
  animate(cards, '.load', [{ opacity: 0 }, { opacity: 1, offset: .05 }, { opacity: 1, offset: .96 }, { opacity: 0 }], 2580, 1080);
  animate(cards, '.load i', [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 2200, 1290, { easing: 'steps(16)' });
}
one('#midia .rever').addEventListener('click', () => {
  take(cards);
  playCards();
});
