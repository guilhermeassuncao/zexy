// Jogos parecidos, pelas marcas que o público da Steam dá a cada jogo: "Mundo Aberto", "Metroidvania", "Cooperativo".
// As marcas saem de src/data/marcas.json (scripts/marcas.mjs), pelo nome do jogo, e servem também para as versões de console.
// O jogo que só existe na Nintendo tem as marcas escolhidas à mão, em src/data/vale-a-pena.json.
/**
 * @typedef {{ slug: string, name: string, title: string, category: string, count?: number, percent?: number, age?: number, raw?: string[] }} Entry
 *   `name` é o nome sem a edição; `count` e `percent`, quantas análises o jogo tem e quantas são boas; `age`, a idade da
 *   classificação; `raw`, todas as marcas, inclusive as que não entram na conta
 * @typedef {{ slug: string, common: string[] }} Similar `common` são as marcas que mais aproximam os dois
 */

/** O valor que o objeto tem de verdade. Um jogo se chama "Constructor", e todo objeto responde por esse nome. @template T @param {Record<string, T>} data @param {string} key @returns {T | undefined} */
export const own = (data, key) => Object.hasOwn(data, key) ? data[key] : undefined;

/** Marcas que não dizem como o jogo é, ou que quase todos têm. */
const ignored = new Set(['Indie', 'Um Jogador', 'Multijogador', 'Casual', '2D', '3D', 'Controle', 'Suporte a Controle', 'Ação', 'Aventura', 'Ação / Aventura', 'RPG', 'Estratégia',
  'Simulação', 'Conteúdo Sexual', 'Nudez', 'Hentai', 'NSFW', 'Gratuito para Jogar', 'Acesso Antecipado', 'Boa Trama', 'Atmosférico', 'Trilha Sonora', 'Trilha Sonora Boa', 'Clássico',
  'Violento', 'Violência Detalhada', 'Memes', 'Tutorial', 'Colorido', 'Bonito', 'Alta Rejogabilidade', 'Compatível com Mods', 'LGBTQIA+', 'Fofo', 'Obra-Prima', 'Benchmark',
  'Primeira Pessoa', 'Terceira Pessoa', 'Moderno', 'Estilizado', 'Pontos, Pontos, Pontos!', 'Linear', 'Remake', 'Trackball', 'Mandando Bala', 'Do Bem', 'Editor de Níveis',
  'Controle com Alavanca Dupla', 'TrackIR', 'Hardware', 'Software', 'Utilitários', 'Mod']);
const mostTags = 14;
/** As marcas do começo são as que mais gente escolheu. Uma do fim da lista pode ser piada ou engano. */
const strongest = 10;
/** @param {string[] | undefined} raw @param {Set<string>} wanted */
const marked = (raw, wanted) => raw?.slice(0, strongest).some(tag => wanted.has(tag)) ?? false;
const fear = new Set(['Terror', 'Terror Psicológico', 'Terror de Sobrevivência']);
/**
 * As marcas que entram na conta. Em jogo de criança, "Terror Psicológico" costuma ser piada do público da Steam: ela só vale
 * quando "Terror" também está entre as mais votadas. @param {string[]} tags da mais votada para a menos @param {number} [age]
 */
