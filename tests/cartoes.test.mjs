import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { giftCards } from '../src/lib/cartoes/index.ts';
import { basket, bestShops, cardsFor, cardsText, highestPrice } from '../src/lib/troco.js';

// O link de afiliado de cada loja: um endereço comum não dá comissão.
const affiliateLink = { Shopee: link => /^https:\/\/s\.shopee\.com\.br\/\w+$/.test(link), 'Mercado Livre': link => /^https:\/\/meli\.la\/\w{7}$/.test(link) };
const texts = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];

for (const card of giftCards) {
  test(`a página do gift card ${card.name} tem tudo de que precisa para ir ao ar`, () => {
    for (const file of [`public/midia/gift-card-${card.slug}.jpg`, `src/assets/cartoes/cartao-${card.slug}.webp`, `src/assets/cartoes/cenario-${card.slug}.webp`]) assert.ok(existsSync(file), file);
    assert.ok(card.seo.title.length <= 60, `título com ${card.seo.title.length} letras`);
    assert.ok(card.seo.description.length >= 110 && card.seo.description.length <= 160, `descrição com ${card.seo.description.length} letras`);
    assert.match(card.checkedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(card.facts.length, 5, 'a faixa de resumo tem cinco lugares');
    assert.equal(card.care.length % 3, 0, 'os cuidados ficam em três colunas');
    for (const [name, url] of card.sources) assert.ok(name && url.startsWith('https://'), url);
    for (const text of texts(card)) assert.doesNotMatch(text, /R\$ \d/, `"${text}" separa o R$ do número`);
  });

  test(`os valores do gift card ${card.name} fecham com o que as lojas vendem`, () => {
    const sold = card.shops.list.flatMap(({ values }) => values);
    for (const { name, url, values, links, official, affiliate } of card.shops.list) {
      assert.ok(official || affiliate, `${name}: só entra a loja da própria marca ou a que dá comissão ao Zexy`);
      if (links) assert.deepEqual(Object.keys(links).map(Number), values, `${name}: um link por valor`);
      if (affiliate) for (const link of Object.values(links)) assert.ok(affiliateLink[name](link), `${link} não é um link de afiliado: ${name}`);
      else assert.ok(url.startsWith('https://'), name);
      if (affiliate) assert.equal(new Set(Object.values(links)).size, values.length, `${name}: cada valor abre o seu anúncio`);
      assert.deepEqual(values, [...new Set(values)].sort((a, b) => a - b), `${name}: do menor para o maior, sem repetir`);
      for (const value of values) assert.equal(value % 5, 0, `${name}: a conta anda de R$ 5 em R$ 5`);
    }
    for (const value of [...card.faces, ...card.spend.values]) assert.ok(sold.includes(value), `ninguém vende o de R$ ${value}`);
    const range = [Math.min(...sold), Math.max(...sold)].map(value => `R$\u00a0${value.toLocaleString('pt-BR')}`).join(' a ');
    assert.equal(card.price[1], range);
    assert.ok(card.seo.description.includes(range.split(' a ')[0]), 'a descrição cita o menor valor');
    for (const [index, plan] of (card.spend.plans ?? []).entries()) {
      assert.equal(card.spend.values[index], Math.min(...sold.filter(value => value >= plan.price)), `o menor cartão que paga sozinho ${plan.time} de ${plan.name}`);
    }
    assert.ok(card.platforms.length > 0 || card.spend.plans && card.sum.picks, 'sem loja no site, a página não tem ofertas do dia para mostrar');
  });
}

test('a conta dos cartões deixa a menor sobra e, no empate, usa menos cartões', () => {
  assert.deepEqual(cardsFor(359.9, [60, 100, 300, 360]), { cards: [360], total: 360, left: .1 });
  assert.deepEqual(cardsFor(109.9, [30, 50, 100]), { cards: [50, 30, 30], total: 110, left: .1 });
  assert.deepEqual(cardsFor(200, [50, 100, 200]), { cards: [200], total: 200, left: 0 });
  assert.deepEqual(cardsFor(35, [50, 100]), { cards: [50], total: 50, left: 15 });
  assert.deepEqual(cardsFor(0, [50]), { cards: [], total: 0, left: 0 });
  assert.deepEqual(cardsFor(-3, [50]), { cards: [], total: 0, left: 0 });
  assert.equal(cardsFor(99999, [30, 50]).total, highestPrice, 'um preço absurdo não trava a página');
});

test('a loja que deixa menos sobra vem primeiro', () => {
  const shops = [{ name: 'A', values: [100, 200] }, { name: 'B', values: [30, 50] }, { name: 'C', values: [110] }];
  assert.deepEqual(bestShops(109.9, shops).map(({ shop, left }) => [shop.name, left]), [['C', .1], ['B', .1], ['A', 90.1]]);
  assert.equal(cardsText([100, 30, 30]), 'R$\u00a0100 + 2 de R$\u00a030');
  assert.equal(cardsText([1000]), 'R$\u00a01.000');
});

test('os jogos da cesta cabem no cartão, e a lista curta demais não vira cesta', () => {
  const games = [49.9, 10, 12.5, 7.4, 20, 19.99, 60].map((price, index) => ({ price, slug: `jogo-${index}` }));
  const picks = basket(games, 50);
  assert.equal(picks.length, 4);
  assert.equal(new Set(picks).size, 4);
  assert.ok(picks.reduce((sum, { price }) => sum + price, 0) <= 50);
  assert.equal(basket(games.slice(0, 3), 200), null);
  assert.equal(basket(games, 20), null);
});

test('nenhum link de afiliado e nenhum valor se repetem', () => {
  const links = giftCards.flatMap(card => card.shops.list.filter(shop => shop.affiliate).flatMap(shop => Object.values(shop.links)));
  assert.deepEqual(links.filter((link, index) => links.indexOf(link) !== index), []);
  // No objeto, o valor escrito duas vezes some sem erro: por isso a conta sai do texto do arquivo.
  const written = giftCards.flatMap(({ slug }) => readFileSync(`src/lib/cartoes/${slug}.ts`, 'utf8').match(/https:\/\/(?:meli\.la|s\.shopee\.com\.br)\/\w+/g) ?? []);
  assert.equal(written.length, links.length, 'há um valor repetido na mesma loja');
});
