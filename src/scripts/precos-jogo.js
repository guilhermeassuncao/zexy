// A promoção pode acabar com a página aberta ou guardada: volta o preço cheio, e a oferta vencida sai.
const refresh = () => {
  const now = Date.now();
  for (const link of document.querySelectorAll('.precos-jogo [data-end]')) {
    if (Number(link.dataset.end) > now) continue;
    link.querySelector('strong').textContent = link.dataset.regular;
    link.querySelector('em:last-of-type')?.remove();
    link.removeAttribute('data-end');
  }
  for (const link of document.querySelectorAll('.precos-jogo [data-box]')) link.parentElement.hidden = Number(link.dataset.box) <= now;
  for (const item of document.querySelectorAll('[data-some]')) item.hidden = Number(item.dataset.some) <= now;
};
refresh();
setInterval(refresh, 60000);
