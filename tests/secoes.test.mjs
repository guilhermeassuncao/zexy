import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { sections } from '../src/lib/secoes.js';

const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8').split('\n').filter(line => line && !line.startsWith('#'));

test('cada parte do menu abre uma página que existe e que nenhum desvio esconde', () => {
  assert.equal(new Set(sections.map(({ key }) => key)).size, sections.length);
  for (const { key, path } of sections) {
    assert.ok(existsSync(new URL(`../src/pages/${path}index.astro`, import.meta.url)), key);
    // O desvio da Cloudflare vale antes da página.
    assert.ok(!redirects.some(line => [`/${path}`, `/${path.slice(0, -1)}`].includes(line.split(' ')[0])), key);
  }
});

test('a página de jogos tem a imagem de compartilhamento', () => assert.ok(existsSync(new URL('../public/midia/jogos.jpg', import.meta.url))));
