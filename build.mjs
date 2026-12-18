import fs from "node:fs";
import {
  products as all,
  brands,
  brand,
  icon,
  hero,
  slides,
  guides,
  demo,
  card,
  img,
  get,
  money,
  offers,
  slug,
  departments,
  shortcuts,
  categoryProducts,
  budgets,
  budgetSelection,
  budgetPreview,
  families,
  drops,
  shops,
} from "./dist/ui.mjs";
const familyIcons = [
  "cake-slice",
  "flower-2",
  "trees",
  "citrus",
  "moon",
  "wind",
  "cherry",
  "cookie",
  "leaf",
  "waves",
  "feather",
  "bean",
];
const icons =
  "wallet arrow-up-right arrow-right check pause play heart scale menu search book-open chevron-left chevron-right trending-down sparkles tag x external-link sliders-horizontal chevron-down"
    .split(" ")
    .concat(familyIcons);
fs.writeFileSync(
  "dist/icons.svg",
  '<svg xmlns="http://www.w3.org/2000/svg">' +
    icons
      .map(
        (n) =>
          '<symbol id="' +
          n +
          '" viewBox="0 0 24 24">' +
          fs
            .readFileSync(
              "node_modules/lucide-static/icons/" + n + ".svg",
              "utf8",
            )
            .split(/<svg[^>]*>/)[1]
            .split("</svg>")[0] +
          "</symbol>",
      )
      .join("") +
    "</svg>",
);
const logo = '<a class="logo" aria-label="Zexy • Início" href="/"></a>';
const familyLinks = families.map((name) => ["perfumes/" + slug(name), name]);
const options = `<option value="">Todas as categorias</option>${shortcuts.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}`;
const lists = [];
const menu = departments.map(([path, title], i) => {
  const items = categoryProducts(title);
  lists.push(["/" + path + "/", title, items]);
  const links = i
    ? [...new Set(items.map((x) => x.t))].map((t) => [
        t === "Protetores" ? "protecao-solar" : path + "/" + slug(t),
        t === "Protetores" ? "Proteção solar" : t,
      ])
    : [...familyLinks, shortcuts.find(([k]) => k === "perfumes/arabes")];
  links.forEach(([key, label]) =>
    lists.push([
      "/" + key + "/",
      label,
      shortcuts.some(([path]) => path === key)
        ? categoryProducts(label)
        : items.filter((x) => x.tags.includes(label) || x.t === label),
    ]),
  );
  return [path, title, links];
});
menu.push(
  ["marcas", "Marcas"],
  ["guias", "Guias"],
  ["comparativos", "Comparativos"],
  ["ofertas", "Ofertas"],
);
for (const args of lists) list(...args);
function nav(url) {
  return menu
    .map(([key, name, links]) => {
      const active =
        url.startsWith("/" + key + "/") ||
        links?.some(([path]) => url === "/" + path + "/")
          ? "active"
          : "";
      if (!links)
        return `<a href="/${key}/" class="${active}">${key === "ofertas" ? icon("tag") : ""}${name}</a>`;
      return `<div class="department"><button type="button" class="${active}" aria-expanded="false" aria-controls="nav-${key}" data-menu="${key}">${name}${icon("chevron-down")}</button><div class="subnav" id="nav-${key}" hidden><a class="link" href="/${key}/">Todos</a>${links.map(([l, t]) => `<a href="/${l}/">${t}</a>`).join("")}</div></div>`;
    })
    .join("");
}
function footer() {
  const groups = [
    ["Categorias", departments],
    [
      "Descubra",
      [
        ["marcas", "Marcas de A a Z"],
        ["ofertas", "Ofertas"],
        ["guias", "Guias e tutoriais"],
        ["comparativos", "Comparativos"],
        ["presentes", "Presentes"],
      ],
    ],
    ["Lojas", shops.map(([name]) => ["lojas/" + slug(name), name])],
    [
      "Sobre a Zexy",
      [
        ["sobre", "Quem somos"],
        ["sobre/#metodo", "Como comparamos"],
        ["sobre/#editorial", "Política editorial"],
        ["sobre/#afiliados", "Aviso de afiliados"],
        ["sobre/#privacidade", "Privacidade"],
      ],
    ],
  ];
  return `<div class="foot">${logo}${groups.map(([label, links]) => `<div><b>${label}</b>${links.map(([k, t]) => `<a href="/${k}${k.includes("#") ? "" : "/"}">${t}</a>`).join("")}</div>`).join("")}</div>`;
}
function page(url, title, body) {
  fs.mkdirSync("dist" + url, { recursive: true });
  fs.writeFileSync(
    "dist" + url + "index.html",
    `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Zexy</title><meta name="description" content="${title}. Explore perfumes e produtos de beleza, compare preços e descubra guias de compra na Zexy."><meta name="robots" content="noindex"><link rel="stylesheet" href="/style.css?v=4.8"><script type="module" src="/app.mjs?v=4.8"></script></head><body>
<header><div class="wrap top row"><button id="menu" aria-label="Menu" aria-expanded="false">${icon("menu")}</button>${logo}
<form action="/busca/" role="search"><input type="search" name="q" placeholder="Buscar produtos ou marcas" aria-label="Buscar produtos ou marcas" autocomplete="off" maxlength="100"><button aria-label="Pesquisar">${icon("search")}</button><div id="results" hidden></div></form>
<a class="action" href="/favoritos/" aria-label="Favoritos">${icon("heart")}<span>Favoritos</span><em id="nf"></em></a><a class="action" href="/comparar/" aria-label="Comparar">${icon("scale")}<span>Comparar</span><em id="nc"></em></a></div>
<nav class="wrap row" aria-label="Principal">${nav(url)}</nav></header>
<main class="wrap">${url === "/" ? "" : `<div class="crumb"><a href="/">Início</a> / ${title}</div>`}${body}</main>
<footer><div class="wrap">${footer()}${demo}<p class="note">© 2026 Zexy · Beleza e perfumaria</p></div></footer><div role="status" id="toast" hidden></div></body></html>`,
  );
}
const grid = (a) => '<div class="grid">' + a.map(card).join("") + "</div>";
const stories =
  '<div class="stories">' +
  guides
    .map(
      ([k, t], i) =>
        `<a href="/guias/${k}/"><img src="/img/h${i}.webp" alt=""><small>${i === 1 ? "Pele" : "Perfumaria"}</small><h3>${t}</h3></a>`,
    )
    .join("") +
  "</div>";
