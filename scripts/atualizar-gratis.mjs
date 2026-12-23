import { rename, writeFile } from 'node:fs/promises';
import { freeGames } from './gratis.mjs';

// Guarda os jogos que a Epic está dando de graça. Sem mudança, o arquivo continua igual e nada é publicado.
const target = new URL('../src/data/gratis.json', import.meta.url);
const temp = new URL(`../src/data/gratis.json.${process.pid}.tmp`, import.meta.url);
const games = await freeGames();
await writeFile(temp, `[${games.map(game => `\n  ${JSON.stringify(game)}`).join(',')}\n]\n`);
await rename(temp, target);
console.log(`${games.length} jogos grátis na Epic: ${games.map(({ title }) => title).join(', ') || 'nenhum'}.`);
