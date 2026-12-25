import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conditions, includedPlans, offerOf, record, refreshMembers, sheetOf, showcase, slugFor, stillOnSale, trustworthy, withCategory, withoutTwins, withSlugs, withStart } from '../scripts/loja.mjs';
import { gamePattern } from '../src/lib/lojas.js';

const now = Date.parse('2026-12-22T12:00:00Z');

test('o endereço é único e não muda quando a loja troca o nome do jogo', () => {
  const [first, second] = withSlugs([{ id: 'AAAAAAAAAAAA', title: 'Pokémon & Cia: Edição' }, { id: 'BBBBBBBBBBBB', title: 'Pokemon Cia Edicao' }], {}, 'xbox');
  assert.equal(first.slug, 'pokemon-cia-edicao-xbox');
  assert.equal(second.slug, 'pokemon-cia-edicao-bbbbbbbbbbbb-xbox');
  assert.equal(withSlugs([{ id: 'AAAAAAAAAAAA', title: 'Outro nome' }], { [first.slug]: { id: 'AAAAAAAAAAAA' } }, 'xbox')[0].slug, first.slug);
  assert.equal(slugFor('東京', 'CCCCCCCCCCCC', 'xbox', new Set()), 'cccccccccccc-xbox');
  assert.match(slugFor('a'.repeat(300), 'CCCCCCCCCCCC', 'xbox', new Set()), gamePattern);
});

test('o começo da promoção é a primeira coleta que viu o preço', () => {
  const deal = { id: 'A', price: 10, regularPrice: 20, endsAt: '2027-01-07T09:59:59.000Z' };
  const [first] = withStart([deal], [], now);
  assert.equal(first.startsAt, new Date(now).toISOString());
  assert.equal(withStart([deal], [first], now + 1000)[0].startsAt, first.startsAt);
  assert.equal(withStart([{ ...deal, price: 9 }], [first], now + 1000)[0].startsAt, new Date(now + 1000).toISOString());
});

test('entrar ou sair de uma assinatura muda a oferta, mas não o histórico', () => {
  const deal = { id: 'A', slug: 'a-xbox', price: 10, regularPrice: 20, endsAt: '2027-01-07T09:59:59.000Z', title: 'A', cover: null, publisher: null, category: 'game', genres: [] };
  const included = { ...deal, plans: ['Game Pass Ultimate'] };
  assert.notDeepEqual(conditions([deal]), conditions([included]));
  assert.equal('plans' in offerOf(deal), false);
  assert.deepEqual(offerOf(included).plans, ['Game Pass Ultimate']);
  assert.equal('plans' in record({}, [included], new Map(), now)['a-xbox'], false);
});

test('a oferta que a lista esconde continua no site quando a página do jogo confirma o desconto', () => {
  const known = new Map([['A', { id: 'A', title: 'Jogo A' }], ['B', { id: 'B', title: 'Jogo B' }]]);
  const confirmed = new Map([
    ['A', { price: 10, regularPrice: 20, startsAt: '2026-12-20T00:00:00.000Z', endsAt: '2027-01-07T09:59:59.000Z', checkedAt: now }],
    ['B', { price: 20, regularPrice: 20, checkedAt: now }],
  ]);
  const [kept, ...rest] = stillOnSale(confirmed, known, [{ id: 'A', plans: ['EA Play'] }]);
  assert.deepEqual([kept.title, kept.price, kept.endsAt, kept.plans], ['Jogo A', 10, '2027-01-07T09:59:59.000Z', ['EA Play']]);
  assert.deepEqual(rest, []);
});

