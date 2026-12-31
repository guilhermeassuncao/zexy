import { readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { recordBoxes } from '../src/lib/historico-fisico.js';
import { boxFinder } from '../src/lib/shopee.js';

const data = file => new URL(`../src/data/${file}`, import.meta.url);
const readData = async file => JSON.parse(await readFile(data(file), 'utf8'));

/** Todas as fichas das três lojas, só com o que diz qual jogo é. */
export async function allEditions() {
  return Object.assign({}, ...await Promise.all(['historico', 'historico-xbox', 'historico-steam'].map(name => readData(`${name}.json`))));
}

export const readBoxHistory = () => readData('historico-fisico.json');

export async function writeBoxHistory(history) {
  const temp = data(`historico-fisico.${process.pid}.tmp`);
  // Um jogo por linha, para o Git guardar só o que mudou.
  const rows = Object.keys(history).sort().map(key => `  ${JSON.stringify(key)}: ${JSON.stringify(history[key])}`);
  await writeFile(temp, `{\n${rows.join(',\n')}\n}\n`);
  await rename(temp, data('historico-fisico.json'));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [found, guides, editions, history] = await Promise.all([readData('shopee.json'), readData('consoles.json'), allEditions(), readBoxHistory()]);
  const boxes = boxFinder(found, guides, editions, Date.now()).all();
  await writeBoxHistory(recordBoxes(history, boxes));
  console.log(`Preços de ${boxes.length} jogos em mídia física guardados. O histórico tem ${Object.keys(history).length}.`);
}
