import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { subsCheckedOn, subscriptions } from '../src/lib/assinaturas/index.ts';
import { giftCards } from '../src/lib/cartoes/index.ts';
import { oneValueFor } from '../src/lib/troco.js';

const texts = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];
const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

test('o gift card de uma assinatura é um valor só, com a menor sobra que não pede cartão demais', () => {
  assert.deepEqual(oneValueFor(76.9, [10, 40, 50, 100]), { value: 40, count: 2, left: 3.1 });
  assert.deepEqual(oneValueFor(59.9, [10, 20, 60]), { value: 60, count: 1, left: 0.1 }, 'um de 60 em vez de três de 20');
  assert.deepEqual(oneValueFor(43.9, [15, 50]), { value: 50, count: 1, left: 6.1 }, 'três de 15 poupam R$ 5 e dão mais trabalho');
  assert.equal(oneValueFor(100, [10, 20]), null, 'nunca mais de três cartões');
  assert.equal(oneValueFor(100, []), null);
});

for (const sub of subscriptions) {
  test(`a página de ${sub.name} tem tudo de que precisa para ir ao ar`, () => {
    assert.match(subsCheckedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(sub.seo.title.length <= 60, `título com ${sub.seo.title.length} letras`);
    assert.ok(sub.seo.description.length >= 110 && sub.seo.description.length <= 160, `descrição com ${sub.seo.description.length} letras`);
    assert.equal(sub.facts.length, 5, 'a faixa de resumo tem cinco lugares');
    assert.equal(sub.care.length % 3, 0, 'os cuidados ficam em três colunas');
    assert.equal(sub.questions.length % 2, 0, 'as perguntas ficam em duas colunas');
    assert.equal(sub.yes.length, sub.no.length, 'as duas listas têm a mesma altura');
    assert.equal(sub.plans.list.filter(plan => plan.tag).length, 1, 'só um plano é o indicado');
    for (const [name, ...values] of sub.table.rows) assert.equal(values.length, sub.table.columns.length, name);
    for (const [name, url] of sub.sources) assert.ok(name && url.startsWith('https://'), url);
    for (const text of texts(sub)) assert.doesNotMatch(text, /R\$ \d/, `"${text}" separa o R$ do número`);
  });
  test(`todo plano de ${sub.name} tem um gift card com link nas lojas que dão comissão`, () => {
    const shops = giftCards.find(({ slug }) => slug === sub.card).shops.list.filter(shop => shop.affiliate);
    assert.equal(shops.length, 2);
    for (const plan of sub.plans.list) {
      const card = oneValueFor(plan.price, shops[0].values.filter(value => shops.every(shop => shop.links[value])));
      assert.ok(card, plan.name);
      for (const shop of shops) assert.ok(shop.links[card.value].startsWith('https://'), `${plan.name} na loja ${shop.name}`);
    }
  });
}

// As contas do texto saem dos preços dos planos: trocou o preço, o teste mostra onde mais mexer.
test('as contas escritas nas páginas batem com os preços', () => {
  const [pass, plus, online] = subscriptions;
  const row = (sub, name) => sub.table.rows.find(([label]) => label === name).slice(1);
  assert.deepEqual(row(pass, 'Um ano custa'), pass.plans.list.map(({ price }) => money(price * 12)));
  assert.deepEqual(row(plus, '12 meses, por mês'), plus.plans.list.map(({ price }) => money(price / 12)));
  assert.deepEqual(row(plus, 'Economia no plano de 12 meses'), plus.plans.list.map(({ price, other }) => money(other[0][1] * 12 - price)));
  assert.deepEqual(row(online, 'Por mês, no plano de um ano'), online.plans.list.map(({ price }) => money(price / 12)));
  assert.ok(plus.plans.text.includes(money(plus.plans.list[0].other[0][1] * 12)));
  for (const sub of subscriptions) {
    const prices = sub.plans.list.flatMap(plan => [plan.price, ...(plan.other ?? []).map(([, price]) => price)]);
    assert.ok(prices.includes(sub.from[0]), `${sub.name}: o preço do topo é o de um plano`);
  }
});

// O texto diz que um extra sozinho, ou os dois Zelda, sai mais barato que o Pacote. Mudou um preço, confira se continua verdade.
test('a conta dos extras do Switch Online continua verdadeira', () => {
  const { extras, plans } = subscriptions.find(({ slug }) => slug === 'nintendo-switch-online');
  const priceOf = name => plans.list.find(plan => plan.name === name).price;
  const more = priceOf(extras.plan) - priceOf(extras.than);
  const zelda = extras.list.filter(({ kind }) => kind === 'Melhoria');
  assert.equal(zelda.length, 2);
  assert.ok(zelda.reduce((sum, { price }) => sum + price, 0) < more);
  for (const { title, price } of extras.list) assert.ok(price < more, title);
  assert.ok(extras.list.reduce((sum, { price }) => sum + price, 0) > more, 'com todos, o Pacote compensa');
});

test('as páginas de assinaturas têm a imagem de compartilhamento', () => assert.ok(existsSync('public/midia/assinaturas.jpg')));
