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
});
