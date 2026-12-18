import { families, slug, departments, categoryProducts, shortcuts } from "./ui.mjs";

export const familyLinks = families.map((name) => ["perfumes/" + slug(name), name]);
export const lists = [];
export const menu = departments.map(([path, title], i) => {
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
