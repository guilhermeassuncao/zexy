import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { cheapestFirst, cheapestPad, padOffer, pickPad } from '../src/lib/controle.js';
import { checkedOn, devices, pads } from '../src/lib/controles/index.ts';

const now = Date.parse('2026-12-25T12:00:00Z');
const photo = 'https://cf.shopee.com.br/file/abc-123_x';
const offer = { titulo: 'Controle', loja: 'Kabum', preco_centavos: 24209, de_fora: false, foto: photo,
  afiliado: 'https://s.shopee.com.br/abc', visto_em: '2026-12-25T11:00:00+00:00', vence_em: '2026-12-26T23:00:00+00:00' };
const abroad = { ...offer, loja: 'Loja de fora', preco_centavos: 16100, de_fora: true, foto: `${photo}2` };
const read = (...list) => padOffer({ controles: { a: list } }, 'a', now);
const texts = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];

test('a loja no Brasil vem na frente, com a de fora ao lado quando custa menos', () => {
  const result = read(offer, abroad);
  assert.deepEqual([result.seller, result.price, result.abroad, result.other.price], ['Kabum', 242.09, false, 161]);
  assert.equal(result.photo, `${photo}@resize_w450_nl.webp`);
  assert.equal(read(offer, { ...abroad, preco_centavos: 30000 }).other, null, 'a de fora mais cara não ajuda ninguém');
  assert.equal(read({ ...offer, preco_centavos: 30000 }, { ...offer, loja: 'Pichau' }).seller, 'Pichau', 'a mais barata do Brasil');
});

test('só com oferta de fora, o controle aparece com o aviso', () => {
  const result = read(abroad);
  assert.deepEqual([result.abroad, result.other], [true, null]);
});

test('esconde a oferta vencida, sem link de afiliado ou com campo fora do combinado', () => {
  for (const change of [{ vence_em: '2026-12-25T11:59:00Z' }, { preco_centavos: 0 }, { loja: '' }, { afiliado: 'https://exemplo.com/' }])
    assert.equal(read({ ...offer, ...change }), null, JSON.stringify(change));
  assert.equal(read({ ...offer, foto: 'https://exemplo.com/foto.jpg' }).photo, null, 'foto de outro endereço não entra');
  for (const data of [null, {}, { controles: {} }, { controles: { a: 'x' } }]) assert.equal(padOffer(data, 'a', now), null);
});

test('cada nível mostra o primeiro controle com oferta no Brasil', () => {
  const offers = { b: { abroad: true }, c: { abroad: false } };
  assert.equal(pickPad(['a', 'b', 'c'], key => offers[key] ?? null), 'c');
  assert.equal(pickPad(['a', 'b'], key => offers[key] ?? null), 'b');
  assert.equal(pickPad(['a'], () => null), 'a');
});

test('o nível mais barato mostra o de menor preço no Brasil, e não o primeiro da lista', () => {
  const offers = { a: { abroad: false, price: 329 }, b: { abroad: false, price: 310 }, c: { abroad: true, price: 234.6 } };
  const offerOf = key => offers[key] ?? null;
  assert.equal(cheapestPad(['a', 'b', 'c'], offerOf), 'b');
  assert.equal(cheapestPad(['d', 'c'], offerOf), 'c', 'sem loja no Brasil, vale a regra dos outros níveis');
  assert.equal(cheapestPad(['d'], offerOf), 'd');
});

test('do mais barato para o mais caro, com o que está sem oferta no fim', () => {
  const list = [{ key: 'a', offer: null }, { key: 'b', offer: { price: 719.99 } }, { key: 'c', offer: { price: 422.11 } }, { key: 'd', offer: null }];
  assert.deepEqual(cheapestFirst(list).map(({ key }) => key), ['c', 'b', 'a', 'd']);
});

test('os dados dos controles estão completos', () => {
  assert.match(checkedOn, /^\d{4}-\d{2}-\d{2}$/);
  for (const [key, pad] of Object.entries(pads)) {
    assert.ok(pad.name && pad.brand && Object.keys(pad.works).length, key);
    assert.ok(pad.source.startsWith('https://'), key);
  }
  // A confusão que a página existe para evitar: a versão de computador não é a do Switch, e nenhuma das duas marcas serve no PS5.
  for (const key of ['8bitdo-ultimate-2c-wireless', '8bitdo-ultimate-2-wireless', '8bitdo-ultimate-2c-wired']) assert.ok(!pads[key].works.switch && !pads[key].works.xbox, key);
  for (const [key, pad] of Object.entries(pads)) if (pad.brand !== 'Sony') assert.ok(!pad.works.ps5, key);
});

for (const device of devices) {
  const cited = [...device.originals.pads.map(([key]) => key), ...device.brands.flatMap(({ levels }) => levels.flatMap(level => level.pads)), ...device.others.pads.map(([key]) => key)];
  test(`a página de controles de ${device.name} tem tudo de que precisa para ir ao ar`, () => {
    assert.ok(device.seo.title.length <= 60, `título com ${device.seo.title.length} letras`);
    assert.ok(device.seo.description.length >= 110 && device.seo.description.length <= 160, `descrição com ${device.seo.description.length} letras`);
    assert.equal(device.facts.length, 5, 'a faixa de resumo tem cinco lugares');
    assert.equal(device.care.length % 3, 0, 'os cuidados ficam em três colunas');
    for (const [name, url] of device.sources) assert.ok(name && url.startsWith('https://'), url);
    for (const text of texts(device)) assert.doesNotMatch(text, /R\$ \d/, `"${text}" separa o R$ do número`);
  });
  test(`todo controle citado em ${device.name} funciona no aparelho`, () => {
    for (const key of cited) {
      assert.ok(pads[key], `${key} não está em modelos.ts`);
      assert.ok(pads[key].works[device.slug], `${key} não funciona em ${device.name}`);
    }
    for (const { name, levels } of device.brands) for (const key of levels.flatMap(level => level.pads)) assert.equal(pads[key].brand, name, key);
    for (const { pads: keys, text } of device.brands.flatMap(({ levels }) => levels)) if (typeof text !== 'string') assert.deepEqual(Object.keys(text).sort(), [...keys].sort(), 'um texto para cada controle');
    // O nível "Mais barato" troca de controle com o preço: quem perde o lugar continua na página.
    const others = device.others.pads.map(([key]) => key);
    for (const { levels: [{ pads: keys }] } of device.brands) if (keys.length > 1) for (const key of keys) assert.ok(others.includes(key), `${key} sumiria da página`);
  });
}

test('a página de controles tem a imagem de compartilhamento e o arquivo das ofertas', () => {
  assert.ok(existsSync('public/midia/controles.jpg'));
  assert.equal(typeof JSON.parse(readFileSync('src/data/controles.json', 'utf8')).controles, 'object');
});
