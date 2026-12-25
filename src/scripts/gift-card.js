// As páginas de gift card (src/pages/gift-cards/): o leque do topo, a carteira e a conta de qual cartão comprar.
import { bestShops, cardsText, highestPrice, money } from '../lib/troco.js';
import { animate, clear, fade, moving, scene, take } from './cenas.js';

/** @param {string} selector @param {ParentNode} [root] */
const all = (selector, root = document) => /** @type {HTMLElement[]} */ ([...root.querySelectorAll(selector)]);
/** @param {string} selector @param {ParentNode} [root] */
const one = (selector, root = document) => /** @type {HTMLElement} */ (root.querySelector(selector));

/** O jogo desta conta já saiu da promoção. @param {HTMLElement} node */
const expired = node => Date.now() >= Number(node.dataset.vence ?? Infinity);
/** Roda agora e a cada minuto, porque a página pode ficar aberta. @param {() => void} run */
const everyMinute = run => {
  run();
  setInterval(run, 60000);
};

// Topo: o cartão da frente vira e mostra outro valor.
const fan = one('.leque');
const values = /** @type {string} */ (fan.dataset.valores).split(',').map(Number);
const front = one('.leque-0', fan);
let face = 0;
const turning = scene('.leque', wait, { still: () => show(0) });
/** @param {number} index */
function show(index) {
  face = index;
  one('[data-face]', front).textContent = values[index].toLocaleString('pt-BR');
}
function wait() {
  clear(turning);
  animate(turning, front, [], 2600).onfinish = () => {
    animate(turning, front, [{ transform: 'none' }, { transform: 'scaleX(0)' }], 200, 0, { easing: 'steps(6)' }).onfinish = () => {
      show((face + 1) % values.length);
      animate(turning, front, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 200, 0, { easing: 'steps(6)' }).onfinish = wait;
    };
  };
}
// Pausado no meio da virada, o cartão ficaria espremido: ele volta inteiro e recomeça depois.
document.querySelector('#pausar')?.addEventListener('click', () => {
  if (moving()) return;
  clear(turning);
  turning.started = false;
});

// A carteira: o cartão escolhido cai dentro dela, e os jogos que cabem saem.
const shopping = /** @type {HTMLElement | null} */ (document.querySelector('#compras'));
if (shopping) {
  const buttons = /** @type {HTMLButtonElement[]} */ (all('.modos button', shopping));
  const outs = all('.saida', shopping);
  const baskets = all('.cesta', shopping);
  const card = one('.entra', shopping);
  const wallet = all('.carteira', shopping);
  const coins = all('.moeda', shopping);
  let chosen = 0;
  const state = scene('#compras .palco', play, { still: () => {} });
  function play() {
    clear(state);
    animate(state, card, [{ transform: 'translateY(-190%) rotate(-9deg)' }, { transform: 'translateY(6%)', offset: .82 }, { transform: 'none' }], 620, 0, { easing: 'cubic-bezier(.5,0,.8,.6)' });
    for (const layer of wallet) animate(state, layer, [{ transform: 'none' }, { transform: 'scale(1.03,.94)' }, { transform: 'none' }], 260, 520);
    coins.forEach((coin, index) => animate(state, coin, [{ transform: 'translateY(120%) scale(.4)', opacity: 0 }, { transform: 'translateY(-60%)', opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], 520, 640 + index * 90));
    [...outs[chosen].children].forEach((item, index, { length }) => {
      const side = length === 1 ? 0 : index < length / 2 ? 1 : -1;
      animate(state, item, [{ transform: `translate(${side * 130}%, 130%) scale(.2)` }, { transform: 'none' }], 460, 760 + index * 110, { easing: 'cubic-bezier(.2,1.3,.5,1)' });
      fade(state, item, 0, 1, 160, 760 + index * 110);
    });
  }
  /** @param {number} index */
  const choose = index => {
    chosen = index;
    buttons.forEach((button, place) => button.setAttribute('aria-pressed', String(place === index)));
    outs.forEach((out, place) => { out.hidden = place !== index; });
    baskets.forEach((basket, place) => { basket.hidden = place !== index; });
    one('[data-face]', card).textContent = Number(buttons[index].dataset.valor).toLocaleString('pt-BR');
    clear(state);
    take(state);
    if (moving()) play();
  };
  buttons.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener('click', () => choose(index));
  });
  // Quando a promoção de um jogo da cesta acaba, a soma deixa de valer, e aquele cartão sai da lista.
  everyMinute(() => {
    for (const button of buttons) button.hidden = expired(button);
    const left = buttons.findIndex(button => !button.hidden);
    shopping.hidden = left < 0;
    if (left >= 0 && buttons[chosen].hidden) choose(left);
  });
}

// A conta: que cartões comprar em cada loja.
const form = /** @type {HTMLFormElement} */ (document.querySelector('.calculadora'));
const shops = /** @type {{ name: string, values: number[] }[]} */ (JSON.parse(/** @type {string} */ (form.dataset.lojas)));
const price = /** @type {HTMLInputElement} */ (form.elements.namedItem('preco'));
const balance = /** @type {HTMLInputElement} */ (form.elements.namedItem('saldo'));
const title = one('[data-titulo]', form);
const answers = one('[data-contas]', form);
const notice = one('[data-aviso]', form);
const picks = all('.atalhos button');
/** Lê o preço como se escreve aqui: "1.299,90", "1299,90" ou "1.299". @param {HTMLInputElement} input */
const read = input => {
  const text = input.value.replace(/[^\d.,]/g, '');
  return Number(/,|^\d{1,3}(\.\d{3})+$/.test(text) ? text.replaceAll('.', '').replace(',', '.') : text) || 0;
};
function sum() {
  const missing = Math.round((read(price) - read(balance)) * 100) / 100;
  for (const pick of picks) pick.setAttribute('aria-pressed', String(Number(pick.dataset.preco) === read(price)));
  const over = missing > highestPrice;
  const text = !read(price) ? 'Escreva o preço para ver a conta' : over ? `A conta vai até ${money.format(highestPrice).replace(',00', '')}`
    : missing <= 0 ? 'O seu saldo já paga tudo' : `Para pagar ${money.format(missing)}`;
  if (title.textContent !== text) title.textContent = text;
  answers.replaceChildren(...(missing > 0 && !over ? bestShops(missing, shops) : []).map(({ shop, cards, left }) => {
    const row = document.createElement('li');
    for (const [tag, content] of [['span', shop.name], ['b', cardsText(cards)], ['small', left ? `Sobram ${money.format(left)}` : 'Não sobra nada']]) {
      const cell = document.createElement(tag);
      cell.textContent = content;
      row.append(cell);
    }
    return row;
  }));
}
let telling = 0;
function answer() {
  sum();
  // Quem usa leitor de tela ouve o total e a primeira loja, depois de parar de digitar.
  clearTimeout(telling);
  telling = window.setTimeout(() => {
    const [shop, cards, left] = [...answers.firstElementChild?.children ?? []].map(cell => cell.textContent);
    notice.textContent = shop ? `${title.textContent}. ${shop}: ${cards}. ${left}` : title.textContent;
  }, 600);
}
for (const pick of picks) pick.addEventListener('click', () => {
  price.value = Number(pick.dataset.preco).toFixed(2).replace('.', ',');
  answer();
});
form.addEventListener('input', answer);
everyMinute(() => {
  for (const pick of picks) pick.hidden = expired(pick);
});
form.addEventListener('submit', event => event.preventDefault());
// Ao voltar para a página, o navegador devolve o que estava escrito depois que ela carrega.
addEventListener('pageshow', sum);