export const usefulTags = (tags, age) => tags.filter(tag => !ignored.has(tag) && !((age ?? 99) <= 6 && fear.has(tag) && !marked(tags, new Set(['Terror'])))).slice(0, mostTags);
/** @type {Record<string, number>} */
const inWords = { livre: 0, seis: 6, dez: 10, doze: 12, quatorze: 14, catorze: 14, dezesseis: 16, dezoito: 18 };
/** A idade da classificação: "Livre" é 0, "14 anos", 14, e "Não recomendado para menores de dez anos", 10. @param {string | null} [text] */
export const ageOf = text => {
  const [found] = text?.toLowerCase().match(/\d+|\b(?:livre|seis|dez|doze|quatorze|catorze|dezesseis|dezoito)\b/) ?? [];
  return found ? inWords[found] ?? Number(found) : undefined;
};
/** Nomes que a Steam traduziu ao pé da letra ou que só quem joga muito entende. @type {Record<string, string>} */
const friendly = { 'Impiedoso': 'desafio alto', 'Saques': 'itens para coletar', 'Fabricação': 'criação de itens', 'Porradaria': 'briga de rua', 'Reúna a Galera': 'festa com os amigos',
  'Colete Tudo': 'itens escondidos', 'Faça o que Quiser': 'liberdade para criar', 'Inferno de Balas': 'chuva de tiros', 'Paraíso de Balas': 'chuva de tiros', 'Tiro de Tiozão': 'tiro à moda antiga',
  'Local para 4 Jogadores': 'até quatro no mesmo lugar', 'Mandando Bala': 'tiro sem parar', 'Velha-Guarda': 'jeito dos jogos antigos', 'Você Decide': 'escolhas que mudam a história',
  'Porrada': 'briga de rua', 'Protagonista Mulher': 'protagonista mulher', 'Velho Oeste': 'Velho Oeste', 'Segunda Guerra Mundial': 'Segunda Guerra Mundial', 'Primeira Guerra Mundial': 'Primeira Guerra Mundial',
  'Tiro em Primeira Pessoa (FPS)': 'tiro em primeira pessoa', 'Estratégia em Tempo Real (RTS)': 'estratégia em tempo real', 'Jogador x Jogador (PvP)': 'disputa entre jogadores',
  'Jogador X Ambiente (PvE)': 'união contra o computador', 'RV': 'realidade virtual', 'FMV': 'cenas com atores', 'Lovecraftiano': 'terror de Lovecraft', 'Em Grupos': 'jogo de festa', 'Corredor': 'corrida sem fim',
  'SHMUP com Visão Superior': 'tiro visto de cima', 'Progressão Ociosa': 'avança sozinho', 'Companheiro de Área de Trabalho': 'fica no canto da tela', 'Jump Scare': 'sustos' };
