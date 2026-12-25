import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { exampleGames, sendExamples } from '../scripts/exemplo-aviso.mjs';
import { storeOf, stores } from '../src/lib/lojas.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

// O banco só responde qual é a menor e a maior conversa entre as que seguem jogos.
const database = chats => ({ asked: [], from(table) {
  this.asked.push(table);
  return { select: () => ({ order: (field, { ascending }) => ({ limit: async () => ({
    data: [...chats].sort((a, b) => ascending ? a - b : b - a).slice(0, 1).map(chat_id => ({ chat_id })), error: null,
  }) }) }) };
} });

function bot() {
  const sent = [];
  // Sem a capa, o aviso sai só com o texto, e o teste não depende das lojas.
  globalThis.fetch = async () => new Response(null, { status: 404 });
  return { sent, telegram: async (method, body) => {
    sent.push({ method, chat: body instanceof FormData ? Number(body.get('chat_id')) : body.chat_id, text: body instanceof FormData ? body.get('caption') : body.text });
    return { ok: true, result: {} };
  } };
}

test('o exemplo traz uma promoção de cada loja, com capa e ainda no prazo', async () => {
  const games = await exampleGames(Date.now(), list => list[0]);
  assert.deepEqual(games.map(({ slug }) => storeOf(slug)), [stores.nintendo, stores.xbox, stores.steam]);
  for (const { game } of games) {
    assert.ok(game.title && game.cover && game.id);
    assert.ok(game.price > 0 && game.price < game.regularPrice && Date.parse(game.endsAt) > Date.now());
  }
  assert.ok(games.every(({ game }) => game.category), 'sem o tipo, o aviso de um DLC sai sem dizer que precisa do jogo');
  assert.deepEqual(await exampleGames(Date.parse('2999-01-01')), [], 'depois do prazo não há o que mostrar');
});

test('o exemplo vai só para a única conversa que segue jogos', async () => {
  const games = await exampleGames(Date.now(), list => list[0]);
  const { sent, telegram } = bot();
  const db = database([7, 7, 7]);
  assert.equal(await sendExamples({ telegram, db, games }), 3);
  assert.deepEqual(sent.map(({ chat }) => chat), [7, 7, 7]);
  assert.deepEqual(db.asked, ['telegram_seguimentos', 'telegram_seguimentos'], 'nenhum aviso é gravado');
  for (const [index, { text }] of sent.entries()) assert.ok(text.includes(storeOf(games[index].slug).name));
});

test('com mais de uma conversa, ou com nenhuma, o exemplo não sai sem a conversa do dono', async () => {
  const games = await exampleGames(Date.now(), list => list[0]);
  for (const chats of [[7, 8], []]) {
    const { sent, telegram } = bot();
    await assert.rejects(sendExamples({ telegram, db: database(chats), games }), /TELEGRAM_CHAT_DONO/);
    assert.deepEqual(sent, []);
  }
  const { sent, telegram } = bot();
  const db = database([7, 8]);
  assert.equal(await sendExamples({ telegram, db, owner: '9', games }), 3);
  assert.deepEqual([sent.map(({ chat }) => chat), db.asked], [[9, 9, 9], []], 'a conversa do dono dispensa a consulta');
  for (const owner of ['-100', 'abc', '0']) await assert.rejects(sendExamples({ telegram, db, owner, games }), /conversa privada/);
});
