import { gameKey } from './comparar.js';
import { mostOnSofa, summaryKey } from './detalhes.js';
import { platformOf, storeOf, stores } from './lojas.js';
import { own } from './parecidos.js';
import { lightMemory } from './requisitos.js';

// As listas de jogos que não dependem de promoção: jogar junto, português, dublados e melhores. Cada uma sai sozinha dos
// dados da coleta. O que as lojas não dizem, ou dizem errado, foi conferido à mão e fica em src/data/listas.json.
/**
 * @typedef {import('./detalhes.js').Facts} Facts
 * @typedef {{ id: string, title: string, category: string, chosen?: boolean, released?: string, details?: { released?: string } }} Edition
 * @typedef {{ editions: Record<string, Edition>, facts: Record<string, Facts | undefined>, scores: Record<string, { nota: number, analises?: number }>,
 *   dubbed: Set<string>, coop: Set<string>, today: string,
 *   plans?: Record<string, string[]>, needs?: Record<string, import('./requisitos.js').Requirements>,
 *   voiced?: Set<string>, coopPeople?: Record<string, number>, sameAs?: Record<string, string>, packs?: Set<string>, hidden?: Set<string>, mixed?: Set<string> }} Catalog
 *   `scores` são as notas da crítica no Switch; `dubbed`, os jogos de Xbox e Steam com a voz conferida (`summaryKey`), e `voiced`, os do Switch (endereço);
 *   `coop`, os do Switch com modo cooperativo, e `coopPeople`, quantos jogam nele quando a loja só dá o total; `sameAs` leva a edição com nome próprio ao
 *   nome do jogo; `plans` são as assinaturas que já trazem cada jogo de Xbox, e `needs`, o que o PC precisa ter; `packs` são os pacotes que valem como um jogo; `hidden` fica fora de todas as listas, e `mixed`, só da dos melhores
 * @typedef {{ slug: string, note: string, modes?: string[], weight?: number }} Pick `note` é a linha do cartão que diz por que o jogo está ali
 */

/** Como dá para jogar junto. As opções do filtro **Como jogar**, na ordem da tela. */
export const playModes = [['coop-tela', 'Coop na mesma tela'], ['coop-online', 'Coop pela internet'], ['tela', 'Na mesma tela'], ['tela-4', '4 ou mais na mesma tela']];
/** Os planos do Game Pass, pelo nome que a loja usa. O Ultimate traz tudo o que está nos outros, e por isso é a lista inteira. */
export const passPlans = [['Game Pass Premium', 'Premium'], ['Game Pass Essential', 'Essential'], ['PC Game Pass', 'PC Game Pass']];
/** Quanto de memória o PC tem, em GB. */
export const lightSizes = [['1', 'PC com 1 GB'], ['2', 'PC com 2 GB']];

/**
 * Os botões do alto de uma lista, que também entram nos filtros. `any` é a opção que não escolhe nada.
 * @typedef {{ label: string, any: string, options: string[][] }} Tabs
 * @type {Record<'together' | 'pass' | 'light', Tabs>}
 */
export const listTabs = {
  together: { label: 'Como jogar', any: 'De qualquer jeito', options: playModes },
  pass: { label: 'Plano do Game Pass', any: 'Todos os planos', options: passPlans },
  light: { label: 'Memória do PC', any: 'Até 4 GB', options: lightSizes },
};

/** Os detalhes só valem para o produto de que foram lidos. @param {Catalog} catalog @param {string} slug */
const factsOf = ({ editions, facts }, slug) => facts[slug]?.id === editions[slug].id ? facts[slug] : undefined;
/** Os jogos. O pacote só entra quando foi conferido à mão: a eShop vende como pacote o It Takes Two, e o Xbox, o Halo: The Master Chief Collection. @param {Catalog} catalog */
const gamesIn = ({ editions, scores, coop, packs, hidden }) => Object.keys(editions).filter(slug => !hidden?.has(slug) && (editions[slug].category === 'game'
  || (editions[slug].category === 'bundle' && Boolean(scores[slug] || coop.has(slug) || packs?.has(slug)))));
