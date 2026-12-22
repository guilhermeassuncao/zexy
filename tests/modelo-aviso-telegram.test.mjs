import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { promotionImage, promotionSender, promotionTemplate } from '../scripts/modelo-aviso-telegram.mjs';

const slug = 'jogo-de-teste-switch-2';
const game = {
  id: '70010000105851', title: 'Jogo <teste> & companhia', price: 44.99, regularPrice: 59.99,
  endsAt: '2027-01-04T07:59:59Z',
};
const template = promotionTemplate(slug, game);

test('o aviso inclui a edição, os preços, o prazo e botões com URLs HTTPS', async () => {
  assert.match(template.caption, /<b>Jogo &lt;teste&gt; &amp; companhia<\/b>/);
  assert.match(template.caption, /Nintendo Switch 2/);
  assert.match(template.caption, /44,99<\/b>.*<s>R\$\s*59,99<\/s>.*−25%/);
  assert.match(template.caption, /04\/01\/2027/);
  assert.match(template.buttons.inline_keyboard[0][0].url, /nintendo\.com\/pt-br\/store\/products\/jogo-de-teste-switch-2\/$/);
  assert.equal(template.buttons.inline_keyboard[1][0].url, 'https://zexy.com.br/#seguindo');
  const image = await promotionImage(game, template);
  assert(image && image.length < 10 * 1024 * 1024);
  const { format, width, height } = await sharp(image).metadata();
  assert.deepEqual({ format, width, height }, { format: 'jpeg', width: 960, height: 808 });
});

test('depois da primeira entrega, o Telegram recebe o identificador da foto em vez de outro upload', async () => {
  const calls = [];
  const send = promotionSender(async (method, body) => {
    calls.push({ method, body });
    return { ok: true, result: { photo: [{ file_id: 'foto-confirmada' }] } };
  }, template, game);
  await send(101);
  await send(102);
  assert.deepEqual(calls.map(({ method }) => method), ['sendPhoto', 'sendPhoto']);
  assert.equal(calls[0].body.get('photo').type, 'image/jpeg');
  assert.equal(calls[0].body.get('caption'), template.caption);
  assert.deepEqual(JSON.parse(calls[0].body.get('reply_markup')), template.buttons);
  assert.equal(calls[1].body.get('photo'), 'foto-confirmada');
});

test('o bot mantém o aviso em texto quando falta capa ou o Telegram recusa a foto', async () => {
  for (const scenario of [game, { ...game, id: '70010000000001', cover: null }]) {
    const calls = [];
    const send = promotionSender(async (method, body) => {
      calls.push(method);
      if (method === 'sendPhoto') return { ok: false, error_code: 400 };
      assert.equal(body.text, template.caption);
      assert.deepEqual(body.reply_markup, template.buttons);
      return { ok: true };
    }, template, scenario);
    assert.deepEqual(await send(101), { ok: true });
    assert.deepEqual(calls, scenario === game ? ['sendPhoto', 'sendMessage'] : ['sendMessage']);
  }
});

test('limite de envio ou resposta desconhecida não provocam um segundo aviso', async () => {
  for (const response of [null, { ok: false, error_code: 429 }]) {
    const calls = [];
    const send = promotionSender(async method => { calls.push(method); return response; }, template, game);
    assert.equal(await send(101), response);
    assert.deepEqual(calls, ['sendPhoto']);
  }
});
