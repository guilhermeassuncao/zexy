import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { byName, headingName, plainName, worthOf } from '../src/lib/vale-a-pena.js';

const read = file => JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const texts = read('vale-a-pena.json');

test('cada texto "Vale a pena jogar?" cabe no quadro e segue as regras da casa', () => {
  const summaries = read('resumos.json');
  const tags = new Set(Object.values(read('marcas.json').nomes));
  for (const [key, { nome, vale, sim, nao, antes, marcas = [], ...rest }] of Object.entries(texts)) {
    assert.ok(summaries[key], `${key} não tem resumo com o mesmo nome`);
    assert.deepEqual(Object.keys(rest), [], key);
    assert.ok(nome && nome.length <= 60, key);
    assert.ok(vale.length >= 40 && vale.length <= 230, `${key}: ${vale.length}`);
    assert.ok(sim.length >= 2 && sim.length <= 3 && nao.length >= 2 && nao.length <= 3, key);
    for (const item of [...sim, ...nao]) {
      assert.ok(item.length <= 110, `${key}: ${item}`);
      assert.match(item, /^[a-zà-ú].*(?:[^.;]|Bros\.)$/, `${key}: ${item}`);
    }
    assert.ok(antes === null || (/^(?:Não|Sim|Ajuda)[.,]/.test(antes) && antes.length <= 170), `${key}: ${antes}`);
    // O preço e a duração mudam ou não foram medidos, e o Zexy não jogou.
    for (const text of [vale, ...sim, ...nao, antes ?? '']) assert.doesNotMatch(text, /[—–;]|R\$|\bjogamos\b|\btestamos\b|\b\d+ horas\b|Metacritic/i, `${key}: ${text}`);
    // A Steam pode trocar o nome de uma marca, e a coleta não pode parar por isso. Com oito, os parecidos ainda saem certos.
    assert.ok(!marcas.length || marcas.filter(tag => tags.has(tag)).length >= 8, key);
  }
});

test('o texto e o nome servem para as edições e as versões refeitas do jogo', () => {
  assert.equal(plainName('ELDEN RING Shadow of the Erdtree Edition'), 'elden ring');
  assert.equal(byName({ 'the witcher 3 wild hunt': 1 }, 'the witcher 3 wild hunt remastered'), 1);
  assert.equal(headingName('Um Jogo Qualquer'), 'Um Jogo Qualquer');
  assert.equal(headingName('Um Jogo Qualquer Edição Deluxe'), null);
  assert.equal(worthOf('Um Jogo Qualquer'), undefined);
  // O pacote com texto próprio não usa o texto do jogo.
  assert.equal(worthOf('Cuphead & The Delicious Last Course').nome, 'Cuphead & The Delicious Last Course');
  assert.equal(worthOf('Cuphead').nome, 'Cuphead');
});
