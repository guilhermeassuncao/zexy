import { timingSafeEqual } from 'node:crypto';

const encoder = new TextEncoder();
const uuid = '[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const start = new RegExp(`^/start (${uuid})$`, 'i');
const stop = /^\/(?:stop|parar)(?:@\w+)?\s*$/i;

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
  const text = typeof message?.text === 'string' ? message.text : '';
  const code = text.match(start)?.[1];
  const leaving = stop.test(text);
  const chat = message?.chat;
  if ((!code && !leaving) || chat?.type !== 'private' || !Number.isSafeInteger(chat.id) || chat.id <= 0) {
    return new Response(null, { status: 204 });
  }

  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
    const key = keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const url = Deno.env.get('SUPABASE_URL');
    if (!url || !key) return new Response(null, { status: 503 });
    const response = await fetch(`${url}/rest/v1/rpc/${leaving ? 'telegram_desvincular' : 'telegram_vincular'}`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify(leaving ? { p_chat: chat.id } : { p_codigo: code, p_chat: chat.id }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return new Response(null, { status: 503 });
    const done = await response.json() === true;
    const answers = leaving ? [
      'Pronto, os avisos pararam. Seus jogos seguidos continuam salvos. Para voltar a receber, conecte o Telegram de novo em https://zexy.com.br/minha-conta/',
      'Este Telegram não está conectado ao Zexy Games, então você não recebe avisos por aqui. Para receber, conecte em https://zexy.com.br/minha-conta/',
    ] : [
      'Telegram conectado ao Zexy Games. Você receberá avisos quando seus jogos seguidos entrarem em promoção. Para parar, envie /stop.',
      'Este link já foi usado ou venceu, ou este Telegram está ligado a outra conta do Zexy. Confira a conexão ou gere outro link em https://zexy.com.br/minha-conta/',
    ];
    return Response.json({ method: 'sendMessage', chat_id: chat.id, text: answers[done ? 0 : 1] });
  } catch {
    return new Response(null, { status: 503 });
  }
});
