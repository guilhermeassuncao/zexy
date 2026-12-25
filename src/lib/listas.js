import { gameKey } from './comparar.js';
import { mostOnSofa, summaryKey } from './detalhes.js';
import { platformOf, storeOf, stores } from './lojas.js';

// As listas de jogos que não dependem de promoção: jogar junto, português, dublados e melhores. Cada uma sai sozinha dos
// dados da coleta. O que as lojas não dizem, ou dizem errado, foi conferido à mão e fica em src/data/listas.json.
/**
 * @typedef {import('./detalhes.js').Facts} Facts
 * @typedef {{ id: string, title: string, category: string, chosen?: boolean, released?: string, details?: { released?: string } }} Edition
 * @typedef {{ editions: Record<string, Edition>, facts: Record<string, Facts | undefined>, scores: Record<string, { nota: number }>,
 *   dubbed: Set<string>, coop: Set<string>, today: string }} Catalog
 *   `scores` são as notas da crítica no Switch; `dubbed`, os jogos com a voz conferida (`summaryKey`); `coop`, os do Switch com modo cooperativo
 * @typedef {{ slug: string, note: string, modes?: string[], weight?: number }} Pick `note` é a linha do cartão que diz por que o jogo está ali
 */

/** Como dá para jogar junto. As opções do filtro **Como jogar**, na ordem da tela. */
export const playModes = [['coop-tela', 'Coop na mesma tela'], ['coop-online', 'Coop pela internet'], ['tela', 'Na mesma tela'], ['tela-4', '4 ou mais na mesma tela']];

/** Os detalhes só valem para o produto de que foram lidos. @param {Catalog} catalog @param {string} slug */
const factsOf = ({ editions, facts }, slug) => facts[slug]?.id === editions[slug].id ? facts[slug] : undefined;
/** @param {Catalog} catalog */
const gamesIn = catalog => Object.keys(catalog.editions).filter(slug => catalog.editions[slug].category === 'game');
/** @param {Catalog} catalog @param {string} slug */
const nameOf = ({ editions }, slug) => summaryKey(editions[slug].title);

/**
 * O quanto cada jogo é conhecido, pelo número de avaliações na Steam e no Xbox, somadas as versões dele. A Nintendo não
 * publica avaliações: ali valem a nota da crítica e a escolha à mão. É só para a ordem, e não aparece na tela.
 * @param {Catalog} catalog
 */
export function fame(catalog) {
  /** @type {Map<string, number>} */
  const known = new Map();
  for (const slug of gamesIn(catalog)) {
    const count = factsOf(catalog, slug)?.rating?.count ?? 0;
    const score = catalog.scores[slug]?.nota ?? 0;
    // No Xbox, um jogo recebe por volta de um décimo das avaliações que recebe na Steam.
    const value = Math.max(storeOf(slug) === stores.xbox ? count * 10 : count, score > 80 ? (score - 80) * 2e4 : 0, catalog.editions[slug].chosen ? 6e4 : 0);
    const name = nameOf(catalog, slug);
    known.set(name, Math.max(known.get(name) ?? 0, value));
  }
  return known;
}

/**
 * Os mais conhecidos primeiro. O mesmo jogo em três lojas daria três cartões iguais lado a lado: a primeira versão fica no
 * lugar dele, alternando as plataformas, e as outras descem.
 * @param {Pick[]} picks @param {Catalog} catalog @returns {Pick[]}
 */
export function byFame(picks, catalog) {
  const known = fame(catalog);
  /** @type {Map<string, Pick[]>} */
  const versions = new Map();
  for (const pick of picks) {
    const name = nameOf(catalog, pick.slug);
    versions.set(name, [...versions.get(name) ?? [], pick]);
  }
  /** @type {Record<string, number>} */
  const shown = {};
  const place = (/** @type {Pick} */ pick) => shown[platformOf(pick.slug)] ?? 0;
  return [...versions].sort(([a], [b]) => (known.get(b) ?? 0) - (known.get(a) ?? 0) || a.localeCompare(b)).flatMap(([name, all]) => {
    // A edição comum vem antes da Deluxe da mesma loja.
    const ordered = all.sort((a, b) => place(a) - place(b) || catalog.editions[a.slug].title.length - catalog.editions[b.slug].title.length);
    const first = platformOf(ordered[0].slug);
    shown[first] = (shown[first] ?? 0) + 1;
    return ordered.map((pick, index) => ({ pick, rank: ((known.get(name) ?? 0) + 1) * (pick.weight ?? 1) / 4 ** index }));
  }).sort((a, b) => b.rank - a.rank).map(({ pick }) => pick);
}

