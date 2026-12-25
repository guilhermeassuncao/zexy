// As promoções que têm data oficial. A Steam publica as dela para os estúdios, com os nomes em português.
export const steamAgenda = 'https://partner.steamgames.com/doc/marketing/upcoming_events?l=brazilian';
/** Quando a página da Steam foi conferida pela última vez. Ao mudar as datas, mude este dia também. */
export const agendaCheckedAt = '2026-12-23';
const steamSales = [
  { name: 'Promoção de Fim de Ano', starts: '2026-12-17', ends: '2027-01-04' },
  { name: 'Promoção de Outono', starts: '2027-03-18', ends: '2027-03-25' },
  { name: 'Promoção de Férias', starts: '2027-06-24', ends: '2027-07-08' },
];

const brasilDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

/**
 * O último dia inteiro de uma oferta. A eShop encerra às 4h59, e o Xbox, às 6h59: quem lê "Até 04/01" conta com o dia 4 e perde o preço.
 * Por isso, o que acaba antes das 8h de Brasília vale até o dia anterior. A mesma conta está em public/seguindo.js.
 * @param {string | number} endsAt
 */
export const lastDay = endsAt => new Date(new Date(endsAt).getTime() - 8 * 3600_000);

/** As promoções da Steam que ainda não acabaram, na ordem. @param {number} now */
export function steamDates(now) {
  const today = brasilDay.format(now);
  return steamSales.filter(({ ends }) => ends >= today).map(sale => ({ ...sale, running: sale.starts <= today }));
}

/** O último dia do maior grupo de ofertas, no horário de Brasília e com a conta de `lastDay`. @param {{ endsAt: string }[]} offers */
export function busiestEnd(offers) {
  /** @type {Map<string, number>} */
  const days = new Map();
  for (const { endsAt } of offers) {
    const day = brasilDay.format(lastDay(endsAt));
    days.set(day, (days.get(day) ?? 0) + 1);
  }
  const [first] = [...days].sort(([dayA, a], [dayB, b]) => b - a || (dayA < dayB ? -1 : 1));
  return first ? { day: first[0], count: first[1] } : null;
}

/** Quando as promoções da eShop foram conferidas. Ao acrescentar uma edição, mude este dia também. */
export const eshopCheckedAt = '2026-12-25';
/**
 * As promoções da eShop Brasil que já se repetiram ou que têm data comemorativa. Não achamos uma agenda da Nintendo: as datas são
 * as da última edição, e o começo é o dia em que ela foi noticiada. Elas acabam de madrugada, então o dia de `ends` já não conta
 * como no ar, e a página mostra `last`, o último dia inteiro, como nos cartões. `before` é o outro ano em que a promoção foi confirmada.
 */
const eshopSales = [
  { name: 'Dia do Mario', starts: '2026-03-05', ends: '2026-03-16', before: '2024' },
  { name: 'Jogos independentes', starts: '2026-05-28', ends: '2026-06-08' },
  { name: 'Promoção Junina', starts: '2026-06-25', ends: '2026-07-09', before: '2025' },
  { name: 'Jogos de Sucesso', starts: '2026-08-27', ends: '2026-09-10', before: '2025' },
  { name: 'Halloween', starts: '2026-10-20', ends: '2026-11-01', before: '2025' },
  { name: 'Black Friday', starts: '2026-11-19', ends: '2026-12-03', before: '2025' },
  { name: 'Promoção de fim de ano', starts: '2026-12-21', ends: '2027-01-04', before: '2025' },
];
const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });
const dayBefore = (/** @type {string} */ day) => new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** As promoções da eShop a partir de hoje: a que está no ar e, depois, na ordem em que costumam voltar. @param {number} now */
export function eshopCalendar(now) {
  const today = brasilDay.format(now);
  const dayOfYear = today.slice(5);
  return eshopSales.map(sale => ({ ...sale, last: dayBefore(sale.ends), running: sale.starts <= today && today < sale.ends, month: monthName.format(new Date(`${sale.starts}T00:00:00Z`)) }))
    .sort((a, b) => Number(b.running) - Number(a.running)
      || Number(a.ends.slice(5) <= dayOfYear) - Number(b.ends.slice(5) <= dayOfYear) || a.ends.slice(5).localeCompare(b.ends.slice(5)));
}
