import { gameKey, matchKey } from './comparar.js';
import { stores } from './lojas.js';

// As perguntas de quem está para comprar, respondidas com o que a página da loja informa.
// Os dados saem de src/data/detalhes-<loja>.json, gravados por scripts/detalhes.mjs.
/**
 * `portuguese` diz só que há português (Nintendo) ou o que está em português (Xbox e Steam). Sem ele, a loja não lista idiomas.
 * `coopSame` é quantos se ajudam no mesmo aparelho, quando esse número é menor que o total de `same`.
 * `same`, `near` e `online` são quantos jogam no mesmo aparelho, com outro console por perto e pela internet; `true` é sem o número.
 * @typedef {{ id: string, readAt: string, portuguese?: boolean | string[], european?: boolean, alone?: boolean, corrected?: boolean, same?: number | boolean,
 *   near?: number | boolean, online?: number | boolean, group?: boolean, coop?: string[], coopSame?: number, cross?: boolean, developer?: string, size?: number, style?: string[],
 *   deck?: string, rating?: { score?: number, percent?: number, count: number, pc?: boolean }, square?: string, translated?: string }} Facts
 *   `translated` é a outra loja que lista o português do mesmo jogo, quando esta não lista;
 *   `rating.pc` diz que a nota é a da versão de PC, na Steam: a Nintendo não publica avaliações
 * @typedef {{ icon: 'chat' | 'pad' | 'bag' | 'star' | 'steam', question: string, answer: string, note?: string }} Card
 */

const list = new Intl.ListFormat('pt-BR');
const number = new Intl.NumberFormat('pt-BR');

/** Como a Nintendo mostra o tamanho: em unidades de 1.024, sem arredondar para cima. @param {number} bytes */
export function sizeLabel(bytes) {
  const mega = bytes / 1024 ** 2;
  if (mega < 1) return 'Menos de 1 MB';
  if (mega < 1024) return `${Math.floor(mega)} MB`;
  const giga = mega / 1024;
  return `${number.format(giga < 100 ? Math.floor(giga * 10) / 10 : Math.floor(giga))} GB`;
}

/** 894.500 vira "894 mil". O número exato muda todo dia. O nome do que se conta vem depois. @param {number} count */
export function countLabel(count) {
  if (count < 1000) return number.format(count);
  if (count < 2000) return 'mil';
  if (count < 1e6) return `${number.format(Math.floor(count / 1000))} mil`;
  const millions = Math.floor(count / 1e5) / 10;
  return `${number.format(millions)} ${millions < 2 ? 'milhão' : 'milhões'} de`;
}

/** @param {Facts} facts @param {import('./lojas.js').Store} store @returns {Card | null} */
function portugueseCard({ portuguese, european, translated }, store) {
  if (portuguese === undefined) return null;
  const card = { icon: /** @type {const} */ ('chat'), question: 'Tem português?' };
  if (portuguese === true) return { ...card, answer: 'Sim, do Brasil', note: `Informado pela ${store.link}.` };
  // A eShop escreve só "Português". Se é o do Brasil ou o de Portugal, ela não diz.
  if (european && store === stores.nintendo) return { ...card, answer: 'Sim', note: `A ${store.link} informa português, sem dizer se é o do Brasil.` };
  // O jogo costuma ser o mesmo nas duas lojas, e a falta pode ser só do cadastro. A ficha não afirma nem que tem nem que não tem.
  if (translated) return { ...card, answer: 'A loja não informa', note: `Na ${translated}, o mesmo jogo tem português do Brasil.` };
  if (!portuguese) return european ? { ...card, answer: 'Só o de Portugal', note: `A ${store.link} não lista o português do Brasil.` }
    : { ...card, answer: 'Não', note: `A ${store.link} não lista o português entre os idiomas.` };
  const [voice, text] = [portuguese.includes('voz'), portuguese.filter(part => part !== 'voz')];
  if (!text.length) return { ...card, answer: 'Só a voz', note: 'Os menus e as legendas não estão em português do Brasil.' };
  if (voice) return { ...card, answer: 'Sim, com voz', note: `${capital(list.format([...text, 'voz']))} em português do Brasil.` };
  // Um jogo sem voz pode estar todo em português e ter só os menus marcados.
  return text.includes('legendas') ? { ...card, answer: 'Sim, nos textos', note: `${capital(list.format(text))} em português do Brasil.` }
    : { ...card, answer: 'Sim', note: `Menus em português do Brasil. A ${store.link} não cita as legendas.` };
}

