import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Carrega as mesmas funções usadas pelos scripts clássicos da vitrine estática.
const { gameQuery, searchText, searchSlug } = runInNewContext(
  readFileSync(new URL('../public/seguindo.js', import.meta.url), 'utf8') + '\n({ gameQuery, searchText, searchSlug })',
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

/** Como a página usa: o nome do jogo já preparado, com a plataforma no fim do endereço. */
const rankOf = (term, slug, title = '', loose = false) => gameQuery(term, loose)(slug, searchText(title), searchSlug(slug));

test('acha o jogo pelo apelido e pelo número escrito de outro jeito', () => {
  for (const term of ['gta v', 'gta 5', 'GTA5', 'grand theft auto 5']) assert.equal(rankOf(term, 'grand-theft-auto-v-xbox', 'Grand Theft Auto V'), 0, term);
  assert.equal(rankOf('gta', 'grand-theft-auto-v-xbox', 'Grand Theft Auto V'), 1);
  assert.equal(rankOf('gta', 'igtap-steam', 'IGTAP: an Incremental Game'), -1);
  assert.equal(rankOf('gta 5', 'grand-theft-auto-iv-xbox', 'Grand Theft Auto IV'), -1);
  assert.ok(rankOf('homem aranha', 'marvels-spider-man-2-steam', "Marvel's Spider-Man 2") >= 0);
  assert.equal(rankOf('re4', 'resident-evil-4-steam', 'Resident Evil 4'), 0);
  assert.ok(rankOf('tlou 2', 'the-last-of-us-parte-ii-remastered-steam', 'The Last of Us™ Parte II Remastered') >= 0);
});

test('o apóstrofo e o espaço não escondem o jogo', () => {
  for (const term of ['assassins creed', "assassin's creed", 'assassin’s creed']) {
    assert.equal(rankOf(term, 'assassin-s-creed-xbox', "Assassin's Creed"), 0, term);
    assert.equal(rankOf(term, 'assassin-s-creed-xbox'), 0, `${term}, só pelo endereço`);
  }
  assert.ok(rankOf('spiderman', 'marvels-spider-man-2-steam', "Marvel's Spider-Man 2") >= 0);
  assert.ok(rankOf('hollowknight', 'hollow-knight-switch', 'Hollow Knight') >= 0);
});

test('o nome do console na busca escolhe a loja', () => {
  assert.ok(rankOf('elden ring xbox', 'elden-ring-xbox', 'ELDEN RING') >= 0);
  assert.equal(rankOf('elden ring xbox', 'elden-ring-steam', 'ELDEN RING'), -1);
  assert.ok(rankOf('minecraft switch', 'minecraft-switch-2', 'Minecraft') >= 0);
  assert.equal(rankOf('minecraft switch 2', 'minecraft-switch', 'Minecraft'), -1);
  // O PlayStation não tem loja no site, mas a ficha das outras mostra a caixa dele.
  assert.ok(rankOf('elden ring ps5', 'elden-ring-steam', 'ELDEN RING') >= 0);
  assert.equal(rankOf('ps5', 'elden-ring-steam', 'ELDEN RING'), -1);
});

test('o erro de digitação só vale quando a página pede', () => {
  for (const [term, slug, title] of [['residente evil', 'resident-evil-4-steam', 'Resident Evil 4'], ['red ded redemption', 'red-dead-redemption-2-steam', 'Red Dead Redemption 2'],
    ['minecrfat', 'minecraft-switch', 'Minecraft'], ['zelad', 'the-legend-of-zelda-switch', 'The Legend of Zelda']]) {
    assert.equal(rankOf(term, slug, title), -1, term);
    assert.ok(rankOf(term, slug, title, true) >= 0, term);
  }
  // Palavra curta tem vizinha demais para adivinhar.
  assert.equal(rankOf('hero', 'zero-switch', 'Zero', true), -1);
});