/**
 * Para jogar com alguém. O Xbox e a Steam dizem se o jogo é cooperativo. A Nintendo só diz quantos jogam, juntos ou contra:
 * ali vale o mesmo jogo em outra loja ou a lista conferida à mão (`coop`).
 * @param {Catalog} catalog @returns {Pick[]}
 */
export function playTogether(catalog) {
  const sofa = new Set(gamesIn(catalog).filter(slug => factsOf(catalog, slug)?.coop?.includes('same')).map(slug => nameOf(catalog, slug)));
  const picks = gamesIn(catalog).flatMap(slug => {
    const facts = factsOf(catalog, slug);
    if (!facts) return [];
    const { same, coop = [] } = facts;
    const people = typeof same === 'number' && same <= mostOnSofa ? same : 0;
    const local = Boolean(same) && (coop.includes('same') || catalog.coop.has(slug) || (storeOf(slug) === stores.nintendo && sofa.has(nameOf(catalog, slug))));
    const modes = [local && 'coop-tela', coop.includes('online') && 'coop-online', same && 'tela', people >= 4 && 'tela-4'].filter(mode => typeof mode === 'string');
    if (!modes.length) return [];
    // "No sofá" é o que a ficha do jogo já diz, e cabe em uma linha do cartão no celular.
    const place = people > 2 ? `até ${people} no sofá` : people === 2 ? '2 no sofá' : 'no sofá';
    const note = local ? `Coop${people ? ',' : ''} ${place}` : same ? (people ? place : `Multijogador ${place}`) : 'Coop pela internet';
    // Quem procura "jogos coop" quer se ajudar, de preferência no sofá. O que é só pela internet ou só de disputa fica mais para baixo.
    return [{ slug, modes, note: note.charAt(0).toUpperCase() + note.slice(1), weight: local ? 1 : coop.length ? 0.1 : 0.05 }];
  });
  return byFame(picks, catalog);
}

/** @param {Facts | undefined} facts */
const hasText = facts => facts?.portuguese === true || (Array.isArray(facts?.portuguese) && facts.portuguese.some(part => part !== 'voz'));
/** A loja marca voz em português até em jogo sem fala. Por isso só conta o que foi conferido. @param {Catalog} catalog @param {string} slug */
const isDubbed = (catalog, slug) => {
  const portuguese = factsOf(catalog, slug)?.portuguese;
  return Array.isArray(portuguese) && portuguese.includes('voz') && catalog.dubbed.has(nameOf(catalog, slug));
};

/** @param {Catalog} catalog @returns {Pick[]} */
export const inPortuguese = catalog => byFame(gamesIn(catalog).filter(slug => hasText(factsOf(catalog, slug)))
  .map(slug => ({ slug, note: isDubbed(catalog, slug) ? 'Voz e textos em português' : 'Textos em português' })), catalog);

/** @param {Catalog} catalog @returns {Pick[]} */
export const dubbedGames = catalog => byFame(gamesIn(catalog).filter(slug => isDubbed(catalog, slug))
  .map(slug => ({ slug, note: hasText(factsOf(catalog, slug)) ? 'Voz e textos em português' : 'Voz em português' })), catalog);

/** Quantos jogos entram em cada lista de melhores. */
export const mostBest = 100;
const number = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1 });
/**
 * Como cada loja ordena os melhores. Uma nota alta dada por pouca gente vale menos que a mesma nota dada por muita:
 * `least` é o mínimo de avaliações, e a conta puxa para a média quem tem poucas.
 * @type {Record<import('./lojas.js').StoreKey, { least: number, value: (slug: string, catalog: Catalog) => number, note: (slug: string, catalog: Catalog) => string }>}
 */
