import assert from 'node:assert/strict';
import { test } from 'node:test';
import { promotionImage, boxTemplate } from '../scripts/modelo-aviso-telegram.mjs';
import { boxAlerts } from '../src/lib/avisos-fisicos.js';
import { boxAlert, boxRecord, recordBoxes } from '../src/lib/historico-fisico.js';
import { boxFinder, boxKey } from '../src/lib/shopee.js';

const seen = (date, price, store = 'Shopee', name = 'PS5') => ({ console: name, store, price, seenAt: Date.parse(`${date}T11:00:00Z`) });
const historyOf = (...list) => recordBoxes({}, list.map(item => ['jogo', [item]])).jogo.PS5;
const at = date => Date.parse(`${date}T15:00:00Z`);

test('o histórico só cresce quando o preço muda, e a leitura repetida ou antiga não mexe nele', () => {
  const history = {};
  const read = (...args) => recordBoxes(history, [['jogo', [seen(...args)]]]);
  read('2027-01-01', 200);
  read('2027-01-02', 200);
  read('2027-01-02', 200);
  read('2027-01-03', 150);
  read('2027-01-01', 90);
  read('2027-01-03', 180, 'KaBuM!');
  assert.deepEqual(history, { jogo: { PS5: { Shopee: [['2027-01-01', '2027-01-02', 20000], ['2027-01-03', '2027-01-03', 15000]], 'KaBuM!': [['2027-01-03', '2027-01-03', 18000]] } } });
  // 23h30 em Brasília ainda é o mesmo dia.
  assert.equal(recordBoxes({}, [['a', [{ ...seen('2027-01-01', 1), seenAt: Date.parse('2027-01-02T02:30:00Z') }]]]).a.PS5.Shopee[0][0], '2027-01-01');
});

test('o cartão diz quando o preço é o menor já visto, ou qual foi ele', () => {
  const fell = historyOf(seen('2027-01-01', 200), seen('2027-01-05', 150));
  assert.deepEqual(boxRecord(fell, 150), { kind: 'lowest' });
  assert.deepEqual(boxRecord(historyOf(seen('2027-01-01', 200), seen('2027-01-05', 150), seen('2027-01-06', 149)), 149), { kind: 'lowest' });
  assert.deepEqual(boxRecord(historyOf(seen('2027-01-01', 150), seen('2027-01-02', 150), seen('2027-01-05', 200)), 200), { kind: 'was-lower', price: 150, day: '2027-01-02' });
  assert.equal(boxRecord(historyOf(seen('2027-01-01', 200), seen('2027-01-09', 200)), 200), null, 'o preço que nunca mudou não diz nada');
  assert.equal(boxRecord(historyOf(seen('2027-01-01', 199), seen('2027-01-09', 200)), 200), null, 'diferença de centavos não conta');
  assert.equal(boxRecord(historyOf(seen('2027-01-01', 200), seen('2027-01-01', 300, 'KaBuM!')), 200), null, 'duas lojas com preços diferentes não são uma queda');
  assert.equal(boxRecord(undefined, 200), null);
});

test('o aviso espera um mês de preços e só sai numa queda de 10% abaixo do menor já visto', () => {
  const alertOf = (list, price, day) => boxAlert(historyOf(...list), price, at(day));
  const month = [seen('2027-01-01', 200), seen('2027-02-04', 200)];
  assert.deepEqual(alertOf([...month, seen('2027-02-05', 170)], 170, '2027-02-05'), { since: '2027-02-05T12:00:00.000Z', previous: 200, lowest: 200 });
  assert.equal(alertOf([...month, seen('2027-02-05', 170), seen('2027-02-06', 170)], 170, '2027-02-06').since, '2027-02-05T12:00:00.000Z', 'no dia seguinte, é o mesmo aviso');
  assert.equal(alertOf([...month, seen('2027-02-05', 170), seen('2027-02-10', 170)], 170, '2027-02-10'), null, 'a queda antiga não é novidade');
  assert.equal(alertOf([...month, seen('2027-02-05', 185)], 185, '2027-02-05'), null, 'caiu menos de 10%');
  assert.equal(alertOf([seen('2027-01-20', 200), seen('2027-02-05', 100)], 100, '2027-02-05'), null, 'menos de um mês de preços');
  assert.equal(alertOf([seen('2027-01-01', 170), seen('2027-01-02', 200), seen('2027-02-04', 200), seen('2027-02-05', 170)], 170, '2027-02-05'), null, 'só empatou com o menor');
  assert.equal(alertOf([...month, seen('2027-02-04', 160, 'KaBuM!'), seen('2027-02-05', 170)], 170, '2027-02-05'), null, 'a outra loja já teve menor');
});

const day = '2027-02-05';
const offer = (name, cents) => ({ titulo: 'Jogo', loja: 'Loja', formato: 'Mídia física', console: name, preco_centavos: cents, avisos: [],
  afiliado: 'https://s.shopee.com.br/abc', visto_em: `${day}T11:00:00Z`, vence_em: '2027-02-06T23:00:00Z' });
const editions = { 'hades-steam': { title: 'Hades', category: 'game' }, 'hades-xbox': { title: 'Hades™', category: 'game' }, 'hades-switch': { title: 'Hades', category: 'game' } };

test('quem segue recebe só o console que joga, e as fichas do mesmo jogo têm o mesmo aviso', () => {
  const found = { ofertas: { 'hades-steam': [offer('PS5', 9000), offer('Xbox', 9000)] } };
  const boxes = boxFinder(found, {}, editions, at(day));
  assert.deepEqual(boxes.all().map(([key, list]) => [key, list.map(box => box.console)]), [['hades', ['Xbox', 'PS5']]]);
  for (const slug of Object.keys(editions)) assert.equal(boxKey(slug, editions[slug]), 'hades');
  const history = recordBoxes({}, ['2027-01-01', '2027-02-04'].flatMap(date => ['PS5', 'Xbox'].map(name => ['hades', [seen(date, 150, 'Shopee', name)]])));
  recordBoxes(history, boxes.all());
  const alerts = boxAlerts([...Object.keys(editions), 'fora-do-site-switch'], { found, guides: {}, editions, history, now: at(day) });
  assert.deepEqual(alerts.map(({ slug, key, box }) => [slug, key, box.price]), [['hades-steam', 'caixa PS5: hades', 90], ['hades-xbox', 'caixa Xbox: hades', 90]]);
});

test('o aviso da caixa leva ao Zexy, e nunca ao link de afiliado', async () => {
  const [box] = boxFinder({ ofertas: { 'hades-steam': [offer('PS5', 9000)] } }, {}, editions, at(day)).ofPage('hades-steam');
  const template = boxTemplate('hades-steam', 'Hades <II>', box, { previous: 150, lowest: 140 });
  assert.match(template.caption, /<b>Hades &lt;II&gt;<\/b>\nMídia física · PS5/);
  assert.match(template.caption, /90,00<\/b>.*140,00\nNa Loja, pela Shopee/);
  assert.equal(template.percent, 40);
  assert.deepEqual(template.buttons.inline_keyboard.flat().map(({ url }) => new URL(url).host), ['zexy.com.br', 'zexy.com.br']);
  assert.doesNotMatch(JSON.stringify(template), /shopee\.com|shope\.ee|awin/);
  assert.equal(await promotionImage({ id: '1', cover: null }, template), null, 'sem capa, sai só o texto');
});