/** O dia em que o jogo sai, quando ele ainda não saiu. @param {Pick<Catalog, 'editions' | 'today'>} catalog @param {string} slug */
export const waitingFor = ({ editions, today }, slug) => {
  const released = editions[slug].details?.released ?? editions[slug].released ?? '';
  return released > today ? released : undefined;
};
/** O nome do jogo sem a edição. @param {Catalog} catalog @param {string} slug */
export const nameOf = ({ editions, sameAs = {} }, slug) => {
  const name = summaryKey(editions[slug].title);
  return own(sameAs, name) ?? name;
};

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
    const picked = catalog.editions[slug].chosen && storeOf(slug) === stores.nintendo;
    const value = Math.max(storeOf(slug) === stores.xbox ? count * 10 : count, score > 80 ? (score - 80) * 2e4 : 0, picked ? 6e4 : 0);
    const name = nameOf(catalog, slug);
    known.set(name, Math.max(known.get(name) ?? 0, value));
  }
  return known;
}

/**
 * Os mais conhecidos primeiro. O mesmo jogo em três lojas daria três cartões iguais lado a lado: a primeira versão fica no
 * lugar dele, alternando as plataformas, e as outras descem.
 * @param {Pick[]} picks @param {Catalog} catalog @param {Map<string, number>} [known] @returns {Pick[]}
 */
