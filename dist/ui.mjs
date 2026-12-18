import { departments, profiles, families, extra } from "./catalog.mjs?v=4.8";
export { departments, families };
export const products = [
  [
    0,
    "Lancôme",
    "La Vie Est Belle",
    "50 ml",
    439,
    18,
    "Florais doces",
    "75 ml",
    "Íris, pralinê e baunilha combinam um fundo doce com um toque atalcado. Compare com Scandal se a dúvida for entre pralinê e mel.",
  ],
  [
    10,
    "Carolina Herrera",
    "Good Girl",
    "80 ml",
    519,
    22,
    "Florais intensos",
    "50 ml",
    "A tuberosa encontra o cacau e a fava-tonca. Uma opção para quem gosta de contraste entre flores brancas e um fundo quente.",
  ],
  [
    7,
    "Neutrogena",
    "Hydro Boost Water Gel",
    "50 g",
    68,
    15,
    "Hidratantes",
    "",
    "Gel facial em pote. Para comparar ofertas, diferencie o Water Gel das outras versões da linha Hydro Boost.",
  ],
  [
    9,
    "Yves Saint Laurent",
    "Libre",
    "90 ml",
    648,
    12,
    "Florais aromáticos",
    "50 ml",
    "A lavanda dá um toque aromático à flor de laranjeira. A baunilha aparece no fundo. Esta ficha é da versão Eau de Parfum original.",
  ],
  [
    11,
    "Lattafa",
    "Yara",
    "100 ml",
    198,
    24,
    "Perfumes árabes",
    "",
    "Frutado cremoso com baunilha e almíscar. O frasco rosa identifica a versão original, diferente de Yara Tous e Yara Moi.",
  ],
  [
    8,
    "CeraVe",
    "Creme Hidratante",
    "454 g",
    109,
    17,
    "Hidratantes",
    "",
    "Creme em pote para quem prefere textura encorpada. Compare o preço por grama com outros potes da mesma linha.",
  ],
  [
    2,
    "Jean Paul Gaultier",
    "Scandal",
    "80 ml",
    489,
    20,
    "Florais doces",
    "50 ml",
    "O mel é o destaque deste floral com gardênia e patchouli. Para uma doçura mais próxima de sobremesa, compare com La Vie Est Belle.",
  ],
  [
    1,
    "Rabanne",
    "Olympéa Parfum",
    "50 ml",
    425,
    14,
    "Florais intensos",
    "80 ml",
    "O frasco escuro identifica a edição Parfum. Confira o nome completo na embalagem para evitar confusão com o Eau de Parfum.",
  ],
  [
    4,
    "Neutrogena",
    "Sun Fresh Derm Care FPS 70",
    "40 g",
    59,
    19,
    "Protetores",
    "",
    "Protetor facial. Confira no anúncio se a opção tem cor e se o fator de proteção corresponde à versão desejada.",
  ],
  [
    5,
    "Bioderma",
    "Sensibio H2O",
    "250 ml",
    84,
    10,
    "Limpeza",
    "500 ml",
    "Água micelar da linha Sensibio. Confira a capacidade antes de comparar frascos individuais com kits.",
  ],
  [
    3,
    "Al Wataniah",
    "Sabah Al Ward",
    "100 ml",
    169,
    21,
    "Perfumes árabes",
    "",
    "Uma combinação de notas florais e fundo adocicado. Vale experimentar na pele antes de escolher o frasco grande.",
  ],
  [
    6,
    "Cetaphil",
    "Advanced Moist",
    "473 ml",
    124,
    11,
    "Hidratantes",
    "",
    "Loção corporal com válvula dosadora. A unidade de comparação aqui é mililitro, diferente dos cremes em pote vendidos por grama.",
  ],
  ...extra,
].map(([id, b, n, v, p, d, t, v2, desc]) => {
  const category = profiles[id]
    ? 0
    : id >= 12 && id <= 19
      ? 1
      : id === 20 || (id >= 24 && id <= 28)
        ? 2
        : id === 6 || id === 8 || id >= 29
          ? 4
          : 3;
  const [tags, accord] = profiles[id] || [[], ""];
  return {
    id,
    b,
    n,
    v,
    p,
    d,
    t,
    v2,
    desc,
    cat: departments[category][1],
    tags,
    accord,
    type: category
      ? t
      : [36, 37, 41].includes(id)
        ? "Eau de Toilette"
        : [33, 34, 35, 40, 42, 43].includes(id)
          ? "Desodorante colônia"
          : id === 1
            ? "Parfum"
            : "Eau de Parfum",
    url: "/produto/" + slug(n) + "/",
  };
});
export function slug(x) {
  return x
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}
export const money = (x) =>
    x.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
  icon = (n) =>
    `<svg aria-hidden="true"><use href="/icons.svg?v=4.8#${n}"/></svg>`,
  img = (x) => `<img loading="lazy" src="/img/${x.id}.webp" alt="${x.n}">`,
  get = (id) => products.find((x) => x.id == id);