test('o desconto de assinante acompanha a loja e não some por uma falha de leitura', () => {
  const game = (id, endsAt) => ({ id, slug: `${id}-xbox`, price: 200, regularPrice: 200, offers: [{ plans: ['EA Play'], price: 180, ...(endsAt && { endsAt }) }] });
  const later = '2027-01-07T09:59:59.000Z';
  const current = new Map([['mudou', { price: 200, regularPrice: 200, offers: [{ plans: ['EA Play'], price: 100 }] }], ['acabou', { price: 200, regularPrice: 200, offers: [] }]]);
  const games = refreshMembers([game('mudou'), game('acabou'), game('sem-resposta', later), game('vencido', '2026-12-20T00:00:00.000Z')], current, now);
  assert.deepEqual(games.map(({ id, slug, offers }) => [id, slug, offers[0].price]), [['mudou', 'mudou-xbox', 100], ['sem-resposta', 'sem-resposta-xbox', 180]]);
});

test('um jogo sem capa na loja usa a primeira captura, sem repetir a imagem na galeria', () => {
  assert.deepEqual(sheetOf('A', { cover: null, screenshots: ['1', '2'] }, null), { id: 'A', cover: '1', screenshots: ['2'] });
  assert.deepEqual(sheetOf('A', { cover: null, screenshots: ['1'] }, 'capa da lista'), { id: 'A', cover: null, screenshots: ['1'] });
  assert.deepEqual(sheetOf('A', { cover: 'arte', screenshots: ['1'] }, null), { id: 'A', cover: 'arte', screenshots: ['1'] });
  assert.deepEqual(sheetOf('A', { cover: null, screenshots: [] }, null), { id: 'A', cover: null, screenshots: [] });
});

test('o pacote sem o jogo dentro vira DLC, e a melhoria continua melhoria', () => {
  const sheet = sheetOf('A', { cover: 'arte', screenshots: [], onlyExtras: true }, null);
  assert.equal(sheet.onlyExtras, true, 'a ficha guarda a marca para as próximas coletas');
  assert.equal(withCategory({ category: 'bundle' }, sheet).category, 'dlc');
  assert.equal(withCategory({ category: 'upgrade' }, sheet).category, 'upgrade');
  assert.equal(withCategory({ category: 'bundle' }, { id: 'A' }).category, 'bundle');
  assert.equal(withCategory({ category: 'game' }, undefined).category, 'game');
});

test('uma lista pela metade é recusada, e o fim confirmado das ofertas é aceito', () => {
  const previous = Array.from({ length: 10 }, (_, i) => ({ id: String(i), endsAt: '2027-01-07T09:59:59.000Z' }));
  assert.equal(trustworthy(previous, previous.slice(2), new Map(), now), true);
  assert.equal(trustworthy(previous, previous.slice(3), new Map(), now), false);
  const ended = new Map([['0', { price: 20, regularPrice: 20 }]]);
  assert.equal(trustworthy(previous, previous.slice(3), ended, now), true);
  assert.equal(trustworthy(previous, [], new Map(), Date.parse('2027-02-01T00:00:00Z')), true);
});

