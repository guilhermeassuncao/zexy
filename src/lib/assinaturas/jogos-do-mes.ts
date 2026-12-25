import data from '../../data/ps-plus.json';
import { editionCover, gameCover } from '../capas';
import { editions } from '../edicoes';
import { storeOf } from '../lojas.js';
import { monthsAt, nameOf, type Game, type Month } from '../ps-plus.js';

// Os jogos mensais do PS Plus, prontos para a página. Quem lê o anúncio da Sony é scripts/ps-plus.mjs, todo dia, na coleta.
// O preço é o cheio do mesmo jogo em uma loja que o Zexy acompanha, porque a loja da PlayStation não entra na coleta.
const places = { xbox: 'na loja Xbox', steam: 'na Steam', nintendo: 'na Nintendo eShop' };
const ready = ({ title, runs, slug, cover, price }: Game) => {
  const known = slug && editions[slug] ? slug : undefined;
  const last = known && editions[known].prices.at(-1)?.[2];
  return {
    title, slug: known, price: last ? last / 100 : price, store: places[known ? storeOf(known).key : 'steam'],
    cover: known ? (editions[known].cover ? editionCover(known) : gameCover(known, 384)) : cover,
    runs: runs.length > 1 ? 'PS5 e PS4' : runs[0] === 'PS4' ? 'PS4, e abre no PS5' : 'Só no PS5',
  };
};
const month = (entry: Month) => ({ ...entry, name: nameOf(entry.month), year: entry.month.slice(0, 4), games: entry.games.map(ready),
  /** O instante em que o resgate acaba, no horário de Brasília. */ ends: Date.parse(`${entry.until}T23:59:59-03:00`) });

const { current, next, before } = monthsAt(data.months as Month[], Date.now());
export const monthly = current && month(current);
export const announced = next && month(next);
/** Com o próximo mês já anunciado, um anterior basta: a página mostra dois lado a lado. */
export const earlier = before.slice(0, next ? 1 : 2).map(month);
