import { readFile, rename, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { getFacts as nintendoFacts } from './eshop.mjs';
import { steam } from './steam.mjs';
import { getFacts as xboxFacts } from './xbox.mjs';

// Lê o que só a página de cada jogo informa (português, jogadores, tamanho, estúdio e nota) e guarda em
// src/data/detalhes-<loja>.json. Uso: node scripts/detalhes.mjs nintendo|xbox|steam [quantos] [minutos]
// A Steam responde em lotes. A Nintendo e o Xbox precisam de uma página por jogo, e por isso cada execução lê só uma
// parte: primeiro os jogos sem detalhes, dos mais procurados para os menos, e depois os lidos há mais tempo.
const day = 86400000;
/** Depois disso, a leitura é refeita: um jogo ganha idioma, e a nota de quem jogou muda. */
export const staleAfter = 45 * day;
/** Uma página que não respondeu é tentada de novo depois disso. Antes, um jogo fora do ar ocuparia a frente da fila para sempre. */
const retryAfter = 3 * day;
/** Tantas falhas seguidas querem dizer que a loja mudou ou está recusando. */
const tooManyFailures = 15;
const workers = 3;

/**
 * A fila de leitura.
 * @param {Record<string, { id: string, category?: string }>} history @param {{ slug: string }[]} offers na ordem da vitrine
 * @param {Record<string, { id: string, readAt?: string, failedAt?: string }>} known @param {number} now
 */
export function readingQueue(history, offers, known, now) {
  const order = new Map(offers.map(({ slug }, position) => [slug, position]));
  const unread = slug => known[slug]?.id !== history[slug].id || !known[slug].readAt;
  const group = slug => (unread(slug) && !known[slug]?.failedAt ? 0 : 4) + (order.has(slug) ? 0 : 2) + (history[slug].category === 'dlc' ? 1 : 0);
  const age = slug => Date.parse(known[slug]?.readAt ?? 0) || 0;
  const waiting = slug => known[slug]?.failedAt && now - Date.parse(known[slug].failedAt) < retryAfter;
  return Object.keys(history).filter(slug => !waiting(slug) && (unread(slug) || now - age(slug) > staleAfter))
    .sort((a, b) => group(a) - group(b) || age(a) - age(b) || (order.get(a) ?? 0) - (order.get(b) ?? 0));
}

async function run() {
  const [key, count = '400', minutes = '4'] = process.argv.slice(2);
  const source = { nintendo: ['offers.json', 'historico.json'], xbox: ['xbox.json', 'historico-xbox.json'], steam: ['steam.json', 'historico-steam.json'] }[key];
  if (!source || !(Number(count) > 0) || !(Number(minutes) > 0)) throw new Error('Uso: node scripts/detalhes.mjs nintendo|xbox|steam [quantos] [minutos]');
  const folder = new URL('../src/data/', import.meta.url);
  const read = async (file, empty) => readFile(new URL(file, folder), 'utf8').then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT' && empty) return empty;
    throw error;
  });
  const output = `detalhes-${key}.json`;
  const [offers, history, known] = await Promise.all([read(source[0]), read(source[1]), read(output, {})]);
  const started = Date.now();
  const deadline = started + Number(minutes) * 60000;
  const listed = offers.games.map(game => ({ slug: game.slug ?? game.url.split('/').at(-2) }));
  const queue = readingQueue(history, listed, known, started).slice(0, key === 'steam' ? undefined : Number(count));
  const readAt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(started);
  let [done, failed, fresh, streak] = [0, 0, 0, 0];
  const keep = (slug, facts) => { known[slug] = { ...facts, readAt }; done++; };
  // Quem já tinha falhado antes, em geral, saiu da loja. Só a falha nova diz que a loja pode estar fora do ar.
  const miss = slug => { if (!known[slug]?.failedAt) fresh++; known[slug] = { ...(known[slug] ?? { id: history[slug].id }), failedAt: readAt }; failed++; };
  const save = async () => {
    const rows = Object.entries(known).filter(([slug]) => history[slug]).sort(([a], [b]) => a.localeCompare(b))
      .map(([slug, facts]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(facts)}`);
    const temp = new URL(`${output}.${process.pid}.tmp`, folder);
    await writeFile(temp, `{\n${rows.join(',\n')}\n}\n`);
    await rename(temp, new URL(output, folder));
  };

  if (key === 'steam') {
    const found = await steam.readFacts(queue.map(slug => history[slug].id));
    for (const slug of queue) {
      const { checkedAt, ...facts } = found.get(history[slug].id) ?? {};
      // O pacote com vários jogos é lido na página de um deles, e a nota é só a daquele jogo.
      if (history[slug].category === 'bundle') delete facts.rating;
      if (facts.id) keep(slug, facts); else miss(slug);
    }
  } else {
    const next = queue[Symbol.iterator]();
    await Promise.all(Array.from({ length: workers }, async () => {
      for (const slug of next) {
        // Com a loja recusando, insistir só piora.
        if (Date.now() > deadline || streak >= tooManyFailures) break;
        try {
          const facts = await (key === 'xbox' ? xboxFacts(history[slug].id) : nintendoFacts(slug));
          if (facts.id !== history[slug].id) throw new Error('o endereço vende outra edição');
          keep(slug, facts);
          streak = 0;
          if (done % 200 === 0) { await save(); console.log(`${done} de ${queue.length} páginas lidas.`); }
        } catch (error) {
          miss(slug);
          streak++;
          if (failed <= 5) console.warn(`${slug}: ${error.message}`);
        }
        await setTimeout(150);
      }
    }));
  }
  // Poucos jogos sem página são normais em uma fila curta: um saiu da loja, outro não respondeu.
  if (!done && fresh >= tooManyFailures) throw new Error(`Nenhum detalhe lido em ${failed} tentativas. Os dados de antes foram mantidos.`);
  if (done || failed) await save();
  console.log(`${done} jogos com detalhes lidos, ${failed} sem resposta, ${Object.keys(known).length} de ${Object.keys(history).length} no total: ${key}.`);
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) await run();