const brandlist =
  '<div class="brands">' +
  brands.map((b) => `<a href="${brand(b)}">${b}</a>`).join("") +
  "</div>";

for (const limit of budgets)
  list(
    "/ate-" + limit + "/",
    "Produtos até R$ " + limit,
    all.filter((x) => x.p <= limit).sort((a, b) => a.p - b.p),
  );
const featured = [
  [
    "perfumes-ate-200",
    "Perfumes até R$ 200",
    "Perfumaria",
    [11, 3, 33, 42],
    "Entre as opções até R$ 200, selecionamos dois perfumes árabes de 100 ml e duas alternativas nacionais. A escolha depende do que você procura no fim da fragrância.",
    "Para quem prefere um fundo cremoso",
    "O Yara combina frutas e baunilha. Egeo Dolce traz uma doçura que lembra marshmallow. Confira se a embalagem é a rosa original. Os outros frascos da mesma família têm perfis diferentes.",
    "Para quem gosta de um floral quente",
    "Se você prefere flores com baunilha, vale conhecer Far Away. Sabah Al Ward combina flores e especiarias. No cenário desta prévia, custa R$ 29 a menos. Inclua o frete antes de escolher e confira se a oferta é do frasco inteiro ou de uma amostra.",
  ],
  [
    "hidratantes",
    "Como escolher seu hidratante",
    "Cuidados com a pele",
    [7, 8, 6],
    "Antes de olhar o desconto, escolha onde vai usar o produto e como prefere que ele se espalhe. Uma embalagem maior só vale a pena se fizer parte da sua rotina.",
    "Para o rosto ou para o corpo?",
    "Para uma textura leve no rosto, comece pelas opções em gel, como o Hydro Boost. Para espalhar pelo corpo, a loção com dosador pode ser mais prática. Se prefere uma textura densa, procure os cremes em pote.",
    "O que comparar na loja",
    "Confira a indicação de uso e a lista de ingredientes do fabricante. Compare o preço por 100 g entre cremes ou por 100 ml entre loções. Em caso de sensibilidade, consulte um dermatologista.",
  ],
];
const highlights =
  '<section aria-label="Guias em destaque" class="features">' +
  featured
    .map(
      ([key, title, cat, ids]) =>
        `<a href="/guias/${key}/"><div><small>${cat}</small><h3>${title}</h3><span class="link">Ler guia</span></div><div class="duo">${ids
          .slice(0, 2)
          .map((id) => img(get(id)))
          .join("")}</div></a>`,
    )
    .join("") +
  "</section>";
