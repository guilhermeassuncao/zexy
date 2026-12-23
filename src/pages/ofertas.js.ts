import { checkedAt, getMemberOffers, getOffers } from '../lib/vitrine';
import { compactOffers } from '../lib/busca.js';

export async function GET() {
  const payload = compactOffers(await getOffers(), checkedAt, await getMemberOffers());
  return new Response(`window.zexyOffers=${JSON.stringify(payload)};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
