import assert from 'node:assert/strict';
import { test } from 'node:test';
import { busiestEnd, eshopCalendar, steamDates } from '../src/lib/agenda.js';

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

test('o calendário da eShop começa pela promoção no ar e segue pela próxima a voltar', () => {
  const names = date => eshopCalendar(Date.parse(date)).map(sale => sale.name);
  const now = eshopCalendar(Date.parse('2026-12-25T12:00:00Z'));
  assert.deepEqual([now[0].name, now[0].running, now[0].month], ['Promoção de fim de ano', true, 'dezembro']);
  assert.deepEqual([now[1].name, now[1].running, now[1].month], ['Dia do Mario', false, 'março']);
  assert.equal(names('2027-03-10T12:00:00Z')[0], 'Dia do Mario');
  assert.equal(names('2027-12-26T12:00:00Z')[0], 'Promoção de fim de ano');
  assert.equal(names('2027-04-01T12:00:00Z')[0], 'Jogos independentes');
  assert.equal(names('2027-04-01T12:00:00Z').at(-1), 'Dia do Mario');
});

test('no dia em que a promoção da eShop acaba de madrugada, ela já não aparece no ar', () => {
  const [first] = eshopCalendar(Date.parse('2027-01-04T20:00:00Z'));
  assert.deepEqual([first.name, first.running], ['Dia do Mario', false]);
  assert.equal(eshopCalendar(Date.parse('2027-01-04T01:00:00Z'))[0].running, true);
});
