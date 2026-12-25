import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { listPath } from '../src/lib/conta.js';

test('quem segue um jogo a partir de uma lista volta para ela depois do login', () => {
  const pages = readdirSync('src/pages', { recursive: true }).map(String)
    .filter(file => file.endsWith('.astro') && file !== 'index.astro' && readFileSync(`src/pages/${file}`, 'utf8').includes('<Vitrine '));
  assert.ok(pages.length >= 4, pages.join(' '));
  for (const file of pages) assert.match(`/${file.replace(/\.astro$/, '/').replace(/\[\w+\]/, 'jogos-coop')}`, listPath, file);
  assert.match('/listas/melhores-jogos-switch/?desconto=50', listPath);
  // O endereço vem do navegador da pessoa: só vale uma página do próprio site.
  for (const other of ['https://exemplo.com/listas/', '//exemplo.com/listas/', '/jogos/hades-switch/', '']) assert.doesNotMatch(other, listPath);
});
