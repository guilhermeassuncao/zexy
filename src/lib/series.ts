import data from '../data/series.json';
import shopee from '../data/shopee.json';
import type { Question } from './perguntas-eshop.js';
import { editions } from './edicoes';
import { waitingFor } from './listas.js';
import { stores, type Store } from './lojas.js';
import { physicalOffers } from './shopee.js';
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

const definitions: Series[] = [
  { slug: 'zelda', path: '/series/zelda/', label: 'Jogos de Zelda', heading: 'Jogos de Zelda no Switch e no Switch 2', store: stores.nintendo,
    title: 'Jogos de Zelda no Switch e Switch 2: lista em ordem',
    description: 'Todos os jogos de Zelda para Switch e Switch 2, em ordem de lançamento: por onde começar, como é cada um e quanto custa na eShop e em caixa.' },
  { slug: 'mario', path: '/series/mario/', label: 'Jogos do Mario', heading: 'Jogos do Mario no Switch e no Switch 2', store: stores.nintendo,
    title: 'Jogos do Mario no Switch e Switch 2: qual comprar',
    description: 'Todos os jogos do Mario para Switch e Switch 2: aventura, Kart, festa e RPG. Veja qual comprar primeiro e quanto custa na eShop e em caixa.',
    groups: ['Aventura', 'Kart e esportes', 'Festa', 'RPG', 'Turma do Mario'] },
  { slug: 'pokemon', path: '/series/pokemon/', label: 'Jogos de Pokémon', heading: 'Jogos de Pokémon no Switch e no Switch 2', store: stores.nintendo,
    title: 'Jogos de Pokémon no Switch e Switch 2: lista em ordem',
    description: 'Os jogos de Pokémon para Switch e Switch 2: por onde começar, a diferença entre as versões e quanto custa cada um na eShop e em caixa.' },
  { slug: 'resident-evil', path: '/series/resident-evil/', label: 'Resident Evil em ordem', heading: 'Resident Evil em ordem',
    title: 'Ordem dos jogos de Resident Evil: qual jogar primeiro',
    description: 'A ordem de Resident Evil pelo lançamento e pela história, por onde começar e quanto custa cada jogo no Switch, no Xbox, na Steam e em caixa.' },
];

/** A caixa mais barata entre as páginas do jogo, com o console dela. */
function cheapestBox(slugs: string[], now: number): SeriesGame['box'] {
  const offers = slugs.flatMap(slug => physicalOffers((shopee.ofertas as Record<string, unknown>)[slug], now).map(offer => ({ ...offer, slug })))
    .filter(offer => offer.console !== null).sort((a, b) => a.price - b.price);
  const [first] = offers;
  if (!first) return null;
  return { price: first.price, slug: first.slug, expiresAt: first.expiresAt, console: first.console! };
}

const platforms = ['Switch 2', 'Switch', 'Xbox', 'Steam'];
const icons = ['pad', 'star', 'chat', 'switch'] as const;

async function buildSeries(): Promise<FullSeries[]> {
  const known = await getGames();
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  const build = ({ titulo, slugs, ano, ano_versao, tipo, texto, historia = null, quando = null, grupo }: GameEntry): SeriesGame[] => {
    const found = slugs.flatMap(slug => known.get(slug) ?? []);
    if (!found.length) return [];
    // Uma linha por plataforma. Entre a edição comum e a Deluxe, vale a mais barata.
    const versions = platforms.flatMap(platform => found.filter(game => game.platform === platform).sort((a, b) => a.price - b.price).slice(0, 1))
      .map(({ slug, platform, price, regularPrice, discount, endsAt }) => ({ slug, platform, price, regularPrice, discount, endsAt, preorder: Boolean(waitingFor({ editions, today }, slug)) }));
    return [{ name: titulo, slug: found[0].slug, cover: found[0].cover, smallCover: found[0].smallCover, year: ano, remade: ano_versao, kind: tipo, text: texto, group: grupo ?? null, story: historia, when: quando,
      versions, box: cheapestBox(slugs, now) }];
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
