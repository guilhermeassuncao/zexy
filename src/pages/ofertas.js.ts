import { getOffers } from '../lib/vitrine';
import { compactOffers } from '../lib/busca.js';
import catalogue from '../data/offers.json';

export async function GET() {
  const payload = compactOffers(await getOffers(), catalogue.checkedAt);
  return new Response(`window.zexyOffers=${JSON.stringify(payload)};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
