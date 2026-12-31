// O preço de cada jogo em mídia física, dia a dia, desde 23/12/2026. A Shopee e a KaBuM! não informam o preço antigo: o que não for
// guardado aqui se perde.

const day = 86400000;
const brasilDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });
/** @param {number} time */
export const dayOf = time => brasilDate.format(time);
/** @param {string} from @param {string} to */
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / day);

/** O primeiro dia, o último dia e o preço em centavos. @typedef {[string, string, number]} Run */
/**
 * Pela chave do jogo (`boxKey` em shopee.js), pelo console e pela loja. Cada loja guarda só a caixa mais barata dela.
 * @typedef {Record<string, Record<string, Record<string, Run[]>>>} BoxHistory
 */
/** @typedef {{ console: string, store: string, price: number, seenAt: number }} Seen */

/**
 * Junta as caixas de hoje ao histórico. O preço igual ao anterior só estica o último dia. A leitura repetida não muda nada, e a mais
 * antiga que a última fica de fora.
 * @param {BoxHistory} history @param {[string, Seen[]][]} boxes
 */
export function recordBoxes(history, boxes) {
  for (const [key, list] of boxes) for (const { console: name, store, price, seenAt } of list) {
    const today = dayOf(seenAt);
    const cents = Math.round(price * 100);
    const runs = ((history[key] ??= {})[name] ??= {})[store] ??= [];
    const last = runs.at(-1);
    if (last && today < last[1]) continue;
    if (last?.[2] === cents) last[1] = today;
    else runs.push([today, today, cents]);
  }
  return history;
}

/** @param {Record<string, Run[]> | undefined} stores */
const allRuns = stores => Object.values(stores ?? {}).flat();

/**
 * O menor preço já visto de um jogo num console, em qualquer loja, para o cartão da ficha. O preço que nunca mudou não diz nada, e a
 * diferença de menos de 2% também não.
 * @param {Record<string, Run[]> | undefined} stores @param {number} price o mais barato de hoje, em reais
 * @returns {{ kind: 'lowest' } | { kind: 'was-lower', price: number, day: string } | null}
 */
export function boxRecord(stores, price) {
  const runs = allRuns(stores);
  if (!runs.length) return null;
  const cents = Math.round(price * 100);
  const lowest = runs.reduce((best, run) => run[2] < best[2] || run[2] === best[2] && run[1] > best[1] ? run : best);
  if (lowest[2] <= cents * .98) return { kind: 'was-lower', price: lowest[2] / 100, day: lowest[1] };
  // Duas lojas com preços diferentes não bastam: o mais barato de algum dia precisa ter sido maior que o de hoje.
  const bestOf = (/** @type {string} */ date) => Math.min(...runs.filter(([from, to]) => from <= date && to >= date).map(run => run[2]));
  return lowest[2] >= cents && runs.some(run => run.slice(0, 2).some(date => bestOf(String(date)) >= cents * 1.02)) ? { kind: 'lowest' } : null;
}

/** O que valia antes de o preço de hoje começar: o menor de todos, o do último dia e o primeiro dia lido. @param {Run[]} runs @param {number} cents */
function before(runs, cents) {
  const start = runs.filter(run => run[2] === cents).map(([from]) => from).sort().at(-1);
  const older = start ? runs.filter(([from]) => from < start) : [];
  if (!start || !older.length) return undefined;
  // O preço que continua valendo em outra loja também conta, até a véspera.
  const eve = dayOf(Date.parse(`${start}T12:00:00Z`) - day);
  const last = older.map(([, to]) => to < eve ? to : eve).sort().at(-1) ?? eve;
  return {
    start, first: older.map(([from]) => from).sort()[0],
    lowest: Math.min(...older.map(run => run[2])),
    previous: Math.min(...older.filter(([from, to]) => from <= last && to >= last).map(run => run[2])),
  };
}

/** Só vale avisar com um mês de preços guardados, numa queda de 10% ou mais, e enquanto ela é novidade. */
const alert = { history: 30, drop: .9, fresh: 2 };
/**
 * O preço de hoje é o menor já visto e merece um aviso?
 * @param {Record<string, Run[]> | undefined} stores @param {number} price o mais barato de hoje, em reais @param {number} now
 * @returns {{ since: string, previous: number, lowest: number } | null} os preços em reais; `since` não muda enquanto o preço vale
 */
export function boxAlert(stores, price, now) {
  const cents = Math.round(price * 100);
  const past = before(allRuns(stores), cents);
  if (!past || cents >= past.lowest || cents > past.previous * alert.drop) return null;
  if (daysBetween(past.first, past.start) < alert.history || daysBetween(past.start, dayOf(now)) > alert.fresh) return null;
  return { since: `${past.start}T12:00:00.000Z`, previous: past.previous / 100, lowest: past.lowest / 100 };
}
