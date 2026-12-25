import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { consolePages, kebab } from '../src/lib/consoles.js';
import { gearPages } from '../src/lib/acessorios/index.ts';
import { devices } from '../src/lib/controles/index.ts';
import { costToday } from '../src/lib/guias/custos.js';
import { guides } from '../src/lib/guias/index.ts';

const covers = new Set(readFileSync('src/data/capas-nintendo.txt', 'utf8').split('\n').map(line => line.split('\t')[0]));
const xbox = JSON.parse(readFileSync('src/data/fichas-xbox.json', 'utf8'));
const hasCover = { nintendo: slug => covers.has(slug), xbox: slug => Boolean(xbox[slug]?.cover) };

const now = Date.parse('2026-12-25T12:00:00Z');
const offer = { titulo: 'Controle', loja: 'Kabum', preco_centavos: 39900, de_fora: false, afiliado: 'https://s.shopee.com.br/abc',
  visto_em: '2026-12-25T11:00:00+00:00', vence_em: '2026-12-26T23:00:00+00:00' };
const cost = { name: 'Mais um controle', note: '', price: 464.07, offers: ['a', 'b'], page: '/controles/ps5/' };

test('a conta do console usa a oferta mais barata do dia, com link para ela', () => {
  const today = { pads: { controles: { a: [offer] } }, gear: { acessorios: { b: [{ ...offer, loja: 'Pichau', preco_centavos: 35000 }] } } };
  const result = costToday(cost, today, now);
  assert.deepEqual([result.price, result.href, result.source], [350, '/controles/ps5/#b', 'Na Pichau, pela Shopee']);
  assert.deepEqual([result.reserve, result.until], [464.07, Date.parse(offer.vence_em)], 'quando ela vencer, volta o preço escrito');
});

test('no acessório vendido por tipo, a conta usa o mais em conta, e não o mais vendido', () => {
  const list = [{ ...offer, preco_centavos: 5989, vendas: 20 }, { ...offer, loja: 'Outra', preco_centavos: 4490, vendas: 3 }];
  const result = costToday(cost, { pads: {}, gear: { acessorios: { b: list } } }, now);
  assert.deepEqual([result.price, result.source], [44.9, 'Na Outra, pela Shopee']);
});

test('sem oferta de loja no Brasil, a conta usa o preço escrito no guia', () => {
  for (const list of [[], [{ ...offer, de_fora: true }], [{ ...offer, vence_em: '2026-12-25T11:59:00Z' }]]) {
    const result = costToday(cost, { pads: { controles: { a: list } }, gear: {} }, now);
    assert.deepEqual([result.price, result.until, result.href], [464.07, null, '/controles/ps5/']);
  }
});

test('na conta, o jogo com ficha segue a promoção e depois volta ao preço cheio', () => {
  const game = { name: 'Um lançamento', note: '', price: 299, game: 'jogo-xbox' };
  const sale = { price: 209.3, regularPrice: 319, endsAt: '2026-12-31T00:00:00Z', discount: 34 };
  const result = costToday(game, { pads: {}, gear: {}, game: { full: 319, sale } }, now);
  assert.deepEqual([result.price, result.reserve, result.until, result.href], [209.3, 319, Date.parse(sale.endsAt), '/jogos/jogo-xbox/']);
  assert.equal(costToday(game, { pads: {}, gear: {}, game: { full: 319 } }, now).price, 319);
  assert.deepEqual([costToday(game, { pads: {}, gear: {} }, now).price, costToday(game, { pads: {}, gear: {} }, now).href], [299, null], 'sem ficha, não há link');
});

/** As chaves que cada página de controles e de acessórios mostra. */
const shownAt = new Map([
  ...devices.map(({ slug, originals, brands, others }) => [`/controles/${slug}/`, [...originals.pads.map(([key]) => key), ...brands.flatMap(({ levels }) => levels.flatMap(({ pads }) => pads)), ...others.pads.map(([key]) => key)]]),
  ...gearPages.map(({ slug, groups }) => [`/acessorios/${slug}/`, groups.flatMap(({ picks }) => picks.flatMap(([keys]) => keys))]),
]);

for (const guide of guides) {
  test(`os gastos do ${guide.name} levam a uma página que mostra o produto`, () => {
    for (const { name, price, offers = [], page } of guide.costs) {
      assert.ok(price > 0, name);
      for (const key of offers) assert.ok(shownAt.get(page)?.includes(key), `${name}: ${key} não está em ${page}`);
    }
  });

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