export function byFame(picks, catalog, known = fame(catalog)) {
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
 * O quanto cada jogo é conhecido por quem joga. Onde há avaliações de jogadores, só elas valem: uma nota alta ou a escolha à
 * mão punham um jogo raro na frente dos famosos. No que só a Nintendo vende, valem a nota de muitas críticas ou a escolha.
 * @param {Catalog} catalog
 */
export function playerFame(catalog) {
  /** @type {Map<string, { rated: number, other: number }>} */
  const known = new Map();
  for (const slug of gamesIn(catalog)) {
    const count = factsOf(catalog, slug)?.rating?.count ?? 0;
    const { nota = 0, analises = 0 } = catalog.scores[slug] ?? {};
    const nintendo = storeOf(slug) === stores.nintendo;
    const name = nameOf(catalog, slug);
    const { rated, other } = known.get(name) ?? { rated: 0, other: 0 };
    known.set(name, {
      rated: Math.max(rated, storeOf(slug) === stores.xbox ? count * 10 : count),
      other: Math.max(other, nintendo && nota > 80 && analises >= 20 ? (nota - 80) * 2e4 : 0, nintendo && catalog.editions[slug].chosen ? 6e4 : 0),
    });
  }
  return new Map([...known].map(([name, { rated, other }]) => [name, rated || other]));
}

const editionTail = /[\s:–—-]+(?:\d{4}|definitive|complete|deluxe|enhanced|ultimate|anniversary|game of the year|goty)\s+edition$/i;

/**
 * Os jogos de uma letra, com os mais conhecidos na frente. O que não é jogo, como DLC e pacote, fica no fim, em ordem alfabética.
 * `names` traz só quem as lojas ou a crítica mostram que é conhecido, uma vez cada, e `total` conta cada jogo uma vez.
 * @param {string[]} slugs em ordem alfabética @param {Catalog} catalog
 */
export function letterOrder(slugs, catalog) {
  const known = playerFame(catalog);
  const playable = new Set(gamesIn(catalog));
  const games = byFame(slugs.filter(slug => playable.has(slug)).map(slug => ({ slug, note: '' })), catalog, known).map(({ slug }) => slug);
  /** @type {Map<string, string>} */
  const names = new Map();
  for (const slug of games) {
    const name = nameOf(catalog, slug);
    const title = catalog.editions[slug].title.replace(/[™®©]/g, '').replace(/\s+/g, ' ').trim().replace(editionTail, '');
    // Entre as versões do mesmo jogo, o nome mais curto é o que as pessoas usam.
    if (known.get(name) && (!names.has(name) || title.length < (names.get(name) ?? '').length)) names.set(name, title);
  }
  return { slugs: [...games, ...slugs.filter(slug => !playable.has(slug))], names: [...names.values()], total: new Set(games.map(slug => nameOf(catalog, slug))).size };
}

/**
 * Para jogar com alguém. O Xbox e a Steam dizem se o jogo é cooperativo. A Nintendo só diz quantos jogam, juntos ou contra:
 * ali vale o mesmo jogo em outra loja ou a lista conferida à mão (`coop`).
 * @param {Catalog} catalog @returns {Pick[]}
 */
export function playTogether(catalog) {
  // Quantos se ajudam no mesmo aparelho, pelo que diz o Xbox ou a Steam. Zero é sem o número.
  /** @type {Map<string, number>} */
  const sofa = new Map();
  for (const slug of gamesIn(catalog)) {
    const { coop, same, coopSame } = factsOf(catalog, slug) ?? {};
    if (!same || !coop?.includes('same')) continue;
    const name = nameOf(catalog, slug);
    sofa.set(name, Math.max(sofa.get(name) ?? 0, coopSame ?? (typeof same === 'number' ? same : 0)));
  }
  const picks = gamesIn(catalog).flatMap(slug => {
    const facts = factsOf(catalog, slug);
    if (!facts) return [];
    const { same, coop = [] } = facts;
    const people = typeof same === 'number' && same <= mostOnSofa ? same : facts.coopSame ?? 0;
    const elsewhere = storeOf(slug) === stores.nintendo ? sofa.get(nameOf(catalog, slug)) : undefined;
    const local = Boolean(same) && (coop.includes('same') || catalog.coop.has(slug) || elsewhere !== undefined);
    // O total no console conta também a disputa: o Luigi's Mansion 3 junta oito, mas a história é para dois.
    const together = Math.min(people, catalog.coopPeople?.[slug] ?? facts.coopSame ?? (elsewhere || people));
    const modes = [local && 'coop-tela', coop.includes('online') && 'coop-online', same && 'tela', people >= 4 && 'tela-4'].filter(mode => typeof mode === 'string');
    if (!modes.length && !coop.length) return [];
    // "No sofá" é o que a ficha do jogo já diz, e cabe em uma linha do cartão no celular.
    const place = (/** @type {number} */ count) => count > 2 ? `até ${count} no sofá` : count === 2 ? '2 no sofá' : 'no sofá';
    // Dos jogos antigos, a Steam diz só que são cooperativos, sem dizer onde.
    const note = local ? (together > 1 && together < people ? `Coop para ${together}, ${place(people)}` : `Coop${people > 1 ? ',' : ''} ${place(people)}`) : coop.includes('online') ? 'Coop pela internet'
      : same ? (people > 1 ? place(people) : `Multijogador ${place(0)}`) : 'Tem modo coop';
    // Quem procura "jogos coop" quer se ajudar, de preferência no sofá. O que é só pela internet ou só de disputa fica mais para baixo.
    return [{ slug, modes, note: note.charAt(0).toUpperCase() + note.slice(1), weight: local ? 1 : coop.length ? 0.1 : 0.05 }];
  });
  return byFame(picks, catalog);
}

/** @param {Facts | undefined} facts */
const hasText = facts => facts?.portuguese === true || (Array.isArray(facts?.portuguese) && facts.portuguese.some(part => part !== 'voz'));
/** A loja marca voz em português até em jogo sem fala. Por isso só conta o que foi conferido. @param {Catalog} catalog @param {string} slug */
const isDubbed = (catalog, slug) => {
  if (catalog.voiced?.has(slug)) return true;
  const portuguese = factsOf(catalog, slug)?.portuguese;
  return Array.isArray(portuguese) && portuguese.includes('voz') && catalog.dubbed.has(nameOf(catalog, slug));
};

/** @param {Catalog} catalog @returns {Pick[]} */
export const inPortuguese = catalog => byFame(gamesIn(catalog).filter(slug => hasText(factsOf(catalog, slug)))
  .map(slug => ({ slug, note: isDubbed(catalog, slug) ? 'Voz e textos em português' : 'Textos em português' })), catalog);

/** @param {Catalog} catalog @returns {Pick[]} */
export const dubbedGames = catalog => byFame(gamesIn(catalog).filter(slug => isDubbed(catalog, slug))
  .map(slug => ({ slug, note: hasText(factsOf(catalog, slug)) ? 'Voz e textos em português' : 'Voz em português' })), catalog);

/** Os jogos que já vêm no Game Pass. @param {Catalog} catalog @returns {Pick[]} */
export const inGamePass = catalog => byFame(gamesIn(catalog).flatMap(slug => {
  const plans = own(catalog.plans ?? {}, slug) ?? [];
  if (!plans.some(plan => plan.includes('Game Pass'))) return [];
  const modes = passPlans.map(([plan]) => plan).filter(plan => plans.includes(plan));
  const names = ['Ultimate', ...modes.map(plan => plan.replace(/ ?Game Pass ?/, ''))];
  return [{ slug, modes, note: names.length > 1 ? `No ${new Intl.ListFormat('pt-BR').format(names)}` : 'Só no Ultimate' }];
}), catalog);

/** Os jogos da Steam que rodam em computador simples. @param {Catalog} catalog @returns {Pick[]} */
export const lightGames = catalog => byFame(gamesIn(catalog).flatMap(slug => {
  const needs = own(catalog.needs ?? {}, slug);
  const memory = needs?.id === catalog.editions[slug].id && !waitingFor(catalog, slug) ? lightMemory(needs) : 0;
  if (!memory) return [];
  return [{ slug, modes: lightSizes.map(([size]) => size).filter(size => memory <= Number(size)), note: `Pede ${Math.max(1, Math.ceil(memory))} GB de memória` }];
}), catalog);

/** Quantos jogos entram em cada lista de melhores. */
export const mostBest = 100;
const number = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1 });
/**
 * Como cada loja ordena os melhores. Uma nota alta dada por pouca gente vale menos que a mesma nota dada por muita:
 * `least` é o mínimo de avaliações, e a conta puxa para a média quem tem poucas.
 * @type {Record<import('./lojas.js').StoreKey, { least: number, value: (slug: string, catalog: Catalog) => number, note: (slug: string, catalog: Catalog) => string }>}
 */
