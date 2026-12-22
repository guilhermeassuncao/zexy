import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { changedPages, key } from '../scripts/indexnow.mjs';

const sitemap = pages => `<urlset>\n${pages.map(([url, date]) => `  <url><loc>${url}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`;

test('só entram no aviso as páginas novas, alteradas ou retiradas', () => {
  const before = sitemap([['https://a.test/igual/', '1'], ['https://a.test/preco/', '1'], ['https://a.test/saiu/', '1'], ['https://a.test/texto/']]);
  const after = sitemap([['https://a.test/igual/', '1'], ['https://a.test/preco/', '2'], ['https://a.test/nova/', '2'], ['https://a.test/texto/']]);
  assert.deepEqual(changedPages(before, after), ['https://a.test/preco/', 'https://a.test/nova/', 'https://a.test/saiu/']);
  assert.deepEqual(changedPages(after, after), []);
});

test('uma página de erro no lugar do sitemap não vira aviso de site inteiro', () => {
  assert.throws(() => changedPages('<html>Erro</html>', sitemap([['https://a.test/', '1']])), /vazio/);
});

test('a chave publicada no site é a mesma do aviso', () => {
  assert.equal(readFileSync(new URL(`../public/${key}.txt`, import.meta.url), 'utf8'), key);
});