for (const [key, t, cat, ids, intro, a, b, c, d] of featured)
  page(
    "/guias/" + key + "/",
    t,
    `<article class="read"><small>Guia de compra · ${cat}</small><h1>${t}</h1><p>${intro}</p><h2>${a}</h2><p>${b}</p><h2>${c}</h2><p>${d}</p><p class="note">Guia editorial elaborado com auxílio de IA, sem teste de uso.</p></article><h2>Onde comprar</h2>${demo}${grid(ids.map(get))}`,
  );
const pairs = [
  [
    "good-girl-ou-la-vie-est-belle",
    10,
    0,
    "Cacau ou pralinê?",
    "Good Girl combina flores brancas e cacau. La Vie Est Belle aproxima a íris do pralinê. Se gosta de um toque atalcado, experimente La Vie Est Belle primeiro.",
  ],
  [
    "libre-ou-libre-intense",
    9,
    38,
    "Lavanda fresca ou baunilha quente?",
    "Os dois partem da lavanda e das flores brancas. A versão Intense reforça o lado quente da baunilha. Como os frascos têm o mesmo volume, dá para comparar o valor total diretamente.",
  ],
  [
    "yara-ou-yara-moi",
    11,
    39,
    "Frutas com creme ou caramelo e madeira?",
    "No frasco rosa, Yara tem uma doçura frutada e cremosa. No branco, Yara Moi combina caramelo e sândalo. Confira o sobrenome Moi antes de fechar a compra.",
  ],

  [
    "libre-ou-la-vie-est-belle",
    9,
    0,
    "Lavanda e flores brancas ou íris e pralinê?",
    "Libre tem um lado aromático. La Vie Est Belle segue uma direção mais doce. Como os volumes diferem, confira o custo por mililitro antes de decidir.",
  ],
  [
    "cerave-ou-cetaphil",
    8,
    6,
    "Creme em pote ou loção com dosador?",
    "CeraVe é a opção de textura densa. Para quem prefere espalhar uma loção, a embalagem com válvula de Cetaphil facilita a aplicação. Como o conteúdo aparece em gramas e mililitros, o preço por unidade não é diretamente comparável.",
  ],
];
function comparisonSide(x) {
  return `<div class="side" data-product="${x.id}">
    <div class="side-photo">${img(x)}</div>
    <small>${x.b}</small>
    <h3>${x.n}</h3>
    <div class="side-price"><b>${money(x.p)}</b><span>${x.v}</span></div>
  </div>`;
}
function versus(items = pairs) {
  const cards = items.map(([key, a, b]) => {
    const left = get(a),
      right = get(b);
    return `<a class="matchup" href="/comparativos/${key}/" aria-label="Comparar ${left.b} ${left.n} e ${right.b} ${right.n}">
      ${comparisonSide(left)}
      <span class="versus" aria-hidden="true">VS</span>
      ${comparisonSide(right)}
      <span class="compare-link">Ver comparativo ${icon("arrow-right")}</span>
    </a>`;
  });
  return `<div class="matchups">${cards.join("")}</div><p class="note">Preços simulados para os tamanhos indicados.</p>`;
}
page(
  "/comparativos/",
  "Comparativos",
  "<h1>Comparativos</h1>" +
    versus() +
    '<p><a class="link" href="/comparar/">Montar minha comparação</a></p>',
);
for (const [k, a, b, q, tip] of pairs) {
  const items = [get(a), get(b)];
  const t = items.map((x) => x.b + " " + x.n).join(" ou ") + "?";
  page(
    "/comparativos/" + k + "/",
    t,
    `<article class="read"><small>Comparativo · ${get(a).cat}</small><h1>${t}</h1><h2>${q}</h2><p>${tip}</p>${demo}<div class="pairs">${items.map((x) => `<div><a href="${x.url}">${img(x)}<h3>${x.n}</h3><p>${x.v} · ${money(x.p)}</p><p>${money(x.p / parseFloat(x.v))} / ${x.v.split(" ")[1]}</p><span class="link">Ver lojas e preços</span></a><p>${x.desc}</p></div>`).join("")}</div><p class="note">Comparação editorial elaborada com auxílio de IA, sem teste de uso.</p></article>`,
  );
}
for (const [name, searchUrl] of shops) {
  page(
    "/lojas/" + slug(name) + "/",
    name,
    `<h1>Buscar na loja · ${name}</h1><p>Escolha um produto para comparar preços entre as lojas ou abra uma busca em ${name}.</p>${demo}<div class="brands">${departments.map(([, t]) => `<a rel="noopener nofollow" target="_blank" href="${searchUrl + encodeURIComponent(t)}">${t} ${icon("external-link")}</a>`).join("")}</div><h2>Compare antes de comprar</h2>${grid(drops("Todos"))}`,
  );
}
const categories = `<section class="categories"><div class="heading row"><h2>Explore por categoria</h2><a class="link" href="/catalogo/">Ver tudo</a></div><div class="circles">${shortcuts.map(([path, name], i) => `<a href="/${path}/"><img alt="" src="/img/cat${i}.webp">${name}</a>`).join("")}</div></section>`;
list("/presentes/", "Ideias para presentear", categoryProducts("Presentes"));