const list = new Intl.ListFormat('pt-BR');
/** O que os dois têm em comum: "Zumbis, sobrevivência e mundo aberto". @param {string[]} tags */
export const commonLabel = tags => {
  const text = list.format(new Set(tags.map(tag => friendly[tag] ?? tag.split(' ').map(word => /^(?:[A-Z]{2,}|\d.*|eSports)$/.test(word) ? word : word.toLowerCase()).join(' '))));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
/** Uma marca geral e as que já dizem o mesmo com mais detalhe. @type {Record<string, string[]>} */
const covered = { 'Cooperativo': ['Cooperativo On-line', 'Cooperativo Local', 'Campanha Cooperativa'], 'Multijogador Local': ['Local para 4 Jogadores', 'Cooperativo Local', 'Tela Dividida'],
  'Terror': ['Terror Psicológico', 'Terror de Sobrevivência'], 'Em Turnos': ['Estratégia em Turnos', 'Combate em Turnos', 'Tática por Turnos'], 'Roguelike': ['Roguelike de Ação', 'Montagem de Decks Roguelike', 'Roguelike Tradicional'],
  'Roguelite': ['Roguelike', 'Roguelike de Ação', 'Montagem de Decks Roguelike'], 'Plataforma': ['Plataforma 2D', 'Plataforma 3D', 'Plataforma de Precisão', 'Plataforma com Quebra-Cabeça'],
  'Cartas': ['Batalha com Cartas', 'Montagem de Decks', 'Montagem de Decks Roguelike', 'Jogo de Cartas'], 'Montagem de Decks': ['Montagem de Decks Roguelike'], 'Sobrevivência': ['Sobrevivência em Mundo Aberto'] };
/** As três marcas que mais aproximam, sem repetir a ideia: "terror psicológico" dispensa "terror". @param {string[]} tags da mais forte para a menos */
export const threeTags = tags => {
  /** @type {string[]} */
  const chosen = [];
  for (const tag of tags) {
    if (chosen.some(other => covered[tag]?.includes(other))) continue;
    const general = chosen.findIndex(other => covered[other]?.includes(tag));
    if (general >= 0) chosen[general] = tag;
    else if (chosen.length < 3) chosen.push(tag);
    else break;
  }
  return [...new Set(chosen)];
};
/** A mesma empresa com outro nome em outra loja. @type {Record<string, string>} */
const renamed = { wb: 'warnerbros', microsoft: 'xbox', plaion: 'deepsilver', kochmedia: 'deepsilver', bethesdasoftworks: 'bethesda' };
/** O nome de uma empresa, sem o que muda de uma loja para outra: "SUPERGIANT GAMES, LLC" vira "supergiant". @param {string | null} [name] */
export const company = name => {
  const short = (name ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\b(?:inc|ltd|llc|gmbh|co|corp|corporation|games?|studios?|entertainment|interactive|publishing|digital|the)\b/g, ' ').replace(/[^a-z0-9]+/g, '');
  return own(renamed, short) ?? short;
};
/** O mesmo nome pode ser de dois jogos. Com o estúdio ou a editora em comum, é o mesmo. @param {string[]} known já sem o que muda @param {(string | null | undefined)[]} names */
export const sameMaker = (known, names) => names.map(company).some(name => name.length > 1 && known.some(other => name === other || (Math.min(name.length, other.length) > 2 && (name.includes(other) || other.includes(name)))));
/** O nome sem o que diz só a versão: "the witcher 3 wild hunt remastered" é o The Witcher 3. @param {string} name */
export const looseKey = name => name.replace(/ (?:remastered|remasterizado|hd|directors cut|redux|previa do jogo|game preview)$/, '');

/** Quantos da mesma série podem aparecer. Quem procura parecidos já conhece a série. */
const mostOfSeries = 2;
/** Uma marca de meia dúzia de jogos não pode decidir sozinha. */
const rarest = 3.6;
/** Abaixo disso, os dois só têm o gênero em comum. */
const leastAlike = 0.36;

/** Marcas que só dizem com quem se joga. Sozinhas, elas juntariam o Tetris com o futebol. */
const modes = new Set(['Cooperativo', 'Cooperativo Local', 'Cooperativo On-line', 'Campanha Cooperativa', 'Multijogador Local', 'Local para 4 Jogadores', 'Tela Dividida', 'Competitivo',
  'Jogador x Jogador (PvP)', 'Jogador X Ambiente (PvE)', 'Para Toda a Família', 'Multijogador Massivo', 'eSports']);
/** Nos feitos para jogar em dupla, como A Way Out e It Takes Two, isso já é o que o jogo tem de principal. */
const duo = new Set(['Cooperativo', 'Cooperativo Local', 'Cooperativo On-line', 'Campanha Cooperativa', 'Tela Dividida']);
/** @param {Entry} game */
const madeForTwo = ({ raw }) => (raw?.slice(0, 5).filter(tag => duo.has(tag)).length ?? 0) > 1;
const erotic = new Set(['Hentai', 'NSFW']);
const sexual = new Set(['Conteúdo Sexual', 'Nudez', 'Hentai', 'NSFW']);
const harsh = new Set(['Violência Detalhada', 'Violento', 'Terror']);
const sports = new Set(['Esportes', 'Futebol', 'Futebol Americano', 'Basquete', 'Hóquei', 'Golfe', 'Tênis', 'Boxe', 'Luta Livre', 'Beisebol', 'Críquete']);
/**
 * Se um jogo pode aparecer na ficha do outro. A de criança não mostra jogo de adulto, e nenhuma mostra jogo erótico, a não ser
 * a de outro. O futebol e o basquete têm 18 anos pelas compras, e continuam juntos. @param {Entry} from @param {Entry} to
 */
export const suits = (from, to) => {
  if (marked(to.raw, erotic) && !marked(from.raw, erotic)) return false;
  if (from.age === undefined || from.age > 12) return true;
  if (marked(to.raw, sexual) && !marked(from.raw, sexual)) return false;
  if (from.age > 10) return true;
  // Sem classificação em loja nenhuma, as marcas decidem. Sem elas também, ninguém sabe o que o jogo mostra, e ele fica de fora.
  if (to.age === undefined) return Boolean(to.raw?.length) && (!marked(to.raw, harsh) || marked(from.raw, harsh));
  return to.age < (from.age <= 6 ? 16 : 18) || (marked(from.raw, sports) && marked(to.raw, sports));
};

/** O que vem dentro de cada coletânea ou versão ampliada: quem está na ficha de um não precisa pagar pelo outro. @type {Record<string, string[]>} */
const inside = {
  'pokemon sword and pokemon shield double pack': ['pokemon sword', 'pokemon shield'], 'super mario galaxy super mario galaxy 2': ['super mario galaxy', 'super mario galaxy 2'],
  'overcooked all you can eat': ['overcooked', 'overcooked 2', 'overcooked overcooked 2'], 'overcooked overcooked 2': ['overcooked', 'overcooked 2'],
  // O nome sem a edição é o mesmo do primeiro jogo, e por isso aqui vale o endereço da ficha.
  'mass-effect-legendary-edition-xbox': ['mass effect 2', 'mass effect 3'], 'mass-effect-legendary-edition-steam': ['mass effect 2', 'mass effect 3'],
  'yu gi oh legacy of the duelist link evolution': ['yu gi oh legacy of the duelist'], 'rayman legends retold': ['rayman legends'], 'oneshot world machine': ['oneshot'], 'bee simulator the hive': ['bee simulator'],
  'dragons dogma 2 dark arisen': ['dragons dogma 2'], 'house flipper remastered collection': ['house flipper'], 'fable anniversary': ['fable the lost chapters'], 'ys x proud nordics': ['ys x nordics'],
  'the walking dead the telltale definitive series': ['the walking dead', 'the walking dead season two', 'the walking dead a new frontier', 'the walking dead the final season', 'the walking dead michonne a telltale miniseries'],
  'azure striker gunvolt trilogy': ['azure striker gunvolt 3'], 'gunvolt chronicles luminous avenger ix 1 2 dual collection': ['gunvolt chronicles luminous avenger ix 2'],
  'call of duty modern warfare remastered': ['call of duty 4 modern warfare', 'call of duty 4 modern warfare 2007'], 'call of duty modern warfare remastered 2017': ['call of duty 4 modern warfare', 'call of duty 4 modern warfare 2007'],
  'star wars battlefront classic collection': ['star wars battlefront classic 2004', 'star wars battlefront ii classic 2005'],
};
/** @param {{ slug: string, name: string }} all @param {{ name: string }} one */
const holds = (all, one) => (own(inside, all.slug) ?? own(inside, all.name))?.includes(one.name) ?? false;
/** O mesmo jogo, em outra versão ou dentro de uma coletânea. @param {{ slug: string, name: string }} a @param {{ slug: string, name: string }} b */
const sameContent = (a, b) => looseKey(a.name) === looseKey(b.name) || holds(a, b) || holds(b, a);

/** As duas primeiras palavras que dizem o jogo: "the legend of zelda" vira "legend zelda", e "hades ii", "hades". @param {string} name */
export const seriesKey = name => {
  // Aqui a segunda palavra não separa a série: Sword, Shield, Scarlet e Violet são todos Pokémon.
  if (name.startsWith('pokemon ')) return 'pokemon';
  const words = name.split(' ').filter(word => !/^(?:the|a|an|of|and|o|os|as|do|da|de|e)$/.test(word));
  const number = words.findIndex((word, position) => position && /^(?:\d+|[ivx]+)$/.test(word));
  return words.slice(0, number === 1 ? 1 : 2).join(' ');
};
/**
 * Monta a busca uma vez, para uma plataforma.
 * @param {Entry[]} entries @param {(name: string) => string[]} tagsOf as marcas de um jogo, da mais votada para a menos
 */
export function similarIn(entries, tagsOf) {
  /** @type {Map<string, Entry>} */
  const games = new Map();
  /** Com edições de idades diferentes, a ficha segue a menor. @type {Map<string, number>} */
  const youngest = new Map();
  for (const entry of entries) {
    const known = games.get(entry.name);
    if (entry.age !== undefined) youngest.set(entry.name, Math.min(entry.age, youngest.get(entry.name) ?? 99));
    // O jogo comum representa as edições dele: é o de nome mais curto.
    const rank = (/** @type {Entry} */ { category, title }) => (category === 'game' ? 0 : 1000) + title.length;
    if (tagsOf(entry.name).length && (!known || rank(entry) < rank(known))) games.set(entry.name, entry);
  }
  /** @type {Map<string, number>} */
  const seen = new Map();
  for (const name of games.keys()) for (const tag of tagsOf(name)) seen.set(tag, (seen.get(tag) ?? 0) + 1);
  /** Uma marca rara aproxima mais que uma comum, e a mais votada pesa mais. @param {string} name */
  const vector = name => {
    const weights = tagsOf(name).map((tag, position) => /** @type {[string, number]} */ ([tag, Math.min(rarest, Math.log(1 + games.size / ((seen.get(tag) ?? 0) + 1))) * (1 - position * 0.045)]));
    const size = Math.hypot(...weights.map(([, weight]) => weight)) || 1;
    return weights.map(([tag, weight]) => /** @type {[string, number]} */ ([tag, weight / size]));
  };
  /** @type {Map<string, [string, number][]>} */
  const byTag = new Map();
  for (const name of games.keys()) for (const [tag, weight] of vector(name)) {
    const list = byTag.get(tag);
    if (list) list.push([name, weight]); else byTag.set(tag, [[name, weight]]);
  }
  /** Entre dois igualmente parecidos, vem o mais conhecido e mais bem avaliado. @param {Entry} entry */
  const standing = ({ count = 0, percent = 75 }) => 0.35 + 0.65 * Math.min(1, Math.log10(1 + count) / 6) - (percent < 70 ? 0.1 : 0);
  /** @type {Map<string, Similar[]>} */
  const cache = new Map();

  /** @param {string} name @param {string} [slug] só faz diferença na coletânea que tem o nome do primeiro jogo @param {number} [shown] @returns {Similar[]} */
  return (name, slug = '', shown = 8) => {
    const key = own(inside, slug) ? slug : name;
    const cached = cache.get(key);
    if (cached) return cached;
    const from = { ...(games.get(name) ?? { title: name, category: 'game' }), name, slug: key, age: youngest.get(name) };
    /** @type {Map<string, { score: number, parts: [string, number][] }>} */
    const scores = new Map();
    for (const [tag, weight] of vector(name)) for (const [other, theirs] of byTag.get(tag) ?? []) {
      const entry = scores.get(other) ?? { score: 0, parts: [] };
      entry.score += weight * theirs;
      entry.parts.push([tag, weight * theirs]);
      scores.set(other, entry);
    }
    const ranked = [...scores].filter(([, { score }]) => score >= leastAlike)
      .map(([other, { score, parts }]) => ({ game: /** @type {Entry} */ (games.get(other)), tags: parts.sort((a, b) => b[1] - a[1]).map(([tag]) => tag), score }))
      .filter(({ game, tags }) => (tags.slice(0, 5).some(tag => !modes.has(tag)) || (madeForTwo(from) && madeForTwo(game))) && !sameContent(from, game) && suits(from, game))
      .map(({ game, tags, score }) => ({ game, tags, value: score * standing(game) }))
      .sort((a, b) => b.value - a.value || a.game.name.localeCompare(b.game.name));
    /** @type {Map<string, number>} */
    const series = new Map();
    /** @type {Similar[]} */
    const chosen = [];
    /** @type {Entry[]} */
    const taken = [];
    for (const { game, tags } of ranked) {
      if (chosen.length === shown) break;
      const family = seriesKey(game.name);
      if (taken.some(other => sameContent(other, game)) || (series.get(family) ?? 0) >= mostOfSeries) continue;
      taken.push(game);
      series.set(family, (series.get(family) ?? 0) + 1);
      chosen.push({ slug: game.slug, common: threeTags(tags) });
    }
    cache.set(key, chosen);
    return chosen;
  };
}
