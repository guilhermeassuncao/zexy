import assert from 'node:assert/strict';
import test from 'node:test';
import { boxFilters, boxGames, boxOrder, fameOf } from '../src/lib/midia-fisica.js';

const now = Date.UTC(2026, 11, 30);
/** Um jogo pronto para a ordem e os filtros. */
const game = (title, name, score, price = 100, store = 'Shopee') => ({ title, console: name, slug: null, cover: '', smallCover: '', photo: false, genres: ['Ação'], note: '', score,
  offers: [{ store, seller: store, price, card: null, url: `https://x/${title}/${name}`, expiresAt: now + 1, seenAt: now }] });

test('sem oferta de pé, a lista fica vazia em vez de quebrar', () => {
  assert.deepEqual(boxGames({ found: {}, guides: {}, now, editions: {}, sheets: new Map() }), []);
  assert.deepEqual(boxOrder([]), []);
  assert.deepEqual(boxFilters([]), []);
});

test('a ordem alterna os consoles e guarda o jogo repetido para o fim', () => {
  const list = boxOrder([game('A', 'PS5', 9), game('B', 'PS5', 8), game('A', 'PS4', 9), game('C', 'PS4', 1), game('D', 'Switch', 0)]);
  assert.deepEqual(list.map(({ title, console: name }) => `${title} ${name}`), ['A PS5', 'C PS4', 'D Switch', 'B PS5', 'A PS4']);
});

test('com a mesma fama, o mais barato vem antes', () => {
  assert.deepEqual(boxOrder([game('A', 'Xbox', 0, 200), game('B', 'Xbox', 0, 90)]).map(({ title }) => title), ['B', 'A']);
});

test('os jogos da Nintendo, que não estão na Steam, não vão para o fim', () => {
  assert.ok(fameOf('The Legend of Zelda: Breath of the Wild', 0) > fameOf('Splatoon 3', 0));
  assert.ok(fameOf('Splatoon 3', 0) > fameOf('Um jogo qualquer', 5000));
  assert.equal(fameOf('Hades', 262_000), 262_000);
});

test('o filtro de gênero sai da lista, e a loja aparece sempre com as duas', () => {
  const filters = boxFilters([game('A', 'PS5', 1), game('B', 'PS5', 1, 50, 'KaBuM!')]);
  assert.deepEqual(filters.map(({ key }) => key), ['store', 'price']);
  const [first, second] = [game('A', 'PS5', 1), game('B', 'PS5', 1)];
  second.genres = ['RPG'];
  assert.ok(boxFilters([first, second]).some(({ key }) => key === 'genre'));
});
