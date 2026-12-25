// Os três jeitos de jogar do Switch e do Switch 2 (src/components/consoles/Modos.astro).
import { animate, clear, fade, moving, scene, take } from './cenas.js';

/** @typedef {'tv' | 'mesa' | 'mao'} Mode */
const choices = /** @type {HTMLButtonElement[]} */ ([...document.querySelectorAll('#modos .modos button')]);
/** @type {Mode[]} */
const modes = ['tv', 'mesa', 'mao'];
/** @type {Mode} */
let mode = 'tv';
// A cena mostra os três modos uma vez e para na TV, para não mudar enquanto a pessoa lê.
let turns = 3;
const fitted = 'translate(0%,0%) scale(1) rotate(0deg)';
/** @type {Record<string, Record<string, [string, number]>>} */
const poses = {
  tv: {
    '.tele': ['none', 1], '.dock': ['none', 1],
    '.tablet': ['translate(-41%,44%) scale(.51)', 1], '.tablet .game': ['none', 0],
    '.stand': ['skewX(20deg) scaleY(0)', 0],
    '.left': ['translate(366%,52%) scale(.64) rotate(-12deg)', 1], '.right': ['translate(-111%,52%) scale(.64) rotate(12deg)', 1],
  },
  mesa: {
    '.tele': ['translateY(-20%)', 0], '.dock': ['translateY(55%)', 0],
    '.tablet': ['translate(-3%,-2%) skewY(-3deg)', 1], '.tablet .game': ['none', 1],
    '.stand': ['skewX(20deg) scaleY(1)', 1],
    '.left': ['translate(38%,55%) scale(.7) rotate(-67deg) scaleX(.65)', 1], '.right': ['translate(-45%,55%) scale(.7) rotate(67deg) scaleX(.65)', 1],
  },
  mao: {
    '.tele': ['translateY(-20%)', 0], '.dock': ['translateY(55%)', 0],
    '.tablet': [fitted, 1], '.tablet .game': ['none', 1],
    '.stand': ['skewX(20deg) scaleY(0)', 0],
    '.left': [fitted, 1], '.right': [fitted, 1],
  },
};
const room = scene('#modos .room', () => showMode(mode, true), { still: () => showMode(mode) });

/** @param {string} selector */
const part = selector => /** @type {HTMLElement} */ (room.root.querySelector(selector));

/** @param {Mode} next @param {boolean} [first] */
function showMode(next, first = false) {
  const before = Object.fromEntries(Object.keys(poses[next]).map(selector => {
    const { transform, opacity } = getComputedStyle(part(selector));
    return [selector, { transform, opacity }];
  }));
  clear(room);
  mode = next;
  choices.forEach((button, index) => button.setAttribute('aria-pressed', String(modes[index] === next)));
  for (const [selector, [transform, opacity]] of Object.entries(poses[next])) {
    const node = part(selector);
    node.style.transform = transform;
    node.style.opacity = String(opacity);
    if (!moving()) continue;
    /** @type {Keyframe[]} */
    const frames = [before[selector]];
    let [duration, delay] = [680, 0];
    if (selector === '.tablet' && next === 'tv') {
      // O console sobe acima da base antes de descer nela.
      const above = { transform: 'translate(-41%,2%) scale(.51)' };
      if (first) frames[0] = above;
      frames.push({ ...above, offset: .54 });
      duration = 1050;
    } else if (selector === '.tablet .game') [duration, delay] = [190, next === 'tv' ? 0 : 400];
    else if (selector === '.stand') [duration, delay] = [430, next === 'mesa' ? 240 : 0];
    else if (selector === '.left' || selector === '.right') delay = next === 'mao' ? 170 : 0;
    frames.push({ transform, opacity });
    animate(room, node, frames, duration, delay);
  }
  if (!moving()) return;
  if (next === 'tv') fade(room, '.tele .game', 0, 1, 280, 980);
  if (turns > 0) {
    // O relógio é uma animação vazia: ele para junto com a cena.
    animate(room, '.tele .tv', [], 4600).onfinish = () => {
      turns -= 1;
      showMode(modes[(modes.indexOf(mode) + 1) % 3]);
    };
  }
}
choices.forEach((button, index) => {
  button.disabled = false;
  button.addEventListener('click', () => {
    take(room);
    turns = 0;
    showMode(modes[index]);
  });
});
