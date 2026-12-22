import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Carrega as mesmas funções usadas pelos scripts clássicos da vitrine estática.
const { gameQuery, searchText } = runInNewContext(
  readFileSync(new URL('../public/seguindo.js', import.meta.url), 'utf8') + '\n({ gameQuery, searchText })',
);

test('busca ignora pontuação, acentos, capitalização e espaços repetidos', () => {
  assert.equal(gameQuery('Hollow  Knight Silksong')('id', searchText('Hollow Knight: Silksong'), ''), 0);
  assert.equal(gameQuery('NINE   sols')('id', 'nine sols', ''), 0);
  assert.equal(gameQuery('pokemon')('id', searchText('Pokémon'), ''), 0);
  assert.equal(gameQuery('...')('id', 'nine sols', ''), -1);
});

test('aceita palavras não consecutivas sem misturar resultados irrelevantes', () => {
  const rank = gameQuery('resident requiem');
  assert.equal(rank('id', 'resident evil requiem', ''), 3);
  assert.equal(rank('id', '', 'resident evil requiem'), 3);
  assert.equal(rank('id', 'resident evil', ''), -1);
  assert.ok(gameQuery('nine sols')('id', 'nine sols', '') < gameQuery('nine sols')('id', 'nine sols deluxe', ''));
});

test('link da eShop seleciona apenas a edição correspondente', () => {
  const rank = gameQuery('https://www.nintendo.com/pt-br/store/products/nine-sols-switch/?ref=teste');
  assert.equal(rank('nine-sols-switch', 'nine sols', ''), 0);
  assert.equal(rank('nine-sols-switch-2', 'nine sols', ''), -1);
});
