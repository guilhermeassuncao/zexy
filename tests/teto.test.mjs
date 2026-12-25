import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { mostEditions, withinBudget } from '../src/lib/teto.js';
import { versioned } from '../src/lib/versao.js';

const edition = (category, changedAt) => ({ category, prices: [[changedAt, 100, 100]] });

test('abaixo do teto, todos os jogos ficam com página', () => {
  const editions = { a: edition('game', 1), b: edition('dlc', 2) };
  assert.equal(withinBudget(editions, new Set(), 2), editions);
});

test('acima do teto, saem primeiro os extras sem oferta e depois os jogos com preço mais antigo', () => {
  const editions = {
    'jogo-antigo': edition('game', 10), 'jogo-novo': edition('game', 30), 'extra-novo': edition('dlc', 40),
    'extra-em-oferta': edition('dlc', 5), 'jogo-em-oferta': edition('game', 1),
  };
  const active = new Set(['extra-em-oferta', 'jogo-em-oferta']);
  assert.deepEqual(Object.keys(withinBudget(editions, active, 4)).sort(), ['extra-em-oferta', 'jogo-antigo', 'jogo-em-oferta', 'jogo-novo']);
  assert.deepEqual(Object.keys(withinBudget(editions, active, 3)).sort(), ['extra-em-oferta', 'jogo-em-oferta', 'jogo-novo']);
});

test('o jogo incluído sem depender de oferta só sai depois dos que vieram de uma promoção', () => {
  const sale = changedAt => ({ category: 'game', prices: [[1, 50, 100], [changedAt, 100, 100]] });
  const editions = { 'famoso-antigo': edition('game', 1), 'pacote-escolhido': { ...edition('bundle', 1), chosen: true }, 'veio-de-oferta': sale(90), 'extra': edition('dlc', 99) };
  assert.deepEqual(Object.keys(withinBudget(editions, new Set(), 2)), ['famoso-antigo', 'pacote-escolhido']);
});

test('uma oferta ativa tem página mesmo com mais ofertas do que o teto', () => {
  const editions = { a: edition('game', 1), b: edition('dlc', 2), c: edition('game', 3) };
  assert.deepEqual(Object.keys(withinBudget(editions, new Set(['a', 'b', 'sem-ficha']), 1)).sort(), ['a', 'b']);
});

test('o teto deixa folga para os outros arquivos do site dentro do limite de 20 mil', () => {
  assert.ok(mostEditions <= 18500);
});

test('a versão do arquivo muda só quando o conteúdo que vai ao ar muda', () => {
  const folder = mkdtempSync(join(tmpdir(), 'zexy-versao-'));
  writeFileSync(join(folder, 'a.js'), 'location.assign("./jogos/x/index.html")');
  writeFileSync(join(folder, 'b.js'), 'location.assign("./jogos/x/")');
  writeFileSync(join(folder, 'c.js'), 'location.assign("./jogos/y/")');
  const [a, b, c] = ['a.js', 'b.js', 'c.js'].map(file => versioned(file, folder));
  assert.match(a, /^a\.js\?v=[0-9a-f]{10}$/);
  assert.equal(a.split('=')[1], b.split('=')[1]);
  assert.notEqual(b.split('=')[1], c.split('=')[1]);
});

test('nenhum arquivo fica guardado por muito tempo sem o navegador conferir de novo', () => {
  // A regra vale também para o "não encontrado" de quem abre o site no meio de uma publicação.
  const rules = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').split('\n').filter(line => /^\s*cache-control\s*:/i.test(line));
  assert.ok(rules.length >= 7);
  for (const rule of rules) {
    assert.doesNotMatch(rule, /immutable|stale-while-revalidate/i);
    assert.ok(Number(rule.match(/max-age=(\d+)/i)?.[1]) <= 600, rule.trim());
  }
});
