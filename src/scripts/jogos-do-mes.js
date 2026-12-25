// Os presentes do mês, no PS Plus: cada um balança, abre e solta a capa de um jogo. O placar conta e soma junto.
import { animate, clear, scene } from './cenas.js';

const root = /** @type {HTMLElement} */ (document.querySelector('.mes'));
const prices = /** @type {number[]} */ (JSON.parse(/** @type {string} */ (root.dataset.precos)));
const count = /** @type {HTMLElement} */ (root.querySelector('[data-conta]'));
/** Falta quando algum jogo está sem preço. */
const sum = /** @type {HTMLElement | null} */ (root.querySelector('[data-soma]'));
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const gifts = [...root.querySelectorAll('.presentes li')];
/** Com mais jogos, cada presente abre mais rápido. */
const turn = Math.min(1500, 4500 / gifts.length);

/** O placar com os primeiros jogos já abertos. @param {number} opened */
function score(opened) {
  count.textContent = String(opened);
  if (sum) sum.textContent = money.format(prices.slice(0, opened).reduce((total, price) => total + price, 0));
}

const state = scene('.mes', play, { share: .45, still: () => {
  root.classList.add('pronto', 'quieto');
  score(prices.length);
} });

function play() {
  clear(state);
  root.classList.remove('quieto');
  score(0);
  gifts.forEach((gift, index) => {
    const start = 350 + index * turn;
    const open = start + 620;
    const part = /** @param {string} name */ name => /** @type {Element} */ (gift.querySelector(name));
    const wiggle = [0, -5, 5, -5, 5, -3, 0].map(angle => ({ transform: `rotate(${angle}deg) scale(${angle ? 1.05 : 1})` }));
    animate(state, part('.presente'), wiggle, 620, start, { fill: 'none' });
    animate(state, part('.tampa'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(8%, -34%) rotate(16deg)', opacity: 1, offset: .6 }, { transform: 'translate(20%, -46%) rotate(30deg)', opacity: 0 }], 520, open, { easing: 'ease-out' });
    animate(state, part('.presente img'), [{ opacity: 1 }, { opacity: 0 }], 260, open + 420);
    animate(state, part('.capa-jogo'), [{ transform: 'translateY(12%) scale(.12)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translateY(-9%) scale(1.06)', opacity: 1, offset: .72 }, { transform: 'none', opacity: 1 }], 620, open + 130, { easing: 'ease-out' });
    animate(state, part('.numero'), [{ transform: 'scale(0) rotate(-40deg)', opacity: 0 }, { transform: 'scale(1.35)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], 380, open + 560, { easing: 'ease-out' });
    animate(state, part('.diz'), [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }], 320, open + 560);
    animate(state, count, [{ transform: 'none' }, { transform: 'scale(1.35)', offset: .4 }, { transform: 'none' }], 340, open + 600, { fill: 'none' });
    animate(state, count, [], open + 600).onfinish = () => score(index + 1);
  });
  root.classList.add('pronto');
}
root.querySelector('.rever')?.addEventListener('click', play);
