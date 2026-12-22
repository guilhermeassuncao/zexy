import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEditorialData, matchEditions } from '../scripts/curadoria-igdb.mjs';

test('a curadoria vincula apenas a edição confirmada e mantém distintas as escalas da fonte', () => {
  const edition = { id: '70010000071047', category: 'game', title: 'Título™ de teste', details: { released: '2026-06-15' } };
  const games = {
    'titulo-de-teste-switch': edition,
    'titulo-de-teste-switch-2': edition,
    'outro-switch': { ...edition, title: 'Outro' },
    'dlc-switch': { ...edition, category: 'dlc' },
  };
  const game = {
    id: 10, name: 'Título de teste', url: 'https://www.igdb.com/games/titulo-de-teste',
    platforms: [130], release_dates: [{ platform: 130, date: Date.parse('2026-06-15') / 1000 }],
    websites: [{ url: 'https://www.nintendo.com/pt-br/store/products/outro-switch/' }],
    aggregated_rating: 83.6, aggregated_rating_count: 5,
    rating: 92.1, rating_count: 1150,
  };
  const platforms = new Map([['Nintendo Switch', 130], ['Nintendo Switch 2', 508]]);
  const matches = matchEditions(games, [game], platforms);
  assert.deepEqual(matches.map(match => match.slug), ['titulo-de-teste-switch', 'outro-switch']);
  const ratingsOnly = createEditorialData(matches, new Map());
  assert.equal(ratingsOnly['titulo-de-teste-switch'].duration, undefined);
  const data = createEditorialData(matches, new Map([[10, { count: 3, hastily: 36000, normally: 0, completely: 90000 }]]));
  assert.deepEqual(data['outro-switch'].ratings[0].metrics, [
    { label: 'Média da crítica', value: 84, unit: '/100', sample: '5 avaliações' },
    { label: 'Nota dos jogadores', value: 92, unit: '/100', sample: '1.150 avaliações' },
  ]);
  assert.deepEqual(data['outro-switch'].duration, { main: 600, completion: 1500, url: game.url, source: 'IGDB' });
  assert.equal(matchEditions(games, [game, { ...game, id: 11 }], platforms).length, 0);
});

test('a nota dos jogadores pode aparecer sozinha quando a crítica está ausente', () => {
  const game = { url: 'https://www.igdb.com/games/titulo-de-teste', rating: 76.7, rating_count: 1,
    aggregated_rating: 81, aggregated_rating_count: 0, total_rating: 80 };
  const match = { slug: 'titulo-switch', id: '70010000071047', game };
  const data = createEditorialData([match], new Map());
  assert.deepEqual(data[match.slug].ratings[0].metrics, [
    { label: 'Nota dos jogadores', value: 77, unit: '/100', sample: '1 avaliação' },
  ]);
  assert.deepEqual(createEditorialData([{ ...match, game: { ...game, rating: 101 } }], new Map()), {});
});

test('o trailer pode ser exibido sozinho e prioriza a plataforma da ficha', () => {
  const game = {
    id: 10, url: 'https://www.igdb.com/games/titulo-de-teste',
    videos: [
      { name: 'PC Trailer', video_id: '11111111111' },
      { name: 'Nintendo Switch Trailer', video_id: 'id-invalido12' },
      { name: 'Official Trailer', video_id: 'ABCdef01234' },
      { name: 'Nintendo Switch 2 Trailer', video_id: 'aBc09876543' },
    ],
  };
  const matches = [
    { slug: 'titulo-switch', id: '70010000071047', game },
    { slug: 'titulo-switch-2', id: '70010000071048', game },
  ];
  const records = createEditorialData(matches, new Map());
  assert.deepEqual(records['titulo-switch'], {
    id: matches[0].id,
    trailer: { videoId: 'ABCdef01234', url: game.url },
  });
  assert.equal(records['titulo-switch-2'].trailer.videoId, 'aBc09876543');
  assert.deepEqual(createEditorialData([{ ...matches[0], game: { ...game, videos: [game.videos[0]] } }], new Map()), {});
});
