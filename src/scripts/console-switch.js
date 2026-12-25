// As cenas do primeiro Switch: os três modos de jogar, os três modelos e a tela OLED ao lado da LCD.
import './cena-modos.js';
import { stage } from './cena-palco.js';
import { animate, clear, scene, take } from './cenas.js';

stage('modelos', 3600);

const slider = /** @type {HTMLInputElement} */ (document.querySelector('#divisoria'));
const art = /** @type {HTMLElement} */ (document.querySelector('.telas .screen'));
const compare = scene('.telas', () => {
  // A divisória passeia uma vez, para a pessoa ver as duas telas inteiras, e para no meio.
  const stops = ['50%', '50%', '8%', '92%', '50%'];
  const offsets = [0, .1, .42, .8, 1];
  const timing = { easing: 'steps(90)' };
  animate(compare, '.divisa', stops.map((left, i) => ({ left, offset: offsets[i] })), 5200, 300, timing);
  animate(compare, '.lcd', stops.map((left, i) => ({ clipPath: `inset(0 0 0 ${left})`, offset: offsets[i] })), 5200, 300, timing);
}, { share: .6, restored: () => {
  cut();
  return slider.value !== slider.defaultValue;
} });
function cut() {
  art.style.setProperty('--corte', `${slider.value}%`);
}
slider.addEventListener('input', () => {
  take(compare);
  clear(compare);
  cut();
});
