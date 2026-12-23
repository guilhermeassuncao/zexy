import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cleanLinks } from '../scripts/enderecos.mjs';

test('os links publicados apontam para a pasta e mantêm busca e âncora', () => {
  assert.equal(cleanLinks('href="../../index.html#ofertas"'), 'href="../../#ofertas"');
  assert.equal(cleanLinks('href="./index.html?preco=50#ofertas"'), 'href="./?preco=50#ofertas"');
  assert.equal(cleanLinks('href="../../jogos/tunic-switch/index.html"'), 'href="../../jogos/tunic-switch/"');
  assert.equal(cleanLinks('`./jogos/${slug}/index.html`'), '`./jogos/${slug}/`');
});

test('o endereço que o script compara e os links de fora não mudam', () => {
  for (const text of ["['/', '/index.html']", 'https://exemplo.test/index.html', 'dist/index.html']) assert.equal(cleanLinks(text), text);
  assert.match(cleanLinks(readFileSync(new URL('../public/jogo.js', import.meta.url), 'utf8')), /\['\/', '\/index\.html'\]/);
});