const ratings = {
  nintendo: { least: 0, value: (slug, { scores }) => scores[slug]?.nota ?? 0, note: (slug, { scores }) => `nota ${scores[slug].nota} da crítica` },
  xbox: { least: 500, value: (slug, { facts }) => { const { score = 0, count = 0 } = facts[slug]?.rating ?? {}; return (score * count + 4000) / (count + 1000); },
    note: (slug, { facts }) => `nota ${number.format(facts[slug]?.rating?.score ?? 0)} de 5` },
  steam: { least: 10_000, value: (slug, { facts }) => { const { percent = 0, count = 0 } = facts[slug]?.rating ?? {}; const share = percent / 100;
    return share - (share - 0.5) * 2 ** -Math.log10(count + 1); }, note: (slug, { facts }) => `${facts[slug]?.rating?.percent}% gostaram` },
};

/**
 * Os mais bem avaliados de uma loja, um cartão por jogo: entre a edição comum e a Deluxe, fica a comum.
 * @param {Catalog} catalog @param {import('./lojas.js').StoreKey} key @returns {Pick[]}
 */
export function bestGames(catalog, key) {
  const { least, value, note } = ratings[key];
  const known = fame(catalog);
  /** @type {Map<string, string>} */
  const plain = new Map();
  for (const slug of gamesIn(catalog)) {
    if (storeOf(slug).key !== key) continue;
    const { title, released, details } = catalog.editions[slug];
    // Jogo que ainda não saiu às vezes já tem nota, dada por quem jogou antes.
    if ((details?.released ?? released ?? '') > catalog.today) continue;
    if (key === 'nintendo' ? !catalog.scores[slug] : (factsOf(catalog, slug)?.rating?.count ?? 0) < least) continue;
    const name = nameOf(catalog, slug);
    const other = plain.get(name);
    if (!other || title.length < catalog.editions[other].title.length) plain.set(name, slug);
  }
  const fameOf = (/** @type {string} */ slug) => known.get(nameOf(catalog, slug)) ?? 0;
  return [...plain.values()].sort((a, b) => value(b, catalog) - value(a, catalog) || fameOf(b) - fameOf(a) || gameKey(a).localeCompare(gameKey(b)))
    .slice(0, mostBest).map((slug, index) => ({ slug, note: `${index + 1}º · ${note(slug, catalog)}` }));
}

