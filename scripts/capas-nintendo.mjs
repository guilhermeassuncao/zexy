import { readFile, rename, writeFile } from 'node:fs/promises';
import { catalogCovers, publishedCatalog } from './promocoes.mjs';

// A busca do site alcança o catálogo inteiro da Nintendo, e a maior parte dele não tem ficha.
// Este arquivo guarda a capa de cada produto, para a busca mostrar esses jogos com a capa.
const path = new URL('../src/data/capas-nintendo.txt', import.meta.url);
const previous = (await readFile(path, 'utf8').catch(() => '')).split('\n').filter(Boolean).length;
const covers = catalogCovers(await publishedCatalog());
// Uma leitura pela metade não pode tirar a capa de quem já tinha.
if (covers.size < 1000 || covers.size < previous * 0.95) {
  throw new Error(`Leitura incompleta, com ${covers.size} capas (antes, ${previous}). A versão anterior foi mantida.`);
}
// Em ordem alfabética, um jogo novo muda uma linha do arquivo, e não o arquivo inteiro.
const lines = [...covers].map(([slug, cover]) => `${slug}\t${cover}`).sort();
const temp = new URL('./capas-nintendo.tmp', path);
await writeFile(temp, lines.join('\n') + '\n');
await rename(temp, path);
console.log(`${covers.size} capas do catálogo da Nintendo (antes, ${previous}).`);
