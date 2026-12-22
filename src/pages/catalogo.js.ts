import index from '../data/eshop.txt?raw';
import history from '../data/historico.json';

// A classic script also works when the static build opens via file://.
export function GET() {
  const slugs = index.trim().split('\n');
  const withDetails = slugs.flatMap((slug, position) => Object.hasOwn(history, slug) ? [position] : []);
  return new Response(`window.eshopIndex=${JSON.stringify(slugs)};window.eshopDetails=${JSON.stringify(withDetails)};`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
