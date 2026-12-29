(() => {
  const find = selector => document.querySelector(selector);
  const grid = find('#grid');
  const template = find('#offer-card');
  const pages = find('#offer-pages');
  const previousPage = find('#previous-offers');
  const nextPage = find('#next-offers');
  const pageLinks = find('#page-numbers');
  const pageSize = Number(pages.dataset.size);
  const { offers, totalOffers, examples = [], checkedAt, release, root = './', start = {}, bySaving, source, unit, genrePlatforms = {} } = JSON.parse(find('#offer-data').textContent);
  // Fora da página inicial, a lista já abre com um recorte: um console, um gênero, um preço máximo ou uma lista própria (`source`),
  // que traz também os jogos fora de promoção.
  const isHome = root === './';
  const retryOffers = find('#retry-offers');
  const search = find('#search');
  const sort = find('#sort');
  const sidebar = find('#offer-sidebar');
  const toggleFilters = find('#toggle-filters');
  const openFilters = find('#open-filters');
  const filterDrawer = find('#offer-filter-drawer');
  const smallScreen = window.matchMedia('(max-width: 580px)');
  const mobileFilters = window.matchMedia('(max-width: 760px)');
  const noFilters = { platform: 'all', mode: '', discount: '', genre: '', plan: '', category: '', price: '' };
  const defaultFilters = { ...noFilters, ...start };
  let filters = { ...defaultFilters };
  let draftFilters = null;
  let sidebarExpanded = true;
  const quickModes = [...document.querySelectorAll('[data-quick-mode]')];
  const filterChips = [...document.querySelectorAll('[data-clear-filter]')];
  const filterLabels = { platform: { all: 'Todas as plataformas', Nintendo: 'Nintendo', Switch: 'Nintendo Switch', 'Switch 2': 'Nintendo Switch 2', Xbox: 'Xbox', Steam: 'PC (Steam)' } };
  for (const control of sidebar.querySelectorAll('[data-offer-filter]')) {
    const key = control.dataset.offerFilter;
    filterLabels[key] ||= {};
    if (control.tagName === 'SELECT') {
      for (const option of control.options) filterLabels[key][option.value] = option.textContent;
    } else filterLabels[key][control.value] = control.parentElement.querySelector('span').textContent;
  }
  const reset = find('#reset');
  const following = find('#following');
  const empty = find('#empty');
  const picker = find('#platforms');
  const choose = find('#choose');
  const toast = find('.toast');
  let account = null;
  const alphabet = new Intl.Collator('pt-BR', { numeric: true });
  const prepare = games => games.map((game, position) => ({
    ...game, position, normalizedTitle: searchText(game.title),
    alias: searchSlug(game.slug), end: game.endsAt ? Date.parse(game.endsAt) : Infinity,
  }));
  let all = prepare(offers);
  // A página pequena já traz todos os jogos dela. Com um recorte, só a gaveta de filtros precisa dos outros, para contar.
  const complete = all.length >= totalOffers;
  let catalogState = complete && !Object.keys(start).length ? 'ready' : 'idle';
  const initialCovers = new Map(offers.map(({ slug, cover, smallCover, url }) => [slug, { cover, smallCover, url }]));
  const coverAt = createCoverLoader({ release, size: pageSize, root });
  const number = new Intl.NumberFormat('pt-BR');
  let watching = false;
  let toastTimer;
  let page = 0;
  let pageCount = 0;
  let focusGrid = false;
  let tabsPlaced = false;
  let nextExpiry = Infinity;

  const filterParams = { platform: 'console', mode: 'modo', discount: 'desconto', genre: 'genero', plan: 'assinatura', category: 'tipo', price: 'preco' };
  let returnSlug;

  // O filtro que dá nome à página só pode ficar mais apertado. Qualquer outra escolha abre a página inicial, que tem
  // todas as ofertas.
  const tighter = {
    platform: (value, limit) => limit === 'Nintendo' && value.startsWith('Switch'),
    price: (value, limit) => Boolean(value) && Number(value) <= Number(limit),
    discount: (value, limit) => Number(value) >= Number(limit),
  };
  const fitsPage = selection => Object.entries(start).every(([key, limit]) => selection[key] === limit || tighter[key]?.(selection[key], limit));

  function openHome(selection, hash = 'ofertas') {
    const url = new URL('./index.html'.replace('./', root), location.href);
    for (const [key, name] of Object.entries(filterParams)) if (selection[key] !== noFilters[key]) url.searchParams.set(name, selection[key]);
    if (sort.value !== 'position') url.searchParams.set('ordem', sort.value);
    url.hash = hash;
    location.assign(url);
  }

  // Na lista própria, o jogo continua depois que a promoção acaba, com o preço cheio.
  function endSales(now) {
    for (const game of all) {
      if (game.end > now) continue;
      Object.assign(game, { price: game.regularPrice, discount: 0, endsAt: null, end: Infinity });
      // A frase do alto conta as promoções do dia da coleta, e deixou de valer.
      document.querySelector('[data-on-sale]')?.remove();
      grid.querySelector(`[data-slug="${game.slug}"]`)?.remove();
    }
  }

  function readView() {
    const params = new URLSearchParams(location.search);
    watching = isHome && location.hash === '#seguindo';
    search.value = params.get('busca') || '';
    for (const [key, name] of Object.entries(filterParams)) {
      const value = params.get(name);
      filters[key] = Object.hasOwn(filterLabels[key] ?? {}, value) ? value : defaultFilters[key];
    }
    sort.value = params.get('ordem') || 'position';
    if (!sort.value) sort.value = 'position';
    const requested = Number(params.get('pagina'));
    page = Number.isSafeInteger(requested) && requested > 0 ? requested - 1 : 0;
    returnSlug = params.get('voltar') || history.state?.card;
    if (!gameSlug.test(returnSlug)) returnSlug = null;
    update();
  }

  function saveView() {
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    if (url.searchParams.has('code') || url.searchParams.has('error')) return;
    const set = (key, value) => value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
    set('busca', isHome ? search.value.trim() : '');
    for (const [key, name] of Object.entries(filterParams)) set(name, filters[key] === defaultFilters[key] ? '' : filters[key]);
    set('ordem', sort.value === 'position' ? '' : sort.value);
    set('pagina', page ? String(page + 1) : '');
    url.searchParams.delete('voltar');
    if (url.href !== location.href) history.replaceState(null, '', url);
  }

  // A volta do navegador usa o estado da entrada. O link da ficha usa o mesmo jogo na URL.
  find('#ofertas').addEventListener('click', event => {
    const link = event.target.closest('.card-game, .watch-row a');
    if (!link || link.origin !== location.origin || location.protocol === 'file:') return;
    const card = link.closest('[data-slug]').dataset.slug;
    history.replaceState({ card }, '', location.href);
    try {
      const params = new URLSearchParams(location.search);
      const view = new URLSearchParams();
      for (const key of [...Object.values(filterParams), 'busca', 'ordem', 'pagina']) {
        if (params.has(key)) view.set(key, params.get(key));
      }
      sessionStorage.setItem('zexy-voltar', JSON.stringify({ card, watching, path: location.pathname, search: view.toString() }));
    } catch { /* A ficha também pode recuperar a consulta pelo referenciador. */ }
  });

  function restoreCard() {
    if (!returnSlug) return;
    const link = find(`[data-slug="${returnSlug}"] .card-game, .watch-row[data-slug="${returnSlug}"] a`);
    if (!link) return;
    const slug = returnSlug;
    returnSlug = null;
    const reveal = () => {
      const current = link.isConnected ? link : find(`.watch-row[data-slug="${slug}"] a`);
      if (current) {
        current.scrollIntoView({ block: 'center', behavior: 'instant' });
        current.focus({ preventScroll: true });
      }
    };
    requestAnimationFrame(reveal);
  }

  function notify(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2800);
  }
  function requireLogin(slug, title) {
    if (window.zexyLists.requestLogin) window.zexyLists.requestLogin(slug, title);
    else notify('O login está indisponível. Recarregue a página para tentar novamente.');
  }
  const namesIn = list => (list ?? '').split('|').filter(Boolean).map(name => fullName(searchText(name)));
  const hints = [...document.querySelectorAll('#atalhos a')].map(link => ({ link, names: namesIn(link.dataset.busca), more: namesIn(link.dataset.mais) }));
  // As páginas que combinam com a busca, no máximo três. Sem nenhum jogo, são até seis, em cartões. Devolve quantas apareceram.
  function showHints(term, alone = false) {
    const phrase = fullName(searchText(term));
    const fits = name => ` ${phrase} `.includes(` ${name} `) || (phrase.length > 3 && ` ${name}`.includes(` ${phrase}`));
    let shown = 0;
    for (const { link, names, more } of hints) {
      link.hidden = !phrase || shown === (alone ? 6 : 3) || !(names.some(fits) || (alone && more.some(fits)));
      if (!link.hidden) shown += 1;
    }
    if (hints.length) {
      find('#atalhos').hidden = !shown;
      find('#atalhos').classList.toggle('sozinhos', alone);
      find('#atalhos span').textContent = alone ? `O que o Zexy tem para “${term.trim()}”` : 'Veja também:';
    }
    return shown;
  }
  const watch = createWatchlist({ find, notify, update, requireLogin, coverAt, release, root, knownGames: [
    ...examples, ...offers.map(game => ({ ...game, checkedAt })),
  ] });

  function loadOffers() {
    if (catalogState !== 'idle') return;
    catalogState = 'loading';
    const script = document.createElement('script');
    script.src = `${root}${source ?? 'ofertas'}.js?v=${release}`;
    function finish(payload) {
      script.remove();
      // Uma publicação durante a visita traz uma coleta mais nova, que substitui a da página.
      if (payload?.checkedAt >= checkedAt && Array.isArray(payload.slugs)) {
        if (payload.checkedAt > checkedAt) {
          grid.replaceChildren();
          find('[data-on-sale]')?.remove();
        }
        catalogState = 'ready';
        const games = expandOffers(payload, root).map(game => ({ ...game, ...initialCovers.get(game.slug) }));
        all = prepare(games);
        // Na lista própria, a posição é outra e não serve para achar a capa entre as ofertas.
        watch.addGames(games.filter(game => !game.memberOnly).map(game => source ? { ...game, position: undefined } : game), payload.checkedAt);
      } else catalogState = 'error';
      update();
    }
    script.onload = () => {
      const payload = window.zexyOffers;
      delete window.zexyOffers;
      finish(payload);
    };
    script.onerror = () => finish();
    document.head.append(script);
  }
  retryOffers.addEventListener('click', () => {
    catalogState = 'idle';
    loadOffers();
    update();
  });

  function createCard(game) {
    const card = template.content.firstElementChild.cloneNode(true);
    fillCard(card, game, root);
    showCover(card, game, coverAt);
    return card;
  }

  function showPage(games) {
    const cached = new Map([...grid.children].map(card => [card.dataset.slug, card]));
    for (const [index, game] of games.entries()) {
      const card = cached.get(game.slug) || createCard(game);
      // O cartão cita a assinatura escolhida no filtro ou, sem escolha, a mais completa que inclui o jogo.
      const plan = card.querySelector('.plan');
      plan.hidden = !game.plans.length;
      if (!plan.hidden) plan.textContent = `${game.memberOnly ? 'Só com' : 'Incluído no'} ${(filters.plan || game.plans[0]).replace(' Ultimate', '')}`;
      markFollowed(card, game, watch.has(game.slug));
      if (grid.children[index] !== card) grid.insertBefore(card, grid.children[index] || null);
    }
    while (grid.children.length > games.length) grid.lastElementChild.remove();
  }

  function showPageNumbers(disabled) {
    const view = `${page + 1}/${pageCount}`;
    // A lista só é refeita quando muda, para não tirar o foco de quem está nela.
    if (pageLinks.dataset.view !== view) {
      pageLinks.dataset.view = view;
      pageLinks.replaceChildren(...pageNumbers(page + 1, pageCount).map(target => {
        const item = document.createElement('li');
        if (!target) {
          item.textContent = '…';
          item.setAttribute('aria-hidden', 'true');
          return item;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.page = target;
        button.textContent = number.format(target);
        button.setAttribute('aria-label', `Página ${number.format(target)}`);
        if (target === page + 1) button.setAttribute('aria-current', 'page');
        item.append(button);
        return item;
      }));
    }
    for (const button of pageLinks.querySelectorAll('button')) button.disabled = disabled;
  }

  function matchingGames(selection, now = Date.now()) {
    const term = search.value.trim();
    const score = isHome && term ? watch.query(term) : null;
    return all.filter(game => game.end > now && !watching
      && onPlatform(game.platform, selection.platform)
      && (!selection.mode || game.modes?.includes(selection.mode))
      && (!selection.discount || game.discount >= Number(selection.discount))
      && (!selection.genre || game.genres.includes(selection.genre))
      && (selection.plan ? game.plans.includes(selection.plan) : !game.memberOnly)
      && (!selection.category || selection.category === game.category)
      && (!selection.price || (selection.price === '200+' ? game.price > 200 : game.price <= Number(selection.price)))
      && (!score || (game.rank = score(game.slug, game.normalizedTitle, game.alias)) >= 0));
  }

  // A assinatura só existe no Xbox. Com outra loja escolhida, o filtro some e a escolha é desfeita.
  const showsXbox = platform => platform === 'all' || platform === 'Xbox';

  // Cada loja tem os próprios gêneros. O que não tem jogo na plataforma escolhida sai da lista, para ninguém cair em uma
  // página vazia, e a escolha volta ao gênero da página ou, se ele também não servir, a todos.
  function dropGenre(selection) {
    if (genreFits(genrePlatforms, selection)) return null;
    const { genre } = selection;
    selection.genre = genreFits(genrePlatforms, { ...selection, genre: defaultFilters.genre }) ? defaultFilters.genre : noFilters.genre;
    return genre;
  }

  function syncFilterControls(container, selection) {
    for (const control of container.querySelectorAll('input[data-offer-filter="genre"], [data-offer-filter="genre"] option')) {
      const item = control.tagName === 'OPTION' ? control : control.parentElement;
      // O Safari do iPhone mostra a opção escondida. Desligada, ela ao menos não dá para escolher.
      item.hidden = control.disabled = !genreFits(genrePlatforms, { ...selection, genre: control.value });
    }
    const planGroup = container.querySelector('[data-filter-group="plan"]');
    if (planGroup) planGroup.hidden = !showsXbox(selection.platform);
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

  const countOf = total => `${number.format(total)} ${unit[total === 1 ? 0 : 1]}`;

  function renderDraftFilters() {
    if (!showsXbox(draftFilters.platform)) draftFilters.plan = '';
    dropGenre(draftFilters);
    syncFilterControls(filterDrawer, draftFilters);
    const apply = find('#apply-filters');
    if (catalogState !== 'ready') {
      apply.textContent = source ? 'Ver jogos' : 'Ver ofertas';
      return;
    }
    // Uma escolha que abre a página inicial não tem conta aqui: esta página só conhece os próprios jogos.
    apply.textContent = source && !fitsPage(draftFilters) ? 'Ver ofertas' : `Ver ${countOf(matchingGames(draftFilters).length)}`;
  }

  function focusFilterToggle() {
    (watching ? search : mobileFilters.matches ? openFilters : toggleFilters).focus({ preventScroll: true });
  }

  function update() {
    if (!showsXbox(filters.platform)) filters.plan = '';
    const dropped = dropGenre(filters);
    if (dropped && isHome) notify(`O filtro ${dropped} não existe nesta plataforma. Mostrando todos os gêneros.`);
    if (!fitsPage(filters)) {
      // O gênero que não serve vai junto, e a página inicial avisa que o tirou.
      openHome(dropped ? { ...filters, genre: dropped } : filters);
      return;
    }
    // Fora da página inicial, o campo de busca é um formulário comum, que abre os resultados nela.
    const term = isHome ? search.value.trim() : '';
    const field = sort.value;
    const platform = filters.platform;
    const categorized = Boolean(filters.mode || filters.discount || filters.genre || filters.plan || filters.category || filters.price);
    const changed = Object.keys(filters).some(key => filters[key] !== defaultFilters[key]);
    const direction = field === 'discount' ? -1 : 1;
    const compare = field === 'title' ? (a, b) => alphabet.compare(a.title, b.title) : (a, b) => direction * (a[field] - b[field]);
    const now = Date.now();
    if (source) endSales(now);
    // Quem abriu a ficha por "Só os nomes" volta para a página em que o jogo está, e não para a primeira.
    const plain = !term && !changed && field === 'position' && page === 0;
    const seeking = source && returnSlug && catalogState !== 'error' && !(plain && grid.querySelector(`[data-slug="${returnSlug}"]`));
    const initialView = plain && !seeking;
    const partial = catalogState !== 'ready' && !complete;
    if (partial && (watching ? Boolean(term) : !initialView || all.some(game => game.end <= now))) loadOffers();
    const waitingForOffers = partial && (watching ? Boolean(term) : !initialView);
    nextExpiry = Infinity;
    for (const game of all) {
      if (game.end <= now) continue;
      nextExpiry = Math.min(nextExpiry, game.end);
    }
    // Na página de promoção, a frase do alto conta as ofertas do dia da coleta. Quando uma delas acaba, a conta não vale mais.
    if (!isHome && !source && matchingGames(defaultFilters, 0).length > matchingGames(defaultFilters, now).length) find('[data-on-sale]')?.remove();
    // Com uma assinatura escolhida, o que só ela paga mais barato vem antes do que ela já inclui.
    const themed = isHome || source ? () => 0 : themeOrder(bySaving);
    const games = matchingGames(filters, now).sort((a, b) => (field === 'position'
      ? (term ? a.rank - b.rank : 0) || Boolean(b.memberOnly) - Boolean(a.memberOnly) || themed(a, b)
      : (field === 'discount' ? inflated(a) - inflated(b) : 0) || compare(a, b)) || a.position - b.position);
    const total = !watching && initialView && partial ? totalOffers : games.length;
    if (!waitingForOffers) {
      const position = seeking ? games.findIndex(game => game.slug === returnSlug) : -1;
      if (position >= 0) page = Math.floor(position / pageSize);
      else if (seeking) returnSlug = null;
      pageCount = Math.ceil(total / pageSize);
      page = Math.min(page, Math.max(0, pageCount - 1));
      showPage(games.slice(page * pageSize, (page + 1) * pageSize));
    }
    saveView();
    grid.hidden = waitingForOffers;
    pages.hidden = watching || pageCount <= 1;
    previousPage.disabled = waitingForOffers || page === 0;
    nextPage.disabled = waitingForOffers || page + 1 >= pageCount;
    showPageNumbers(waitingForOffers);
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
    const hero = find('.hero');
    if (hero) hero.hidden = watching;
    find('#clear').hidden = !search.value;
    following.setAttribute('aria-pressed', String(watching));
    find('#ofertas').classList.toggle('watching', watching);
    find('.sort').hidden = watching;
    sort.disabled = !waitingForOffers && !total && !term;
    syncFilterControls(sidebar, filters);
    const tabs = [...document.querySelectorAll('[data-console]')];
    // O filtro Nintendo acende as abas dos dois consoles, menos na lista que tem uma aba para os dois juntos.
    const exact = tabs.some(tab => tab.dataset.console === platform);
    const chosen = tab => exact ? tab.dataset.console === platform : platform !== 'all' && onPlatform(tab.dataset.console, platform);
    const chosenTab = tabs.find(chosen);
    const changedTab = chosenTab?.getAttribute('aria-pressed') !== 'true';
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(chosen(tab)));
    for (const button of quickModes) {
      const on = button.dataset.quickMode === filters.mode;
      if (on && button.getAttribute('aria-pressed') !== 'true') button.parentElement.scrollLeft = button.offsetLeft - button.parentElement.offsetLeft - 60;
      button.setAttribute('aria-pressed', String(on));
    }
    choose.dataset.store = platform === 'all' ? 'all' : onPlatform(platform, 'Nintendo') ? 'nintendo' : platform.toLowerCase();
    choose.querySelector('.store-name').textContent = { all: 'Lojas', nintendo: 'Nintendo', xbox: 'Xbox', steam: 'Steam' }[choose.dataset.store];
    const filterCount = Object.keys(filters).filter(key => filters[key] !== defaultFilters[key]).length;
    find('#filter-count').textContent = filterCount;
    find('#filter-count').hidden = !filterCount;
    // No celular as abas rolam para o lado, e a escolhida precisa aparecer. O contador ao lado muda o espaço delas.
    if (chosenTab && (changedTab || !tabsPlaced)) chosenTab.parentElement.scrollLeft = chosenTab.offsetLeft - chosenTab.parentElement.offsetLeft - 60;
    tabsPlaced = true;
    updateFilterLayout();
    if (filterDrawer.open) renderDraftFilters();
    if (isHome) find('#offers-title span').textContent = watching ? 'Seguindo' : 'Jogos em oferta';
    const results = total ? countOf(total) : source ? 'Nenhum jogo' : 'Nenhuma oferta agora';
    reset.textContent = changed ? 'Limpar filtros' : 'Ver todas as ofertas';
    reset.hidden = !changed && !watching;
    find('#active-filters').hidden = reset.hidden;
    const summary = watching ? (watch.size() === 1 ? '1 jogo seguido' : `${watch.size()} jogos seguidos`) : results;
    find('#summary').textContent = waitingForOffers
      ? (catalogState === 'error' ? 'Não foi possível carregar a lista inteira.' : 'Carregando…')
      : term && watching ? 'Buscando no catálogo' : summary;
    retryOffers.hidden = !waitingForOffers || catalogState !== 'error';
    empty.hidden = waitingForOffers || total > 0 || (watching && !term);
    const hinted = showHints(watching ? '' : term);
    // Sem nenhuma escolha a mais, a página de promoção ficou vazia porque as ofertas dela acabaram.
    const over = !isHome && !source && !changed;
    empty.querySelector('h3').textContent = over ? 'Estas ofertas já acabaram' : 'Nenhum jogo encontrado';
    empty.querySelector('p').textContent = over ? 'As próximas aparecem aqui quando a loja mudar os preços. Veja as outras promoções logo abaixo.' : filters.mode === 'tela-4' && platform === 'Steam'
      ? 'A Steam não informa quantas pessoas jogam no mesmo PC. Escolha “Na mesma tela” para ver os jogos dela.' : 'Tente outro nome ou altere os filtros.';
    if (waitingForOffers) {
      find('.watch-results').hidden = find('#watch-intro').hidden = true;
      return;
    }
    const others = watch.render({ term, platform, watching, total, categorized,
      offerSlugs: term && !categorized ? new Set(games.map(game => game.slug)) : null });
    if (term && !watching && !total && others) {
      find('#summary').textContent = `${results} · ${number.format(others)} ${others === 1 ? 'jogo' : 'jogos'} fora de promoção`;
    }
    if (hinted && !total && !others && watch.searched()) {
      showHints(term, true);
      empty.hidden = true;
      find('#summary').textContent = 'Nenhum jogo das lojas digitais';
    }
    restoreCard();
    if (focusGrid) {
      focusGrid = false;
      grid.querySelector('.card-game')?.focus({ preventScroll: true });
    }
  }

  // Uma escolha nova recomeça da primeira página e desiste de voltar ao jogo da última ficha aberta.
  function restart() {
    page = 0;
    returnSlug = null;
    update();
  }

  function showCollection(followOnly = false) {
    if (!isHome) {
      openHome(noFilters, followOnly ? 'seguindo' : 'ofertas');
      return;
    }
    watching = followOnly;
    if (location.protocol !== 'file:') {
      history.replaceState(null, '', followOnly ? '#seguindo' : location.pathname);
    }
    search.value = '';
    filters = { ...defaultFilters };
    filterDrawer.close();
    sort.value = 'position';
    restart();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  grid.addEventListener('click', event => {
    if (event.target.closest('.watch-card')) watch.toggle(event.target.closest('.card').dataset.slug);
  });

  sort.addEventListener('change', restart);
  function applyFilter(control) {
    filters[control.dataset.offerFilter] = control.value;
    restart();
  }
  // Pelo teclado, a seta já marca a opção. Se ela abre outra página, a troca espera o Enter, para a pessoa poder chegar
  // à opção que quer.
  let byArrow = false;
  sidebar.addEventListener('keydown', event => {
    const control = event.target.closest('[data-offer-filter]');
    byArrow = Boolean(control) && event.key.startsWith('Arrow') && !event.altKey;
    // No Mac, a seta abre o menu da caixa, e a escolha feita nele vale na hora.
    setTimeout(() => { byArrow = false; });
    const confirms = event.key === 'Enter' || (event.key === ' ' && control?.type === 'radio');
    if (control && confirms && control.value !== filters[control.dataset.offerFilter]) applyFilter(control);
  });
  sidebar.addEventListener('focusout', event => {
    if (!event.target.closest('[data-filter-group]')?.contains(event.relatedTarget)) syncFilterControls(sidebar, filters);
  });
  sidebar.addEventListener('change', event => {
    const control = event.target.closest('[data-offer-filter]');
    if (!control) return;
    const key = control.dataset.offerFilter;
    if (byArrow && !fitsPage({ ...filters, [key]: control.value })) notify(`Aperte Enter para abrir: ${filterLabels[key][control.value]}.`);
    else applyFilter(control);
  });
  for (const tab of document.querySelectorAll('[data-console]')) {
    tab.addEventListener('click', () => {
      filters.platform = tab.dataset.console;
      restart();
    });
  }
  // Os botões do alto da lista de jogar junto. No celular, o mesmo filtro fica dentro da gaveta, onde pouca gente procura.
  for (const button of quickModes) {
    button.addEventListener('click', () => {
      filters.mode = button.dataset.quickMode;
      restart();
    });
  }
  toggleFilters.addEventListener('click', () => {
    sidebarExpanded = !sidebarExpanded;
    updateFilterLayout();
  });
  openFilters.addEventListener('click', () => {
    loadOffers();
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
    restart();
  });
  mobileFilters.addEventListener('change', () => {
    if (!mobileFilters.matches && filterDrawer.open) filterDrawer.close();
    updateFilterLayout();
  });
  for (const chip of filterChips) {
    chip.addEventListener('click', () => {
      const key = chip.dataset.clearFilter;
      filters[key] = defaultFilters[key];
      restart();
      focusFilterToggle();
    });
  }
  // Fora da página inicial, o texto digitado só vale depois do envio, e a lista fica como está.
  function showSearch() {
    if (isHome) restart();
    else find('#clear').hidden = !search.value;
  }
  function clearSearch() {
    search.value = '';
    showSearch();
  }
  search.addEventListener('input', showSearch);
  search.addEventListener('focus', () => {
    if (!isHome) return;
    loadOffers();
    // No celular, o teclado cobre os resultados se o campo ficar no meio da tela. A rolagem espera o toque terminar.
    if (smallScreen.matches) requestAnimationFrame(() => find('#ofertas').scrollIntoView({ behavior: 'instant' }));
  });
  find('#search-form').addEventListener('submit', event => {
    if (!isHome) return;
    event.preventDefault();
    search.blur();
  });
  find('#clear').addEventListener('click', () => {
    search.focus();
    clearSearch();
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
      clearSearch();
    }
    if (event.key === 'Escape' && !sidebar.hidden && sidebar.contains(event.target)) {
      sidebarExpanded = false;
      updateFilterLayout();
      toggleFilters.focus();
    }
  });
  following.addEventListener('click', () => {
    if (account) showCollection(!watching || !!search.value);
    else requireLogin();
  });
  find('.alert-strip').addEventListener('click', () => showCollection(true));
  if (isHome) find('.brand').addEventListener('click', () => showCollection(false));
  reset.addEventListener('click', () => {
    if (Object.keys(filters).every(key => filters[key] === defaultFilters[key])) {
      showCollection(false);
    } else {
      filters = { ...defaultFilters };
      restart();
      focusFilterToggle();
    }
  });
  choose.addEventListener('click', () => picker.showModal());
  function changePage(target) {
    page = target;
    returnSlug = null;
    // O foco vai para o primeiro jogo quando a página pedida aparece, o que pode depender do carregamento.
    focusGrid = true;
    update();
    find('#ofertas').scrollIntoView();
  }
  previousPage.addEventListener('click', () => changePage(page - 1));
  nextPage.addEventListener('click', () => changePage(page + 1));
  pageLinks.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) changePage(Number(button.dataset.page) - 1);
  });
  picker.addEventListener('click', event => {
    if (event.target === picker) picker.close();
  });
  for (const tile of picker.querySelectorAll('.platform-tile:not(:disabled)')) {
    tile.addEventListener('click', () => {
      if (!isHome) {
        openHome({ ...noFilters, platform: tile.dataset.store });
        return;
      }
      showCollection(false);
      filters.platform = tile.dataset.store;
      update();
      find('#ofertas').scrollIntoView();
    });
  }
  window.zexyLists = {
    notify,
    setAccount(user, entries) {
      account = user;
      watch.setAccount(user, entries.map(i => i.jogo));
      if (entries.length && !source) loadOffers();
      update();
    }
  };
  setInterval(() => {
    if (nextExpiry <= Date.now()) update();
  }, 60000);
  window.addEventListener('popstate', readView);
  // Na volta, o navegador pode devolver a página como estava no clique que abriu a inicial.
  window.addEventListener('pageshow', event => { if (event.persisted && !isHome) readView(); });
  readView();
})();
