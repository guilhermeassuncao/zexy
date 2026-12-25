import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { busiestEnd, eshopCalendar, lastDay, steamDates } from '../src/lib/agenda.js';

test('a promoção da Steam sai da agenda só depois do último dia', () => {
  const names = date => steamDates(Date.parse(date)).map(sale => [sale.name, sale.running]);
  assert.deepEqual(names('2026-12-23T12:00:00Z')[0], ['Promoção de Fim de Ano', true]);
  assert.deepEqual(names('2027-01-05T02:59:00Z')[0], ['Promoção de Fim de Ano', true]);
  assert.deepEqual(names('2027-01-05T03:01:00Z')[0], ['Promoção de Outono', false]);
  assert.deepEqual(names('2028-01-01T12:00:00Z'), []);
});

test('o último dia do maior grupo de ofertas sai no horário de Brasília, e a madrugada conta para a véspera', () => {
  const offers = ['2027-01-08T02:00:00Z', '2027-01-08T07:59:59Z', '2027-01-07T20:00:00Z', '2027-01-09T12:00:00Z'].map(endsAt => ({ endsAt }));
  assert.deepEqual(busiestEnd(offers), { day: '2027-01-07', count: 3 });
  assert.equal(busiestEnd([]), null);
});

test('o cartão mostra o último dia inteiro da oferta, na página montada e no navegador', () => {
  const source = readFileSync(new URL('../public/seguindo.js', import.meta.url), 'utf8');
  const { lastDay: inBrowser, dayAndMonth } = runInNewContext(source + '\n({ lastDay, dayAndMonth })');
  // A eShop encerra às 4h59, o Xbox às 6h59, e a Steam às 15h.
  for (const [endsAt, day] of [['2027-01-04T07:59:59Z', '03/01'], ['2027-01-08T09:59:59Z', '07/01'], ['2027-01-04T18:00:00Z', '04/01'], ['2027-01-05T02:59:59Z', '04/01']]) {
    assert.equal(dayAndMonth.format(lastDay(endsAt)), day);
    assert.equal(dayAndMonth.format(inBrowser(endsAt)), day);
  }
  assert.match(source, /`Até \$\{dayAndMonth\.format\(lastDay\(game\.endsAt\)\)\}`/);
  assert.doesNotMatch(source, /dayAndMonth\.format\(new Date/);
});

test('o calendário da eShop começa pela promoção no ar e segue pela próxima a voltar', () => {
  const names = date => eshopCalendar(Date.parse(date)).map(sale => sale.name);
  const now = eshopCalendar(Date.parse('2026-12-25T12:00:00Z'));
  assert.deepEqual([now[0].name, now[0].running, now[0].month], ['Promoção de fim de ano', true, 'dezembro']);
  // A promoção acaba na madrugada do dia 4: o último dia inteiro é o 3, como nos cartões. No Dia do Mario, 16 vira 15.
  assert.deepEqual([now[0].last, now[1].last], ['2027-01-03', '2026-03-15']);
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
