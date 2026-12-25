import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { consolePages, kebab } from '../src/lib/consoles.js';
import { guides } from '../src/lib/guias/index.ts';

const covers = new Set(readFileSync('src/data/capas-nintendo.txt', 'utf8').split('\n').map(line => line.split('\t')[0]));
const xbox = JSON.parse(readFileSync('src/data/fichas-xbox.json', 'utf8'));
const hasCover = { nintendo: slug => covers.has(slug), xbox: slug => Boolean(xbox[slug]?.cover) };

for (const guide of guides) {
  test(`a página do ${guide.name} tem tudo de que precisa para ir ao ar`, () => {
    assert.ok(consolePages.includes(guide.slug), 'o endereço é a chave das ofertas');
    assert.ok(existsSync(`src/pages/consoles/${guide.slug}.astro`));
    assert.ok(existsSync(`public/midia/console-${guide.slug}.jpg`), 'imagem de compartilhamento');
    assert.ok(guide.seo.title.length <= 60, `título com ${guide.seo.title.length} letras`);
    assert.ok(guide.seo.description.length >= 110 && guide.seo.description.length <= 160, `descrição com ${guide.seo.description.length} letras`);
    assert.ok(guide.pros.length >= 4 && guide.cons.length >= 4, 'os dois lados aparecem com o mesmo cuidado');
    assert.match(guide.checkedOn, /^\d{4}-\d{2}-\d{2}$/);
    for (const [name, url] of guide.sources) assert.ok(name && url.startsWith('https://'), url);
  });

  test(`na página do ${guide.name}, quase todo jogo citado tem capa`, () => {
    const cited = [...guide.games.flatMap(({ list }) => list.map(({ slug }) => slug)), ...guide.versions.list.map(({ cover }) => cover).filter(Boolean)];
    if (!guide.store) return assert.deepEqual(cited, [], 'sem loja digital no site, não há capa para mostrar');
    // A loja tira um jogo do ar sem avisar, e a página segue sem ele. Um terço de uma vez é endereço errado.
    const missing = cited.filter(slug => !hasCover[guide.store.key](slug));
    if (missing.length) console.warn(`${guide.name}: sem capa ${missing.join(', ')}`);
    assert.ok(missing.length <= cited.length / 3, missing.join(', '));
  });

  test(`a página do ${guide.name} tem jogos para mostrar, sem repetir nenhum`, () => {
    const keys = [...guide.games.flatMap(({ list }) => list.map(({ slug }) => slug)), ...(guide.boxes ?? []).flatMap(({ list }) => list.map(({ key }) => key))];
    assert.ok(keys.length >= 10, `${keys.length} jogos`);
    assert.equal(new Set(keys).size, keys.length);
    for (const key of keys) assert.match(key, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  test(`todo desenho de modelo da página do ${guide.name} é usado`, () => {
    const models = [...Object.keys(guide.suggested), ...guide.versions.list.map(({ name }) => name)].map(kebab);
    for (const [, slot] of readFileSync(`src/pages/consoles/${guide.slug}.astro`, 'utf8').matchAll(/slot="produto-([^"]+)"/g)) assert.ok(models.includes(slot), slot);
    const { oursModel } = guide.compare;
    if (oursModel) assert.ok(guide.suggested[oursModel], 'sem oferta, a comparação mostra o preço sugerido do modelo');
    if (Object.keys(guide.suggested).length > 1) assert.ok(oursModel, 'com mais de um modelo, a comparação diz de qual deles é o preço');
  });

  test(`na comparação do ${guide.name}, as barras cabem no quadro`, () => {
    for (const { label, ours, other } of guide.compare.rows) {
      for (const [, size] of [ours, other]) assert.ok(size > 0 && size <= 1, label);
    }
  });

  test(`o preço nunca quebra no meio da linha na página do ${guide.name}`, () => {
    assert.doesNotMatch(JSON.stringify(guide), /R\$ \d/);
  });
}
