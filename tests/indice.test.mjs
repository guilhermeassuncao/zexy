import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byInitial } from '../src/lib/indice.js';

test('todo jogo entra em uma única letra, sem contar acentos e símbolos', () => {
  const groups = byInitial({
    'agua-switch': { title: 'Água' }, 'abzu-switch-2': { title: 'ABZÛ' }, 'zero-switch': { title: ' “Zero”' },
    'dez-switch': { title: '10 jogos' }, 'dois-switch': { title: '2 jogos' }, 'japones-switch': { title: '東京' }, 'agua-xbox': { title: 'Água' },
  });
  assert.deepEqual(groups.map(([initial, games]) => [initial, games.map(game => game.slug)]), [
    ['0-9', ['dois-switch', 'dez-switch', 'japones-switch']], ['a', ['abzu-switch-2', 'agua-switch', 'agua-xbox']], ['z', ['zero-switch']],
  ]);
  assert.deepEqual(groups[1][1].map(game => game.platform), ['Switch 2', 'Switch', 'Xbox']);
});
