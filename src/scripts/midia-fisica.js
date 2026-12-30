/* global fullName, searchText, pageNumbers -- vêm de public/seguindo.js, que a página carrega antes: a busca entende os mesmos apelidos da inicial. */
// A lista de mídia física: busca, filtros, ordem e páginas. O HTML já traz os primeiros cartões, e a lista inteira vem de lista.json.
const find = selector => document.querySelector(selector);
const root = find('#ofertas'), grid = find('#grid'), template = find('#offer-card'), pages = find('#offer-pages'), drawer = find('#offer-filter-drawer');
const search = find('#search'), sort = find('#sort'), sidebar = find('#offer-sidebar'), summary = find('#summary');
const pageSize = Number(root.dataset.size), device = root.dataset.console;
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const number = new Intl.NumberFormat('pt-BR');
const params = { store: 'loja', price: 'preco', genre: 'genero' };
const none = { store: '', price: '', genre: '' };
const countOf = total => total === 0 ? 'Nenhum jogo' : `${number.format(total)} ${total === 1 ? 'jogo' : 'jogos'}`;
let filters = { ...none };
let draft = { ...none };
let page = 0;
let games = null;
let loading = null;

/** A oferta vencida sai, e o jogo sem nenhuma sai junto. */
const open = now => games.flatMap(game => {
  const offers = game.offers.filter(offer => offer.expiresAt > now);
  return offers.length ? [{ ...game, offers }] : [];
});

function matching(chosen, now = Date.now()) {
  const words = fullName(searchText(search.value)).split(' ').filter(Boolean);
  return open(now).flatMap(game => {
    if (words.length && !words.every(word => ` ${game.search}`.includes(` ${word}`))) return [];
    if (chosen.genre && !game.genres.includes(chosen.genre)) return [];
    // Com uma loja escolhida, o preço dela vem na frente.
    const offers = chosen.store ? game.offers.toSorted((a, b) => Number(b.store === chosen.store) - Number(a.store === chosen.store)) : game.offers;
    const [{ store, price }] = offers;
    if (chosen.store && store !== chosen.store) return [];
    if (chosen.price && !(chosen.price.endsWith('+') ? price > Number.parseInt(chosen.price, 10) : price <= Number(chosen.price))) return [];
    return [{ ...game, offers }];
  });
}

function createCard(game) {
  const card = template.content.firstElementChild.cloneNode(true);
  const get = selector => card.querySelector(selector);
  const [best, rival] = game.offers;
  card.dataset.platform = game.console;
  get('.cover').classList.toggle('photo', game.photo);
  const image = get('img');
  if (!game.photo && game.smallCover !== game.cover) image.srcset = `${game.smallCover} 384w, ${game.cover} 768w`;
  image.src = game.smallCover;
  get('.system-flag b').textContent = game.console.match(/\d$/)?.[0] ?? '';
  get('.console-name').textContent = game.console;
  const title = get('.card-game');
  title.textContent = game.title;
  title.href = game.slug ? `/jogos/${game.slug}/` : best.url;
  if (!game.slug) {
    title.target = '_blank';
    title.rel = 'sponsored noopener';
  }
  get('.fact').textContent = game.note;
  get('.fact').hidden = !game.note;
  get('.prices strong').textContent = money.format(best.price);
  get('.seller').textContent = best.by;
  const go = get('.go');
  go.href = best.url;
  go.setAttribute('aria-label', `Ver ${game.title} para ${game.console} na ${best.store}`);
  go.querySelector('span').textContent = `Ver na ${best.store}`;
  if (rival) {
    get('.rival').hidden = false;
    get('.rival').href = rival.url;
    get('.rival').setAttribute('aria-label', `Ver ${game.title} para ${game.console} na ${rival.store} por ${money.format(rival.price)}`);
    get('.rival span').textContent = rival.store;
    get('.rival b').textContent = money.format(rival.price);
  }
  return card;
}

function showPages(count) {
  pages.hidden = count < 2;
  find('#previous-offers').disabled = page === 0;
  find('#next-offers').disabled = page >= count - 1;
  find('#page-numbers').replaceChildren(...pageNumbers(page + 1, count).map(target => {
    const item = document.createElement('li');
    if (!target) {
      item.textContent = '…';
      item.setAttribute('aria-hidden', 'true');
      return item;
    }
    const button = document.createElement('button');
    Object.assign(button, { type: 'button', textContent: number.format(target) });
    button.dataset.page = target;
    button.setAttribute('aria-label', `Página ${number.format(target)}`);
    if (target === page + 1) button.setAttribute('aria-current', 'page');
    item.append(button);
    return item;
  }));
}

