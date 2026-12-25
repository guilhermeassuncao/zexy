// As datas dos jogos mensais do PS Plus. Os dados vêm de scripts/ps-plus.mjs, em src/data/ps-plus.json, do mês mais novo para o mais antigo.
/**
 * `month` é "2026-12"; `from` e `until`, o primeiro e o último dia para resgatar. `slug` é a ficha do mesmo jogo em outra loja, e
 * `cover` e `price` servem a quem não tem ficha.
 * @typedef {{ title: string, runs: string[], slug?: string, cover?: string, price?: number }} Game
 * @typedef {{ month: string, from: string, until: string, source: string, games: Game[] }} Month
 */
export const monthNames = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** @param {Date} date */
export const dayOf = date => date.toISOString().slice(0, 10);
/** "dezembro" de "2026-12". @param {string} month */
export const nameOf = month => monthNames[Number(month.slice(5)) - 1];

/** Hoje, no Brasil. @param {number} now */
const today = now => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(now);
/** @param {string} day @param {number} days */
export const plus = (day, days) => dayOf(new Date(Date.parse(day) + days * 86400000));
/** A troca é na primeira terça-feira do mês. @param {string} month */
export function changeOf(month) {
  const first = new Date(`${month}-01T00:00:00Z`);
  return plus(dayOf(first), (9 - first.getUTCDay()) % 7);
}

/** O último dia do mês dos jogos: a véspera da troca seguinte. @param {string} month */
export function lastDay(month) {
  const next = dayOf(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 1))).slice(0, 7);
  return plus(changeOf(next), -1);
}

/**
 * O mês que já deveria estar nos dados: o anúncio sai na semana antes da troca. `late` é quando a troca já passou.
 * @param {Month[]} months @param {number} now
 */
export function awaited(months, now) {
  const day = today(now);
  const next = dayOf(new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)), 1))).slice(0, 7);
  const month = [next, day.slice(0, 7)].find(month => day >= plus(changeOf(month), -7));
  return !month || months.some(known => known.month >= month) ? null : { month, late: day > changeOf(month) };
}

/** O mês que vale agora, o próximo, se já foi anunciado, e os que passaram. @param {Month[]} months @param {number} now */
export function monthsAt(months, now) {
  const day = today(now);
  const index = months.findIndex(({ from }) => from <= day);
  return { current: months[index], next: months[index - 1], before: months.slice(index + 1) };
}