const ratings = {
  // Muitos jogos empatam na nota da crítica. Vem antes o que teve mais análises.
  nintendo: { least: 0, value: (slug, { scores }) => (scores[slug]?.nota ?? 0) + (scores[slug]?.analises ?? 0) / 1e4, note: (slug, { scores }) => `nota ${scores[slug].nota} da crítica` },
  xbox: { least: 500, value: (slug, { facts }) => { const { score = 0, count = 0 } = facts[slug]?.rating ?? {}; return (score * count + 4000) / (count + 1000); },
    note: (slug, { facts }) => `nota ${number.format(facts[slug]?.rating?.score ?? 0)} de 5` },
  steam: { least: 10_000, value: (slug, { facts }) => { const { percent = 0, count = 0 } = facts[slug]?.rating ?? {}; const share = percent / 100;
    return share - (share - 0.5) * 2 ** -Math.log10(count + 1); }, note: (slug, { facts }) => `${facts[slug]?.rating?.percent}% gostaram` },
};

/**
 * Os mais bem avaliados de uma loja, um cartão por jogo.
 * @param {Catalog} catalog @param {import('./lojas.js').StoreKey} key @returns {Pick[]}
 */
export function bestGames(catalog, key) {
  const { least, value, note } = ratings[key];
  const known = fame(catalog);
  /** @type {Map<string, string>} */
  const plain = new Map();
  for (const slug of gamesIn(catalog)) {
    if (storeOf(slug).key !== key || catalog.mixed?.has(slug)) continue;
    const { title } = catalog.editions[slug];
    // Jogo que ainda não saiu às vezes já tem nota, dada por quem jogou antes.
    if (waitingFor(catalog, slug)) continue;
    if (key === 'nintendo' ? !catalog.scores[slug] : (factsOf(catalog, slug)?.rating?.count ?? 0) < least) continue;
    const name = nameOf(catalog, slug);
    const other = plain.get(name);
    // No Switch, a nota é de cada edição, e vale a maior. Nas outras lojas, as edições têm quase a mesma nota, e fica a comum.
    const better = other && key === 'nintendo' ? value(slug, catalog) - value(other, catalog) : 0;
    if (!other || better > 0 || (better === 0 && title.length < catalog.editions[other].title.length)) plain.set(name, slug);
  }
  const fameOf = (/** @type {string} */ slug) => known.get(nameOf(catalog, slug)) ?? 0;
  return [...plain.values()].sort((a, b) => value(b, catalog) - value(a, catalog) || fameOf(b) - fameOf(a) || gameKey(a).localeCompare(gameKey(b)))
    .slice(0, mostBest).map((slug, index) => ({ slug, note: `${index + 1}º · ${note(slug, catalog)}` }));
}

