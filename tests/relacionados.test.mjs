import assert from 'node:assert/strict';
import { test } from 'node:test';
import { relatedGames } from '../scripts/relacionados.mjs';

test('relacionados priorizam gêneros em comum sem repetir o jogo, misturar consoles ou sugerir DLC', () => {
  const game = { id: '1', title: 'A', platform: 'Switch', genres: ['Aventura'], category: 'game', cover: 'a.jpg' };
  const find = relatedGames([
    game,
    { ...game, id: '2', title: 'B' },
    { ...game, id: '3', title: 'C', genres: ['Aventura', 'RPG'] },
    { ...game, id: '4', title: 'D', platform: 'Switch 2' },
    { ...game, id: '5', title: 'E', category: 'dlc' },
    { ...game, id: '6', title: 'B' },
  ]);
  assert.deepEqual(find('Switch', ['Aventura', 'RPG'], '1', 'A').map(g => g.id), ['3', '2']);
  assert.deepEqual(find('Switch', ['Aventura', 'RPG'], '3', 'C').map(g => g.id), ['1', '2']);
  assert.deepEqual(find('Switch', [], '2', 'B'), []);
  // A ficha de um jogo infantil recusa os de adulto.
  assert.deepEqual(find('Switch', ['Aventura', 'RPG'], '1', 'A', other => other.title !== 'C').map(g => g.id), ['2']);
});

test('cada ficha mostra um destaque fixo e jogos diferentes, sempre os mesmos no próximo build', () => {
  const game = i => ({ id: `7001000000${1000 + i}`, title: `Jogo ${i}`, platform: 'Switch', genres: ['RPG'], category: 'game', cover: 'a.jpg' });
  const games = Array.from({ length: 200 }, (_, i) => game(i));
  // Só combinam em um dos dois gêneros. Eles não entram enquanto houver quem combine nos dois.
  const both = games.map((entry, i) => i < 100 ? { ...entry, genres: ['RPG', 'Ação'] } : entry);
  const links = (list, genres) => { const find = relatedGames(list); return list.map(({ id, title }) => find('Switch', genres, id, title).map(other => other.id)); };
  const chosen = links(games, ['RPG']);
  assert.deepEqual(chosen, links(games, ['RPG']));
  for (const [i, ids] of chosen.entries()) {
    assert.equal(new Set(ids).size, 4);
    assert.equal(ids.includes(games[i].id), false);
    assert.equal(ids[0], games[i ? 0 : 1].id);
  }
  assert.ok(new Set(chosen.flat()).size > 180, 'os links alcançam quase todo o gênero');
  const best = new Set(both.slice(0, 100).map(({ id }) => id));
  assert.ok(links(both, ['RPG', 'Ação']).flat().every(id => best.has(id)));
});
