import { checkedAt, getOffers } from '../lib/vitrine';
import { compactOffers } from '../lib/busca.js';

export async function GET() {
  const payload = compactOffers(await getOffers(), checkedAt);
  return new Response(`window.zexyOffers=${JSON.stringify(payload)};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