const tabs = ["Todos", ...shortcuts.map((d) => d[1])];
const initialBudget = budgetSelection(150);
const budgetSection = `<section class="budget" id="orcamento" aria-label="Escolha pelo seu orçamento">
  <div class="budget-tools">
    <small>${icon("wallet")} Seu orçamento</small>
    <div class="budget-head">
      <h2 id="budget-amount">Até R$ 150</h2>
      <button id="category" type="button" aria-haspopup="dialog" aria-controls="budget-dialog"><span>Todas as categorias</span>${icon("chevron-down")}</button>
    </div>
    <div class="budget-scale">
      <input id="budget-range" type="range" min="0" max="${budgets.length - 1}" value="${budgets.indexOf(150)}" aria-label="Preço máximo" aria-valuetext="Até R$ 150">
      <div class="budget-stops">${budgets.map((limit, i) => `<button type="button" data-budget="${i}" aria-label="Até R$ ${limit}" aria-pressed="${limit === 150}">R$ ${limit}</button>`).join("")}</div>
    </div>
    <a id="budget-results" aria-live="polite" href="${initialBudget.href}"><span>Ver ${initialBudget.count} produtos</span>${icon("arrow-right")}</a>
  </div>
  <div class="budget-samples"><div id="budget-preview">${budgetPreview(initialBudget)}</div><p>Preços simulados</p></div>
  <dialog id="budget-dialog" aria-labelledby="budget-title">
    <div class="budget-dialog-inner">
      <div class="budget-dialog-heading"><h2 id="budget-title">Escolha a categoria</h2><button type="button" aria-label="Fechar">${icon("x")}</button></div>
      <div class="budget-options">${[["", "Todas as categorias"], ...shortcuts].map(([k, n], i) => `<button type="button" data-group="${k}" aria-pressed="${!i}">${i ? `<img loading="lazy" src="/img/cat${i - 1}.webp" alt="">` : ""}${n}${icon("check")}</button>`).join("")}</div>
    </div>
  </dialog>
</section>`;
const finder = `<section id="fragrancia">
<div class="finder"><small>${icon("sparkles")} Descoberta Zexy</small><h2>Encontre sua fragrância</h2><p>Escolha um perfume que você ama e descubra outros com um perfil parecido.</p>
<form id="finder"><div class="scent-field"><span id="scent-label">Qual perfume você ama?</span>
<button type="button" id="scent" aria-haspopup="dialog" aria-controls="scent-dialog" aria-labelledby="scent-label scent-name">${icon("search")}<span id="scent-name">Escolher perfume</span>${icon("chevron-down")}</button></div>
<label>Seu orçamento<select id="cap">${[...budgets, 500, 0].map((n) => `<option ${n === 150 ? "selected" : ""} value="${n}">${n ? "Até R$ " + n : "Sem limite"}</option>`).join("")}</select></label><button class="btn">Descobrir</button></form></div>
<dialog id="scent-dialog" aria-labelledby="scent-title">
<div class="scent-panel">
  <div class="scent-head">
    <small>${icon("sparkles")} Descoberta Zexy</small>
    <button id="scent-close" type="button" aria-label="Fechar">${icon("x")}</button>
    <h2 id="scent-title">Qual perfume você ama?</h2>
    <div class="scent-search">${icon("search")}<input id="scent-query" type="search" placeholder="Buscar perfume ou marca" aria-label="Buscar perfume ou marca" autocomplete="off" maxlength="80" autofocus></div>
    <div class="scent-count" role="status"></div>
  </div>
  <div id="scent-list"></div>
</div></dialog>
<div id="matches" aria-live="polite"></div></section>`;
const logos = [
  "Lancôme",
  "Wella Professionals",
  "CeraVe",
  "Carolina Herrera",
  "Eudora",
  "Kérastase",
  "Yves Saint Laurent",
  "Bioderma",
  "Revlon",
  "O Boticário",
  "La Roche-Posay",
  "Cetaphil",
]
  .map(
    (b) =>
      `<a href="${brand(b)}"><img loading="lazy" src="/img/brands/${slug(b)}.${["Lancôme", "Carolina Herrera", "O Boticário"].includes(b) ? "svg" : "webp"}" alt="${b}"></a>`,
  )
  .join("");
