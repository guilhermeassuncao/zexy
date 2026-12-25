import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareOfferPrice, observations, priceTimeline, recordPrices } from '../scripts/historico.mjs';

const slug = 'jogo-de-teste-switch';
const game = { id: '70010000000001', title: 'Jogo de teste', slug, price: 39.99, regularPrice: 79.99 };
const first = Date.parse('2026-11-01T14:00:00Z');
const second = first + 86400000;
const third = second + 86400000;

test('oferta ausente preserva o histórico; uma nova observação confirma o retorno ao preço cheio', () => {
  const details = { modes: ['Modo portátil'] };
  const history = recordPrices({}, { checkedAt: first, games: [{ ...game, details }] }, []);
  recordPrices(history, { checkedAt: second, games: [] }, []);
  assert.deepEqual(history[slug].prices, [[first, 3999, 7999]]);
  assert.equal(history[slug].checkedAt, first);

  recordPrices(history, { checkedAt: third, games: [] }, [{ ...game, price: 79.99, checkedAt: third }]);
  assert.deepEqual(history[slug].prices, [[first, 3999, 7999], [third, 7999, 7999]]);
  assert.equal(history[slug].checkedAt, third);
  assert.deepEqual(history[slug].details, details);
});

test('preço repetido ou coleta antiga não cria uma mudança falsa', () => {
  const history = recordPrices({}, { checkedAt: first, games: [game] }, []);
  recordPrices(history, { checkedAt: second, games: [game] }, []);
  recordPrices(history, { checkedAt: first, games: [{ ...game, price: 19.99 }] }, []);
  assert.deepEqual(history[slug].prices, [[first, 3999, 7999]]);
  assert.equal(history[slug].checkedAt, second);
});

test('não mistura edições diferentes nem aceita preço inconsistente', () => {
  const history = recordPrices({}, { checkedAt: first, games: [game] }, []);
  assert.throws(() => recordPrices(history, { checkedAt: second, games: [{ ...game, id: '70010000000002' }] }, []), /outra edição/);
  assert.throws(() => recordPrices(history, { checkedAt: second, games: [{ ...game, price: 999 }] }, []), /inválido/);
  assert.deepEqual(history[slug].prices, [[first, 3999, 7999]]);
});

test('um preço confirmado em outro dia pode aparecer no gráfico sem criar mudança falsa', () => {
  const timestamp = Date.parse('2026-12-22T01:00:00Z');
  const first = [timestamp, 2999, 5999];
  assert.deepEqual(observations([first], timestamp + 30 * 60_000), [first]);
  assert.deepEqual(observations([first], timestamp + 3 * 3600_000), [
    first, [timestamp + 3 * 3600_000, 2999, 5999],
  ]);
});

test('o gráfico aceita preços antigos com fonte e deixa os erros corrigidos fora do mínimo', () => {
  const reference = { date: '2026-10-12', price: 2599, regular: 7999, source: 'Fonte', url: 'https://example.com/oferta' };
  const corrections = { ...reference, date: '2026-10-15', price: 999, correctionUrl: 'https://example.com/correcao' };
  const sameDay = { ...reference, date: '2026-11-01' };
  const rows = priceTimeline([[first, 3999, 7999]], second, [sameDay, corrections, reference]);
  assert.deepEqual(rows.map(({ price }) => price), [2599, 3999, 3999]);
  assert.equal(rows[0].reference, reference);
  assert.equal(rows[1].reference, undefined);
});

test('a tag de menor preço compara centavos e ignora releituras e correções', () => {
  const reference = { date: '2026-10-12', price: 4000, source: 'Fonte', url: 'https://example.com/oferta' };
  const correction = { ...reference, price: 999, correctionUrl: 'https://example.com/correcao' };
  const timeline = priceTimeline([[second, 3999, 7999]], third, [reference, correction]);
  const comparison = compareOfferPrice(timeline, 3999, second);
  assert.equal(comparison.kind, 'new-low');
  assert.equal(comparison.point.reference, reference);
  assert.equal(compareOfferPrice(timeline.slice(1), 3999, second), null);
  assert.equal(compareOfferPrice(timeline, 3999, NaN), null);
});

test('a tag de retorno exige um aumento registrado entre as ofertas', () => {
  const previous = { time: first, price: 3999 };
  const higher = { time: second, price: 7999 };
  const current = { time: third, price: 3999 };
  assert.deepEqual(compareOfferPrice([previous, higher, current], 3999, third), { kind: 'back-to-low', point: previous });
  assert.equal(compareOfferPrice([previous, current], 3999, third), null);
});

test('uma queda anterior abaixo do preço atual impede a tag, mesmo na promoção atual', () => {
  const regular = { time: first, price: 7999 };
  const lower = { time: second, price: 2999 };
  const current = { time: third, price: 3999 };
  for (const startsAt of [second, third]) {
    assert.deepEqual(compareOfferPrice([regular, lower, current], 3999, startsAt), { kind: 'was-lower', point: lower });
  }
});

test('uma fonte com data sem hora não comprova um preço anterior no dia de início', () => {
  const archive = { date: '2026-11-02', price: 7999, source: 'Fonte', url: 'https://example.com/oferta' };
  const timeline = priceTimeline([[third, 3999, 7999]], third, [archive]);
  assert.equal(compareOfferPrice(timeline, 3999, second), null);
});

test('a primeira promoção de um jogo que só foi visto a preço cheio não ganha a tag de menor preço', () => {
  const timeline = priceTimeline([[first, 32990, 32990], [second, 23093, 32990]], third);
  assert.equal(compareOfferPrice(timeline, 23093, second), null);
});

test('quem já teve promoção ganha a tag mesmo se o preço cheio caiu até o valor dela', () => {
  const timeline = priceTimeline([[first, 345, 1095], [second, 345, 345], [third, 241, 345]], third);
  assert.equal(compareOfferPrice(timeline, 241, third)?.kind, 'new-low');
});

test('a marca do jogo incluído à mão continua depois de uma nova leitura', () => {
  const history = recordPrices({}, { checkedAt: first, games: [game] }, []);
  history[slug].chosen = true;
  recordPrices(history, { checkedAt: second, games: [{ ...game, price: 29.99 }] }, []);
  assert.equal(history[slug].chosen, true);
});
