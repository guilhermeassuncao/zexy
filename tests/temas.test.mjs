import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { filterGenres, minimumGames, saleThemes, themeOffers } from '../src/lib/temas.js';

test('cada gênero com jogos suficientes ganha uma página, com endereço sem acento', () => {
  const games = genre => Array.from({ length: minimumGames }, (_, i) => [`${genre}-${i}`, { genres: [genre] }]);
  const themes = saleThemes(Object.fromEntries([...games('Quebra-cabeça'), ...games('RPG'), ['raro', { genres: ['Fliperama'] }], ['sem', {}]]));
  assert.deepEqual(themes.map(theme => theme.path), ['/promocoes/switch-2/', '/promocoes/quebra-cabeca/', '/promocoes/rpg/']);
  assert.deepEqual(themes.slice(1).map(theme => theme.title),
    ['Jogos de quebra-cabeça em promoção no Switch', 'Jogos de RPG em promoção no Switch']);
  const offers = [{ platform: 'Switch', genres: ['RPG'] }, { platform: 'Switch 2', genres: [] }];
  assert.deepEqual(themeOffers(themes[2], offers), [offers[0]]);
  assert.deepEqual(themeOffers(themes[0], offers), [offers[1]]);
});

test('o Xbox tem as próprias páginas, e um jogo de uma loja não entra na da outra', () => {
  const games = Array.from({ length: minimumGames }, (_, i) => [[`a-${i}-switch`, { genres: ['Ação'] }], [`b-${i}-xbox`, { genres: ['Ação e aventura', 'Jogos de mesa'] }]]).flat();
  const themes = saleThemes(Object.fromEntries(games));
  assert.deepEqual(themes.map(theme => [theme.path, theme.title]), [
    ['/promocoes/switch-2/', 'Jogos de Switch 2 em promoção na eShop Brasil'], ['/promocoes/acao/', 'Jogos de ação em promoção no Switch'],
    ['/promocoes/xbox/', 'Jogos de Xbox em promoção no Brasil'], ['/promocoes/xbox-acao-e-aventura/', 'Jogos de ação e aventura em promoção no Xbox'],
    ['/promocoes/xbox-jogos-de-mesa/', 'Jogos de mesa em promoção no Xbox'],
  ]);
  const offers = [{ platform: 'Switch', genres: ['Ação', 'Aventura'] }, { platform: 'Xbox', genres: filterGenres(['Ação e aventura']) }];
  assert.deepEqual(themes.map(theme => themeOffers(theme, offers).length), [0, 1, 1, 1, 0]);
  assert.equal(themeOffers(themes[1], offers)[0], offers[0]);
  assert.equal(themeOffers(themes[3], offers)[0], offers[1]);
});

test('o link para a vitrine usa os mesmos nomes de filtro que ela lê', () => {
  const portal = readFileSync(new URL('../public/portal.js', import.meta.url), 'utf8');
  const [console, genre] = saleThemes(Object.fromEntries(Array.from({ length: minimumGames }, (_, i) => [i, { genres: ['Ação'] }])))
    .map(theme => new URLSearchParams(theme.search));
  assert.equal(console.get('console'), 'Switch 2');
  assert.equal(genre.get('genero'), 'Ação');
  assert.match(portal, /platform: 'console', genre: 'genero'/);
});