const tutorials = [
  [
    "tamanho-shampoo",
    "Como comparar tamanhos de shampoo",
    [12, 15],
    "Cabelos",
    1,
    "O frasco maior só compensa quando a economia por mililitro cabe na sua rotina.",
    "Faça a conta por 100 ml",
    "Divida o preço pelo volume e multiplique por 100. Um shampoo de 300 ml por R$ 60 sai por R$ 20 a cada 100 ml. Um litro por R$ 180 sai por R$ 18.",
    "Confira a versão",
    "Compare primeiro o mesmo shampoo em dois tamanhos. Some o frete e veja se você pretende usar o frasco inteiro dentro da validade.",
  ],
  [
    "batom",
    "Como escolher a cor do batom online",
    [24, 25],
    "Maquiagem",
    2,
    "A cor na tela pode variar com a iluminação da foto e o brilho do celular.",
    "Procure a referência da cor",
    "Anote a marca, a linha e o nome ou número da cor. Confira os três dados no seletor da loja e de novo no carrinho.",
    "Observe o acabamento",
    "Compare fotos da mesma cor em luz natural e em tons de pele próximos ao seu. Brilho e cobertura mudam a impressão da cor nos lábios.",
  ],
  [
    "testar-perfume",
    "Como experimentar um perfume na loja",
    [10, 0, 9],
    "Perfumes",
    0,
    "A primeira borrifada revela apenas uma parte do perfume. Reserve um tempo para perceber como o cheiro muda.",
    "Identifique as fitas",
    "Use uma fita de papel por fragrância e escreva o nome em cada uma. Espere alguns minutos antes de voltar às favoritas.",
    "Compare ao longo do dia",
    "Escolha até duas finalistas. Volte a sentir o perfume depois de uma hora e anote as diferenças. Confira a concentração e o volume do frasco que você testou.",
  ],
];
const tips = `<div class="stories">${tutorials.map(([k, t, , cat, i]) => `<a href="/guias/${k}/"><img loading="lazy" src="/img/cat${i}.webp" alt=""><small>${cat}</small><h3>${t}</h3></a>`).join("")}</div>`;
for (const [k, t, ids, cat, , intro, a, b, c, d] of tutorials)
  page(
    "/guias/" + k + "/",
    t,
    `<article class="read"><small>Tutorial · ${cat}</small><h1>${t}</h1><p>${intro}</p><h2>${a}</h2><p>${b}</p><h2>${c}</h2><p>${d}</p><p class="note">Texto elaborado com auxílio de IA, sem teste de uso.</p></article><h2>Produtos relacionados</h2>${demo}${grid(ids.map(get))}`,
  );
