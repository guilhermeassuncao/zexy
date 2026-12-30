import type { APIRoute } from 'astro';
import catalogue from '../data/offers.json';
import { gearPages } from '../lib/acessorios';
import { subscriptions } from '../lib/assinaturas';
import { giftCards } from '../lib/cartoes';
import { collections } from '../lib/colecoes';
import { editions } from '../lib/edicoes';
import { guides } from '../lib/guias';
import { devices } from '../lib/controles';
import { byInitial } from '../lib/indice.js';
import { lists } from '../lib/listas.js';
import { tops } from '../lib/melhores';
import { boxConsoles, boxPath } from '../lib/midia-fisica.js';
import { getSeries } from '../lib/series';
import { eshopGuide, saleThemes, switchGuide } from '../lib/temas.js';
import { checkedAt } from '../lib/vitrine';

// O Google só leva a data a sério quando ela acompanha uma mudança de verdade. Por isso a ficha usa
// a última troca de preço, e não a da coleta, e as páginas de texto ficam sem data.
export const GET: APIRoute = async ({ site }) => {
  const collected = { nintendo: catalogue.checkedAt, xbox: collections.xbox.checkedAt, steam: collections.steam.checkedAt };
  const pages: [path: string, changedAt?: number][] = [
    ['/', checkedAt], ['/jogos/', checkedAt], [switchGuide, collected.nintendo], ['/guias/proximas-promocoes/', checkedAt], [eshopGuide], ['/como-funciona/'], ['/sobre/'], ['/privacidade/'],
    ['/consoles/'], ...guides.map((guide): [string] => [`/consoles/${guide.slug}/`]),
    [boxPath()], ...boxConsoles.map(({ slug }): [string] => [boxPath(slug)]),
    ['/controles/'], ...devices.map((device): [string] => [`/controles/${device.slug}/`]),
    ['/acessorios/'], ...gearPages.map((page): [string] => [`/acessorios/${page.slug}/`]),
    ['/assinaturas/'], ...subscriptions.map((sub): [string] => [`/assinaturas/${sub.slug}/`]),
    ['/listas/', checkedAt], ...lists.map(({ path, store }): [string, number] => [path, store ? collected[store.key] : checkedAt]),
    ...tops.map(({ path }): [string, number] => [path, checkedAt]),
    ...(await getSeries()).map(({ path, store }): [string, number] => [path, store ? collected[store.key] : checkedAt]),
    ['/gift-cards/'], ...giftCards.map((card): [string] => [`/gift-cards/${card.slug}/`]),
    ...saleThemes(editions).map(({ path, store }): [string, number] => [path, collected[store.key]]),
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
