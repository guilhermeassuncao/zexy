import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanLinks } from '../../scripts/enderecos.mjs';

const versions = new Map();

/**
 * Entra na conta da versão. Trocar este número muda o endereço de todos os arquivos pedidos por aqui, sem mudar o conteúdo.
 * O 2 é de 25/12/2026: até esse dia o navegador guardava por um ano, e quem abriu o site durante uma publicação
 * podia ter ficado com um arquivo velho no endereço do novo.
 */
const round = '2';

/**
 * O arquivo de `public/` com a versão do conteúdo no endereço, como `portal.css?v=1a2b3c4d5e`.
 * O navegador guarda esses arquivos por 5 minutos (`public/_headers`), e o endereço novo o faz baixar na hora.
 * Por isso toda página precisa pedir o arquivo por aqui: um endereço sem a versão mostraria a cópia velha nesse prazo.
 */
export function versioned(file, folder = join(process.cwd(), 'public')) {
  const key = join(folder, file);
  if (!versions.has(key)) {
    // A publicação limpa os links dos scripts depois da montagem. A versão acompanha o texto que vai ao ar.
    const hash = createHash('sha256').update(round).update(cleanLinks(readFileSync(key, 'utf8'))).digest('hex').slice(0, 10);
    versions.set(key, `${file}?v=${hash}`);
  }
  return versions.get(key);
}