page(
  "/",
  "Compare preços de perfumes e produtos de beleza",
  `<section class="hero" aria-label="Destaques"><div id="slide">${hero(0)}</div><div class="dots">${slides.map((_, i) => `<button data-slide="${i}" aria-label="Destaque ${i + 1}" aria-pressed="${!i}"></button>`).join("")}</div><div class="controls"><button id="rotation" hidden aria-label="Pausar destaques">${icon("pause")}</button>${[-1, 1].map((i) => `<button aria-label="${i < 0 ? "Anterior" : "Próximo"}" data-step="${i}">${icon("chevron-" + (i < 0 ? "left" : "right"))}</button>`).join("")}</div></section>
${categories}
<section><div class="heading row"><h2>${icon("trending-down")}Preços que caíram</h2><a class="link" id="allOffers" href="/ofertas/">Ver ofertas</a></div>
<div class="tabs row">${tabs.map((t, i) => `<button class="pill ${i ? "" : "on"}" aria-pressed="${!i}" data-tab="${t}">${t}</button>`).join("")}</div>${demo}<div class="grid" id="hot" aria-live="polite">${drops("Todos").map(card).join("")}</div></section>
${finder}
<section class="families"><h2>Descubra seu próximo perfume</h2><div>${familyLinks.map(([path, t], i) => `<a href="/${path}/"><span>${icon(familyIcons[i])}</span>${t}</a>`).join("")}</div></section>
<section><div class="heading row"><h2>Marcas em destaque</h2><a class="link" href="/marcas/">Ver todas</a></div><div class="logos">${logos}</div></section>
<section id="comparativos"><div class="heading row"><h2>Compare antes de comprar</h2><a class="link" href="/comparativos/">Ver todos</a></div>${versus([pairs[0], pairs[1], pairs[4], pairs[2]])}</section>
${budgetSection}
<section><div class="heading row"><h2>Guias de compra</h2><a class="link" href="/guias/">Todos os guias</a></div>${stories}</section>
<section><div class="heading row"><h2>Novidades no catálogo</h2><a class="link" href="/catalogo/">Ver tudo</a></div>${demo}${grid([44, 38, 32, 27, 18].map(get))}</section>
<section><h2>Dicas e tutoriais</h2>${tips}</section>
<section id="recent" hidden><div class="heading row"><h2>Vistos recentemente</h2><button class="link" id="clear">Limpar histórico</button></div>${demo}<div class="grid"></div></section>`,
);
function list(path, title, a) {
  page(
    path,
    title,
    `<h1>${title}</h1>${demo}<div class="row filters" data-ids="${a.map((x) => x.id)}">${path.startsWith("/ate-") || path === "/catalogo/" || path === "/ofertas/" ? `<select id="dept" aria-label="Categoria">${options}</select>` : ""}<select aria-label="Marca" id="marca"><option value="">Todas as marcas</option>${[
      ...new Set(a.map((x) => x.b)),
    ]
      .sort()
      .map((b) => "<option>" + b + "</option>")
      .join(
        "",
      )}</select><select id="sort" aria-label="Ordenar"><option>Relevância</option><option>Menor preço</option><option>Maior preço</option><option>Maior desconto</option></select><span id="count"></span></div><div class="grid" id="list">${a.map(card).join("")}</div>`,
  );
}
list("/catalogo/", "Todos os produtos", all);
list(
  "/ofertas/",
  "Ofertas a partir de 15% de desconto",
  drops("Todos", Infinity),
);
list("/favoritos/", "Favoritos", []);
list("/busca/", "Resultados da busca", all);
for (let b of brands)
  list(
    brand(b),
    b,
    all.filter((x) => x.b === b),
  );