/** @typedef {import('./perguntas-eshop.js').Question} Question */
/** @type {Record<string, Question>} */
const questions = {
  coop: { icon: 'pad', question: 'O que é um jogo coop?', answer: 'Todos no mesmo time', note: 'Coop vem de cooperativo. Os jogadores se ajudam para vencer o jogo, em vez de um jogar contra o outro.' },
  controles: { icon: 'switch', question: 'Preciso de outro controle?', answer: 'Na mesma tela, sim', note: 'Cada pessoa usa um controle. No Switch, muitos jogos aceitam um Joy-Con para cada um, e o par que vem no console já serve para dois.' },
  assinatura: { icon: 'bag', question: 'Precisa de assinatura?', answer: 'Só pela internet', note: 'Na mesma tela, não. Pela internet, a maioria dos jogos pagos pede o Nintendo Switch Online ou o Game Pass. Na Steam não existe essa cobrança.' },
  sofa: { icon: 'heart', question: 'O que quer dizer "no sofá"?', answer: 'Todos na mesma tela', note: 'A Nintendo informa quantos jogam no console, sem dizer se é junto ou contra. Quando não dá para confirmar o coop, o cartão mostra só o número de pessoas.' },
  brasil: { icon: 'chat', question: 'É português do Brasil?', answer: 'Sim', note: 'A lista usa o que cada loja informa. O jogo em que a eShop diz só "português", sem dizer de qual país, fica de fora.' },
  idioma: { icon: 'pad', question: 'O jogo abriu em inglês?', answer: 'Troque o idioma', note: 'Quase todo jogo segue o idioma do aparelho. Se não seguir, procure a opção no menu do jogo. Na Steam, ela fica nas propriedades do jogo.' },
  textos: { icon: 'copy', question: 'Tem voz em português?', answer: 'Em alguns', note: 'Aqui entram os jogos com menus ou legendas em português. Os que também têm voz estão na lista de jogos dublados.' },
  ficha: { icon: 'search', question: 'E um jogo fora da lista?', answer: 'Veja na página dele', note: 'Busque o jogo no alto da página. A ficha responde se tem português e se é só no texto ou também na voz.' },
  conferida: { icon: 'star', question: 'Como a lista foi feita?', answer: 'Conferida jogo a jogo', note: 'As lojas marcam voz em português até em jogos que não têm fala nenhuma. Conferimos um por um e tiramos esses.' },
  semSwitch: { icon: 'switch', question: 'Cadê os jogos de Switch?', answer: 'A loja não informa', note: 'A eShop diz se o jogo tem português, mas não se é na voz ou no texto. Sem essa informação, preferimos não prometer.' },
  pacote: { icon: 'download', question: 'A voz vem junto?', answer: 'Quase sempre', note: 'Em alguns jogos, ela é um download gratuito à parte. Se o jogo abrir em inglês, procure o pacote de idioma na loja.' },
  original: { icon: 'chat', question: 'Dá para usar a voz original?', answer: 'Quase sempre', note: 'A maioria dos jogos deixa escolher a voz e a legenda em separado, no menu de idioma ou de áudio.' },
  siga: { icon: 'clock', question: 'Está caro agora?', answer: 'Siga o jogo', note: 'Toque em Seguir no cartão. O Zexy avisa no Telegram quando ele entrar em promoção.' },
  caixa: { icon: 'bag', question: 'Tem em caixa?', answer: 'Vários têm', note: 'Quando o Zexy acha a mídia física na Shopee, a página do jogo mostra o preço dela ao lado do digital.' },
};
/** @param {string} answer @param {string} note @returns {Question} */
const source = (answer, note) => ({ icon: 'star', question: 'De onde vem a nota?', answer, note });
/** @param {string} answer @param {string} note @returns {Question} */
const rule = (answer, note) => ({ icon: 'chart', question: 'Como é a ordem?', answer, note });

/**
 * `label` vai nos menus, `heading` na página e `title` na busca; `lead` recebe os números já escritos.
 * `start` é o filtro com que a lista abre, e `group` junta as listas que se apontam no alto da página.
 * @typedef {{ slug: string, path: string, label: string, short: string, heading: string, title: string, description: string, group: string, order: string,
 *   store?: import('./lojas.js').Store, start?: string, modes?: boolean, picks: (catalog: Catalog) => Pick[], lead: (count: string, onSale: string) => string,
 *   source?: { text: string, url: string }, questions: Question[] }} List
 */

/** @param {import('./lojas.js').StoreKey} key @param {string} name @param {Partial<List>} rest */
const best = (key, name, rest) => /** @type {List} */ ({
  slug: `melhores-jogos-${name.toLowerCase()}`, path: `/listas/melhores-jogos-${name.toLowerCase()}/`, label: `Melhores jogos de ${name}`, short: name, group: 'melhores', order: 'Melhor nota',
  store: stores[key], start: `console=${stores[key].filter}`, picks: catalog => bestGames(catalog, key), ...rest,
});

