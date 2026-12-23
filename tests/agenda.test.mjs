import assert from 'node:assert/strict';
import { test } from 'node:test';
import { busiestEnd, steamDates } from '../src/lib/agenda.js';

test('a promoção da Steam sai da agenda só depois do último dia', () => {
  const names = date => steamDates(Date.parse(date)).map(sale => [sale.name, sale.running]);
  assert.deepEqual(names('2026-12-23T12:00:00Z')[0], ['Promoção de Fim de Ano', true]);
  assert.deepEqual(names('2027-01-05T02:59:00Z')[0], ['Promoção de Fim de Ano', true]);
  assert.deepEqual(names('2027-01-05T03:01:00Z')[0], ['Promoção de Outono', false]);
  assert.deepEqual(names('2028-01-01T12:00:00Z'), []);
});

test('o dia em que mais ofertas acabam sai no horário de Brasília', () => {
  const offers = ['2027-01-08T02:00:00Z', '2027-01-07T20:00:00Z', '2027-01-09T12:00:00Z'].map(endsAt => ({ endsAt }));
  assert.deepEqual(busiestEnd(offers), { day: '2027-01-07', count: 2 });
  assert.equal(busiestEnd([]), null);
});
