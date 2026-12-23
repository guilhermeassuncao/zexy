import assert from 'node:assert/strict';
import { test } from 'node:test';
import { record, slugFor, trustworthy, withSlugs, withStart } from '../scripts/loja.mjs';
import { gamePattern } from '../src/lib/lojas.js';

const now = Date.parse('2026-12-22T12:00:00Z');

test('o endereço é único e não muda quando a loja troca o nome do jogo', () => {
  const [first, second] = withSlugs([{ id: 'AAAAAAAAAAAA', title: 'Pokémon & Cia: Edição' }, { id: 'BBBBBBBBBBBB', title: 'Pokemon Cia Edicao' }], {}, 'xbox');
  assert.equal(first.slug, 'pokemon-cia-edicao-xbox');
  assert.equal(second.slug, 'pokemon-cia-edicao-bbbbbbbbbbbb-xbox');
  assert.equal(withSlugs([{ id: 'AAAAAAAAAAAA', title: 'Outro nome' }], { [first.slug]: { id: 'AAAAAAAAAAAA' } }, 'xbox')[0].slug, first.slug);
  assert.equal(slugFor('東京', 'CCCCCCCCCCCC', 'xbox', new Set()), 'cccccccccccc-xbox');
  assert.match(slugFor('a'.repeat(300), 'CCCCCCCCCCCC', 'xbox', new Set()), gamePattern);
});

test('o começo da promoção é a primeira coleta que viu o preço', () => {
  const deal = { id: 'A', price: 10, regularPrice: 20, endsAt: '2027-01-07T09:59:59.000Z' };
  const [first] = withStart([deal], [], now);
  assert.equal(first.startsAt, new Date(now).toISOString());
  assert.equal(withStart([deal], [first], now + 1000)[0].startsAt, first.startsAt);
  assert.equal(withStart([{ ...deal, price: 9 }], [first], now + 1000)[0].startsAt, new Date(now + 1000).toISOString());
});

test('uma lista pela metade é recusada, e o fim confirmado das ofertas é aceito', () => {
  const previous = Array.from({ length: 10 }, (_, i) => ({ id: String(i), endsAt: '2027-01-07T09:59:59.000Z' }));
  assert.equal(trustworthy(previous, previous.slice(2), new Map(), now), true);
  assert.equal(trustworthy(previous, previous.slice(3), new Map(), now), false);
  const ended = new Map([['0', { price: 20, regularPrice: 20 }]]);
  assert.equal(trustworthy(previous, previous.slice(3), ended, now), true);
  assert.equal(trustworthy(previous, [], new Map(), Date.parse('2027-02-01T00:00:00Z')), true);
});

test('o histórico guarda só mudanças de preço e não troca o jogo de um endereço', () => {
  const deal = { id: '9NB8Z7TGS7LB', title: 'NBA 2K27', cover: null, publisher: '2K', category: 'game', genres: [], price: 139.6, regularPrice: 349, slug: 'nba-2k27-xbox' };
  const history = record({}, [deal], new Map(), now);
  record(history, [deal], new Map(), now + 1000);
  assert.deepEqual(history['nba-2k27-xbox'].prices, [[now, 13960, 34900]]);
  assert.equal(history['nba-2k27-xbox'].checkedAt, now + 1000);
  record(history, [], new Map([[deal.id, { price: 349, regularPrice: 349, checkedAt: now + 2000 }]]), now + 2000);
  assert.deepEqual(history['nba-2k27-xbox'].prices.at(-1), [now + 2000, 34900, 34900]);
  assert.throws(() => record(history, [{ ...deal, id: 'ZZZZZZZZZZZZ' }], new Map(), now + 3000), /outro jogo/);
});