/** @type {List[]} */
export const lists = [
  {
    slug: 'jogos-coop', path: '/listas/jogos-coop/', label: 'Jogos coop', short: 'Coop', group: 'coop', order: 'Mais conhecidos', modes: true, picks: playTogether,
    heading: 'Jogos coop para jogar junto', title: 'Jogos coop e multiplayer local: Switch, Xbox e PC',
    description: 'Jogos para jogar em dois, em quatro ou pela internet no Switch, no Xbox e no PC. Veja quantos jogam na mesma tela, o preço em reais e o que está em promoção.',
    lead: (count, onSale) => `${count} jogos para jogar com alguém, no sofá ou pela internet. ${onSale} estão em promoção agora.`,
    questions: [questions.coop, questions.controles, questions.assinatura, questions.sofa],
  },
  {
    slug: 'jogos-em-portugues', path: '/listas/jogos-em-portugues/', label: 'Jogos em português', short: 'Com textos em português', group: 'portugues', order: 'Mais conhecidos', picks: inPortuguese,
    heading: 'Jogos em português do Brasil', title: 'Jogos em português: Switch, Xbox e PC',
    description: 'Jogos de Switch, Xbox e PC com menus ou legendas em português do Brasil, com preço em reais e desconto. Filtre por console, gênero e preço.',
    lead: (count, onSale) => `${count} jogos com menus ou legendas em português do Brasil. ${onSale} estão em promoção agora.`,
    questions: [questions.brasil, questions.textos, questions.idioma, questions.ficha],
  },
  {
    slug: 'jogos-dublados', path: '/listas/jogos-dublados/', label: 'Jogos dublados', short: 'Dublados', group: 'portugues', order: 'Mais conhecidos', picks: dubbedGames,
    heading: 'Jogos dublados em português', title: 'Jogos dublados em português: Xbox e PC',
    description: 'Jogos com voz em português do Brasil no Xbox e no PC, conferidos um por um. Veja o preço em reais, o desconto e até quando vai a promoção.',
    lead: (count, onSale) => `${count} opções de Xbox e PC com os personagens falando português do Brasil. ${onSale} estão em promoção agora.`,
    questions: [questions.conferida, questions.semSwitch, questions.pacote, questions.original],
  },
  best('nintendo', 'Switch', {
    heading: 'Os melhores jogos de Switch e Switch 2', title: 'Os 100 melhores jogos de Nintendo Switch',
    description: 'Os jogos de Nintendo Switch e Switch 2 com as maiores notas da crítica, em ordem, com o preço em reais na eShop Brasil e o que está em promoção.',
    lead: (count, onSale) => `Os ${count} jogos com as maiores notas da crítica no Switch e no Switch 2. ${onSale} estão em promoção agora.`,
    source: { text: 'Notas do Metacritic', url: 'https://www.metacritic.com/browse/game/nintendo-switch/all/all-time/metascore/' },
    questions: [source('Da crítica', 'É a média das análises da imprensa reunida pelo Metacritic, de 0 a 100, na versão de Switch ou de Switch 2.'),
      rule('Pela nota', 'No empate, vem antes o jogo mais conhecido. Quando ele tem edição de Switch e de Switch 2, aparece uma vez só.'), questions.siga, questions.caixa],
  }),
  best('xbox', 'Xbox', {
    heading: 'Os melhores jogos de Xbox', title: 'Os 100 melhores jogos de Xbox',
    description: 'Os jogos de Xbox com as maiores notas de quem jogou, em ordem, com o preço em reais na loja Xbox Brasil e o que está em promoção.',
    lead: (count, onSale) => `Os ${count} jogos mais bem avaliados por quem jogou, na loja Xbox. ${onSale} estão em promoção agora.`,
    questions: [source('De quem jogou', 'É a nota de 1 a 5 que os jogadores dão na loja Xbox. A lista se atualiza com a coleta de preços.'),
      rule('Nota e número de votos', 'Só entra jogo com 500 avaliações ou mais. Entre notas parecidas, vale mais a que tem mais votos.'), questions.siga, questions.caixa],
  }),
  best('steam', 'Steam', {
    heading: 'Os melhores jogos da Steam', title: 'Os 100 melhores jogos da Steam', label: 'Melhores jogos da Steam',
    description: 'Os jogos da Steam com mais aprovação de quem jogou, em ordem, com o preço em reais e o que está em promoção agora.',
    lead: (count, onSale) => `Os ${count} jogos com mais aprovação de quem jogou na Steam. ${onSale} estão em promoção agora.`,
    questions: [source('De quem jogou', 'É a parte das análises da Steam que recomenda o jogo. A lista se atualiza com a coleta de preços.'),
      rule('Aprovação e número de análises', 'Só entra jogo com 10 mil análises ou mais. Entre notas parecidas, vale mais a que tem mais análises.'), questions.siga,
      { icon: 'pad', question: 'Faltou algum jogo?', answer: 'Pode faltar', note: 'O Zexy tem página dos jogos que já passaram por uma promoção e dos mais famosos. Jogo gratuito fica de fora.' }],
  }),
];
