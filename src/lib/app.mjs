import {
  products,
  shortcuts,
  categoryProducts,
  budgets,
  budgetSelection,
  budgetPreview,
  drops,
  similar,
  slug,
  hero,
  slides,
  icon,
  card,
  offers,
  money,
  img,
  get,
} from "./ui.mjs";
const $ = (s) => document.querySelector(s),
  each = (s, f) => document.querySelectorAll(s).forEach(f);
let fav = JSON.parse(localStorage.fav || "[]"),
  cmp = JSON.parse(localStorage.cmp || "[]"),
  timer;
function initMagnifier(button) {
  const lens = button.querySelector(".lens");
  const photo = button.querySelector("img");
  const detail = photo.cloneNode();
  detail.alt = "";
  detail.loading = "eager";
  lens.append(detail);
  const zoom = 1.85;

  function hide() {
    lens.hidden = true;
    button.setAttribute("aria-pressed", "false");
  }
  function show(event) {
    const rect = photo.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = event ? event.clientX - rect.left : rect.width / 2;
    const y = event ? event.clientY - rect.top : rect.height / 2;
    lens.hidden = false;
    button.setAttribute("aria-pressed", "true");
    const radius = lens.offsetWidth / 2;
    // Keep the lens over the photo area and align the enlarged point with the pointer.
    const frame = button.parentElement.getBoundingClientRect();
    const cx =
      Math.max(
        frame.left + radius,
        Math.min(rect.left + x, frame.right - radius),
      ) - rect.left;
    const cy =
      Math.max(
        frame.top + radius,
        Math.min(rect.top + y, frame.bottom - radius),
      ) - rect.top;
    lens.style.left = cx + "px";
    lens.style.top = cy + "px";
    detail.style.width = rect.width * zoom + "px";
    detail.style.height = rect.height * zoom + "px";
    detail.style.left = radius + x - cx - x * zoom + "px";
    detail.style.top = radius + y - cy - y * zoom + "px";
  }
  function follow(event) {
    if (event.pointerType === "mouse") show(event);
  }
  button.addEventListener("pointerenter", follow);
  button.addEventListener("pointermove", follow);
  button.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") hide();
  });
  button.addEventListener("click", (event) => {
    if (event.pointerType === "mouse" && event.detail) return;
    if (lens.hidden) show(event.detail ? event : null);
    else hide();
  });
  button.addEventListener("blur", hide);
  button.addEventListener("pointercancel", hide);
  document.addEventListener("pointerdown", (event) => {
    if (!button.contains(event.target)) hide();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
  });
  window.addEventListener("resize", hide);
}
if ($(".magnifier")) initMagnifier($(".magnifier"));
function sync() {
  localStorage.fav = JSON.stringify(fav);
  localStorage.cmp = JSON.stringify(cmp);
  $("#nf").textContent = fav.length || "";
  $("#nc").textContent = cmp.length || "";
  each("[data-fav]", (b) =>
    b.setAttribute("aria-pressed", fav.includes(+b.dataset.fav)),
  );
  each("[data-add]", (b) => {
    let active = cmp.includes(+b.dataset.add);
    if (b.closest(".compare")) return;
    b.setAttribute("aria-pressed", active);
    b.lastChild.textContent = active ? " Remover da comparação" : " Comparar";
  });
}
function notice(t) {
  clearTimeout(timer);
  $("#toast").innerHTML = t;
  $("#toast").hidden = false;
  timer = setTimeout(() => ($("#toast").hidden = true), 3400);
}
const input = $(".top input"),
  results = $("#results");
const search = (q) =>
  products.filter((x) =>
    slug(q.trim())
      .split("-")
      .every((s) =>
        slug(
          [
            x.b,
            x.n,
            x.t,
            x.accord,
            ...x.tags,
            x.cat === "Skincare" ? "pele" : "",
            x.cat,
            x.type,
            x.v,
            x.v2,
          ].join(" "),
        ).includes(s),
      ),
  );