/** @typedef {import('./perguntas-eshop.js').Question} Question */
/** @type {Record<string, Question>} */
const questions = {
  coop: { icon: 'pad', question: 'O que é um jogo coop?', answer: 'Todos no mesmo time', note: 'Coop vem de cooperativo. Os jogadores se ajudam para vencer o jogo, em vez de um jogar contra o outro.' },
  consoles: { icon: 'switch', question: 'Dá para jogar entre consoles diferentes?', answer: 'Em alguns jogos', note: 'É o que chamam de crossplay. A página do jogo avisa "Joga com quem está em outra plataforma" quando a loja informa.' },
  assinatura: { icon: 'bag', question: 'Precisa de assinatura?', answer: 'Só pela internet', note: 'No sofá, não. Pela internet, a maioria dos jogos pagos pede o Nintendo Switch Online ou o Game Pass. Na Steam não existe essa cobrança.' },
  sofa: { icon: 'heart', question: 'O que quer dizer "no sofá"?', answer: 'Todos no mesmo aparelho', note: 'Pode ser com a tela dividida ou com todos na mesma cena, cada um com um controle. Sem a palavra "coop" no cartão, o jogo pode ser só de disputa.' },
  brasil: { icon: 'chat', question: 'É português do Brasil?', answer: 'Sim', note: 'A lista usa o que cada loja informa. O jogo em que a eShop diz só "português", sem dizer de qual país, fica de fora.' },
  idioma: { icon: 'pad', question: 'O jogo abriu em inglês?', answer: 'Troque o idioma', note: 'Quase todo jogo segue o idioma do aparelho. Se não seguir, procure a opção no menu do jogo. Na Steam, ela fica nas propriedades do jogo.' },
  textos: { icon: 'copy', question: 'Tem voz em português?', answer: 'Em alguns', note: 'Aqui entram os jogos com menus ou legendas em português. A voz, quando conferimos, aparece no cartão e na lista de jogos dublados.' },
  ficha: { icon: 'search', question: 'E um jogo fora da lista?', answer: 'Veja na página dele', note: 'Busque o jogo no alto da página. A ficha responde se tem português e se é só no texto ou também na voz.' },
  conferida: { icon: 'star', question: 'Como a lista foi feita?', answer: 'Conferida jogo a jogo', note: 'As lojas marcam voz em português até em jogos que não têm fala nenhuma. Conferimos um por um e tiramos esses.' },
  semSwitch: { icon: 'switch', question: 'E os jogos de Switch?', answer: 'Só os confirmados', note: 'A eShop diz se o jogo tem português, mas não se é na voz ou no texto. Entram os que uma análise, a editora ou um pacote de voz da própria eShop confirma.' },
  pacote: { icon: 'download', question: 'A voz vem junto?', answer: 'Quase sempre', note: 'Em alguns jogos, e em muitos do Switch, ela é um download gratuito à parte. Se o jogo abrir em inglês, procure o pacote de idioma na página dele na loja.' },
  original: { icon: 'chat', question: 'Dá para usar a voz original?', answer: 'Quase sempre', note: 'A maioria dos jogos deixa escolher a voz e a legenda em separado, no menu de idioma ou de áudio.' },
  siga: { icon: 'clock', question: 'Está caro agora?', answer: 'Siga o jogo', note: 'Toque em Seguir no cartão, entre com o Google e conecte o Telegram. O Zexy avisa quando o jogo entrar em promoção.' },
  faltou: { icon: 'pad', question: 'Faltou algum jogo?', answer: 'Pode faltar', note: 'Só entra jogo pago à venda no Brasil que já tem página no Zexy: os que passaram por uma promoção e os mais famosos.' },
  ultimate: { icon: 'bag', question: 'Qual plano tem mais jogos?', answer: 'O Ultimate', note: 'Ele traz todos os jogos desta lista. O Premium e o Essential têm só uma parte, e o PC Game Pass vale só no computador.' },
  saem: { icon: 'clock', question: 'Os jogos ficam para sempre?', answer: 'Não', note: 'Todo mês entram e saem jogos. Quando um sai, só continua jogando quem comprou. O Zexy confere a lista todo dia.' },
  desconto: { icon: 'heart', question: 'Vale comprar um jogo da lista?', answer: 'Se você quer guardar', note: 'O jogo comprado é seu mesmo sem a assinatura. Quem assina ainda tem desconto em parte deles.' },
  gratuitos: { icon: 'pad', question: 'Faltou algum jogo?', answer: 'Pode faltar', note: 'Ficam de fora os jogos gratuitos, os que só rodam no PC e os que a loja do Brasil não vende separados.' },
  regraLeve: { icon: 'chart', question: 'Como a lista foi feita?', answer: 'Pelo mínimo do estúdio', note: 'Entra o jogo que pede até 4 GB de memória e roda com o vídeo do próprio processador, pelo que o estúdio escreve na Steam.' },
  meuPc: { icon: 'search', question: 'Como saber o que meu PC tem?', answer: 'Windows + R', note: 'Digite dxdiag e aperte Enter. A primeira tela mostra a memória e o processador, e a aba de vídeo mostra a placa.' },
  travando: { icon: 'handheld', question: 'O jogo está travando?', answer: 'Baixe os gráficos', note: 'No menu de vídeo do jogo, escolha a qualidade baixa e uma resolução menor. Fechar o navegador também libera memória.' },
  devolver: { icon: 'again', question: 'E se não rodar?', answer: 'Peça o dinheiro de volta', note: 'A Steam devolve em até 14 dias depois da compra, se você jogou menos de 2 horas.' },
  caixa: { icon: 'bag', question: 'Tem em caixa?', answer: 'Vários têm', note: 'Quando o Zexy acha a mídia física à venda, a página do jogo mostra o preço dela ao lado do digital.' },
};
/** @param {string} answer @param {string} note @returns {Question} */
const source = (answer, note) => ({ icon: 'star', question: 'De onde vem a nota?', answer, note });
/** @param {string} answer @param {string} note @returns {Question} */
const rule = (answer, note) => ({ icon: 'chart', question: 'Como é a ordem?', answer, note });

