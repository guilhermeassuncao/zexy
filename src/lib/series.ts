import guides from '../data/consoles.json';
import data from '../data/series.json';
import shopee from '../data/shopee.json';
import type { Question } from './perguntas-eshop.js';
import { editions } from './edicoes';
import { waitingFor } from './listas.js';
import { stores, type Store } from './lojas.js';
import { boxFinder } from './shopee.js';
import { getGames, type ListedGame } from './vitrine';

// As páginas de série: um cartão por jogo, com o preço em cada loja. O ano, a ordem da história e os textos foram escritos e
// conferidos à mão em src/data/series.json. O preço, a capa e as caixas da Shopee saem da coleta.
interface GameEntry { titulo: string; slugs: string[]; ano: number; ano_versao: number | null; tipo: string; texto: string;
  historia?: number | null; quando?: string | null; grupo?: string; geracao?: number | null; regiao?: string | null }
interface SeriesData { resposta: string; comecar: { slug: string; para: string; texto: string }[]; jogos: GameEntry[]; pacotes?: { titulo: string; slugs: string[]; jogos: string[] }[];
  faltam?: string[]; perguntas: { pergunta: string; resposta: string; nota: string }[]; fontes: { nome: string; url: string }[] }

export interface Series { slug: string; path: string; label: string; heading: string; title: string; description: string; store?: Store;
  /** Os grupos em que os jogos se dividem, na ordem dos botões. Com eles, a página vai do jogo mais novo no console ao mais antigo. */ groups?: string[] }
/** O preço de um jogo em uma plataforma. */
export type Version = Pick<ListedGame, 'slug' | 'platform' | 'price' | 'regularPrice' | 'discount' | 'endsAt'> & { /** Ainda não saiu. */ preorder: boolean };
export interface SeriesGame { name: string; slug: string; cover: string; smallCover: string; year: number; remade: number | null; kind: string; text: string; group: string | null; story: number | null;
  when: string | null; versions: Version[]; box: { price: number; console: string; slug: string; expiresAt: number } | null }
export type FullSeries = Series & { games: SeriesGame[]; packs: SeriesGame[]; start: { game: SeriesGame; why: string; text: string }[]; answer: string; missing: string[];
  questions: Question[]; sources: { name: string; url: string }[] };

