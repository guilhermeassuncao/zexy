import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanLinks } from '../../scripts/enderecos.mjs';

const versions = new Map();

/**
 * O arquivo de `public/` com a versão do conteúdo no endereço, como `portal.css?v=1a2b3c4d5e`.
 * O navegador guarda esses arquivos por um ano (`public/_headers`) e só baixa de novo quando o conteúdo muda.
 * Por isso toda página precisa pedir o arquivo por aqui: um endereço sem a versão ficaria velho no navegador.
 */
export function versioned(file, folder = join(process.cwd(), 'public')) {
  const key = join(folder, file);
  if (!versions.has(key)) {
    // A publicação limpa os links dos scripts depois da montagem. A versão acompanha o texto que vai ao ar.
    const hash = createHash('sha256').update(cleanLinks(readFileSync(key, 'utf8'))).digest('hex').slice(0, 10);
    versions.set(key, `${file}?v=${hash}`);
  }
  return versions.get(key);
}