/**
 * `label` vai nos menus, `heading` na página e `title` na busca; `lead` recebe o número de jogos já escrito.
 * `start` é o filtro com que a lista abre, e `group` junta as listas que se apontam no alto da página.
 * @typedef {{ slug: string, path: string, label: string, short: string, heading: string, title: string, description: string, group: string, order: string,
 *   store?: import('./lojas.js').Store, start?: string, tabs?: Tabs, picks: (catalog: Catalog) => Pick[], lead: (count: string) => string,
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
    slug: 'jogos-coop', path: '/listas/jogos-coop/', label: 'Jogos coop', short: 'Coop', group: 'coop', order: 'Mais conhecidos', tabs: listTabs.together, picks: playTogether,
    heading: 'Jogos coop para jogar junto', title: 'Jogos coop e multiplayer local: Switch, Xbox e PC',
    description: 'Jogos para jogar em dois, em quatro ou pela internet no Switch, no Xbox e no PC. Veja quantos jogam na mesma tela, o preço em reais e o que está em promoção.',
    lead: count => `${count} jogos para jogar com alguém, no sofá ou pela internet.`,
    questions: [questions.coop, questions.sofa, questions.consoles, questions.assinatura],
  },
  {
    slug: 'jogos-em-portugues', path: '/listas/jogos-em-portugues/', label: 'Jogos em português', short: 'Com textos em português', group: 'portugues', order: 'Mais conhecidos', picks: inPortuguese,
    heading: 'Jogos em português do Brasil', title: 'Jogos em português: Switch, Xbox e PC',
    description: 'Jogos de Switch, Xbox e PC com menus ou legendas em português do Brasil, com preço em reais e desconto. Filtre por console, gênero e preço.',
    lead: count => `${count} jogos com menus ou legendas em português do Brasil.`,
    questions: [questions.brasil, questions.textos, questions.idioma, questions.ficha],
  },
  {
    slug: 'jogos-dublados', path: '/listas/jogos-dublados/', label: 'Jogos dublados', short: 'Dublados', group: 'portugues', order: 'Mais conhecidos', picks: dubbedGames,
    heading: 'Jogos dublados em português', title: 'Jogos dublados em português: Switch, Xbox e PC',
    description: 'Jogos com voz em português do Brasil no Switch, no Xbox e no PC, conferidos um por um. Veja o preço em reais, o desconto e até quando vai a promoção.',
    lead: count => `${count} jogos em que os personagens falam português do Brasil, conferidos um por um.`,
    questions: [questions.conferida, questions.semSwitch, questions.pacote, questions.original],
  },
  {
    slug: 'jogos-game-pass', path: '/listas/jogos-game-pass/', label: 'Jogos do Game Pass', short: 'Game Pass', group: 'game-pass', order: 'Mais conhecidos', tabs: listTabs.pass,
    store: stores.xbox, start: 'console=Xbox', picks: inGamePass,
    heading: 'Jogos do Game Pass', title: 'Jogos do Game Pass: a lista de cada plano',
    description: 'Veja os jogos que já vêm no Game Pass Ultimate, Premium, Essential e PC, com o preço de cada um sem a assinatura. A lista é conferida todo dia.',
    lead: count => `${count} jogos de Xbox que já vêm no Game Pass, com o preço de quem compra sem assinar.`,
    questions: [questions.ultimate, questions.saem, questions.desconto, questions.gratuitos],
  },
  {
    slug: 'jogos-para-pc-fraco', path: '/listas/jogos-para-pc-fraco/', label: 'Jogos para PC fraco', short: 'PC fraco', group: 'pc-fraco', order: 'Mais conhecidos', tabs: listTabs.light,
    store: stores.steam, start: 'console=Steam', picks: lightGames,
    heading: 'Jogos para PC fraco', title: 'Jogos para PC fraco: 1, 2 e 4 GB, sem placa',
    description: 'Jogos da Steam que rodam em PC fraco ou notebook simples, com até 4 GB de memória e sem placa de vídeo. Veja o preço em reais e as promoções.',
    lead: count => `${count} jogos da Steam que pedem até 4 GB de memória e nenhuma placa de vídeo separada.`,
    questions: [questions.regraLeve, questions.meuPc, questions.travando, questions.devolver],
  },
  best('nintendo', 'Switch', {
    heading: 'Os melhores jogos de Switch e Switch 2', title: 'Top 10 e os 100 melhores jogos de Switch',
    description: 'Os jogos de Nintendo Switch e Switch 2 com as maiores notas da crítica, em ordem, com o preço em reais na eShop Brasil e o que está em promoção.',
    lead: count => `Os ${count} jogos com as maiores notas da crítica no Switch e no Switch 2.`,
    source: { text: 'Notas do Metacritic', url: 'https://www.metacritic.com/browse/game/nintendo-switch/all/all-time/metascore/' },
    questions: [source('Da crítica', 'É a média das análises da imprensa reunida pelo Metacritic, de 0 a 100, na versão de Switch ou de Switch 2.'),
      rule('Pela nota', 'No empate, vem antes o jogo que teve mais análises. Quando ele tem edição de Switch e de Switch 2, aparece uma vez só.'), questions.faltou, questions.caixa],
  }),
  best('xbox', 'Xbox', {
    heading: 'Os melhores jogos de Xbox', title: 'Top 10 e os 100 melhores jogos de Xbox',
    description: 'Os jogos de Xbox com as maiores notas de quem jogou, em ordem, com o preço em reais na loja Xbox Brasil e o que está em promoção.',
    lead: count => `Os ${count} jogos mais bem avaliados por quem jogou, na loja Xbox.`,
    questions: [source('De quem jogou', 'É a nota de 1 a 5 que os jogadores dão na loja Xbox. Os preços mudam todo dia, e as notas são relidas a cada mês e meio.'),
      rule('Nota e número de votos', 'Só entra jogo com 500 avaliações ou mais. Entre notas parecidas, vale mais a que tem mais votos.'), questions.faltou, questions.caixa],
  }),
  best('steam', 'Steam', {
    heading: 'Os melhores jogos da Steam', title: 'Top 10 e os 100 melhores jogos da Steam', label: 'Melhores jogos da Steam',
    description: 'Os jogos da Steam com mais aprovação de quem jogou, em ordem, com o preço em reais e o que está em promoção agora.',
    lead: count => `Os ${count} jogos com mais aprovação de quem jogou na Steam.`,
    questions: [source('De quem jogou', 'É a parte das análises da Steam que recomenda o jogo. Os preços mudam todo dia, e as notas são relidas a cada mês e meio.'),
      rule('Aprovação e número de análises', 'Só entra jogo com 10 mil análises ou mais. Entre notas parecidas, vale mais a que tem mais análises.'), questions.faltou, questions.siga],
  }),
];
