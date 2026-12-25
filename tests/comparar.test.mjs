import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameKey, sameGame } from '../src/lib/comparar.js';

test('o nome fica igual sem o que cada loja acrescenta', () => {
  const same = [
    ['Grand Theft Auto V (Xbox One e Xbox Series X|S)', 'Grand Theft Auto V'],
    ['DAVE THE DIVER™', 'Dave the Diver'],
    ["Baldur's Gate", 'Baldur’s Gate'],
    ['Hollow Knight: Silksong - Nintendo Switch 2 Edition', 'Hollow Knight Silksong'],
    ['Persona 5 Royal para Nintendo Switch', 'Persona 5 Royal'],
    ['NHL 27 Standard Edition para XBOX Series X|S', 'NHL 27'],
    ['Edição Standard do EA SPORTS FC™ 27 para Xbox One & Xbox Series X|S', 'EA SPORTS FC™ 27'],
    ['Ori & the Blind Forest', 'Ori and the Blind Forest'],
  ];
  for (const [a, b] of same) assert.equal(gameKey(a), gameKey(b), `${a} / ${b}`);
  assert.notEqual(gameKey('Mortal Kombat 11'), gameKey('Mortal Kombat 11 Ultimate'));
  assert.notEqual(gameKey('Hades'), gameKey('Hades II'));
  assert.notEqual(gameKey('Hollow Knight: Deluxe Edition'), gameKey('Hollow Knight'));
});

test('liga a mesma edição entre as lojas, sem misturar tipos nem nomes repetidos', () => {
  const others = sameGame({
    'hades-switch': { title: 'Hades', category: 'game' }, 'hades-xbox': { title: 'Hades', category: 'game' },
    'hades-switch-2': { title: 'HADES', category: 'game' },
    'work-from-home-switch': { title: 'Work from Home', category: 'game' }, 'work-from-home-xbox': { title: 'Work From Home', category: 'game' },
    'trilha-switch': { title: 'Hades', category: 'dlc' },
    'inside-switch': { title: 'Inside', category: 'game' }, 'inside-1-xbox': { title: 'INSIDE', category: 'game' }, 'inside-2-xbox': { title: 'Inside', category: 'game' },
  });
  const remake = sameGame({
    'resident-evil-4-switch': { title: 'Resident Evil 4', category: 'game' },
    'resident-evil-4-xbox': { title: 'Resident Evil 4', category: 'game' }, 'resident-evil-4-steam': { title: 'Resident Evil 4', category: 'game' },
  });
  assert.deepEqual(remake('resident-evil-4-switch'), [], 'o do Switch é o de 2005');
  assert.deepEqual(remake('resident-evil-4-xbox'), ['resident-evil-4-steam']);
  assert.deepEqual(others('hades-switch').sort(), ['hades-switch-2', 'hades-xbox']);
  assert.deepEqual(others('work-from-home-xbox'), []);
  assert.deepEqual(others('trilha-switch'), []);
  assert.deepEqual(others('inside-switch'), []);
  assert.deepEqual(others('inside-1-xbox'), []);
});

test('o mesmo jogo é ligado mesmo quando uma loja o chama de pacote ou de prévia', () => {
  const others = sameGame({
    'cuphead-xbox': { title: 'Cuphead & The Delicious Last Course', category: 'bundle' }, 'cuphead-steam': { title: 'Cuphead & The Delicious Last Course', category: 'game' },
    'cuphead-dlc-switch': { title: 'Cuphead & The Delicious Last Course', category: 'dlc' },
    'phasmophobia-xbox': { title: 'Phasmophobia (Prévia do Jogo)', category: 'game' }, 'phasmophobia-steam': { title: 'Phasmophobia', category: 'game' },
    'sonic-switch-2': { title: 'Sonic Racing: CrossWorlds – Edição Nintendo Switch 2', category: 'game' }, 'sonic-steam': { title: 'Sonic Racing: CrossWorlds', category: 'game' },
  });
  assert.deepEqual(['cuphead-xbox', 'phasmophobia-xbox', 'sonic-switch-2'].map(others), [['cuphead-steam'], ['phasmophobia-steam'], ['sonic-steam']]);
  assert.deepEqual(others('cuphead-dlc-switch'), []);
});
