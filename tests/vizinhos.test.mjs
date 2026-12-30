import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neighboursIn, shownNeighbours } from '../src/lib/vizinhos.js';

const games = Array.from({ length: 40 }, (_, i) => ({ slug: `jogo-${i}`, title: `Jogo ${i}`, name: `jogo ${i}`, platform: i < 20 ? 'Switch' : 'Xbox',
  genres: i % 20 ? ['Ação', 'RPG'] : ['Ação', 'Raro'], publisher: `Editora ${i % 5}`, age: 12 }));

test('todo jogo recebe links de outros, do mesmo console e do mesmo gênero', () => {
  const near = neighboursIn(games);
  const received = new Map();
  for (const { slug, platform } of games.filter(game => game.genres.includes('RPG'))) {
    const { genre, slugs } = near(slug);
    assert.equal(genre, 'RPG');
    assert.equal(new Set(slugs).size, shownNeighbours);
    for (const other of slugs) {
      const found = games.find(game => game.slug === other);
      assert.equal(found.platform, platform);
      assert.ok(found.genres.includes('RPG'));
      assert.notEqual(other, slug);
      received.set(other, (received.get(other) ?? 0) + 1);
    }
  }
  assert.equal(received.size, 38);
  assert.ok([...received.values()].every(count => count === shownNeighbours));
});

test('pula outra edição do mesmo jogo e o que a ficha recusa, e não deixa a linha pela metade', () => {
  const same = games.slice(1, 20).map((game, i) => i < 5 ? { ...game, name: 'igual' } : game);
  const near = neighboursIn(same);
  const names = near(same[0].slug).slugs.map(slug => same.find(game => game.slug === slug).name);
  assert.ok(!names.includes('igual'));
  assert.ok(!near(same[9].slug, other => other.title !== 'Jogo 12').slugs.includes('jogo-12'));
  assert.deepEqual(near(same[9].slug, () => false).slugs, []);
  assert.deepEqual(near('nao-existe').slugs, []);
  // Um gênero de um jogo só não forma grupo.
  assert.equal(neighboursIn(games)('jogo-0').genre, '');
});