export const previous = (x) => Math.round((100 * x.p) / (1 - x.d / 100)) / 100;
export function similar(ref, max) {
  return products
    .filter((x) => x !== ref && x.p <= max)
    .map((x) => ({ x, shared: ref.tags.filter((t) => x.tags.includes(t)) }))
    .filter((m) => m.shared.length)
    .sort((a, b) => b.shared.length - a.shared.length || a.x.p - b.x.p);
}
export const shortcuts = [
  ...departments,
  ["protecao-solar", "Proteção solar"],
  ["perfumes/arabes", "Perfumes árabes"],
  ["presentes", "Presentes"],
];
export function categoryProducts(name) {
  if (name === "Todos") return products;
  if (name === "Proteção solar")
    return products.filter((x) => x.t === "Protetores");
  if (name === "Perfumes árabes") return products.filter((x) => x.t === name);
  if (name === "Presentes")
    return [34, 7, 14, 44, 26, 36, 43, 19, 24, 9].map(get);
  return products.filter((x) => x.cat === name);
}
export const budgets = [50, 100, 150, 200, 300];
export function budgetSelection(limit, key = "") {
  const group = shortcuts.find(([path]) => path === key);
  const candidates = group ? categoryProducts(group[1]) : products;
  const eligible = candidates.filter((x) => x.p <= limit);
  const href =
    "/ate-" +
    limit +
    "/" +
    (group ? "?categoria=" + encodeURIComponent(key) : "");
  // Choose distinct departments when possible and show products near the selected limit.
  const sorted = eligible.slice().sort((a, b) => b.p - a.p);
  const preview = [];
  for (const x of sorted) {
    if (!preview.some((y) => y.cat === x.cat)) preview.push(x);
    if (preview.length === 3) break;
  }
  for (const x of sorted) {
    if (preview.length === 3) break;
    if (!preview.includes(x)) preview.push(x);
  }
  return {
    preview,
    href,
    count: eligible.length,
    minimum: Math.min(...candidates.map((x) => x.p)),
  };
}
export function budgetPreview({ preview, minimum }) {
  if (!preview.length)
    return `<div class="budget-empty">${icon("search")}<b>Nenhum produto nessa faixa</b><span>Nesta categoria, os preços começam em ${money(minimum)}.</span></div>`;
  return preview
    .map(
      (x) =>
        `<a class="budget-item" href="${x.url}" aria-label="${x.b} ${x.n}, ${x.v}, ${money(x.p)}"><div>${img(x)}${icon("arrow-up-right")}</div><span>${x.n}</span><b>${money(x.p)}</b></a>`,
    )
    .join("");
}
export const drops = (cat, limit = 5) =>
  categoryProducts(cat)
    .filter((x) => x.d >= 15)
    .sort((a, b) => b.d - a.d)
    .slice(0, limit);
export const card = (x) =>
  `<article class="product"><button class="heart" data-fav="${x.id}" aria-label="Favoritar ${x.n}">${icon("heart")}</button><a href="${x.url}"><div class="photo"><span>−${x.d}%</span>${img(x)}</div><small>${x.b}</small><h3>${x.n}</h3><p>${x.type} · ${x.v}</p><del class="note">${money(previous(x))}</del><strong>${money(x.p)}</strong><div class="link">Ver preços em ${shops.length} lojas ${icon("chevron-right")}</div></a><button data-add="${x.id}">${icon("scale")} Comparar</button></article>`;
export const brands = [...new Set(products.map((x) => x.b))].sort(),
  brand = (b) => "/marcas/" + slug(b) + "/";
export const slides = [
  [
    "Guia de perfumes",
    "Perfumes que deixam marca",
    "Descubra fragrâncias inesquecíveis e compare preços nas melhores lojas.",
    "Explorar perfumes",
    "/perfumes/",
  ],
  [
    "Cuidados com a pele",
    "Hidratação do seu jeito",
    "Do gel leve ao creme encorpado, compare texturas e tamanhos.",
    "Explorar cuidados",
    "/pele/",
  ],
  [
    "Seleção Zexy",
    "O encanto dos perfumes árabes",
    "Compare um frutado cremoso com um floral quente e escolha a sua favorita.",
    "Ler o guia",
    "/guias/arabes/",
  ],
];
export const hero = (i) =>
  `<img class="banner" src="/img/h${i}.webp" alt="" fetchpriority="high"><div class="copy"><small>${icon("book-open")} ${slides[i][0]}</small><h1>${slides[i][1]}</h1><p>${slides[i][2]}</p><a class="btn" href="${slides[i][4]}">${slides[i][3]}</a></div>`;