page("/marcas/", "Marcas", "<h1>Marcas de A a Z</h1>" + brandlist);
page(
  "/guias/",
  "Guias de compra",
  "<h1>Guias de compra</h1>" +
    highlights +
    stories +
    "<h2>Dicas e tutoriais</h2>" +
    tips,
);
for (let [k, t, ids, intro, a, b, c, d] of guides)
  page(
    "/guias/" + k + "/",
    t,
    `<article class="read"><small>Guia de compra · Zexy</small><h1>${t}</h1><p>${intro}</p><h2>${a}</h2><p>${b}</p><h2>${c}</h2><p>${d}</p><p class="note">Guia editorial elaborado com auxílio de IA, sem teste de uso.</p></article><h2>Produtos do guia</h2>${demo}${grid(ids.map(get))}`,
  );
for (let x of all)
  page(
    x.url,
    x.n + " • " + x.b,
    `<div class="detail" data-id="${x.id}"><div><div class="big"><button class="magnifier" aria-label="Ampliar foto de ${x.n}" aria-pressed="false">${img(x)}<span class="lens" aria-hidden="true" hidden></span></button><button class="heart" data-fav="${x.id}" aria-label="Favoritar">${icon("heart")}</button></div><button class="pill" data-add="${x.id}">${icon("scale")} Comparar</button></div><div><a class="link" href="${brand(x.b)}">${x.b}</a><h1>${x.n}</h1><p>${x.type}</p><p>${x.desc}</p><div id="prices">${offers(x)}</div></div></div><section><h2>Explore também</h2>${grid(all.filter((y) => x.cat === y.cat && y !== x).slice(0, 5))}</section><section><h2>${x.cat === "Perfumes" || x.cat === "Skincare" ? "Guias de compra" : "Dicas e tutoriais"}</h2>${x.cat === "Perfumes" || x.cat === "Skincare" ? stories : tips}</section>`,
  );
page(
  "/comparar/",
  "Comparar produtos",
  "<h1>Comparar produtos</h1>" + demo + '<div id="comparison"></div>',
);
page(
  "/sobre/",
  "Sobre a Zexy",
  '<div class="read"><h1>Sobre a Zexy</h1><p>Um espaço para descobrir perfumes, explorar produtos de beleza e comparar preços.</p><h2 id="metodo">Como escolhemos</h2><p>Organizamos as opções por marca, produto e tamanho. O destaque vai para o menor valor do mesmo tamanho, sem frete. A seção Preços que caíram mostra reduções a partir de 15% em relação à medição anterior do histórico simulado. A seleção da página inicial é editorial.</p><p>Esta prévia usa valores fictícios. As fotos de catálogo vêm de BeautyAdvisor e Kosmética. As campanhas são ilustrações geradas por IA. Os guias não substituem orientação dermatológica.</p><h2 id="lojas">Lojas</h2><p>As fichas abrem buscas na Amazon, no Mercado Livre e na Shopee. Os valores desta demonstração não foram coletados nas lojas.</p><h2 id="editorial">Política editorial</h2><p>Os textos foram elaborados com auxílio de IA, sem testes de uso. As recomendações de perfumes consideram perfis olfativos em comum e o limite escolhido. Ordenamos primeiro pela quantidade de perfis compartilhados e depois pelo menor preço.</p><h2 id="privacidade">Privacidade</h2><p>Favoritos, comparações e os últimos cinco produtos vistos ficam neste navegador. Você pode limpar os produtos vistos na página inicial.</p><h2 id="afiliados">Aviso de afiliados</h2><p>Os links abrem buscas nas lojas e ainda não geram comissão. Verifique os dados do anúncio antes de comprar.</p></div>',
);
