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

/** As promoções da Steam que ainda não acabaram, na ordem. @param {number} now */
export function steamDates(now) {
  const today = brasilDay.format(now);
  return steamSales.filter(({ ends }) => ends >= today).map(sale => ({ ...sale, running: sale.starts <= today }));
}

/** O dia em que mais ofertas acabam, no horário de Brasília. @param {{ endsAt: string }[]} offers */
export function busiestEnd(offers) {
  /** @type {Map<string, number>} */
  const days = new Map();
  for (const { endsAt } of offers) {
    const day = brasilDay.format(new Date(endsAt));
    days.set(day, (days.get(day) ?? 0) + 1);
  }
  const [first] = [...days].sort(([dayA, a], [dayB, b]) => b - a || (dayA < dayB ? -1 : 1));
  return first ? { day: first[0], count: first[1] } : null;
}
