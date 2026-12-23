import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { changedPages, key, notices } from '../scripts/indexnow.mjs';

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

test('uma mudança no site inteiro sai em lotes de até 10 mil, sem perder página', t => {
  const folder = mkdtempSync(join(tmpdir(), 'zexy-indexnow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const files = ['antes.xml', 'depois.xml'].map((name, date) => {
    writeFileSync(join(folder, name), sitemap(Array.from({ length: 20_001 }, (_, i) => [`https://zexy.com.br/${i}/`, String(date)])));
    return join(folder, name);
  });
  const script = new URL('../scripts/indexnow.mjs', import.meta.url).pathname;
  const send = (...args) => execFileSync(process.execPath, [script, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const batches = send(...files).trimEnd().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(batches.map(({ urlList }) => urlList.length), [10_000, 10_000, 1]);
  assert.equal(new Set(batches.flatMap(({ urlList }) => urlList)).size, 20_001);
  for (const batch of batches) assert.deepEqual([batch.host, batch.key, batch.keyLocation], ['zexy.com.br', key, `https://zexy.com.br/${key}.txt`]);
  assert.equal(send(files[0], files[0]), '', 'sem mudança, o arquivo fica vazio e a publicação não avisa ninguém');
  assert.deepEqual(notices([]), []);
});

test('a chave publicada no site é a mesma do aviso', () => {
  assert.equal(readFileSync(new URL(`../public/${key}.txt`, import.meta.url), 'utf8'), key);
});
