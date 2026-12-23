// Tira o "index.html" dos links do site gerado. No código eles terminam assim para a página abrir direto do disco,
// mas no ar o endereço oficial é o da pasta, e a Cloudflare redirecionaria cada clique.
// Uso: node scripts/enderecos.mjs dist
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Só links relativos. O '/index.html' que o script da ficha compara com o endereço atual continua igual.
export const cleanLinks = text => text.replace(/((?:\.{1,2}\/)(?:[^"'`\s<>?#]*\/)?)index\.html/g, '$1');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = process.argv[2];
  let changed = 0;
  for (const file of readdirSync(folder, { recursive: true })) {
    if (!/\.(html|js)$/.test(file)) continue;
    const path = join(folder, file);
    const text = readFileSync(path, 'utf8');
    const clean = cleanLinks(text);
    if (clean === text) continue;
    writeFileSync(path, clean);
    changed += 1;
  }
  // Nenhuma troca quer dizer que os links mudaram de formato e este passo deixou de servir.
  if (!changed) throw new Error('Nenhum link terminado em index.html foi encontrado.');
  console.log(`${changed} arquivos com links limpos.`);
}