function sync(container, chosen) {
  for (const control of container.querySelectorAll('[data-offer-filter]')) {
    const value = chosen[control.dataset.offerFilter];
    if (control.type === 'radio') control.checked = control.value === value;
    else control.value = value;
  }
}

function saveView() {
  const url = new URL(location.href);
  const set = (key, value) => value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
  for (const [key, name] of Object.entries(params)) set(name, filters[key]);
  set('busca', search.value.trim());
  set('ordem', sort.value);
  set('pagina', page ? String(page + 1) : '');
  if (url.href !== location.href) history.replaceState(null, '', url);
}

const byName = new Intl.Collator('pt-BR', { numeric: true });
function update() {
  if (!games) return;
  const found = matching(filters);
  if (sort.value === 'preco') found.sort((a, b) => a.offers[0].price - b.offers[0].price);
  if (sort.value === 'nome') found.sort((a, b) => byName.compare(a.title, b.title));
  const count = Math.ceil(found.length / pageSize);
  page = Math.max(0, Math.min(page, count - 1));
  grid.replaceChildren(...found.slice(page * pageSize, (page + 1) * pageSize).map(createCard));
  summary.textContent = countOf(found.length);
  find('#empty').hidden = found.length > 0;
  const chosen = Object.values(filters).filter(Boolean).length;
  find('#filter-count').textContent = chosen;
  find('#filter-count').hidden = !chosen;
  sync(sidebar, filters);
  showPages(count);
  saveView();
}

function load() {
  loading ??= fetch(root.dataset.source).then(response => {
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }).then(list => {
    games = list.filter(game => !device || game.console === device).map(game => ({ ...game, search: fullName(searchText(game.title)) }));
  }).catch(() => {
    loading = null;
    summary.textContent = 'Não foi possível carregar a lista inteira. Tente de novo.';
  });
  return loading;
}
/** Uma escolha nova volta para a primeira página. */
const restart = () => {
  page = 0;
  load().then(update);
};

function readView() {
  const query = new URLSearchParams(location.search);
  search.value = query.get('busca') ?? '';
  const options = key => [...sidebar.querySelectorAll(`[data-offer-filter="${key}"]`)].flatMap(control => control.options ? [...control.options].map(({ value }) => value) : control.value);
  for (const [key, name] of Object.entries(params)) filters[key] = options(key).includes(query.get(name)) ? query.get(name) : '';
  sort.value = query.get('ordem') ?? '';
  if (sort.selectedIndex < 0) sort.value = '';
  page = Math.max(0, (Number.parseInt(query.get('pagina'), 10) || 1) - 1);
}

readView();
const plain = !location.search;
load().then(() => {
  if (!games) return;
  // Sem escolha no endereço, os cartões que já estão na tela ficam, para nada piscar. Só as páginas de baixo aparecem.
  const list = matching(filters);
  if (plain && list.length === Number(root.dataset.total)) showPages(Math.ceil(list.length / pageSize));
  else update();
});

search.addEventListener('input', restart);
find('#search-form').addEventListener('submit', event => {
  event.preventDefault();
  search.blur();
});
sort.addEventListener('change', restart);
sidebar.addEventListener('change', ({ target }) => {
  if (!target.dataset.offerFilter) return;
  filters[target.dataset.offerFilter] = target.value;
  restart();
});
find('#reset').addEventListener('click', () => {
  filters = { ...none };
  search.value = '';
  restart();
});

const showDraft = () => {
  sync(drawer, draft);
  find('#apply-filters').textContent = games ? `Ver ${countOf(matching(draft).length).toLowerCase()}` : 'Ver jogos';
};
find('#open-filters').addEventListener('click', () => {
  draft = { ...filters };
  showDraft();
  drawer.showModal();
});
drawer.addEventListener('change', ({ target }) => {
  if (!target.dataset.offerFilter) return;
  draft[target.dataset.offerFilter] = target.value;
  showDraft();
});
find('#clear-draft-filters').addEventListener('click', () => {
  draft = { ...none };
  showDraft();
});
find('#apply-filters').addEventListener('click', () => {
  filters = { ...draft };
  drawer.close();
  restart();
});
find('#close-filters').addEventListener('click', () => drawer.close());
drawer.addEventListener('click', event => { if (event.target === drawer) drawer.close(); });

function turn(target) {
  page = target;
  update();
  root.scrollIntoView();
  grid.querySelector('.card-game')?.focus({ preventScroll: true });
}
pages.addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (!button) return;
  turn(button.dataset.page ? Number(button.dataset.page) - 1 : page + (button.id === 'next-offers' ? 1 : -1));
});
// A página aberta por muitas horas tira as ofertas que venceram.
setInterval(() => {
  if (games?.some(game => game.offers.some(offer => offer.expiresAt <= Date.now()))) {
    games = open(Date.now());
    update();
  }
}, 60_000);
