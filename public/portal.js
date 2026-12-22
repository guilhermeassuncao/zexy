(() => {
  const find = selector => document.querySelector(selector);
  const grid = find('#grid');
  const template = find('#offer-card');
  const pages = find('#offer-pages');
  const previousPage = find('#previous-offers');
  const nextPage = find('#next-offers');
  const pageSize = Number(pages.dataset.size);
  const { offers, examples, checkedAt } = JSON.parse(find('#offer-data').textContent);
  const search = find('#search');
  const sort = find('#sort');
  const sidebar = find('#offer-sidebar');
  const toggleFilters = find('#toggle-filters');
  const openFilters = find('#open-filters');
  const filterDrawer = find('#offer-filter-drawer');
  const mobileFilters = window.matchMedia('(max-width: 760px)');
  const defaultFilters = { platform: 'all', genre: '', category: '', price: '' };
  let filters = { ...defaultFilters };
  let draftFilters = null;
  let sidebarExpanded = true;
  const filterChips = [...document.querySelectorAll('[data-clear-filter]')];
  const filterLabels = {};
  for (const control of sidebar.querySelectorAll('[data-offer-filter]')) {
    const key = control.dataset.offerFilter;
    filterLabels[key] ||= {};
    if (control.tagName === 'SELECT') {
      for (const option of control.options) filterLabels[key][option.value] = option.textContent;
    } else filterLabels[key][control.value] = control.parentElement.querySelector('span').textContent;
  }
  const reset = find('#reset');
  const favorites = find('#favorites');
  const following = find('#following');
  const count = find('#count');
  const empty = find('#empty');
  const picker = find('#platforms');
  const toast = find('.toast');
  const storageKey = 'jogo-em-oferta-favoritos';
  let account = null;
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const all = offers.map((game, position) => ({ ...game, position, normalizedTitle: normalize(game.title), end: Date.parse(game.endsAt) }));
  const number = new Intl.NumberFormat('pt-BR');
  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const date = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
  let onlySaved = false;
  let watching = false;
  let toastTimer;
  let saved = new Set();
  let page = 0;
  let pageCount = 0;
  let nextExpiry = Infinity;

  try {
    const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(ids)) saved = new Set(ids);
  } catch { /* A lista continua disponível na sessão se o armazenamento estiver bloqueado. */ }

  function notify(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2800);
  }
  const watch = createWatchlist({ find, notify, update, knownGames: [
    ...examples, ...offers.map(game => ({ ...game, checkedAt })),
  ] });

  function createCard(game) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.id = game.id;
    card.dataset.slug = game.slug;
    card.querySelector('.cover img').src = game.cover;
    card.querySelector('.system-flag b').hidden = game.platform !== 'Switch 2';
    card.querySelector('.deal').textContent = `-${game.discount}%`;
    card.querySelector('.save').setAttribute('aria-label', `Favoritar ${game.title}`);
    card.querySelector('.console-name').textContent = game.platform;
    const time = card.querySelector('time');
    time.dateTime = game.endsAt;
    time.textContent = `Até ${date.format(game.end)}`;
    const gameLink = card.querySelector('.card-game');
    gameLink.textContent = game.title;
    gameLink.href = `./jogos/${game.slug}/index.html`;
    card.querySelector('.prices s').textContent = money.format(game.regularPrice);
    card.querySelector('.prices strong').textContent = money.format(game.price);
    const link = card.querySelector('.buy a');
    link.href = game.url;
    link.setAttribute('aria-label', `Ver ${game.title} na Nintendo eShop`);
    return card;
  }

  function showPage(games) {
    const cached = new Map([...grid.children].map(card => [card.dataset.slug, card]));
    for (const [index, game] of games.entries()) {
      const card = cached.get(game.slug) || createCard(game);
      card.querySelector('.save').setAttribute('aria-pressed', String(saved.has(game.id)));
      const follow = card.querySelector('.watch-card');
      const tracked = watch.has(game.slug);
      follow.setAttribute('aria-pressed', String(tracked));
      follow.title = tracked ? 'Deixar de seguir' : 'Seguir este jogo';
      follow.setAttribute('aria-label', (tracked ? 'Deixar de seguir ' : 'Seguir ') + game.title);
      if (grid.children[index] !== card) grid.insertBefore(card, grid.children[index] || null);
    }
    while (grid.children.length > games.length) grid.lastElementChild.remove();
  }

  function matchingGames(selection, now = Date.now()) {
    const term = normalize(search.value.trim());
    const slug = eShopProductSlug(term);
    return all.filter(game => game.end > now && !watching
      && (!onlySaved || saved.has(game.id))
      && (selection.platform === 'all' || selection.platform === game.platform)
      && (!selection.genre || game.genres.includes(selection.genre))
      && (!selection.category || selection.category === game.category)
      && (!selection.price || (selection.price === '200+' ? game.price > 200 : game.price <= Number(selection.price)))
      && (slug ? game.slug === slug : game.normalizedTitle.includes(term)));
  }

  function syncFilterControls(container, selection) {
    for (const control of container.querySelectorAll('[data-offer-filter]')) {
      const value = selection[control.dataset.offerFilter];
      if (control.type === 'radio') control.checked = control.value === value;
      else control.value = value;
    }
  }

  function updateFilterLayout() {
    sidebar.hidden = watching || !sidebarExpanded || mobileFilters.matches;
    find('.offer-layout').classList.toggle('filters-hidden', sidebar.hidden);
    toggleFilters.hidden = watching;
    openFilters.hidden = watching;
    toggleFilters.setAttribute('aria-expanded', String(sidebarExpanded));
    toggleFilters.querySelector('span').textContent = sidebarExpanded ? 'Ocultar filtros' : 'Mostrar filtros';
  }

  function renderDraftFilters() {
    syncFilterControls(filterDrawer, draftFilters);
    const total = matchingGames(draftFilters).length;
    find('#apply-filters').textContent = `Ver ${number.format(total)} ${total === 1 ? 'oferta' : 'ofertas'}`;
  }

  function focusFilterToggle() {
    (watching ? search : mobileFilters.matches ? openFilters : toggleFilters).focus({ preventScroll: true });
  }

  function update() {
    const query = search.value.trim();
    const term = normalize(query);
    const field = sort.value;
    const platform = filters.platform;
    const categorized = Boolean(filters.genre || filters.category || filters.price);
    const direction = field === 'discount' ? -1 : 1;
    let savedCount = 0;
    const now = Date.now();
    nextExpiry = Infinity;
    for (const game of all) {
      if (game.end <= now) continue;
      nextExpiry = Math.min(nextExpiry, game.end);
      if (saved.has(game.id)) savedCount++;
    }
    const games = matchingGames(filters, now).sort((a, b) => direction * (a[field] - b[field]) || a.position - b.position);
    const total = games.length;
    pageCount = Math.ceil(total / pageSize);
    page = Math.min(page, Math.max(0, pageCount - 1));
    showPage(games.slice(page * pageSize, (page + 1) * pageSize));
    pages.hidden = pageCount <= 1;
    previousPage.disabled = page === 0;
    nextPage.disabled = page + 1 >= pageCount;
    find('#offer-page').textContent = `Página ${number.format(page + 1)} de ${number.format(pageCount)}`;

    for (const chip of filterChips) {
      const key = chip.dataset.clearFilter;
      chip.hidden = watching || filters[key] === defaultFilters[key];
      if (!chip.hidden) {
        const label = filterLabels[key][filters[key]];
        chip.querySelector('span').textContent = label;
        chip.setAttribute('aria-label', `Remover filtro ${label}`);
      }
    }
    find('.hero').hidden = watching || onlySaved;
    find('#clear').hidden = !search.value;
    favorites.setAttribute('aria-pressed', String(onlySaved));
    following.setAttribute('aria-pressed', String(watching));
    find('#ofertas').classList.toggle('watching', watching);
    find('.sort').hidden = watching;
    sort.disabled = !total;
    syncFilterControls(sidebar, filters);
    for (const tab of document.querySelectorAll('[data-console]')) tab.setAttribute('aria-pressed', String(tab.dataset.console === platform));
    const filterCount = Object.keys(filters).filter(key => filters[key] !== defaultFilters[key]).length;
    find('#filter-count').textContent = filterCount;
    find('#filter-count').hidden = !filterCount;
    updateFilterLayout();
    if (filterDrawer.open) renderDraftFilters();
    count.textContent = savedCount;
    count.hidden = !savedCount;
    find('#ofertas').classList.toggle('saved', onlySaved);
    find('#offers-title span').textContent = onlySaved ? 'Meus favoritos' : watching ? 'Seguindo' : 'Jogos em oferta';
    const results = total === 1 ? '1 oferta' : `${number.format(total)} ofertas`;
    const hasFilters = categorized || platform !== 'all';
    reset.textContent = hasFilters ? 'Limpar filtros' : 'Ver todas as ofertas';
    reset.hidden = !hasFilters && !watching && !onlySaved;
    find('#active-filters').hidden = reset.hidden;
    const summary = watching ? (watch.size() === 1 ? '1 jogo seguido' : `${watch.size()} jogos seguidos`) : results;
    find('#summary').textContent = query && watching ? 'Buscando na eShop' : summary;
    empty.hidden = total > 0 || (watching && !term);
    if (!total) {
      const first = onlySaved && !savedCount;
      empty.querySelector('h3').textContent = first ? 'Sua lista está vazia' : 'Nenhum jogo encontrado';
      empty.querySelector('p').textContent = first ? 'Toque no coração de um jogo para salvá-lo neste navegador.'
        : 'Tente outro nome ou altere os filtros.';
    }
    watch.render({ term, platform, onlySaved, watching, total, categorized,
      offerSlugs: term && !categorized ? new Set(games.map(game => game.slug)) : null });
  }

  function showCollection(savedOnly, followOnly = false) {
    onlySaved = savedOnly;
    watching = followOnly;
    if (location.protocol !== 'file:') {
      history.replaceState(null, '', followOnly ? '#seguindo' : location.pathname);
    }
    search.value = '';
    filters = { ...defaultFilters };
    filterDrawer.close();
    sort.value = 'position';
    page = 0;
    update();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  grid.addEventListener('click', event => {
    if (event.target.closest('.watch-card')) {
      watch.toggle(event.target.closest('.card').dataset.slug);
      return;
    }
    const button = event.target.closest('.save');
    if (!button) return;
    const card = button.closest('.card');
    const { id } = card.dataset;
    const removing = saved.has(id);
    if (removing) saved.delete(id);
    else saved.add(id);

    let message = removing ? 'Removido dos favoritos' : 'Adicionado aos favoritos';
    try {
      if (account) account.change('favorito', id, !removing);
      else localStorage.setItem(storageKey, JSON.stringify([...saved]));
    } catch {
      message += ' nesta sessão';
    }
    update();
    if (!card.isConnected) (grid.querySelector('.card .save') || find('#reset')).focus({ preventScroll: true });
    notify(message);
  });

  sort.addEventListener('change', () => { page = 0; update(); });
  sidebar.addEventListener('change', event => {
    const control = event.target.closest('[data-offer-filter]');
    if (!control) return;
    filters[control.dataset.offerFilter] = control.value;
    page = 0;
    update();
  });
  for (const tab of document.querySelectorAll('[data-console]')) {
    tab.addEventListener('click', () => {
      filters.platform = tab.dataset.console;
      page = 0;
      update();
    });
  }
  toggleFilters.addEventListener('click', () => {
    sidebarExpanded = !sidebarExpanded;
    updateFilterLayout();
  });
  openFilters.addEventListener('click', () => {
    draftFilters = { ...filters };
    renderDraftFilters();
    filterDrawer.showModal();
  });
  filterDrawer.addEventListener('change', event => {
    const control = event.target.closest('[data-offer-filter]');
    if (!control) return;
    draftFilters[control.dataset.offerFilter] = control.value;
    renderDraftFilters();
  });
  filterDrawer.addEventListener('click', event => {
    if (event.target !== filterDrawer) return;
    const bounds = filterDrawer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) filterDrawer.close();
  });
  find('#close-filters').addEventListener('click', () => filterDrawer.close());
  find('#clear-draft-filters').addEventListener('click', () => {
    draftFilters = { ...defaultFilters };
    renderDraftFilters();
  });
  find('#apply-filters').addEventListener('click', () => {
    filters = { ...draftFilters };
    filterDrawer.close();
    page = 0;
    update();
  });
  mobileFilters.addEventListener('change', () => {
    if (!mobileFilters.matches && filterDrawer.open) filterDrawer.close();
    updateFilterLayout();
  });
  for (const chip of filterChips) {
    chip.addEventListener('click', () => {
      const key = chip.dataset.clearFilter;
      filters[key] = defaultFilters[key];
      page = 0;
      update();
      focusFilterToggle();
    });
  }
  search.addEventListener('input', () => {
    page = 0;
    update();
  });
  find('#search-form').addEventListener('submit', event => {
    event.preventDefault();
    search.blur();
  });
  find('#clear').addEventListener('click', () => {
    search.value = '';
    page = 0;
    search.focus();
    update();
  });
  function focusSearch() {
    find('#ofertas').scrollIntoView({ behavior: 'instant' });
    search.focus({ preventScroll: true });
  }
  find('#focus-search').addEventListener('click', focusSearch);
  document.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === '/' && !event.target.matches('input,select,textarea')) {
      event.preventDefault();
      focusSearch();
      search.select();
    }
    if (event.key === 'Escape' && event.target === search) {
      event.preventDefault();
      search.value = '';
      page = 0;
      update();
    }
    if (event.key === 'Escape' && !sidebar.hidden && sidebar.contains(event.target)) {
      sidebarExpanded = false;
      updateFilterLayout();
      toggleFilters.focus();
    }
  });
  favorites.addEventListener('click', () => showCollection(!onlySaved));
  following.addEventListener('click', () => showCollection(false, !watching || !!search.value));
  find('.alert-strip').addEventListener('click', () => showCollection(false, true));
  find('.brand').addEventListener('click', () => showCollection(false));
  reset.addEventListener('click', () => {
    if (Object.keys(filters).every(key => filters[key] === defaultFilters[key])) {
      showCollection(false);
    } else {
      filters = { ...defaultFilters };
      page = 0;
      update();
      focusFilterToggle();
    }
  });
  find('#choose').addEventListener('click', () => picker.showModal());
  function changePage(step) {
    page += step;
    update();
    find('#ofertas').scrollIntoView();
    grid.querySelector('.save')?.focus({ preventScroll: true });
  }
  previousPage.addEventListener('click', () => changePage(-1));
  nextPage.addEventListener('click', () => changePage(1));
  picker.addEventListener('click', event => {
    if (event.target === picker) picker.close();
  });
  picker.querySelector('.platform-tile:not(:disabled)').addEventListener('click', () => showCollection(false));
  window.zexyLists = {
    notify,
    setAccount(user, entries) {
      account = user;
      const guest = () => JSON.parse(localStorage.getItem(storageKey) || '[]');
      try {
        saved = new Set(user ? entries.filter(i => i.lista === 'favorito').map(i => i.jogo) : guest());
      } catch { saved = new Set(); }
      watch.setAccount(user, entries.filter(i => i.lista === 'seguindo').map(i => i.jogo));
      update();
    }
  };
  setInterval(() => {
    if (nextExpiry <= Date.now()) update();
  }, 60000);
  if (location.hash === '#seguindo') showCollection(false, true);
  else update();
})();
