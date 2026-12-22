import type { APIRoute } from 'astro';
import history from '../data/historico.json';
import { byInitial } from '../lib/indice.js';

export const GET: APIRoute = ({ site }) => {
  const paths = [
    '/', '/guias/jogos-switch-ate-50-reais/', '/como-funciona/', '/privacidade/',
    ...byInitial(history).map(([initial]) => `/catalogo/${initial}/`),
    ...Object.keys(history).map(slug => `/jogos/${encodeURIComponent(slug)}/`),
  ];
  const urls = paths.map(path => `  <url><loc>${new URL(path, site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
