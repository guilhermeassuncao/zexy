// Quantos jogos cabem no console (src/components/consoles/Espaco.astro). Na primeira vez, os jogos entram sozinhos.
import { animate, clear, moving, scene, take } from './cenas.js';

const root = /** @type {HTMLElement} */ (document.querySelector('#espaco'));
const boxes = /** @type {HTMLInputElement[]} */ ([...root.querySelectorAll('.jogos-gb input')]);
const models = /** @type {HTMLInputElement[]} */ ([...root.querySelectorAll('[data-livre]')]);
const drive = /** @type {HTMLElement} */ (root.querySelector('.disco-gb'));
const result = /** @type {HTMLElement} */ (root.querySelector('[data-resultado]'));
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
/** @param {HTMLInputElement} box */
const slab = box => /** @type {HTMLElement} */ (drive.children[boxes.indexOf(box)]);

// Os jogos que entram sozinhos e o próximo a entrar. No fim da lista, não falta nenhum. As caixas ficam sempre marcadas, para o
// navegador só guardar o que a pessoa escolheu.
const chosen = boxes.filter(box => box.defaultChecked);
let next = chosen.length;

function sum() {
  const free = Number((models.find(model => model.checked) ?? models[0]).dataset.livre);
  let used = 0;
  let out = 0;
  for (const box of boxes) {
    const size = Number(box.dataset.gb);
    const waiting = chosen.indexOf(box) >= next;
    const wanted = box.checked && !waiting;
    const fits = wanted && used + size <= free;
    if (wanted && !fits) out += 1;
    if (fits) used += size;
    const piece = slab(box);
    piece.style.flexBasis = `${100 * size / free}%`;
    piece.hidden = !fits;
    const label = /** @type {HTMLElement} */ (box.closest('label'));
    label.classList.toggle('nao-coube', wanted && !fits);
    label.classList.toggle('esperando', waiting);
  }
  const text = out ? `Não coube tudo: ${out === 1 ? 'um jogo ficou' : `${out} jogos ficaram`} de fora` : `Sobram ${number.format(free - used)} GB`;
  // Escrever de novo a mesma frase faria o leitor de tela repetir.
  if (result.textContent !== text) result.textContent = text;
  drive.classList.toggle('cheio', out > 0);
}

const state = scene('#espaco .disco-gb', () => {
  next = 0;
  sum();
  add();
}, { still: () => finish(), restored: () => {
  sum();
  return [...boxes, ...models].some(input => input.checked !== input.defaultChecked);
} });
function add() {
  clear(state);
  if (next >= chosen.length) return;
  animate(state, drive, [], 420).onfinish = () => {
    const box = chosen[next];
    next += 1;
    sum();
    if (moving()) slab(box).animate([{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'steps(6)' });
    add();
  };
}
/** O que faltava entra de uma vez. */
function finish() {
  clear(state);
  next = chosen.length;
  sum();
}
const form = /** @type {HTMLElement} */ (root.querySelector('form'));
form.addEventListener('focusin', () => {
  take(state);
  finish();
  // O leitor de tela só anuncia a conta de quem está mexendo nela, e não a entrada automática.
  result.setAttribute('aria-live', 'polite');
});
form.addEventListener('change', () => {
  take(state);
  finish();
});
sum();