function suggest() {
  results.hidden = !input.value.trim();
  results.innerHTML =
    search(input.value)
      .slice(0, 5)
      .map((x) => `<a href="${x.url}">${img(x)}${x.b} · ${x.n}</a>`)
      .join("") || "<p>Nenhum produto. Tente outra marca.</p>";
}
input.oninput = input.onfocus = suggest;
const q = new URLSearchParams(location.search).get("q") || "";
let base = $(".filters")?.dataset.ids.split(",").filter(Boolean).map(get);
if (location.pathname === "/busca/") {
  base = search(q);
  input.value = q;
  $("h1").textContent = q ? "Busca por “" + q + "”" : "Todos os produtos";
}
function filter() {
  if (!$("#list")) return;
  let a =
    location.pathname === "/favoritos/" ? fav.map(get).filter(Boolean) : base;
  if (location.pathname === "/favoritos/") $("#marca").hidden = true;
  a = a.filter((x) => !$("#marca").value || x.b === $("#marca").value);
  if ($("#dept")?.value) {
    const members = new Set(
      categoryProducts($("#dept").selectedOptions[0].textContent),
    );
    a = a.filter((x) => members.has(x));
  }
  let s = $("#sort").selectedIndex;
  if (s)
    a.sort((x, y) => (s === 1 ? x.p - y.p : s === 2 ? y.p - x.p : y.d - x.d));
  $("#reset-filters").hidden = !($("#marca").value || $("#dept")?.value || s);
  each("[data-limit]", (link) => {
    link.search = $("#dept")?.value
      ? "?categoria=" + encodeURIComponent($("#dept").value)
      : "";
  });
  $("#count").textContent =
    a.length + " " + (a.length === 1 ? "produto" : "produtos");
  const samples = $(".collection-cover:not([data-brand]) .cover-samples");
  if (samples) samples.innerHTML = a.slice(0, 3).map(img).join("");
  const empty = $("#suggestions");
  if (empty) {
    empty.hidden = a.length > 0;
    $(".filters").hidden = !a.length && $("#reset-filters").hidden;
    $(".filters + .note").hidden = !a.length;
  }
  $("#list").innerHTML =
    a.map(card).join("") ||
    '<div class="empty">' +
      icon(location.pathname === "/favoritos/" ? "heart" : "search") +
      (location.pathname === "/favoritos/"
        ? "<b>Seus favoritos ficam aqui</b>Toque no coração de um produto para salvá-lo neste navegador."
        : "<b>Nenhum produto encontrado</b>Tente outra marca ou ajuste os filtros.") +
      ' <a class="link" href="/catalogo/">Explorar catálogo</a></div>';
  sync();
}
const volumes = JSON.parse(localStorage.volumes || "{}");
function variant(x) {
  if (!volumes[x.id] || !x.v2) return x;
  return {
    ...x,
    v: x.v2,
    p: Math.round(x.p * (parseFloat(x.v2) / parseFloat(x.v)) ** 0.72),
    url: x.url + "?volume=2",
  };
}
function comparison() {
  if (!$("#comparison")) return;
  $("#choices").hidden = cmp.length >= 3;
  $("#comparison").hidden = !cmp.length;
  const field = $("#compare-search");
  field.oninput = () => {
    const choices = search(field.value).filter((x) => !cmp.includes(x.id));
    $("#choices .grid").innerHTML =
      choices.map(card).join("") ||
      '<div class="empty">Nenhum produto encontrado.</div>';
    sync();
  };
  field.oninput();
  $("#comparison").innerHTML = `<div class="compare">${cmp
    .map(get)
    .filter(Boolean)
    .map(variant)
    .map(
      (x) =>
        `<article><a href="${x.url}">${img(x)}<small>${x.b}</small><h3>${x.n}</h3></a><p>${x.t}</p><p>${x.v}</p><strong>${money(x.p)}</strong><p>${money(x.p / parseFloat(x.v.replace(",", ".")))} / ${x.v.split(" ")[1]}</p><a class="link" href="${x.url}">Ver lojas</a><button data-add="${x.id}">Remover</button></article>`,
    )
    .join("")}</div>`;
}
const menu = () => {
  $("nav").classList.toggle("open");
  $("#menu").setAttribute("aria-expanded", $("nav").classList.contains("open"));
};
$("#menu").onclick = menu;
document.onkeydown = (e) => {
  if (e.key === "Escape") {
    const open = $('[data-menu][aria-expanded="true"]');
    results.hidden = true;
    if (open) {
      closeNav();
      open.focus();
    } else if ($("nav.open")) {
      menu();
      $("#menu").focus();
    }
  }
};
document.onfocusin = (e) => {
  if (!e.target.closest(".top form")) results.hidden = true;
  if (!e.target.closest(".department")) closeNav();
};
document.onclick = (e) => {
  if (!e.target.closest(".top form")) results.hidden = true;
  if (!e.target.closest(".department")) closeNav();
  if (!e.target.closest("header") && $("nav.open")) menu();
  let b = e.target.closest("button");
  if (!b) return;
  let d = b.dataset;
  if (d.menu) {
    const opening = b.getAttribute("aria-expanded") === "false";
    closeNav();
    if (opening) {
      b.setAttribute("aria-expanded", "true");
      b.nextElementSibling.hidden = false;
    }
  }
  if (d.tab) {
    each("[data-tab]", (x) => {
      x.classList.toggle("on", x === b);
      x.setAttribute("aria-pressed", x === b);
    });
    const path = shortcuts.find(([, name]) => name === d.tab)?.[0];
    $("#allOffers").search = path
      ? "?categoria=" + encodeURIComponent(path)
      : "";
    $("#hot").innerHTML =
      drops(d.tab).map(card).join("") ||
      '<p class="empty">Nenhuma queda de preço nesta categoria por enquanto.</p>';
    $("#hot").scrollLeft = 0;
  }
  if (d.fav) {
    let id = +d.fav;
    fav = fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id];
    notice(fav.includes(id) ? "Salvo nos favoritos" : "Removido dos favoritos");
    if (location.pathname === "/favoritos/") filter();
  }
  if (d.add) {
    let id = +d.add;
    if (!cmp.includes(id)) {
      volumes[id] = +(
        $(".detail")?.dataset.id == id &&
        $(".on[data-vol]")?.dataset.vol === "1"
      );
      localStorage.volumes = JSON.stringify(volumes);
    }
    if (cmp.includes(id)) cmp = cmp.filter((x) => x !== id);
    else if (cmp.length < 3) cmp.push(id);
    else
      return notice(
        'Limite de 3 produtos. <a href="/comparar/">Editar comparação</a>',
      );
    if ($("#compare-search")) $("#compare-search").value = "";
    comparison();
    if ($("#comparison") && cmp.includes(id)) {
      $("#comparison").scrollIntoView({ block: "start" });
    }
    notice(
      cmp.length
        ? '<a href="/comparar/">Ver comparação (' + cmp.length + ")</a>"
        : "Comparação vazia",
    );
  }
  if ("vol" in d) {
    let id = $(".detail").dataset.id;
    if (cmp.includes(+id)) {
      volumes[id] = +d.vol;
      localStorage.volumes = JSON.stringify(volumes);
    }
    history.replaceState(
      null,
      "",
      location.pathname + (+d.vol ? "?volume=2" : ""),
    );
    $("#prices").innerHTML = offers(get($(".detail").dataset.id), +d.vol);
    $(".on[data-vol]").focus({ preventScroll: true });
  }
  sync();
};
function closeNav() {
  each("[data-menu]", (b) => {
    b.nextElementSibling.hidden = true;
    b.setAttribute("aria-expanded", "false");
  });
}
const dept = $("#dept");
const activeLink = $(".subcategories [aria-current]");
if (activeLink) {
  const rail = activeLink.parentElement;
  rail.scrollLeft =
    activeLink.offsetLeft -
    rail.offsetLeft -
    (rail.clientWidth - activeLink.clientWidth) / 2;
}
if (dept) {
  const cat = new URLSearchParams(location.search).get("categoria");
  if (shortcuts.some((d) => d[0] === cat)) dept.value = cat;
  dept.onchange = () => {
    const url = new URL(location.href);
    dept.value
      ? url.searchParams.set("categoria", dept.value)
      : url.searchParams.delete("categoria");
    history.replaceState(null, "", url);
    $("#marca").value = "";
  };
}
const reset = $("#reset-filters");
if (reset)
  reset.onclick = () => {
    $("#marca").value = "";
    $("#sort").selectedIndex = 0;
    if (dept) {
      dept.value = "";
      dept.dispatchEvent(new Event("change", { bubbles: true }));
    } else filter();
  };
