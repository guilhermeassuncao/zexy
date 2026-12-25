import assert from 'node:assert/strict';
import test from 'node:test';
import { pageProblems } from '../scripts/conferir-site.mjs';

const files = new Set(['index.html', 'jogos/zelda/index.html', 'catalogo/a/index.html', 'portal.css', 'minha-conta/index.html']);

test('a página sem problemas passa', () => {
  const html = '<link rel="stylesheet" href="../../portal.css?v=0123456789"><a href="../../">Início</a><a href="../../catalogo/a/">A</a>'
    + '<a href="/minha-conta/#telegram">Conta</a><a href="https://www.nintendo.com/">Loja</a><a href="?console=Xbox&amp;preco=20#ofertas">Filtro</a><a href="#topo">Topo</a>';
  assert.deepEqual(pageProblems(html, 'jogos/zelda/index.html', files), []);
});

test('o arquivo que o navegador guarda precisa da versão no endereço', () => {
  const problems = pageProblems('<link rel="stylesheet" href="../../portal.css"><script src="../../jogo.js?v=abc"></script>', 'jogos/zelda/index.html', files);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /portal\.css sem a versão/);
});

test('o link para uma página que não existe é apontado', () => {
  const problems = pageProblems('<a class="x" href="../mario/">Mario</a><a href="/guias/">Guias</a>', 'jogos/zelda/index.html', files);
  assert.deepEqual(problems, ['jogos/zelda/index.html: link quebrado para ../mario/', 'jogos/zelda/index.html: link quebrado para /guias/']);
});
