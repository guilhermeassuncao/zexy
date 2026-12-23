import assert from 'node:assert/strict';
import { after, test } from 'node:test';

// A função roda no Deno do Supabase. Aqui, o mínimo dele para chamar a mesma função pelo Node.
const env = { TELEGRAM_WEBHOOK_SECRET: 'segredo', SUPABASE_URL: 'https://banco.test', SUPABASE_SERVICE_ROLE_KEY: 'teste' };
let handle;
globalThis.Deno = { env: { get: name => env[name] }, serve: handler => { handle = handler; } };
await import('../supabase/functions/telegram/index.js');
const realFetch = globalThis.fetch;
after(() => { globalThis.fetch = realFetch; delete globalThis.Deno; });

async function send(text, { answer = () => Response.json(true), type = 'private', secret = 'segredo' } = {}) {
  const calls = [];
  globalThis.fetch = async (url, { body }) => { calls.push([new URL(url).pathname.split('/').at(-1), JSON.parse(body)]); return answer(); };
  const response = await handle(new Request('https://bot.test/', { method: 'POST', headers: { 'X-Telegram-Bot-Api-Secret-Token': secret },
    body: JSON.stringify({ message: { text, chat: { id: 7, type } } }) }));
  return { calls, status: response.status, reply: response.status === 200 ? await response.json() : null };
}

test('/stop e /parar desligam os avisos da conversa e dizem como voltar', async () => {
  for (const text of ['/stop', '/parar', '/STOP', '/stop@ZexyBot', '/stop ']) {
    const { calls, reply } = await send(text);
    assert.deepEqual(calls, [['telegram_desvincular', { p_chat: 7 }]]);
    assert.deepEqual([reply.method, reply.chat_id], ['sendMessage', 7]);
    assert.match(reply.text, /os avisos pararam.*minha-conta/);
  }
  assert.match((await send('/stop', { answer: () => Response.json(false) })).reply.text, /não está conectado/);
});

test('o /start continua vinculando pelo código', async () => {
  const code = '01234567-89ab-cdef-0123-456789abcdef';
  const { calls, reply } = await send(`/start ${code}`);
  assert.deepEqual(calls, [['telegram_vincular', { p_codigo: code, p_chat: 7 }]]);
  assert.match(reply.text, /^Telegram conectado/);
  assert.match((await send(`/start ${code}`, { answer: () => Response.json(false) })).reply.text, /já foi usado ou venceu/);
});

test('outras mensagens, grupos e pedidos sem o segredo não chegam ao banco', async () => {
  for (const [text, options, status] of [['oi', {}, 204], ['/stopa', {}, 204], ['não quero /stop', {}, 204], [undefined, {}, 204],
    ['/stop', { type: 'group' }, 204], ['/stop', { secret: 'errado!' }, 401]]) {
    const result = await send(text, options);
    assert.deepEqual([result.status, result.calls], [status, []]);
  }
  assert.equal((await send('/stop', { answer: () => new Response(null, { status: 404 }) })).status, 503, 'o Telegram tenta de novo');
});