const capital = (/** @type {string} */ text) => text.charAt(0).toUpperCase() + text.slice(1);

export const mostOnSofa = 12;

/** @param {Facts} facts @param {import('./lojas.js').Store} store @returns {Card | null} */
function playersCard({ alone, corrected, same, near, online, group, coop = [], cross }, store) {
  const card = { icon: /** @type {const} */ ('pad'), question: 'Dá para jogar com alguém?' };
  if (alone) return { ...card, answer: 'Não', note: corrected ? `É para uma pessoa só, embora a ${store.link} cite um modo pela internet.`
    : `A ${store.link} só cita o modo para um jogador.` };
  const device = store === stores.steam ? 'no mesmo PC' : 'no mesmo console';
  const places = [
    // Acima disso é erro de cadastro da loja: um jogo de festa do Xbox diz "2-1000".
    ...(same ? [typeof same === 'number' && same <= mostOnSofa ? `até ${same} ${device}` : device] : []),
    ...(near ? [typeof near === 'number' ? `até ${near} com consoles por perto` : 'com consoles por perto'] : []),
    ...(online ? [typeof online === 'number' ? `até ${online} pela internet` : 'pela internet'] : []),
  ];
  const extras = [coop.length && 'Tem modo cooperativo.', cross && 'Joga com quem está em outra plataforma.'].filter(Boolean);
  if (!places.length) return !group ? null
    : { ...card, answer: 'Sim', note: [`A ${store.link} não diz se é pela internet ou ${device}.`, ...extras].join(' ') };
  const answer = same ? 'Sim, até no sofá' : near && !online ? 'Sim, por perto' : 'Sim, pela internet';
  // Sem o número, "Pela internet." só repetiria a resposta.
  const repeated = !same && !near && online === true;
  return { ...card, answer, note: repeated ? extras.join(' ') || `A ${store.link} não diz quantos jogam.` : [`${capital(list.format(places))}.`, ...extras].join(' ') };
}

/** @param {Facts} facts @param {import('./lojas.js').Store} store @returns {Card | null} */
function ratingCard({ rating }, store) {
  if (!rating) return null;
  const card = { icon: /** @type {const} */ ('star'), question: 'O que acha quem jogou?' };
  if (rating.pc) return { ...card, answer: `${rating.percent}% gostaram`, note: `De ${countLabel(rating.count)} análises da versão de PC, na Steam.` };
  return rating.percent !== undefined
    ? { ...card, answer: `${rating.percent}% gostaram`, note: `De ${countLabel(rating.count)} análises na ${store.link}.` }
    : { ...card, answer: `Nota ${number.format(rating.score ?? 0)} de 5`, note: `De ${countLabel(rating.count)} avaliações na ${store.link}.` };
}

/** Abaixo disso, o Xbox informa o arquivo que libera o conteúdo, e não o conteúdo. */
const smallestGame = 20 * 1024 ** 2;
/** @param {Facts} facts @param {import('./lojas.js').Store} store @param {string} device @returns {Card | null} */
const sizeCard = ({ size = 0 }, store, device) => size >= smallestGame
  ? { icon: 'bag', question: 'Quanto espaço ocupa?', answer: sizeLabel(size), note: `${store === stores.xbox ? 'Instalado' : 'Para baixar'} no ${device}. Atualizações podem mudar o tamanho.` } : null;

/** @param {Facts} facts @returns {Card | null} */
const deckCard = ({ deck }) => !deck ? null : { icon: 'steam', question: 'Roda no Steam Deck?', ...(deck === 'verified'
  ? { answer: 'Sim, verificado', note: 'A Valve testou e roda bem.' } : { answer: 'Sim, com ajustes', note: 'A Valve testou: pode pedir mudança de controle ou de texto.' }) };

/** @param {Facts} facts @param {import('./lojas.js').Store} store @param {string} device @returns {Card[]} */
const factCards = (facts, store, device) => [portugueseCard(facts, store), playersCard(facts, store), ratingCard(facts, store),
  sizeCard(facts, store, device), deckCard(facts)].filter(card => card !== null);