test('o teto da vitrine não faz as ofertas cortadas parecerem perdidas', () => {
  const deals = (count, prefix) => Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}`, endsAt: '2027-01-07T09:59:59.000Z' }));
  // Uma promoção grande troca os mais procurados, e as ofertas de antes continuam valendo.
  const previous = deals(3800, 'antes');
  const available = [...deals(3000, 'nova'), ...previous];
  const confirmed = new Map(previous.map(({ id }) => [id, { price: 10, regularPrice: 20 }]));
  assert.deepEqual(showcase(available, previous, confirmed, now, { most: 3800 }), available.slice(0, 3800));
  assert.equal(showcase(available.slice(0, 3000), previous, new Map(), now, { most: 3800 }), null, 'a lista pela metade continua recusada');
  assert.equal(showcase(available.slice(0, 3000), previous, new Map(), now, { most: 3800, accept: true }).length, 3000);
  assert.equal(showcase(available, previous, confirmed, now).length, 6800, 'loja sem teto');
});

test('o histórico guarda só mudanças de preço e não troca o jogo de um endereço', () => {
  const deal = { id: '9NB8Z7TGS7LB', title: 'NBA 2K27', cover: null, publisher: '2K', category: 'game', genres: [], price: 139.6, regularPrice: 349, slug: 'nba-2k27-xbox' };
  const history = record({}, [deal], new Map(), now);
  record(history, [deal], new Map(), now + 1000);
  assert.deepEqual(history['nba-2k27-xbox'].prices, [[now, 13960, 34900]]);
  assert.equal(history['nba-2k27-xbox'].checkedAt, now + 1000);
  record(history, [], new Map([[deal.id, { price: 349, regularPrice: 349, checkedAt: now + 2000 }]]), now + 2000);
  assert.deepEqual(history['nba-2k27-xbox'].prices.at(-1), [now + 2000, 34900, 34900]);
  assert.throws(() => record(history, [{ ...deal, id: 'ZZZZZZZZZZZZ' }], new Map(), now + 3000), /outro jogo/);
});

test('o jogo sem desconto com o nome de outra ficha da loja fica de fora', () => {
  const history = { 'screamride-xbox': { id: 'BZQTQH0MZ90H', title: 'ScreamRide' } };
  const found = [
    { id: 'BQ4M1XWXFKHB', title: 'Screamride™', offers: [] }, { id: 'BZQTQH0MZ90H', title: 'ScreamRide', offers: [] },
    { id: 'AAAAAAAAAAAA', title: 'Screamride', offers: [{ price: 10 }] }, { id: 'CCCCCCCCCCCC', title: 'Fable', offers: [] },
  ];
  assert.deepEqual(withoutTwins(found, history).map(({ id }) => id), ['BZQTQH0MZ90H', 'AAAAAAAAAAAA', 'CCCCCCCCCCCC']);
});

test('as assinaturas de um jogo sem oferta vêm do catálogo e valem até a próxima leitura dele', () => {
  const history = { 'psychonauts-2-xbox': { id: 'A' }, 'hades-xbox': { id: 'B' }, 'saiu-xbox': { id: 'C' }, 'fifa-xbox': { id: 'D' } };
  const previous = { games: [{ slug: 'hades-xbox', plans: ['Game Pass Premium'] }], included: { 'saiu-xbox': ['EA Play'] } };
  const catalog = new Map([['A', ['Game Pass Ultimate']], ['B', ['Game Pass Ultimate']], ['Z', ['EA Play']]]);
  assert.deepEqual(includedPlans(history, [{ slug: 'hades-xbox' }], previous, catalog), { 'psychonauts-2-xbox': ['Game Pass Ultimate'] }, 'a oferta já diz as dela, e o código sem ficha fica de fora');
  // Sem o catálogo, o jogo que saiu de promoção leva as que a oferta tinha.
  assert.deepEqual(includedPlans(history, [], previous), { 'hades-xbox': ['Game Pass Premium'], 'saiu-xbox': ['EA Play'] });
  assert.deepEqual(includedPlans(history, [], { games: [] }), {});
});

test('o pacote mais barato acompanha o preço e some quando a loja não o mostra mais', () => {
  const pack = { title: 'Pacote', price: 59.4, regularPrice: 99, url: 'https://store.steampowered.com/sub/132479/' };
  const deal = { id: '287700', slug: 'mgs-v-steam', title: 'MGS V', cover: null, publisher: null, category: 'game', genres: [], price: 129, regularPrice: 129 };
  const history = record({}, [{ ...deal, pack }], new Map(), now);
  assert.deepEqual(history['mgs-v-steam'].pack, pack);
  const read = (extra, time) => record(history, [], new Map([['287700', { price: 129, regularPrice: 129, checkedAt: time, ...extra }]]), time)['mgs-v-steam'];
  assert.equal(read({ pack: { ...pack, price: 50 } }, now + 1000).pack.price, 50);
  assert.equal('pack' in read({}, now + 2000), false);
  assert.equal('pack' in record({}, [deal], new Map(), now)['mgs-v-steam'], false);
});
