import { writeFile, rename } from 'node:fs/promises';
import { productsIn, indexPath } from './eshop.mjs';

const source = 'https://www.nintendo.com/pt-br/store/sitemap.xml';
const response = await fetch(source, { signal: AbortSignal.timeout(30000) });
if (!response.ok) throw new Error('Não foi possível consultar o catálogo da Nintendo.');
const slugs = productsIn(await response.text());
if (slugs.length < 1000) throw new Error('Índice incompleto. A versão anterior foi mantida.');
const temp = new URL('./eshop.tmp', indexPath);
await writeFile(temp, slugs.join('\n') + '\n');
await rename(temp, indexPath);
console.log(`${slugs.length} produtos de Switch e Switch 2 no índice.`);