export const definitions: Series[] = [
  { slug: 'gta', path: '/series/gta/', label: 'Jogos de GTA', heading: 'Todos os jogos de GTA e por onde começar',
    title: 'Jogos de GTA: ordem da história e por onde começar',
    description: 'Veja os jogos de GTA para Switch, Xbox e PC, em que ano cada história se passa, qual jogar primeiro e o que já se sabe sobre GTA VI no PC e online.' },
  { slug: 'zelda', path: '/series/zelda/', label: 'Jogos de Zelda', heading: 'Jogos de Zelda no Switch e no Switch 2', store: stores.nintendo,
    title: 'Jogos de Zelda no Switch e Switch 2: lista em ordem',
    description: 'Todos os jogos de Zelda para Switch e Switch 2, em ordem de lançamento: por onde começar, como é cada um e quanto custa na eShop e em caixa.' },
  { slug: 'god-of-war', path: '/series/god-of-war/', label: 'Jogos de God of War', heading: 'Jogos de God of War',
    title: 'God of War: ordem dos jogos e por qual começar',
    description: 'Veja os dois jogos de God of War para PC, por qual começar, a ordem da história desde a Grécia e a data do próximo jogo da série.' },
  { slug: 'the-last-of-us', path: '/series/the-last-of-us/', label: 'Jogos de The Last of Us', heading: 'Jogos de The Last of Us',
    title: 'The Last of Us: ordem dos jogos e por onde começar',
    description: 'Veja os dois jogos de The Last of Us para PC, a ordem certa da história, em que ano cada um se passa e o que se sabe sobre a Parte III.' },
  { slug: 'mario', path: '/series/mario/', label: 'Jogos do Mario', heading: 'Jogos do Mario no Switch e no Switch 2', store: stores.nintendo,
    title: 'Jogos do Mario no Switch e Switch 2: qual comprar',
    description: 'Todos os jogos do Mario para Switch e Switch 2: aventura, Kart, festa e RPG. Veja qual comprar primeiro e quanto custa na eShop e em caixa.',
    groups: ['Aventura', 'Kart e esportes', 'Festa', 'RPG', 'Turma do Mario'] },
  { slug: 'resident-evil', path: '/series/resident-evil/', label: 'Resident Evil em ordem', heading: 'Resident Evil em ordem',
    title: 'Ordem dos jogos de Resident Evil: qual jogar primeiro',
    description: 'A ordem de Resident Evil pelo lançamento e pela história, por onde começar e quanto custa cada jogo no Switch, no Xbox, na Steam e em caixa.' },
  { slug: 'pokemon', path: '/series/pokemon/', label: 'Jogos de Pokémon', heading: 'Jogos de Pokémon no Switch e no Switch 2', store: stores.nintendo,
    title: 'Jogos de Pokémon no Switch e Switch 2: lista em ordem',
    description: 'Os jogos de Pokémon para Switch e Switch 2: por onde começar, a diferença entre as versões e quanto custa cada um na eShop e em caixa.' },
  { slug: 'homem-aranha', path: '/series/homem-aranha/', label: 'Jogos do Homem-Aranha', heading: 'Jogos do Homem-Aranha',
    title: 'Jogos do Homem-Aranha: a ordem e por onde começar',
    description: 'Veja os três jogos do Homem-Aranha para PC, em que ordem jogar, com quem você joga em cada um, se têm português e o que vem depois.' },
  { slug: 'call-of-duty', path: '/series/call-of-duty/', label: 'Jogos de Call of Duty', heading: 'Todos os jogos de Call of Duty e por onde começar',
    title: 'Jogos de Call of Duty: a ordem certa e qual jogar',
    description: 'Veja os jogos de Call of Duty para Switch 2, Xbox e PC, a ordem de Modern Warfare e de Black Ops, qual jogar primeiro e quais têm português.',
    groups: ['Modern Warfare atual', 'Modern Warfare clássico', 'Black Ops', 'Segunda Guerra', 'Outros'] },
  { slug: 'minecraft', path: '/series/minecraft/', label: 'Jogos de Minecraft', heading: 'Jogos de Minecraft: qual comprar e o que muda em cada um',
    title: 'Jogos de Minecraft: lista e diferença de Java e Bedrock',
    description: 'Veja os quatro jogos de Minecraft para Switch, Xbox e Steam, por qual começar e qual é a diferença entre as versões Java e Bedrock.' },
  { slug: 'red-dead', path: '/series/red-dead/', label: 'Jogos de Red Dead', heading: 'Todos os jogos de Red Dead e por onde começar',
    title: 'Jogos de Red Dead: ordem da história e qual jogar',
    description: 'Veja os jogos de Red Dead para Switch, Xbox e PC, a ordem da história, qual jogar primeiro, se tem modo online e o que se sabe sobre um terceiro jogo.' },
  { slug: 'assassins-creed', path: '/series/assassins-creed/', label: 'Assassin\'s Creed', heading: 'Jogos de Assassin\'s Creed em ordem',
    title: 'Assassin\'s Creed: ordem dos jogos e onde comprar',
    description: 'Veja a ordem dos jogos de Assassin\'s Creed, a época em que cada um se passa, por qual começar e quais existem para Switch, Xbox e Steam.',
    groups: ['Ação e furtividade', 'RPG de mundo aberto', 'Aventuras menores'] },
  { slug: 'dragon-ball', path: '/series/dragon-ball/', label: 'Jogos de Dragon Ball', heading: 'Jogos de Dragon Ball: qual escolher para começar',
    title: 'Jogos de Dragon Ball: qual é o melhor para começar',
    description: 'Compare os jogos de Dragon Ball para Switch, Xbox e Steam: qual conta a história do anime, qual é só de luta, quais têm português e quais jogar com amigos.' },
  { slug: 'naruto', path: '/series/naruto/', label: 'Jogos do Naruto', heading: 'Jogos do Naruto',
    title: 'Jogos do Naruto: a ordem e por qual Storm começar',
    description: 'Veja os seis jogos do Naruto para PC, Xbox e Switch, qual parte do anime cada um conta, quais têm português e quais dá para jogar de dois.' },
  { slug: 'mortal-kombat', path: '/series/mortal-kombat/', label: 'Jogos de Mortal Kombat', heading: 'Mortal Kombat: ordem dos jogos e por qual começar',
    title: 'Mortal Kombat: ordem dos jogos e por qual começar',
    description: 'Veja a ordem da história de Mortal Kombat, por qual jogo começar, o que é expansão e o que é jogo completo, e quais são dublados em português.' },
  { slug: 'sonic', path: '/series/sonic/', label: 'Jogos do Sonic', heading: 'Jogos do Sonic: qual escolher e por onde começar',
    title: 'Jogos do Sonic: lista, ordem e por qual começar',
    description: 'Os jogos do Sonic para Switch, Xbox e Steam, separados em 3D, clássicos, corrida e festa: por qual começar, quais têm português e quais são para grupo.',
    groups: ['Aventura 3D', 'Plataforma clássica', 'Corrida', 'Festa'] },
  { slug: 'dark-souls', path: '/series/dark-souls/', label: 'Dark Souls e Elden Ring', heading: 'Dark Souls e Elden Ring: por qual começar',
    title: 'Dark Souls e Elden Ring: ordem e por qual começar',
    description: 'Veja a ordem de Dark Souls, Elden Ring, Nightreign e Sekiro, qual é o mais fácil para começar, quais têm português e quais dá para jogar com amigos.' },
  { slug: 'the-witcher', path: '/series/the-witcher/', label: 'Jogos de The Witcher', heading: 'Jogos de The Witcher',
    title: 'The Witcher: ordem dos jogos e por onde começar',
    description: 'Veja os quatro jogos de The Witcher, por qual começar, o que muda no Witcher 3 Remastered, quais têm português e quando sai o próximo.' },
  { slug: 'forza', path: '/series/forza/', label: 'Jogos de Forza', heading: 'Jogos de Forza: Horizon e Motorsport',
    title: 'Forza: diferença entre Horizon e Motorsport e preços',
    description: 'Entenda a diferença entre Forza Horizon e Forza Motorsport, veja por qual jogo começar e quais ainda estão à venda para Xbox e Steam.' },
  { slug: 'need-for-speed', path: '/series/need-for-speed/', label: 'Need for Speed', heading: 'Jogos de Need for Speed',
    title: 'Need for Speed: qual jogar primeiro e onde comprar',
    description: 'Veja quais jogos de Need for Speed estão à venda para Switch, Xbox e Steam, por qual começar, quais têm português e quais têm modo pela internet.' },
  { slug: 'halo', path: '/series/halo/', label: 'Jogos de Halo', heading: 'Jogos de Halo: ordem da história e por onde começar',
    title: 'Jogos de Halo em ordem: por onde começar a jogar',
    description: 'Veja os jogos de Halo à venda no Xbox e na Steam, a ordem da história, o que vem na Master Chief Collection e por qual começar.' },
  { slug: 'gears-of-war', path: '/series/gears-of-war/', label: 'Jogos de Gears of War', heading: 'Jogos de Gears of War: ordem da história e por onde começar',
    title: 'Gears of War em ordem: todos os jogos da história',
    description: 'Veja os jogos de Gears of War à venda no Xbox e na Steam, a ordem da história, do E-Day ao Gears 5, e por qual deles começar.' },
  { slug: 'far-cry', path: '/series/far-cry/', label: 'Jogos de Far Cry', heading: 'Todos os jogos de Far Cry e por onde começar',
    title: 'Jogos de Far Cry: qual jogar primeiro e a ordem',
    description: 'Veja os jogos de Far Cry para Xbox e PC, qual jogar primeiro, se existe ordem certa, quais têm vozes em português e quais dá para jogar em dupla.' },
  { slug: 'fallout', path: '/series/fallout/', label: 'Jogos de Fallout', heading: 'Jogos de Fallout: ordem da história e por onde começar',
    title: 'Jogos de Fallout em ordem: ano de cada história',
    description: 'Veja os jogos de Fallout para Switch 2, Xbox e Steam, o ano em que cada história se passa, quais têm português e por qual começar.' },
];

