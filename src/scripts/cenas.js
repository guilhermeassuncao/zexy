// Cenas animadas das páginas de console. Cada uma começa quando aparece na tela, para quando sai dela e respeita
// o botão de pausa e a preferência por menos movimento. Sem este arquivo, a página mostra tudo parado.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
/** @type {Map<Element, Scene>} */
const scenes = new Map();
let stopped = false;
// O navegador só devolve o que a pessoa tinha marcado, ao voltar para a página, depois que ela carrega. As demonstrações esperam por isso.
let ready = false;

/**
 * `inside`: algum pedaço está na tela; `visible`: a parte pedida está; `taken`: a pessoa mexeu, e a demonstração não roda mais.
 * @typedef {{ root: Element, start: () => void, still?: () => void, restored?: () => boolean, share: number, inside: boolean,
 *   visible: boolean, started: boolean, taken: boolean, effects: Set<Animation> }} Scene
 */

export const moving = () => !stopped && !reduced.matches;
/** @param {Scene} scene */
const active = scene => scene.visible && !document.hidden && (ready || scene.taken) && moving();

/** @param {Scene} scene */
function refresh(scene) {
  if (active(scene) && !scene.started) {
    scene.started = true;
    scene.start();
  }
  for (const effect of scene.effects) {
    if (effect.playState === 'finished') continue;
    if (active(scene)) effect.play();
    else effect.pause();
  }
  // As animações do CSS também param fora da tela (src/styles/console-cenas.css).
  scene.root.classList.toggle('fora', !active(scene));
}

/** Quem mexe manda: a demonstração não começa, nem recomeça, por cima da escolha. @param {Scene} scene */
export function take(scene) {
  scene.taken = scene.started = true;
  scene.visible = scene.inside;
  refresh(scene);
}

/** Deixa a cena no desenho pronto. @param {Scene} scene */
function rest(scene) {
  clear(scene);
  scene.still?.();
  scene.started = scene.taken;
}

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const scene = scenes.get(entry.target);
    if (!scene) continue;
    // Uma cena mais alta que a tela nunca aparece inteira. A parte pedida vale sobre o que cabe.
    const fits = Math.min(1, (entry.rootBounds?.height ?? innerHeight) / entry.boundingClientRect.height);
    scene.inside = entry.isIntersecting;
    scene.visible = scene.inside && (scene.started || entry.intersectionRatio >= scene.share * fits);
    refresh(scene);
  }
}, { threshold: [0, .1, .2, .32, .45, .6, .8, 1], rootMargin: '-66px 0px 0px' });

/**
 * @param {string} selector @param {() => void} start o que roda na primeira vez que a cena aparece
 * @param {{ share?: number, still?: () => void, restored?: () => boolean }} [options] `share`: quanto da cena precisa aparecer;
 *   `still`: o que fazer sem movimento; `restored`: refaz o desenho se o navegador devolveu uma escolha da pessoa, e diz se devolveu
 * @returns {Scene}
 */
export function scene(selector, start, { share = .32, still, restored } = {}) {
  const root = /** @type {Element} */ (document.querySelector(selector));
  const state = { root, start, still, restored, share, inside: false, visible: false, started: false, taken: false, effects: new Set() };
  scenes.set(root, state);
  observer.observe(root);
  return state;
}

/** @param {Scene} scene */
export function clear(scene) {
  for (const effect of scene.effects) {
    effect.onfinish = null;
    effect.cancel();
  }
  scene.effects.clear();
}

/** @param {Scene} scene @param {string | Element} target @param {Keyframe[]} frames @param {number} duration @param {number} [delay] @param {KeyframeAnimationOptions} [options] */
export function animate(scene, target, frames, duration, delay = 0, options = {}) {
  const node = typeof target === 'string' ? /** @type {Element} */ (scene.root.querySelector(target)) : target;
  const effect = node.animate(frames, { duration, delay, fill: 'both', easing: 'ease-in-out', ...options });
  scene.effects.add(effect);
  if (!active(scene)) effect.pause();
  return effect;
}

/** @param {Scene} scene @param {string | Element} target @param {number} from @param {number} to @param {number} duration @param {number} delay */
export const fade = (scene, target, from, to, duration, delay) =>
  // Com "end", o arredondamento do Chrome às vezes deixava o desenho parado no penúltimo degrau, meio apagado.
  animate(scene, target, [{ opacity: from }, { opacity: to }], duration, delay, { easing: 'steps(5,start)' });

// "Ver de novo" só funciona com movimento.
function setReplay() {
  for (const button of /** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll('.rever'))) button.disabled = !moving();
}
setReplay();

const html = document.documentElement;
const pause = /** @type {HTMLButtonElement | null} */ (document.querySelector('#pausar'));
pause?.addEventListener('click', () => {
  stopped = !stopped;
  html.classList.toggle('parado', stopped);
  pause.title = stopped ? 'Continuar animações' : 'Pausar animações';
  pause.setAttribute('aria-label', pause.title);
  setReplay();
  for (const scene of scenes.values()) {
    // Só a cena que está à vista para no meio. As outras ficam prontas, porque o botão de pausa está longe delas.
    if (stopped && !scene.visible) rest(scene);
    refresh(scene);
  }
});
document.addEventListener('visibilitychange', () => scenes.forEach(refresh));
reduced.addEventListener('change', () => {
  setReplay();
  for (const scene of scenes.values()) {
    if (reduced.matches) rest(scene);
    refresh(scene);
  }
});
addEventListener('pageshow', () => {
  ready = true;
  for (const scene of scenes.values()) {
    if (scene.restored?.()) take(scene);
    else refresh(scene);
  }
}, { once: true });
html.classList.add('com-roteiro');