/**
 * O mesmo jogo, em outra loja ou na edição comum, cita um modo em grupo: o "um jogador" desta pode ser só um campo que ninguém preencheu.
 * @param {Facts | undefined} facts @param {(Facts | undefined)[]} elsewhere @returns {Facts | undefined}
 */
export const agreed = (facts, elsewhere) => facts?.alone && elsewhere.some(other => other?.same || other?.near || other?.online || other?.group || other?.cross)
  ? { ...facts, alone: undefined } : facts;

/** Se dá para ler o jogo em português do Brasil: a loja diz que tem, ou lista mais que a voz. @param {Facts | undefined} facts */
const readable = facts => Boolean(facts?.portuguese && (facts.portuguese === true || facts.portuguese.some(part => part !== 'voz')));

/**
 * A loja lista os idiomas sem o português, e outra diz que o mesmo jogo tem: guarda o nome dela, para a ficha não dizer só "Não".
 * @param {Facts | undefined} facts @param {{ store: import('./lojas.js').Store, facts?: Facts }[]} elsewhere @returns {Facts | undefined}
 */
export function translatedIn(facts, elsewhere) {
  if (facts?.portuguese !== false || facts.european) return facts;
  const found = elsewhere.find(other => readable(other.facts));
  return found ? { ...facts, translated: found.store.link } : facts;
}

/** O jogo comum de uma edição maior: "Rogue Trader - Deluxe Edition" vira "rogue trader". Sem edição no nome, null. @param {string} title */
export function plainKey(title) {
  const key = gameKey(title);
  const plain = key.replace(/ (?:\S+ (?:edition|edicao)|(?:edition|edicao) \S+)$/, '');
  return plain === key ? null : plain;
}

/**
 * As respostas da ficha. Em um pacote, o tamanho e o "um jogador" são de um dos jogos, e não de todos.
 * Um conteúdo extra fica sem respostas: a loja descreve só o extra, e o que ela deixa de citar pode estar no jogo.
 * @param {string} category @param {Facts | undefined} facts @param {import('./lojas.js').Store} store @param {string} device @returns {Card[]}
 */
export function gameCards(category, facts, store, device) {
  if (!facts || (category !== 'game' && category !== 'bundle')) return [];
  return factCards(category === 'game' ? facts : { ...facts, size: undefined, alone: undefined }, store, device);
}

/** A frase curta que entra na descrição da busca. @param {Facts | undefined} facts */
export const portugueseNote = facts => readable(facts) ? 'Tem português do Brasil.' : '';

// Marcas da Steam que repetem outro campo da ficha ou não dizem nada do jogo.
const vague = new Set(['Indie', 'Um Jogador', 'Multijogador', 'Cooperativo', 'Cooperativo On-line', 'Campanha Cooperativa', 'Local para 4 Jogadores', 'Ação / Aventura', 'Cooperativo Local', 'Multijogador Local', '2D', '3D', 'Casual', 'Ação', 'Aventura', 'RPG',
  'Estratégia', 'Simulação', 'Corrida', 'Esportes', 'Gratuito para Jogar', 'Acesso Antecipado', 'Multijogador Massivo', 'Suporte a Controle', 'Controle',
  // Dizem o que há no jogo, e não como ele é. Saem também em jogos famosos, como Baldur's Gate 3.
  'Conteúdo Sexual', 'Nudez', 'Hentai', 'NSFW']);
/** @param {string[]} [style] */
export const styleLabels = style => (style ?? []).filter(label => !vague.has(label)).slice(0, 6);

// "Tomb Raider: Anniversary" é outro jogo, e "Skyrim Anniversary Edition" é uma edição: essas palavras só saem junto de "Edition".
const editionName = /\b(?:the )?(?:(?:standard|digital|deluxe|ultimate|gold|complete|definitive|premium|launch|legendary|enhanced|anniversary|special) )+(?:edition|version)\b/g;
const editionWords = /\b(?:standard|digital|deluxe|ultimate|gold|enhanced|game of the year|goty|padrao|definitiva|completa|ouro|especial|lancamento)\b/g;
/** O jogo, sem a edição: a "Edição Deluxe" conta a mesma história da comum. @param {string} title */
export const summaryKey = title => matchKey(title).replace(editionName, ' ').replace(editionWords, ' ')
  .replace(/\b(?:edition|edicao|version|versao)\b(?: d[eo]\b)?/g, ' ').replace(/\s+/g, ' ').trim().replace(/^d[aeo] /, '');
