import { timingSafeEqual } from 'node:crypto';

const encoder = new TextEncoder();
const uuid = '[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const start = new RegExp(`^/start (${uuid})$`, 'i');

Deno.serve(async request => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const expected = Deno.env.get('TELEGRAM_WEBHOOK_SECRET');
  const provided = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';
  const given = encoder.encode(provided);
  const secret = encoder.encode(expected || '');
  if (!expected || given.length !== secret.length || !timingSafeEqual(given, secret)) {
    return new Response(null, { status: 401 });
  }

  const update = await request.json().catch(() => null);
  const message = update?.message;
  const code = typeof message?.text === 'string' && message.text.match(start)?.[1];
  const chat = message?.chat;
  if (!code || chat?.type !== 'private' || !Number.isSafeInteger(chat.id) || chat.id <= 0) {
    return new Response(null, { status: 204 });
  }

  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
    const key = keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const url = Deno.env.get('SUPABASE_URL');
    if (!url || !key) return new Response(null, { status: 503 });
    const response = await fetch(`${url}/rest/v1/rpc/telegram_vincular`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_codigo: code, p_chat: chat.id }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return new Response(null, { status: 503 });
    const connected = await response.json() === true;
    return Response.json({
      method: 'sendMessage',
      chat_id: chat.id,
      text: connected
        ? 'Telegram conectado ao Zexy Games. Você receberá avisos quando seus jogos seguidos entrarem em promoção.'
        : 'Este link já foi usado ou venceu, ou este Telegram está ligado a outra conta do Zexy. Confira a conexão ou gere outro link em https://zexy.com.br/minha-conta/',
    });
  } catch {
    return new Response(null, { status: 503 });
  }
});
