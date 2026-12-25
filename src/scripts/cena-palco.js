// Uma cena com escolhas (src/components/consoles/Escolhas.astro). O roteiro só troca o `data-passo` do desenho:
// cada página diz no CSS o que aparece em cada passo e como se move.
import { animate, clear, moving, scene, take } from './cenas.js';

/**
 * @param {string} id o endereço da seção
 * @param {number} [hold] quanto tempo cada escolha fica na tela enquanto a cena passa por todas, em milésimos de segundo
 */
export function stage(id, hold = 4600) {
  const section = /** @type {HTMLElement} */ (document.getElementById(id));
  const art = /** @type {HTMLElement} */ (section.querySelector('.palco'));
  const choices = /** @type {HTMLButtonElement[]} */ ([...section.querySelectorAll('.modos button')]);
  // A cena mostra todas as escolhas uma vez e volta à primeira, para não mudar enquanto a pessoa lê.
  let turns = choices.length;
  const state = scene(`#${id} .palco`, () => {
    // As imagens dos passos escondidos só carregariam na hora de aparecer, e o desenho piscaria na troca.
    for (const image of art.querySelectorAll('img')) image.loading = 'eager';
    show(0);
  }, { still: () => show(Number(art.dataset.passo)) });

  /** @param {number} step */
  function show(step) {
    clear(state);
    // Com a pausa ligada, o desenho vai direto para o fim do movimento.
    art.classList.toggle('imovel', !moving());
    // Tirar e devolver o passo faz as animações do CSS começarem do zero.
    delete art.dataset.passo;
    void art.offsetWidth;
    art.dataset.passo = String(step);
    choices.forEach((button, index) => button.setAttribute('aria-pressed', String(index === step)));
    if (!moving() || turns <= 0) return;
    animate(state, art, [], hold).onfinish = () => {
      turns -= 1;
      show((step + 1) % choices.length);
    };
  }
  choices.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener('click', () => {
      take(state);
      turns = 0;
      show(index);
    });
  });
}