export const guides = [
  [
    "florais",
    "Florais doces ou aromáticos?",
    [9, 0, 2],
    "Comece pelo cheiro que você gostaria de sentir no fim do dia. Um floral pode lembrar tanto a frescura da lavanda quanto uma sobremesa.",
    "Para um contraste mais fresco",
    "Libre equilibra a lavanda com flores brancas. Experimente primeiro em papel e depois na pele. Dê tempo para a saída evaporar antes de decidir.",
    "Quando a ideia é doçura",
    "La Vie Est Belle combina íris e pralinê. Scandal puxa a doçura para o mel. Experimente um em cada pulso e observe qual fundo você prefere depois de uma hora.",
  ],
  [
    "texturas",
    "Gel, loção ou creme? Como comparar texturas",
    [7, 6, 8],
    "Escolha primeiro a área de uso. Um pote facial pequeno e uma loção corporal grande atendem a rotinas diferentes.",
    "Pense no acabamento",
    "Se prefere uma sensação leve no rosto, veja o gel. Para espalhar pelo corpo, a loção com dosador é prática. Quem gosta de textura mais densa pode preferir o creme.",
    "Compare na mesma unidade",
    "Divida o preço pelo conteúdo e multiplique por 100. Compare gramas com gramas e mililitros com mililitros. Confira a indicação no rótulo e procure um dermatologista se houver sensibilidade.",
  ],
  [
    "arabes",
    "Yara ou Sabah Al Ward?",
    [11, 3],
    "Os dois vêm em frascos de 100 ml. A diferença que importa antes do preço é o tipo de doçura que combina com você.",
    "Frutas e cremosidade",
    "Comece por Yara se gosta de perfumes que lembram frutas com creme e baunilha. Procure a edição rosa original ao comparar anúncios.",
    "Flores e especiarias",
    "Sabah Al Ward é uma alternativa para quem quer um floral quente. Se ainda estiver na dúvida, experimente uma amostra antes de investir no frasco inteiro.",
  ],
];
export const demo =
  '<p class="note">Preços, descontos e históricos simulados. Confira os valores na loja.</p>';
export function offers(x, i = 0) {
  let v = i ? x.v2 : x.v,
    p = i ? Math.round(x.p * (parseFloat(v) / parseFloat(x.v)) ** 0.72) : x.p,
    q = encodeURIComponent([x.b, x.n, x.type, v].join(" ")),
    a = [1.12, 1.09, 1.15, 1.08, 1.1, 1.03]
      .map((k) => Math.round(p * k))
      .concat(previous({ ...x, p }), p),
    min = Math.min(...a),
    max = Math.max(...a);
  return `<div class="row">${[x.v, x.v2]
    .filter(Boolean)
    .map(
      (s, j) =>
        `<button class="pill ${j == i ? "on" : ""}" data-vol="${j}">${s}</button>`,
    )
    .join("")}</div><h2>Onde comprar</h2>${demo}${shops
    .map(
      ([s, l], j) =>
        `<div class="store"><div>${j ? "" : "<small>Menor preço</small>"}${s}</div><b>${money(p + Math.round(p * j * 0.08))}</b><a rel="noopener nofollow" target="_blank" href="${l + q}">Buscar na loja ${icon("external-link")}</a></div>`,
    )
    .join(
      "",
    )}<p class="note">Links de busca, sem comissão nesta prévia. Confira vendedor, versão e frete.</p><h2>Histórico de preços</h2><p>Últimos 30 dias · ${v} · ${money(min)} a ${money(max)}</p><svg class="chart" viewBox="0 0 370 100" role="img" aria-label="Valores simulados em reais: ${a.join(", ")}"><polyline fill="none" stroke="#7732da" stroke-width="2" points="${a.map((n, j) => [10 + 50 * j, 80 - (60 * (n - min)) / (max - min)].join(",")).join(" ")}"/>${a.map((n, j) => `<circle cx="${10 + 50 * j}" cy="${80 - (60 * (n - min)) / (max - min)}" r="4" fill="#7732da"><title>${money(n)}</title></circle>`).join("")}</svg><div class="row apart note"><span>Há 30 dias</span>Hoje</div>`;
}

export const shops = [
  ["Amazon", "https://www.amazon.com.br/s?k="],
  ["Mercado Livre", "https://lista.mercadolivre.com.br/"],
  ["Shopee", "https://shopee.com.br/search?keyword="],
];