/** A caixa mais barata entre as páginas do jogo, com o console dela. A edição especial repete a caixa da comum, e a página da comum vem antes. */
function cheapestBox(slugs: string[], boxes: ReturnType<typeof boxFinder>): SeriesGame['box'] {
  const [first] = slugs.flatMap(slug => boxes.ofPage(slug).map(offer => ({ ...offer, slug })))
    .sort((a, b) => a.price - b.price || Number(a.common ?? false) - Number(b.common ?? false));
  if (!first) return null;
  return { price: first.price, slug: first.slug, expiresAt: first.expiresAt, console: first.console };
}

/** "em 1899" ou "de 1986 a 2001", para completar "a história se passa…". */
export const storyTime = (when: string) => `${/^\d+ a \d/.test(when) ? 'de' : 'em'} ${when}`;

const platforms = ['Switch 2', 'Switch', 'Xbox', 'Steam'];
const icons = ['pad', 'star', 'chat', 'switch'] as const;

async function buildSeries(): Promise<FullSeries[]> {
  const known = await getGames();
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  const boxes = boxFinder(shopee, guides, editions, now);
  const build = ({ titulo, slugs, ano, ano_versao, tipo, texto, historia = null, quando = null, grupo }: GameEntry): SeriesGame[] => {
    const found = slugs.flatMap(slug => known.get(slug) ?? []);
    if (!found.length) return [];
    // Uma linha por plataforma. Entre a edição comum e a Deluxe, vale a mais barata.
    const versions = platforms.flatMap(platform => found.filter(game => game.platform === platform).sort((a, b) => a.price - b.price).slice(0, 1))
      .map(({ slug, platform, price, regularPrice, discount, endsAt }) => ({ slug, platform, price, regularPrice, discount, endsAt, preorder: Boolean(waitingFor({ editions, today }, slug)) }));
    return [{ name: titulo, slug: found[0].slug, cover: found[0].cover, smallCover: found[0].smallCover, year: ano, remade: ano_versao, kind: tipo, text: texto, group: grupo ?? null, story: historia, when: quando,
      versions, box: cheapestBox(slugs, boxes) }];
  };
  return definitions.map(series => {
    const { resposta, comecar, jogos, pacotes = [], faltam = [], perguntas, fontes } = (data as unknown as Record<string, SeriesData>)[series.slug];
    // Na série de um console só, quem compra quer saber o que é mais novo ali. Na outra, vale a ordem em que os jogos nasceram.
    const games = jogos.flatMap(build).sort((a, b) => series.groups ? (b.remade ?? b.year) - (a.remade ?? a.year) || b.year - a.year : a.year - b.year || (a.remade ?? 0) - (b.remade ?? 0));
    const packs = pacotes.flatMap(({ slugs, titulo, jogos: inside }) => build({ titulo, slugs, ano: 0, ano_versao: null, tipo: 'pacote',
      texto: `Traz ${new Intl.ListFormat('pt-BR').format(inside)}.`, grupo: jogos.find(game => game.titulo === inside[0])?.grupo }));
    const bySlug = new Map(jogos.flatMap(({ titulo, slugs }) => slugs.map(slug => [slug, titulo] as const)));
    return {
      ...series, games, packs, answer: resposta, missing: faltam,
      start: comecar.flatMap(({ slug, para, texto }) => games.filter(game => game.name === bySlug.get(slug)).map(game => ({ game, why: para, text: texto }))),
      questions: perguntas.map(({ pergunta, resposta: answer, nota }, index) => ({ icon: icons[index % icons.length], question: pergunta, answer, note: nota })),
      sources: fontes.map(({ nome, url }) => ({ name: nome, url })),
    };
  });
}

/** A página da série de cada jogo, para o link da ficha. */
export const seriesOf = new Map(definitions.flatMap(({ slug, path, label }) => (data as unknown as Record<string, SeriesData>)[slug].jogos
  .flatMap(({ slugs }) => slugs.map(game => [game, { path, label }] as const))));

let series: ReturnType<typeof buildSeries> | undefined;
export const getSeries = () => {
  if (import.meta.env.DEV) return buildSeries();
  return series ??= buildSeries();
};
