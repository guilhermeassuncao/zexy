import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gearOffer } from '../src/lib/controle.js';
import { gearCheckedOn, gearPages, products } from '../src/lib/acessorios/index.ts';

const now = Date.parse('2026-12-25T12:00:00Z');
const offer = { titulo: 'Base', loja: 'Loja A', preco_centavos: 10999, de_fora: false, foto: 'https://cf.shopee.com.br/file/abc-123_x',
  afiliado: 'https://s.shopee.com.br/abc', visto_em: '2026-12-25T11:00:00+00:00', vence_em: '2026-12-26T23:00:00+00:00' };
const read = (...list) => gearOffer({ acessorios: { a: list } }, 'a', now);
const texts = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];
const keysOf = page => page.groups.flatMap(({ picks }) => picks.flatMap(([keys]) => keys));
const page = slug => gearPages.find(item => item.slug === slug);

test('num tipo de produto, o mais vendido vem na frente e o mais em conta fica ao lado', () => {
  const cheap = { ...offer, loja: 'Loja B', preco_centavos: 9892, vendas: 40 };
  const result = read({ ...offer, vendas: 602, varios_precos: true }, cheap);
  assert.deepEqual([result.seller, result.sold, result.from, result.other.price], ['Loja A', 602, true, 98.92]);
  assert.equal(read({ ...cheap, vendas: 900 }, { ...offer, vendas: 602 }).other, null, 'o mais vendido já é o mais em conta');
});

test('num modelo, vale a loja mais barata', () => {
  const result = read(offer, { ...offer, loja: 'Loja B', preco_centavos: 9892 });
  assert.deepEqual([result.seller, result.sold, result.other], ['Loja B', null, null]);
});

test('todo produto tem os dados que o cartão mostra', () => {
  assert.match(gearCheckedOn, /^\d{4}-\d{2}-\d{2}$/);
  const cited = new Set(gearPages.flatMap(keysOf));
  for (const [key, product] of Object.entries(products)) {
    assert.ok(product.name && product.facts.length >= 1 && product.facts.length <= 3, key);
    if (product.source) assert.ok(product.source[1].startsWith('https://'), key);
    assert.ok(cited.has(key), `${key} não está em nenhuma página`);
  }
});

// O engano que estas páginas existem para evitar: a peça certa no console errado.
test('nenhuma página mostra o que não serve no console dela', () => {
  const never = {
    ps5: /^(sata|ps4|xbox|bateria|volante-(g920|g923-xbox|hori-dlx)|switch|joy-con|microsd)/, 'ssd-ps5': /^(?!ssd|dissipador)/,
    ps4: /^(ssd|dissipador|ps5|base-(sony|dualsense)|portal|pulse|xbox|bateria|volante-(g920|g923-xbox|hori-dlx)|switch|joy-con|microsd)/,
    xbox: /^(ssd|dissipador|sata|ps[45]|portal|pulse|volante-(g29|g923-ps|hori-apex)|switch|joy-con|microsd)/,
    'switch-2': /^(ssd|sata|hd|dissipador|ps[45]|portal|pulse|xbox|bateria|volante-g|microsd-(?!express)|joy-con|switch-(?!2))/,
    switch: /^(ssd|sata|hd|dissipador|ps[45]|portal|pulse|xbox|bateria|volante-g|switch-2)/,
  };
  for (const [slug, wrong] of Object.entries(never)) for (const key of keysOf(page(slug))) assert.doesNotMatch(key, wrong, `${key} em ${slug}`);
});

for (const gear of gearPages) test(`a página de acessórios de ${gear.short} tem tudo de que precisa para ir ao ar`, () => {
  assert.ok(gear.seo.title.length <= 60, `título com ${gear.seo.title.length} letras`);
  assert.ok(gear.seo.description.length >= 110 && gear.seo.description.length <= 160, `descrição com ${gear.seo.description.length} letras`);
  assert.equal(gear.facts.length, 5, 'a faixa de resumo tem cinco lugares');
  assert.equal(gear.care.length % 3, 0, 'os cuidados ficam em três colunas');
  assert.equal(gear.questions.length % 2, 0, 'as perguntas ficam em duas colunas');
  if (gear.steps) assert.equal(gear.steps.list.length % 3, 0, 'os passos ficam em três colunas');
  for (const key of keysOf(gear)) assert.ok(products[key], `${key} não está em produtos.ts`);
  for (const [name, url] of gear.sources) assert.ok(name && url.startsWith('https://'), url);
  for (const text of texts(gear)) assert.doesNotMatch(text, /R\$ \d/, `"${text}" separa o R$ do número`);
});

test('as páginas de acessórios têm a imagem de compartilhamento e o arquivo das ofertas', () => {
  assert.ok(existsSync('public/midia/acessorios.jpg'));
  assert.equal(typeof JSON.parse(readFileSync('src/data/acessorios.json', 'utf8')).acessorios, 'object');
});

test('o SSD fica fora da lista de consoles e tem a faixa dele na entrada', () => {
  assert.match(readFileSync('src/components/acessorios/Paginas.astro', 'utf8'), /slug !== 'ssd-ps5'/);
  assert.match(readFileSync('src/pages/acessorios/index.astro', 'utf8'), /<Ssd \/>/);
});
