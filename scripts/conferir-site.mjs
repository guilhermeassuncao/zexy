// Confere o site montado antes de ele ir ao ar. Só olha o que não pode falhar: arquivos essenciais, links internos
// e a versão no endereço dos arquivos que o navegador guarda por um ano.
// Uso: node scripts/conferir-site.mjs dist
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Os arquivos de `public/` com cache longo em `public/_headers`. Sem a versão, o navegador ficaria com a cópia velha. */
const cached = /(?:href|src)="([^"]*\/(?:portal|seguindo|jogo)\.(?:css|js))(\?[^"]*)?"/g;
const links = /<a\b[^>]*?\bhref="([^"]*)"/g;
const essential = ['index.html', '404.html', 'sitemap.xml', 'robots.txt', '_headers', '_redirects', 'portal.css', 'jogo.css'];

/** @param {string} html @param {string} file caminho dentro do site @param {Set<string>} files @returns {string[]} */
export function pageProblems(html, file, files) {
  const problems = [];
  for (const [, path, version] of html.matchAll(cached)) {
    if (!/^\?v=[0-9a-f]{10}$/.test(version ?? '')) problems.push(`${file}: ${path} sem a versão no endereço`);
  }
  for (const [, href] of html.matchAll(links)) {
    const path = href.replaceAll('&amp;', '&').split(/[?#]/)[0];
    if (!path || /^[a-z][a-z0-9+.-]*:|^\/\//i.test(path)) continue;
    const target = normalize(path.startsWith('/') ? path.slice(1) : join(dirname(file), path)).replace(/^\.$/, '');
    const found = files.has(target) || files.has(join(target, 'index.html')) || files.has(`${target.replace(/\/$/, '')}.html`);
    if (!found) problems.push(`${file}: link quebrado para ${href}`);
  }
  if (/<title>[^<]*(?:undefined|NaN)[^<]*<\/title>/.test(html)) problems.push(`${file}: título com valor vazio`);
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = process.argv[2];
  const files = new Set(readdirSync(folder, { recursive: true }).map(String));
  const problems = essential.filter(file => !files.has(file)).map(file => `falta o arquivo ${file}`);
  let pages = 0;
  for (const file of files) {
    if (!file.endsWith('.html')) continue;
    pages += 1;
    problems.push(...pageProblems(readFileSync(join(folder, file), 'utf8'), file, files));
  }
  if (problems.length) {
    console.error(problems.slice(0, 40).join('\n'));
    throw new Error(`${problems.length} problema(s) no site montado.`);
  }
  console.log(`${pages} páginas conferidas: links internos e versões dos arquivos em ordem.`);
}
