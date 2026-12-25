import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { findGame, readFeed } from '../scripts/ps-plus.mjs';
import { awaited, changeOf, lastDay, monthsAt } from '../src/lib/ps-plus.js';

const read = file => JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const at = text => Date.parse(`${text}-03:00`);
/** Um anúncio com a forma dos do blog da PlayStation. */
const post = ({ title, date, text, headings, link = 'https://blog.br.playstation.com/2026/11/25/jogos/' }) => `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate>
  <content:encoded><![CDATA[<p>${text}</p>${headings.map(heading => `<p><strong>Download the image</strong></p><h2 class="wp-block-heading">${heading}</h2><p>Texto.</p>`).join('')}
  <h2>Última chance para adicionar os jogos de antes</h2><p><strong>Jogo do mês passado | PS5</strong></p>]]></content:encoded></item>`;
const december = post({ title: 'Jogos Mensais PlayStation Plus de dezembro: Tony Hawk&#8217;s Pro Skater 3+4,  Amnesia: The Bunker', date: 'Wed, 25 Nov 2026 16:30:00 +0000',
  text: 'Os jogos ficam disponíveis de terça-feira, 1º de dezembro, até segunda-feira, 4 de janeiro.',
  headings: ['Tony Hawk&#8217;s Pro Skater 3+4 – Edição Cross-Gen | PS5, PS4', '<strong>Amnesia: The Bunker | PS4</strong>'] });

test('lê o mês, as datas, os jogos e os consoles do anúncio, sem os jogos do mês que acaba', () => {
  assert.deepEqual(readFeed(`<rss>${december}${post({ title: 'Skate Story chega ao Catálogo de Jogos PlayStation Plus no dia 8 de dezembro', date: 'Mon, 24 Nov 2025 17:01:41 +0000', text: '', headings: ['Skate Story | PS5', 'Outro | PS5'] })}</rss>`), [
    { month: '2026-12', from: '2026-12-01', until: '2027-01-04', source: 'https://blog.br.playstation.com/2026/11/25/jogos/',
      games: [{ title: 'Tony Hawk’s Pro Skater 3+4', runs: ['PS5', 'PS4'] }, { title: 'Amnesia: The Bunker', runs: ['PS4'] }] },
  ]);
});

test('o anúncio de janeiro sai em dezembro e é do ano seguinte', () => {
  const [january] = readFeed(post({ title: 'Jogos mensais PlayStation Plus para janeiro: A, B', date: 'Wed, 30 Dec 2026 16:30:00 +0000',
    text: 'De terça-feira, 5 de janeiro, a segunda-feira, 1º de fevereiro.', headings: ['A | PS5', 'B | PS4, PS5'] }));
  assert.deepEqual([january.month, january.from, january.until], ['2027-01', '2027-01-05', '2027-02-01']);
  // Sem a data final no texto, vale a véspera da troca seguinte.
  const [open] = readFeed(post({ title: 'Jogos mensais PlayStation Plus de janeiro: A, B', date: 'Wed, 30 Dec 2026 16:30:00 +0000', text: 'A partir de 5 de janeiro.', headings: ['A | PS5', 'B | PS5'] }));
  assert.equal(open.until, '2027-02-01');
});

test('o anúncio que mudou de forma fica de fora, em vez de entrar errado', () => {
  const base = { title: 'Jogos mensais PlayStation Plus para março: A, B', date: 'Wed, 24 Feb 2027 16:30:00 +0000', text: 'De 2 de março a 5 de abril.', headings: ['A | PS5', 'B | PS5'] };
  assert.equal(readFeed(post(base)).length, 1);
  for (const change of [{ headings: ['A', 'B'] }, { headings: ['A | PS5'] }, { text: 'Em breve.' }, { title: 'Novidades do PlayStation Plus' }, { link: 'https://exemplo.com/' }]) assert.deepEqual(readFeed(post({ ...base, ...change })), []);
});

test('sabe quando a troca acontece e qual mês falta', () => {
  assert.deepEqual(['2026-12', '2027-01', '2027-02', '2027-06'].map(changeOf), ['2026-12-01', '2027-01-05', '2027-02-02', '2027-06-01']);
  assert.equal(lastDay('2026-12'), '2027-01-04');
  const months = [{ month: '2026-12', from: '2026-12-01' }, { month: '2026-11', from: '2026-11-03' }];
  assert.equal(awaited(months, at('2026-12-28T23:00:00')), null);
  assert.deepEqual(awaited(months, at('2026-12-29T08:00:00')), { month: '2027-01', late: false });
  assert.deepEqual(awaited(months, at('2027-01-05T08:00:00')), { month: '2027-01', late: false });
  assert.deepEqual(awaited(months, at('2027-01-06T08:00:00')), { month: '2027-01', late: true });
});

test('o mês anunciado só vira o atual no dia da troca', () => {
  const months = [{ month: '2027-01', from: '2027-01-05' }, { month: '2026-12', from: '2026-12-01' }, { month: '2026-11', from: '2026-11-03' }];
  const names = now => { const { current, next, before } = monthsAt(months, now); return [current?.month, next?.month, before.length]; };
  assert.deepEqual(names(at('2027-01-04T23:59:00')), ['2026-12', '2027-01', 1]);
  assert.deepEqual(names(at('2027-01-05T00:01:00')), ['2027-01', undefined, 2]);
  assert.deepEqual(monthsAt([], at('2027-01-05T00:01:00')), { current: undefined, next: undefined, before: [] });
});

test('acha o mesmo jogo nas lojas do site, com o Xbox na frente', () => {
  const editions = Object.entries({ 'grounded-switch': { title: 'Grounded', category: 'game' }, 'grounded-xbox': { title: 'Grounded', category: 'game' }, 'grounded-2-xbox': { title: 'Grounded 2', category: 'game' },
    'mass-effect-xbox': { title: 'Mass Effect', category: 'game' }, 'mass-effect-legendary-edition-xbox': { title: 'Mass Effect™ Legendary Edition', category: 'bundle' },
    'skater-xbox': { title: 'Tony Hawk’s™ Pro Skater™ 3 + 4 - Edição Cross-Gen', category: 'game' }, 'skin-xbox': { title: 'Biomutant', category: 'dlc' } });
  assert.deepEqual(['Grounded Fully Yoked Edition', 'Mass Effect Legendary Edition', 'Tony Hawk’s Pro Skater 3+4', 'Biomutant'].map(title => findGame(title, editions)),
    ['grounded-xbox', 'mass-effect-legendary-edition-xbox', 'skater-xbox', undefined]);
});

test('os dados do site têm mês, datas em ordem e jogos com capa', () => {
  const { months } = read('ps-plus.json');
  assert.deepEqual(months.map(({ month }) => month), months.map(({ month }) => month).toSorted().reverse());
  for (const { month, from, until, source, games } of months) {
    assert.match(month, /^20\d\d-(?:0[1-9]|1[0-2])$/);
    assert.ok(from < until && from.startsWith(month), month);
    assert.ok(source.startsWith('https://blog.br.playstation.com/') && games.length >= 2, month);
  }
});
