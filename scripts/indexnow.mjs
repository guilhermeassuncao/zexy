// Separa as páginas que mudaram desde a última publicação, para avisar o Bing e os outros buscadores do IndexNow.
// Uso: node scripts/indexnow.mjs <sitemap no ar> <sitemap novo> > aviso.json
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// A chave é pública por regra do IndexNow: ela só prova que quem avisa controla o site.
export const key = 'debd2971490abaeddd203a04d24b8b9c';
const limit = 10_000;

export function readSitemap(xml) {
  return new Map([...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g)].map(([, url, date]) => [url, date]));
}

export function changedPages(before, after) {
  const old = readSitemap(before);
  const pages = readSitemap(after);
  // Uma resposta de erro no lugar do sitemap faria todas as páginas parecerem novas.
  if (!old.size || !pages.size) throw new Error('Um dos sitemaps está vazio.');
  return [...pages].filter(([url, date]) => !old.has(url) || old.get(url) !== date).map(([url]) => url)
    .concat([...old.keys()].filter(url => !pages.has(url))).slice(0, limit);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const urlList = changedPages(readFileSync(process.argv[2], 'utf8'), readFileSync(process.argv[3], 'utf8'));
  console.error(`${urlList.length} páginas mudaram.`);
  const host = new URL('https://zexy.com.br').host;
  if (urlList.length) process.stdout.write(JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }));
}
