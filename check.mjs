import assert from "node:assert/strict";
import fs from "node:fs";
import {
  products,
  budgets,
  budgetSelection,
  categoryProducts,
  shortcuts,
  families,
  slug,
  drops,
  get,
  offers,
  previous,
  similar,
  shops,
  brands,
} from "./src/lib/ui.mjs";
for (const key of ["url", "id"])
  assert.equal(new Set(products.map((x) => x[key])).size, products.length);
const home = fs.readFileSync("dist/index.html", "utf8");
assert.deepEqual(
  Array.from(home.matchAll(/data-tab="([^"]+)"/g), (m) => m[1]),
  ["Todos", ...shortcuts.map(([, cat]) => cat)],
);
for (const [path, category] of [["", "Todos"], ...shortcuts]) {
  for (const limit of budgets) {
    const { preview, count, href, minimum } = budgetSelection(limit, path);
    const expected = categoryProducts(category).filter((x) => x.p <= limit);
    assert.equal(count, expected.length);
    assert.equal(new Set(preview).size, Math.min(3, count));
    assert(preview.every((x) => expected.includes(x)));
    assert.equal(count === 0, limit < minimum);
    const url = new URL(href, "https://example.org");
    assert.equal(url.searchParams.get("categoria") || "", path);
    const page = fs.readFileSync("dist" + url.pathname + "index.html", "utf8");
    const listed = page
      .match(/data-ids="([0-9,]+)"/)[1]
      .split(",")
      .map(get);
    assert.deepEqual(
      listed.filter((x) => categoryProducts(category).includes(x)),
      expected.sort((a, b) => a.p - b.p),
    );
  }
}
for (const family of families) {
  const url = "/perfumes/" + slug(family) + "/";
  const ids = products.filter((x) => x.tags.includes(family)).map((x) => x.id);
  assert(ids.length, family);
  assert(home.includes('href="' + url + '"'));
  assert(
    fs
      .readFileSync("dist" + url + "index.html", "utf8")
      .includes('data-ids="' + ids.join(",") + '"'),
    family,
  );
}
assert(!home.includes("<datalist"));
assert(home.includes('<dialog id="scent-dialog"'));
for (const [path, cat] of shortcuts) {
  const page = fs.readFileSync("dist/" + path + "/index.html", "utf8");
  const members = page
    .match(/data-ids="([0-9,]+)"/)[1]
    .split(",")
    .map(get);
  const expected = members.filter((x) => x.d >= 15).sort((a, b) => b.d - a.d);
  assert.deepEqual(drops(cat), expected.slice(0, 5), cat);
  assert.deepEqual(drops(cat, Infinity), expected, cat);
  console.log(cat, expected.length);
}
for (const x of products) {
  assert.equal(Math.round(100 * (1 - x.p / previous(x))), x.d);
  for (const i of x.v2 ? [0, 1] : [0]) {
    const html = offers(x, i);
    assert(!/NaN|undefined|Infinity/.test(html));
    assert.equal(html.split("Buscar na loja").length - 1, shops.length);
    assert(html.includes(encodeURIComponent(i ? x.v2 : x.v)));
  }
  if (!x.tags.length) continue;
  assert(similar(x, Infinity).length);
  for (const budget of [50, 100, 150, 200, 300, 500]) {
    for (const { x: y, shared } of similar(x, budget)) {
      assert(
        y !== x &&
          y.p <= budget &&
          shared.length > 0 &&
          shared.every((t) => y.tags.includes(t) && x.tags.includes(t)),
      );
    }
  }
}
assert.equal(similar(get(10), 50).length, 0);
assert(similar(get(10), 150).length >= 3);
let count = 0;
for (const file of fs
  .readdirSync("dist", { recursive: true })
  .filter((f) => f.endsWith(".html"))) {
  const html = fs.readFileSync("dist/" + file, "utf8");
  assert(!/NaN|undefined/.test(html), file);
  if (!file.startsWith("favoritos/"))
    assert(!html.includes('data-ids=""'), file);
  for (const [, local] of html.matchAll(/(?:href|src|action)="(\/[^"]*)"/g)) {
    const url = new URL(local, "https://example.org");
    const path =
      "dist" + url.pathname + (url.pathname.endsWith("/") ? "index.html" : "");
    assert(fs.existsSync(path), file + " -> " + path);
    if (url.hash)
      assert(
        fs
          .readFileSync(path, "utf8")
          .includes('id="' + url.hash.slice(1) + '"'),
        local,
      );
    count++;
  }
}
console.log(
  products.length,
  "produtos,",
  brands.length,
  "marcas,",
  count,
  "referências internas verificadas.",
);

const readPage = (path) =>
  fs.readFileSync("dist" + path + "index.html", "utf8");
const guideIndex = readPage("/guias/");
for (const filename of fs.readdirSync("src/content/guias")) {
  if (!filename.endsWith(".md")) continue;
  const path = "/guias/" + filename.slice(0, -3) + "/";
  assert(guideIndex.includes('href="' + path + '"'), path);
  assert(readPage(path).includes('id="produtos"'), path);
}
for (const x of products) {
  const detail = readPage(x.url);
  for (const target of ["lojas", "historico", "prices"]) {
    assert(detail.includes('id="' + target + '"'), x.url + target);
  }
  assert(detail.includes('class="magnifier"'), x.url);
  assert(
    detail.includes('href="/guias/') && detail.includes('class="stories"'),
    x.url,
  );
}
assert.equal(
  (readPage("/marcas/").match(/data-initial=/g) || []).length,
  brands.length,
);
