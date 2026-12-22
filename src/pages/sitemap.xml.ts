import type { APIRoute } from 'astro';
import catalogue from '../data/offers.json';
import history from '../data/historico.json';
import { byInitial } from '../lib/indice.js';
import { saleThemes } from '../lib/temas.js';

// O Google só leva a data a sério quando ela acompanha uma mudança de verdade. Por isso a ficha usa
// a última troca de preço, e não a da coleta, e as páginas de texto ficam sem data.
export const GET: APIRoute = ({ site }) => {
  const editions: Record<string, { title: string; prices: number[][] }> = history;
  const collected = catalogue.checkedAt;
  const pages: [path: string, changedAt?: number][] = [
    ['/', collected], ['/guias/jogos-switch-ate-50-reais/', collected], ['/como-funciona/'], ['/privacidade/'],
    ...saleThemes(history).map(({ path }): [string, number] => [path, collected]),
    ...byInitial(editions).map(([initial, games]): [string, number] => [
      `/catalogo/${initial}/`, Math.max(...games.map(({ slug }) => editions[slug].prices[0][0]))]),
    ...Object.entries(editions).map(([slug, { prices }]): [string, number] => [`/jogos/${encodeURIComponent(slug)}/`, prices.at(-1)![0]]),
  ];
  const urls = pages.map(([path, changedAt]) => `  <url><loc>${new URL(path, site)}</loc>${
    changedAt ? `<lastmod>${new Date(changedAt).toISOString()}</lastmod>` : ''}</url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
