(() => {
  // Só recupera parâmetros da vitrine. Uma ficha aberta por link externo mantém a volta padrão.
  const back = document.querySelector('.back-offers');
  const from = document.referrer && new URL(document.referrer);
  const isHome = ['/', '/index.html'].includes(from?.pathname);
  const isList = /^\/(?:promocoes\/|catalogo\/|listas\/.|series\/|guias\/jogos-switch-ate-50-reais\/)/.test(from?.pathname);
  if (back && from?.origin === location.origin && (isHome || isList)) {
    const slug = document.body.dataset.slug;
    const target = isHome ? new URL(back.href) : new URL(from.pathname, from.origin);
    if (/^\/(?:catalogo|listas|series)\//.test(from.pathname)) back.lastChild.textContent = ' Voltar à lista';
    let source = from.searchParams;
    try {
      const saved = JSON.parse(sessionStorage.getItem('zexy-voltar'));
      if (saved?.card === slug && saved.path === from.pathname) {
        source = new URLSearchParams(saved.search);
        if (saved.watching) {
          target.hash = 'seguindo';
          back.lastChild.textContent = ' Voltar à lista';
        }
      }
    } catch { /* O navegador pode bloquear o armazenamento da sessão. */ }
    for (const name of ['busca', 'console', 'modo', 'desconto', 'genero', 'assinatura', 'tipo', 'preco', 'ordem', 'pagina']) {
      if (source.has(name)) target.searchParams.set(name, source.get(name));
    }
    if (slug) target.searchParams.set('voltar', slug);
    back.href = target.href;
  }
  const copy = document.querySelector('.copy-link');
  if (copy && navigator.clipboard?.writeText) {
    copy.hidden = false;
    const message = document.querySelector('.copy-feedback');
    let reset;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(location.href.split('#')[0]);
        message.textContent = 'Link copiado!';
      } catch {
        message.textContent = 'Copie o endereço na barra do navegador.';
      }
      clearTimeout(reset);
      reset = setTimeout(() => message.textContent = '', 3000);
    });
  }

  const slides = document.querySelector('.game-slides');
  const images = [...slides.querySelectorAll('img')];
  const fallback = document.querySelector('.placeholder-cover');
  const controls = document.querySelector('.game-carousel-controls');
  const previous = controls?.querySelector('[data-step="-1"]');
  const next = controls?.querySelector('[data-step="1"]');
  const toolbar = document.querySelector('.game-gallery-toolbar');
  const thumbStrip = toolbar?.querySelector('.game-thumbs');
  const thumbnails = thumbStrip ? [...thumbStrip.querySelectorAll('button')] : [];
  const position = toolbar?.querySelector('.game-slide-position');
  const trailerButton = toolbar?.querySelector('.game-trailer-button');
  const trailer = document.querySelector('.game-trailer');
  const imageStage = document.querySelector('.game-media-images');
  const player = trailer?.querySelector('.game-video-frame');
  const videoTemplate = trailer?.querySelector('template');
  const visibleThumbnails = () => thumbnails.filter(button => !button.hidden);
  const currentSlide = () => Math.round(slides.scrollLeft / slides.clientWidth) || 0;
  let previousImage = 0;

  function updateGallery() {
    const available = images.filter(image => !image.hidden).length;
    const watching = trailer && !trailer.hidden;
    slides.hidden = available === 0;
    fallback.hidden = available > 0;
    if (toolbar) toolbar.hidden = !trailerButton && available < 2;
    if (!controls) return;
    controls.hidden = available < 2 || watching;
    thumbStrip.hidden = available < 2;
    position.hidden = available < 2 || watching;
    slides.tabIndex = available < 2 ? -1 : 0;
    const index = watching ? -1 : Math.min(currentSlide(), available - 1);
    previous.disabled = index <= 0;
    next.disabled = index >= available - 1;
    const visible = visibleThumbnails();
    for (const [offset, thumb] of visible.entries()) {
      thumb.setAttribute('aria-pressed', String(offset === index));
      // Uma parada de Tab para todas as miniaturas. As setas passam de uma para outra.
      thumb.tabIndex = offset === Math.max(0, watching ? previousImage : index) ? 0 : -1;
    }
    if (available < 2 || watching) return;
    const label = `${index + 1} / ${available}`;
    if (position.textContent !== label) position.textContent = label;
    const thumb = visible[index].getBoundingClientRect();
    const strip = thumbStrip.getBoundingClientRect();
    if (thumb.left < strip.left) thumbStrip.scrollLeft += thumb.left - strip.left;
    else if (thumb.right > strip.right) thumbStrip.scrollLeft += thumb.right - strip.right;
  }

  // As outras imagens só aparecem, e só então são baixadas, depois da capa (jogo.css).
  const gallery = slides.closest('.game-art');
  const showOthers = () => gallery.dataset.ready = '';

  function showSlide(index) {
    showOthers();
    const closingTrailer = trailer && !trailer.hidden;
    if (closingTrailer) {
      trailer.hidden = true;
      player.replaceChildren();
      trailerButton.setAttribute('aria-pressed', 'false');
      imageStage.hidden = false;
    }
    slides.scrollTo({ left: index * slides.clientWidth, behavior: closingTrailer ? 'instant' : 'auto' });
    updateGallery();
  }

  for (const [index, image] of images.entries()) {
    const hideImage = () => {
      image.hidden = true;
      if (thumbnails[index]) thumbnails[index].hidden = true;
      if (index === 0) {
        const backdrop = document.querySelector('.game-backdrop');
        if (backdrop) backdrop.hidden = true;
      }
      updateGallery();
    };
    image.addEventListener('error', hideImage, { once: true });
    if (image.complete && !image.naturalWidth) hideImage();
  }
  if (!images.length || images[0].complete) showOthers();
  else for (const event of ['load', 'error']) images[0].addEventListener(event, showOthers, { once: true });
  slides.addEventListener('pointerdown', showOthers, { once: true });
  if (controls) {
    const step = direction => showSlide(currentSlide() + direction);
    for (const thumbnail of thumbnails) {
      thumbnail.addEventListener('click', () => showSlide(visibleThumbnails().indexOf(thumbnail)));
    }
    thumbStrip.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const visible = visibleThumbnails();
      const target = visible.indexOf(document.activeElement) + (event.key === 'ArrowLeft' ? -1 : 1);
      if (!visible[target]) return;
      visible[target].focus();
      showSlide(target);
    });
    previous.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    slides.addEventListener('scroll', updateGallery, { passive: true });
    slides.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    });
    new ResizeObserver(updateGallery).observe(slides);
  }
  if (trailerButton) {
    trailerButton.addEventListener('click', () => {
      if (!trailer.hidden) {
        showSlide(previousImage);
        return;
      }
      previousImage = currentSlide();
      imageStage.hidden = true;
      trailer.hidden = false;
      trailerButton.setAttribute('aria-pressed', 'true');
      player.replaceChildren(videoTemplate.content.cloneNode(true));
      updateGallery();
    });
  }
  updateGallery();

  // A promoção de outra loja pode vencer antes da próxima publicação do site.
  const others = document.querySelector('.other-stores');
  for (const item of others?.querySelectorAll('[data-end]') ?? []) item.hidden = Number(item.dataset.end) <= Date.now();
  for (const list of others?.querySelectorAll('ul') ?? []) {
    list.hidden = !list.querySelector('li:not([hidden])');
    list.previousElementSibling.hidden = list.hidden;
  }
  if (others) others.hidden = !others.querySelector('li:not([hidden])');

  const shop = document.querySelector('[data-deal]');
  const members = [...shop.querySelectorAll('.member-price')];
  const saleEnd = Number(shop.dataset.saleExpires ?? 0);
  const neededPrices = [...document.querySelectorAll('.needed-game [data-end]')];
  // A oferta, o preço de assinante e a promoção do jogo que o DLC pede podem vencer com a página aberta.
  function refreshDeal() {
    const now = Date.now();
    for (const item of members) item.hidden = Number(item.dataset.memberEnd ?? Infinity) <= now;
    for (const price of neededPrices) {
      if (Number(price.dataset.end) > now) continue;
      price.textContent = price.dataset.fullPrice;
      price.classList.remove('sale');
    }
    if (saleEnd <= now) {
      for (const element of document.querySelectorAll('[data-active-deal]')) element.hidden = true;
      for (const element of document.querySelectorAll('[data-ended-text]')) element.textContent = element.dataset.endedText;
      const deal = members.some(item => !item.hidden) ? 'members' : 'none';
      if (shop.dataset.deal !== deal) {
        shop.dataset.deal = deal;
        const label = shop.querySelector('.price-label');
        label.textContent = deal === 'none' ? label.dataset.none : 'Preço para todos';
        if (deal === 'none') {
          shop.querySelector('[data-record-low]')?.removeAttribute('hidden');
          shop.querySelector('.game-follow-panel').after(shop.querySelector('.shop-actions'));
        }
      }
    }
    const next = Math.min(...[saleEnd, ...members.map(item => Number(item.dataset.memberEnd)), ...neededPrices.map(price => Number(price.dataset.end))]
      .filter(end => end > now));
    if (next < Infinity) setTimeout(refreshDeal, Math.min(next - now, 2147483647));
  }
  refreshDeal();

  const canvas = document.querySelector('.history-chart');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const plot = document.querySelector('.history-plot');
  const markerLayer = plot.querySelector('.history-points');
  const tooltip = plot.querySelector('.history-tooltip');
  const tooltipPrice = tooltip.querySelector('strong');
  const tooltipRecords = tooltip.querySelector('div');
  const connectorKey = plot.querySelector('[data-history-line-key]');
  const manyKey = plot.querySelector('[data-history-many-key]');
  const periods = document.querySelector('.history-periods');
  const choices = [...periods.querySelectorAll('[data-period]')];
  const status = document.querySelector('[data-history-status]');
  const archiveKey = document.querySelector('[data-history-archive-key]');
  const summary = document.querySelector('.history-summary');
  const lowLabel = summary.querySelector('[data-history-low-label]');
  const lowDate = summary.querySelector('[data-history-low-date]');
  const highCard = summary.querySelector('[data-history-high-card]');
  const table = document.querySelector('.history-table');
  const all = [...table.querySelectorAll('[data-price]')].reverse().map(row => ({
    row,
    x: Number(row.dataset.checked),
    y: Number(row.dataset.price),
    archived: row.hasAttribute('data-archive'),
    dateLabel: row.querySelector('time').textContent.trim(),
    sourceLabel: row.querySelector('td:first-child :is(a,small)').textContent.trim().replace(/\s*↗$/, ''),
  }));
  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });
  const clock = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
  const chartDate = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: '2-digit', timeZone: 'America/Sao_Paulo' });
  let points = all;
  let low, high;

  function cutoff(period) {
    if (period === 'all') return -Infinity;
    const start = new Date(Date.now() - 3 * 3600_000);
    const day = start.getUTCDate();
    start.setUTCDate(1);
    start.setUTCMonth(start.getUTCMonth() - Number(period));
    const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
    start.setUTCDate(Math.min(day, lastDay));
    start.setUTCHours(3, 0, 0, 0);
    return start.getTime();
  }

  function showExtreme(key, point) {
    document.querySelector(`[data-history-${key}]`).textContent = money.format(point.y / 100);
    const time = document.querySelector(`[data-history-${key}-date]`);
    time.dateTime = new Date(point.x).toISOString();
    time.textContent = date.format(point.x);
  }

  function showPeriod(period) {
    const start = cutoff(period);
    points = all.filter(point => point.x >= start);
    for (const point of all) point.row.hidden = point.x < start;
    for (const button of choices) button.setAttribute('aria-pressed', String(button.dataset.period === period));
    [low, high] = points.reduce(([min, max], point) => [point.y <= min.y ? point : min, point.y >= max.y ? point : max], [points[0], points[0]]);
    const samePrice = low?.y === high?.y;
    if (low) {
      showExtreme('low', low);
      showExtreme('high', high);
      lowLabel.textContent = samePrice ? 'Preço registrado' : 'Menor preço registrado';
      lowDate.hidden = samePrice;
      highCard.hidden = samePrice;
    }
    plot.hidden = summary.hidden = table.closest('details').hidden = points.length === 0;
    tooltip.hidden = true;
    connectorKey.hidden = points.length < 2;
    const includesArchive = points.some(point => point.archived);
    if (archiveKey) archiveKey.hidden = !includesArchive;
    const count = `${points.length} ${includesArchive ? 'registros' : 'coletas'}`;
    status.textContent = points.length === 0 ? 'Nenhum preço registrado neste período.'
      : points.length === 1 ? 'Um registro neste período.'
      : samePrice ? `O mesmo preço foi confirmado em ${count}.`
      : `${points.length} preços registrados neste período. A lista completa fica logo abaixo do gráfico.`;
    draw();
  }

  function drawMarkers(position, width) {
    const groups = [];
    for (const point of points) {
      const [x, y] = position(point);
      const nearby = groups.find(group => Math.abs(group.x - x) < 36 && Math.abs(group.y - y) < 36);
      if (nearby) nearby.records.push(point);
      else groups.push({ x, y, records: [point] });
    }

    const buttons = groups.map(({ x, y, records }) => {
      const count = records.length;
      const singlePrice = records.every(point => point.y === records[0].y);
      const priceLabel = singlePrice ? money.format(records[0].y / 100) : `${count} registros de preço`;
      const describe = point => [singlePrice ? null : money.format(point.y / 100), point.dateLabel, point.sourceLabel].filter(Boolean).join(' · ');
      const labels = count <= 3 ? records.map(describe)
        : [`${count} registros`, describe(records[0]), describe(records.at(-1))];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'history-point';
      button.classList.toggle('is-archive', records.every(point => point.archived));
      button.classList.toggle('has-many', count > 1);
      button.style.left = `${x}px`;
      button.style.top = `${y}px`;
      const aria = singlePrice && count > 1 ? [`${count} registros`, priceLabel, ...labels] : [priceLabel, ...labels];
      button.setAttribute('aria-label', aria.join('. '));
      const dot = document.createElement('span');
      dot.setAttribute('aria-hidden', 'true');
      if (count > 1) dot.textContent = count;
      button.append(dot);

      function showTooltip() {
        tooltipPrice.textContent = priceLabel;
        tooltipRecords.replaceChildren(...labels.map(label => {
          const detail = document.createElement('span');
          detail.textContent = label;
          return detail;
        }));
        tooltip.hidden = false;
        const left = Math.min(width - tooltip.offsetWidth - 8, Math.max(8, x - tooltip.offsetWidth / 2));
        const above = y - tooltip.offsetHeight - 13;
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${above >= 6 ? above : y + 13}px`;
      }
      button.addEventListener('pointerenter', showTooltip);
      button.addEventListener('focus', showTooltip);
      button.addEventListener('click', showTooltip);
      button.addEventListener('pointerleave', () => {
        if (document.activeElement !== button) tooltip.hidden = true;
      });
      button.addEventListener('blur', () => { tooltip.hidden = true; });
      button.addEventListener('keydown', event => {
        if (event.key === 'Escape') tooltip.hidden = true;
      });
      return button;
    });
    // A legenda da bolinha com número só aparece quando o gráfico tem uma, e mostra o mesmo número.
    const many = groups.find(group => group.records.length > 1);
    manyKey.hidden = !many;
    if (many) manyKey.querySelector('i').textContent = many.records.length;
    tooltip.hidden = true;
    markerLayer.replaceChildren(...buttons);
  }

  function draw() {
    if (!points.length) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const resolution = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * resolution);
    canvas.height = Math.round(height * resolution);
    ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
    const top = 23, bottom = height - 38;
    const minimum = low.y;
    const maximum = high.y;
    const interval = Math.max(100, (maximum - minimum) / 3);
    const unit = 10 ** Math.floor(Math.log10(interval));
    const step = [1, 2, 5, 10].find(scale => scale * unit >= interval) * unit;
    const floor = Math.max(0, Math.floor((minimum - step * .15) / step) * step);
    const ceiling = Math.ceil((maximum + step * .15) / step) * step;
    const marks = Array.from({ length: 1 + (ceiling - floor) / step }, (_, index) => ceiling - index * step);
    const labels = marks.map(price => money.format(price / 100));
    ctx.font = '12px system-ui, sans-serif';
    const start = points[0].x, finish = points.at(-1).x;
    const axisDate = finish - start >= 60 * 86400_000 ? chartDate
      : finish !== start && date.format(start) === date.format(finish) ? clock : date;
    const firstLabelHalf = ctx.measureText(axisDate.format(start)).width / 2;
    const lastLabelHalf = ctx.measureText(axisDate.format(finish)).width / 2;
    const left = Math.ceil(Math.max(...labels.map(label => ctx.measureText(label).width), firstLabelHalf)) + 24;
    const right = width - Math.max(19, Math.ceil(lastLabelHalf) + 8);
    const yPosition = y => bottom - (y - floor) / (ceiling - floor) * (bottom - top);
    const position = ({ x, y }) => [start === finish ? (left + right) / 2 : left + (x - start) / (finish - start) * (right - left), yPosition(y)];
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c8b4dc';
    ctx.strokeStyle = '#403251';
    labels.forEach((label, index) => {
      const y = yPosition(marks[index]);
      ctx.fillText(label, 9, y);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
    });
    const endIndex = points.length - 1;
    const slots = width > 480 ? 3 : 2;
    const tickIndices = new Set([0, endIndex]);
    for (let i = 1; i < slots; i++) tickIndices.add(Math.round(i * endIndex / slots));
    const placedLabels = [];
    ctx.textAlign = 'center';
    for (const index of tickIndices) {
      const point = points[index];
      const text = axisDate.format(point.x);
      const half = ctx.measureText(text).width / 2;
      const [x] = position(point);
      if (placedLabels.some(label => label.text === text || (x + half + 8 > label.left && x - half - 8 < label.right))) continue;
      ctx.fillText(text, x, height - 15);
      placedLabels.push({ text, left: x - half, right: x + half });
    }
    ctx.textAlign = 'left';

    if (points.length > 1) {
      ctx.strokeStyle = '#9f8bb5';
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(...position(points[0]));
      for (const point of points.slice(1)) ctx.lineTo(...position(point));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    drawMarkers(position, width);
  }

  for (const button of choices) button.addEventListener('click', () => showPeriod(button.dataset.period));
  // Um período que começa antes do primeiro registro mostra o mesmo que "Tudo".
  for (const button of choices) button.hidden = button.dataset.period !== 'all' && cutoff(button.dataset.period) <= all[0].x;
  periods.hidden = choices.every(button => button.hidden || button.dataset.period === 'all');
  showPeriod('all');
  new ResizeObserver(draw).observe(canvas);
})();
