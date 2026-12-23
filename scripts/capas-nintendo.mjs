import { readFile, rename, writeFile } from 'node:fs/promises';
import { adultList, adultListPath } from './adulto.mjs';
import { indexPath } from './eshop.mjs';
import { catalogCovers, publishedCatalog } from './promocoes.mjs';

// A busca do site alcança o catálogo inteiro da Nintendo, e a maior parte dele não tem ficha.
// Este roteiro guarda a capa de cada produto, para a busca mostrar esses jogos com a capa.
const path = new URL('../src/data/capas-nintendo.txt', import.meta.url);
const lines = async file => (await readFile(file, 'utf8').catch(() => '')).split('\n').filter(Boolean);
const [previous, index, listed] = await Promise.all([lines(path), lines(indexPath), lines(adultListPath)]);
const records = await publishedCatalog();
const covers = catalogCovers(records);
// Uma leitura pela metade não pode tirar a capa de quem já tinha.
if (covers.size < 1000 || covers.size < previous.length * 0.95) {
  throw new Error(`Leitura incompleta, com ${covers.size} capas (antes, ${previous.length}). A versão anterior foi mantida.`);
}
// O catálogo traz a editora, que o índice da busca não tem. O jogo erótico que só ela entrega sai do índice
// aqui, e a lista impede a coleta de trazê-lo de volta. A lista só cresce: se a loja deixar de informar a
// editora, ninguém volta para a busca por isso.
const adults = [...new Set([...listed, ...adultList(records)])].sort();
const barred = new Set(adults);
const kept = index.filter(slug => !barred.has(slug));

// Em ordem alfabética, um jogo novo muda uma linha do arquivo, e não o arquivo inteiro.
const files = [
  [path, [...covers].map(([slug, cover]) => `${slug}\t${cover}`).sort()],
  [adultListPath, adults],
  ...kept.length < index.length ? [[indexPath, kept]] : [],
];
// Os três arquivos mudam juntos: primeiro todos são gravados ao lado, e só então trocados.
const pending = await Promise.all(files.map(async ([file, rows]) => {
  const temp = new URL(`${file.href}.tmp`);
  await writeFile(temp, rows.join('\n') + '\n');
  return [temp, file];
}));
for (const [temp, file] of pending) await rename(temp, file);
console.log(`${covers.size} capas do catálogo da Nintendo (antes, ${previous.length}).`);
if (kept.length < index.length) console.log(`${index.length - kept.length} jogos eróticos saíram do índice da busca.`);