document.onchange = filter;
comparison();
filter();
sync();

if (new URLSearchParams(location.search).get("volume") === "2")
  document.querySelector('[data-vol="1"]')?.click();

function initHighlights(section) {
  const rotation = section.querySelector("#rotation");
  const panel = section.querySelector("#slide");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = motion.matches;
  let index = 0;
  let timeout;

  function schedule() {
    clearTimeout(timeout);
    if (
      paused ||
      document.hidden ||
      panel.matches(":focus-within") ||
      panel.querySelector("a:hover")
    )
      return;
    timeout = setTimeout(() => show(index + 1), 6000);
  }

  function show(next) {
    index = (next + slides.length) % slides.length;
    panel.innerHTML = hero(index);
    each("[data-slide]", (dot) =>
      dot.setAttribute("aria-pressed", Number(dot.dataset.slide) === index),
    );
    schedule();
  }

  function setPaused(value) {
    paused = value;
    rotation.innerHTML = icon(paused ? "play" : "pause");
    rotation.setAttribute(
      "aria-label",
      paused ? "Reproduzir destaques" : "Pausar destaques",
    );
    panel.setAttribute("aria-live", paused ? "polite" : "off");
    schedule();
  }

  section.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button === rotation) setPaused(!paused);
    else if (button.hasAttribute("data-step"))
      show(index + Number(button.dataset.step));
    else if (button.hasAttribute("data-slide"))
      show(Number(button.dataset.slide));
  });
  panel.addEventListener("focusin", () => clearTimeout(timeout));
  panel.addEventListener("focusout", () => queueMicrotask(schedule));
  panel.addEventListener("pointerover", (event) => {
    if (event.pointerType === "mouse" && event.target.closest("a"))
      clearTimeout(timeout);
  });
  panel.addEventListener("pointerout", (event) => {
    if (event.pointerType === "mouse" && event.target.closest("a")) schedule();
  });
  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", () => setPaused(motion.matches));
  rotation.hidden = false;
  setPaused(paused);
}
if ($(".hero")) initHighlights($(".hero"));
function initBudget() {
  const range = $("#budget-range"),
    category = $("#category"),
    dialog = $("#budget-dialog"),
    link = $("#budget-results");
  let group = "";
  function refresh() {
    const index = Number(range.value);
    const limit = budgets[index];
    const selected = budgetSelection(limit, group);
    const amount = "Até R$ " + limit;
    $("#budget-amount").textContent = amount;
    range.setAttribute("aria-valuetext", amount);
    range.style.setProperty(
      "--fill",
      (index / (budgets.length - 1)) * 100 + "%",
    );
    each("[data-budget]", (b) =>
      b.setAttribute("aria-pressed", +b.dataset.budget === index),
    );
    each("[data-group]", (b) => {
      const active = b.dataset.group === group;
      b.setAttribute("aria-pressed", active);
      if (active) $("#category span").textContent = b.textContent.trim();
    });
    $("#budget-preview").innerHTML = budgetPreview(selected);
    const next = budgets.find((n) => n >= selected.minimum);
    link.href = selected.count
      ? selected.href
      : next
        ? budgetSelection(next, group).href
        : "/" + group + "/";
    $("#budget-results span").textContent = selected.count
      ? "Ver " +
        selected.count +
        (selected.count === 1 ? " produto" : " produtos")
      : next
        ? "Ver opções até R$ " + next
        : "Ver categoria";
  }
  function change() {
    history.replaceState(
      { ...history.state, budget: { index: +range.value, group } },
      "",
    );
    refresh();
  }
  function restore() {
    const saved = history.state?.budget;
    if (saved && budgets[saved.index]) {
      range.value = saved.index;
      group = saved.group;
    }
    refresh();
  }
  range.oninput = change;
  each(
    "[data-budget]",
    (b) =>
      (b.onclick = () => {
        range.value = b.dataset.budget;
        change();
      }),
  );
  category.onclick = () => {
    dialog.showModal();
    dialog.querySelector("[aria-pressed=true]").focus();
  };
  dialog.onclick = (e) => {
    const option = e.target.closest("[data-group]");
    if (option) {
      group = option.dataset.group;
      change();
    }
    if (e.target === dialog || e.target.closest("button")) dialog.close();
  };
  restore();
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) restore();
  });
}
if ($("#budget-range")) initBudget();
function showMatches(ref) {
  const max = Number($("#cap").value) || Infinity;
  const out = $("#matches");
  const matches = similar(ref, max).slice(0, 3);
  if (!matches.length) {
    const next = similar(ref, Infinity).sort((a, b) => a.x.p - b.x.p)[0];
    out.innerHTML = `<p>Não encontramos alternativas para ${ref.n} nesse orçamento. ${next ? "Há opções a partir de " + money(next.x.p) + ". Altere o limite para ver." : ""}</p><a class="link" href="/perfumes/">Explorar perfumes</a>`;
    return;
  }
  out.innerHTML = `<h3>Se você gosta de ${ref.n}…</h3><p>O perfil de ${ref.n} lembra ${ref.accord}. Compare as notas que se destacam nas sugestões.</p>${matches.map(({ x, shared }) => `<a class="match" href="${x.url}">${img(x)}<div><b>${x.n} · ${x.b}</b><div>Perfis em comum · ${new Intl.ListFormat("pt-BR").format(shared).toLowerCase()}. Lembra ${x.accord}.</div></div><b>${money(x.p)} ${icon("chevron-right")}</b></a>`).join("")}<p class="note">Sugestões por perfil olfativo, com preços simulados. <a class="link" href="/sobre/#editorial">Como funciona</a></p>`;
}
function initFinder(form) {
  const picker = $("#scent"),
    dialog = $("#scent-dialog"),
    search = $("#scent-query"),
    list = $("#scent-list");
  const perfumes = products
    .filter((x) => x.tags.length)
    .sort((a, b) => a.n.localeCompare(b.n, "pt-BR"));
  let selected;
  function render() {
    const words = slug(search.value.trim()).split("-").filter(Boolean);
    const options = perfumes.filter((x) => {
      const text = slug(x.n + " " + x.b);
      return words.every((word) => text.includes(word));
    });
    $(".scent-count").textContent =
      options.length === 1 ? "1 perfume" : options.length + " perfumes";
    list.innerHTML =
      options
        .map(
          (x) =>
            `<button type="button" class="scent-option" data-pick="${x.id}" aria-pressed="${selected === x}"><span class="scent-thumb"><img src="/img/${x.id}.webp" alt=""></span><span><b>${x.n}</b><span>${x.b}</span></span>${icon(selected === x ? "check" : "chevron-right")}</button>`,
        )
        .join("") ||
      '<div class="scent-empty"><b>Nenhum perfume encontrado</b><p>Tente outro nome ou pesquise pela marca.</p><button type="button" class="pill" id="scent-reset">Limpar busca</button></div>';
    list.scrollTop = 0;
  }
  function open() {
    search.value = "";
    render();
    dialog.showModal();
    search.focus({ preventScroll: true });
    list
      .querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }
  picker.onclick = open;
  $("#scent-close").onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  dialog.onclose = () => picker.focus({ preventScroll: true });
  search.oninput = render;
  dialog.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      dialog.close();
      return;
    }
    const first = list.querySelector("[data-pick]");
    if (e.target === search && e.key === "Enter") {
      e.preventDefault();
      first?.click();
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const current = e.target.closest("[data-pick]");
      const next =
        e.key === "ArrowDown"
          ? current
            ? current.nextElementSibling
            : first
          : current?.previousElementSibling || search;
      next?.focus();
    }
  };
  list.onclick = (e) => {
    const option = e.target.closest("[data-pick]");
    if (option) {
      const next = get(option.dataset.pick);
      if (next !== selected) $("#matches").replaceChildren();
      selected = next;
      $("#scent-name").textContent = selected.n;
      dialog.close();
    } else if (e.target.closest("#scent-reset")) {
      search.value = "";
      render();
      search.focus();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!selected) return open();
    showMatches(selected);
    $("#matches").scrollIntoView({ block: "nearest" });
  };
  $("#cap").onchange = () => {
    if (selected && $("#matches").children.length) showMatches(selected);
  };
}
if ($("#finder")) initFinder($("#finder"));
function recentProducts() {
  return JSON.parse(localStorage.recent || "[]").filter((id) => get(id));
}
if ($(".detail")) {
  const id = Number($(".detail").dataset.id);
  localStorage.recent = JSON.stringify(
    [id, ...recentProducts().filter((i) => i !== id)].slice(0, 5),
  );
}
function showRecent() {
  if (!$("#recent")) return;
  const ids = recentProducts();
  $("#recent").hidden = !ids.length;
  $("#recent .grid").innerHTML = ids.map(get).map(card).join("");
  sync();
}
if ($("#recent")) {
  $("#clear").onclick = () => {
    localStorage.removeItem("recent");
    showRecent();
    notice("Histórico de navegação limpo");
  };
  showRecent();
}
window.addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  fav = JSON.parse(localStorage.fav || "[]");
  cmp = JSON.parse(localStorage.cmp || "[]");
  Object.assign(volumes, JSON.parse(localStorage.volumes || "{}"));
  closeNav();
  showRecent();
  comparison();
  filter();
  sync();
});
