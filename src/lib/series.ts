import guides from '../data/consoles.json';
import data from '../data/series.json';
import shopee from '../data/shopee.json';
import type { Question } from './perguntas-eshop.js';
import { boxOffer } from './consoles.js';
import { editions } from './edicoes';
import { waitingFor } from './listas.js';
import { stores, type Store } from './lojas.js';
import { boxFinder } from './shopee.js';
import { getGames, type ListedGame } from './vitrine';

// As páginas de série: um cartão por jogo, com o preço em cada loja. O ano, a ordem da história e os textos foram escritos e
// conferidos à mão em src/data/series.json. O preço, a capa e as caixas da Shopee saem da coleta.
export interface GameEntry { titulo: string; slugs: string[]; ano: number; ano_versao: number | null; tipo: string; texto: string;
  historia?: number | null; quando?: string | null; grupo?: string; geracao?: number | null; regiao?: string | null }
interface SeriesData { resposta: string; comecar: { slug: string; para: string; texto: string }[]; jogos: GameEntry[]; pacotes?: { titulo: string; slugs: string[]; jogos: string[] }[];
  faltam?: string[]; /** Os jogos da série que só existem no PS5, com a chave da caixa em consoles.json. */ noPs5?: { chave: string; titulo: string; texto: string }[];
  cronologia?: { titulo: string; texto: string; ramos: { nome: string | null; texto: string | null; jogos: { nome: string; ano: number; onde: string; slug: string | null }[] }[]; perguntas?: { pergunta: string; resposta: string; nota: string }[] }; perguntas: { pergunta: string; resposta: string; nota: string }[]; fontes: { nome: string; url: string }[]; /** Sem a data, vale a das listas. */ conferidoEm?: string }

export interface Series { slug: string; path: string; label: string; heading: string; title: string; description: string; store?: Store;
  /** Os grupos em que os jogos se dividem, na ordem dos botões. Com eles, a página vai do jogo mais novo no console ao mais antigo. */ groups?: string[] }
/** O preço de um jogo em uma plataforma. */
export type Version = Pick<ListedGame, 'slug' | 'platform' | 'price' | 'regularPrice' | 'discount' | 'endsAt'> & { /** Ainda não saiu. */ preorder: boolean };
export interface SeriesGame { name: string; slug: string; cover: string; smallCover: string; year: number; remade: number | null; kind: string; text: string; group: string | null; story: number | null;
  when: string | null; versions: Version[]; box: { price: number; console: string; /** A ficha com a caixa. Sem ficha, o botão vai direto para `url`, na Shopee. */ slug: string | null; url: string; expiresAt: number } | null }
/** Um jogo da linha do tempo. O que não está à venda no site não tem ficha nem capa. */
export interface TimelineGame { name: string; year: number; where: string; slug: string | null; cover: string | null }
export interface Timeline { title: string; text: string; branches: { name: string | null; text: string | null; games: TimelineGame[] }[]; questions: Question[] }
export interface OnlyPs5 { title: string; text: string; offer: ReturnType<typeof boxOffer> }
export type FullSeries = Series & { games: SeriesGame[]; packs: SeriesGame[]; start: { game: SeriesGame; why: string; text: string }[]; answer: string; missing: string[]; timeline: Timeline | null; onlyPs5: OnlyPs5[];
  questions: Question[]; sources: { name: string; url: string }[]; checkedAt?: string };

export const definitions: Series[] = [
  { slug: 'gta', path: '/series/gta/', label: 'Jogos de GTA', heading: 'Todos os jogos de GTA e por onde começar',
    title: 'Jogos de GTA: ordem da história e por onde começar',
    description: 'Veja os jogos de GTA para Switch, Xbox e PC, em que ano cada história se passa, qual jogar primeiro e o que já se sabe sobre GTA VI no PC e online.' },
  { slug: 'zelda', path: '/series/zelda/', label: 'Jogos de Zelda', heading: 'Jogos de Zelda: quais há no Switch e a linha do tempo', store: stores.nintendo,
    title: 'Zelda: jogos no Switch, ordem e linha do tempo',
    description: 'Todos os jogos de Zelda para Switch e Switch 2, por onde começar e quanto custam, e a linha do tempo oficial da história, com os clássicos.' },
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
  { slug: 'the-sims', path: '/series/the-sims/', label: 'Jogos de The Sims', heading: 'The Sims: o que é de graça, qual comprar e a ordem dos jogos',
    title: 'The Sims: qual comprar e o que é de graça',
    description: 'The Sims 4 é gratuito e só as expansões são pagas. Veja quando vale comprar The Sims 1, 2 ou 3, qual expansão escolher e o que se sabe do próximo.' },
  { slug: 'fnaf', path: '/series/fnaf/', label: 'Jogos de FNAF', heading: 'Jogos de FNAF (Five Nights at Freddy\'s): ordem e por onde começar',
    title: 'Jogos de FNAF em ordem e por onde começar',
    description: 'Todos os jogos de Five Nights at Freddy\'s em ordem de lançamento, com os gratuitos, a idade indicada, quais têm português e por qual começar.',
    groups: ['Clássicos', 'Exploração', 'Minijogos'] },
  { slug: 'cyberpunk', path: '/series/cyberpunk/', label: 'Cyberpunk 2077', heading: 'Cyberpunk 2077: qual versão comprar para o seu console',
    title: 'Cyberpunk 2077: qual versão vale a pena comprar',
    description: 'Veja a diferença entre Cyberpunk 2077 e a Ultimate Edition, se roda no Switch 2 e no Xbox One, se é dublado em português e o que se sabe de Cyberpunk 2.' },
  { slug: 'red-dead', path: '/series/red-dead/', label: 'Jogos de Red Dead', heading: 'Todos os jogos de Red Dead e por onde começar',
    title: 'Jogos de Red Dead: ordem da história e qual jogar',
    description: 'Veja os jogos de Red Dead para Switch, Xbox e PC, a ordem da história, qual jogar primeiro, se tem modo online e o que se sabe sobre um terceiro jogo.' },
  { slug: 'ea-fc', path: '/series/ea-fc/', label: 'EA Sports FC (FIFA)', heading: 'EA Sports FC 27 ou FC 26: qual comprar',
    title: 'EA Sports FC 27 ou FC 26: qual comprar',
    description: 'EA Sports FC é o antigo FIFA. Veja o que muda do FC 26 para o FC 27, o que falta no Nintendo Switch, a narração em português e o EA Play.' },
  { slug: 'diablo', path: '/series/diablo/', label: 'Jogos de Diablo', heading: 'Diablo: ordem da história e por qual começar',
    title: 'Diablo: ordem da história e por onde começar',
    description: 'Veja a ordem da história de Diablo, por qual jogo começar, quais dão para jogar de dois no sofá, quais pedem internet e quais têm dublagem.' },
  { slug: 'elder-scrolls', path: '/series/elder-scrolls/', label: 'Skyrim e Elder Scrolls', heading: 'Skyrim e The Elder Scrolls: qual jogar e qual versão comprar',
    title: 'Skyrim e Elder Scrolls: ordem e qual comprar',
    description: 'Entenda a diferença entre as versões de Skyrim, por qual The Elder Scrolls começar, quais têm português e o que se sabe do Elder Scrolls VI.' },
  { slug: 'assassins-creed', path: '/series/assassins-creed/', label: 'Assassin\'s Creed', heading: 'Jogos de Assassin\'s Creed em ordem',
    title: 'Assassin\'s Creed: ordem dos jogos e onde comprar',
    description: 'Veja a ordem dos jogos de Assassin\'s Creed, a época em que cada um se passa, por qual começar e quais existem para Switch, Xbox e Steam.',
    groups: ['Ação e furtividade', 'RPG de mundo aberto', 'Aventuras menores'] },
  { slug: 'final-fantasy', path: '/series/final-fantasy/', label: 'Jogos de Final Fantasy', heading: 'Jogos de Final Fantasy: qual escolher e por onde começar',
    title: 'Final Fantasy: ordem e por onde começar',
    description: 'Veja qual Final Fantasy jogar primeiro, a ordem do VII, quais têm legenda em português e onde cada um está à venda no Switch, Xbox e PC.',
    groups: ['Clássicos do I ao VI', 'Universo do VII', 'Do VIII ao XVI', 'Táticos e outros'] },
  { slug: 'hollow-knight', path: '/series/hollow-knight/', label: 'Jogos de Hollow Knight', heading: 'Hollow Knight e Silksong: qual jogar primeiro',
    title: 'Hollow Knight e Silksong: qual jogar primeiro',
    description: 'Veja se precisa jogar Hollow Knight antes de Silksong, quanto tempo dura cada um, se têm português e o que muda entre os dois jogos.' },
  { slug: 'dragon-ball', path: '/series/dragon-ball/', label: 'Jogos de Dragon Ball', heading: 'Jogos de Dragon Ball: qual escolher para começar',
    title: 'Jogos de Dragon Ball: qual é o melhor para começar',
    description: 'Compare os jogos de Dragon Ball para Switch, Xbox e Steam: qual conta a história do anime, qual é só de luta, quais têm português e quais jogar com amigos.' },
  { slug: 'naruto', path: '/series/naruto/', label: 'Jogos do Naruto', heading: 'Jogos do Naruto',
    title: 'Jogos do Naruto: a ordem e por qual Storm começar',
    description: 'Veja os seis jogos do Naruto para PC, Xbox e Switch, qual parte do anime cada um conta, quais têm português e quais dá para jogar de dois.' },
  { slug: 'harry-potter', path: '/series/harry-potter/', label: 'Jogos de Harry Potter', heading: 'Hogwarts Legacy e os outros jogos de Harry Potter',
    title: 'Hogwarts Legacy e os jogos de Harry Potter',
    description: 'Veja qual Hogwarts Legacy comprar para Switch, Xbox ou PC, se é dublado, o que se sabe da continuação e quais são os outros jogos de Harry Potter.' },
  { slug: 'silent-hill', path: '/series/silent-hill/', label: 'Jogos de Silent Hill', heading: 'Jogos de Silent Hill: ordem de lançamento e por onde começar',
    title: 'Silent Hill: ordem e por onde começar',
    description: 'Os jogos de Silent Hill em ordem, onde jogar cada um hoje, quais histórias são ligadas, por qual começar e o que se sabe do remake do primeiro.' },
  { slug: 'mortal-kombat', path: '/series/mortal-kombat/', label: 'Jogos de Mortal Kombat', heading: 'Mortal Kombat: ordem dos jogos e por qual começar',
    title: 'Mortal Kombat: ordem dos jogos e por qual começar',
    description: 'Veja a ordem da história de Mortal Kombat, por qual jogo começar, o que é expansão e o que é jogo completo, e quais são dublados em português.' },
  { slug: 'sonic', path: '/series/sonic/', label: 'Jogos do Sonic', heading: 'Jogos do Sonic: qual escolher e por onde começar',
    title: 'Jogos do Sonic: lista, ordem e por qual começar',
    description: 'Os jogos do Sonic para Switch, Xbox e Steam, separados em 3D, clássicos, corrida e festa: por qual começar, quais têm português e quais são para grupo.',
    groups: ['Aventura 3D', 'Plataforma clássica', 'Corrida', 'Festa'] },
  { slug: 'monster-hunter', path: '/series/monster-hunter/', label: 'Jogos de Monster Hunter', heading: 'Jogos de Monster Hunter: por qual começar e quais jogar com amigos',
    title: 'Monster Hunter: por qual começar e a ordem',
    description: 'Veja qual Monster Hunter é melhor para começar, a diferença entre World, Rise, Wilds e Stories e quais dá para jogar com amigos.' },
  { slug: 'dark-souls', path: '/series/dark-souls/', label: 'Dark Souls e Elden Ring', heading: 'Dark Souls e Elden Ring: por qual começar',
    title: 'Dark Souls e Elden Ring: ordem e por qual começar',
    description: 'Veja a ordem de Dark Souls, Elden Ring, Nightreign e Sekiro, qual é o mais fácil para começar, quais têm português e quais dá para jogar com amigos.' },
  { slug: 'the-witcher', path: '/series/the-witcher/', label: 'Jogos de The Witcher', heading: 'Jogos de The Witcher',
    title: 'The Witcher: ordem dos jogos e por onde começar',
    description: 'Veja os quatro jogos de The Witcher, por qual começar, o que muda no Witcher 3 Remastered, quais têm português e quando sai o próximo.' },
  { slug: 'forza', path: '/series/forza/', label: 'Jogos de Forza', heading: 'Jogos de Forza: Horizon e Motorsport',
    title: 'Forza: diferença entre Horizon e Motorsport e preços',
    description: 'Entenda a diferença entre Forza Horizon e Forza Motorsport, veja por qual jogo começar e quais ainda estão à venda para Xbox e Steam.' },
  { slug: 'ghost-of-tsushima', path: '/series/ghost-of-tsushima/', label: 'Jogos de Ghost', heading: 'Ghost of Tsushima e Ghost of Yōtei: ordem e onde jogar',
    title: 'Ghost of Tsushima e Yōtei: ordem e onde jogar',
    description: 'São dois jogos de samurai com histórias separadas. Veja a ordem, qual tem para PC, qual só existe no PS5 e se dá para jogar em português.' },
  { slug: 'uncharted', path: '/series/uncharted/', label: 'Jogos de Uncharted', heading: 'Jogos de Uncharted em ordem e quais têm para PC',
    title: 'Uncharted em ordem: quais têm para PC',
    description: 'Veja a ordem dos jogos de Uncharted, quais existem no PC, onde jogar os três primeiros e se dá para começar pela Coleção Legado dos Ladrões.' },
  { slug: 'astro-bot', path: '/series/astro-bot/', label: 'Jogos de Astro Bot', heading: 'Astro Bot: onde jogar, idade indicada e todos os jogos',
    title: 'Astro Bot: tem para PC? Idade e onde jogar',
    description: 'Astro Bot só existe no PS5. Veja se é bom para criança, se dá para jogar de dois, se tem português e quais são os outros jogos do robô.' },
  { slug: 'horizon', path: '/series/horizon/', label: 'Jogos de Horizon', heading: 'Jogos de Horizon em ordem: por onde começar',
    title: 'Jogos de Horizon em ordem: por onde começar',
    description: 'Horizon Zero Dawn, Forbidden West ou LEGO: veja a ordem da história, qual jogar primeiro, em que aparelho roda e o que ainda vai sair.' },
  { slug: 'death-stranding', path: '/series/death-stranding/', label: 'Jogos de Death Stranding', heading: 'Death Stranding 1 e 2: ordem e onde jogar',
    title: 'Death Stranding 1 e 2: ordem e onde jogar',
    description: 'São dois jogos com uma história só. Veja por qual começar, qual roda no Xbox, quando o 2 chegou ao PC e se tem dublagem em português.' },
  { slug: 'persona', path: '/series/persona/', label: 'Jogos de Persona', heading: 'Jogos de Persona: ordem e por onde começar',
    title: 'Persona: ordem dos jogos e por onde começar',
    description: 'Saiba qual Persona jogar primeiro, se precisa seguir a ordem, a diferença entre Reload e Portable e quais têm legenda em português.',
    groups: ['Jogos principais', 'Histórias extras'] },
  { slug: 'metal-gear', path: '/series/metal-gear/', label: 'Jogos de Metal Gear', heading: 'Metal Gear: ordem dos jogos e por qual começar',
    title: 'Metal Gear: ordem dos jogos e por onde começar',
    description: 'Veja a ordem dos jogos de Metal Gear, a ordem da história, por qual começar, o que vem em cada Master Collection e quais têm português.',
    groups: ['Fase de Big Boss', 'Fase de Solid Snake', 'História à parte'] },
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
  { slug: 'tomb-raider', path: '/series/tomb-raider/', label: 'Jogos de Tomb Raider', heading: 'Tomb Raider: ordem dos jogos e por qual começar',
    title: 'Tomb Raider: ordem dos jogos e por onde começar',
    description: 'Veja a ordem dos jogos de Tomb Raider em cada fase, por qual começar, quais são dublados em português e quando sai Legacy of Atlantis.',
    groups: ['Clássicos', 'Trilogia Legend', 'Trilogia de 2013', 'Nova fase', 'Série Lara Croft'] },
  { slug: 'batman', path: '/series/batman/', label: 'Jogos do Batman', heading: 'Jogos do Batman: a ordem da série Arkham e qual comprar',
    title: 'Batman Arkham: ordem dos jogos e qual comprar',
    description: 'Veja a ordem da história de Batman Arkham, o que vem em cada pacote, quais jogos têm português e como são os LEGO Batman e Gotham Knights.',
    groups: ['Série Arkham', 'Telltale', 'LEGO Batman', 'Gotham Knights'] },
  { slug: 'metroid', path: '/series/metroid/', label: 'Jogos de Metroid', heading: 'Metroid: a ordem dos jogos e por onde começar', store: stores.nintendo,
    title: 'Metroid: ordem dos jogos e por onde começar',
    description: 'Veja a ordem da história de Metroid, qual jogar primeiro no Switch e no Switch 2, quais têm português e onde encontrar os jogos antigos.' },
  { slug: 'kirby', path: '/series/kirby/', label: 'Jogos de Kirby', heading: 'Kirby: todos os jogos do Switch e por qual começar', store: stores.nintendo,
    title: 'Kirby: todos os jogos e por qual começar',
    description: 'Veja por qual Kirby começar no Switch e no Switch 2, quais dá para jogar de dois ou de quatro, quais têm português e quando sai o próximo.' },
  { slug: 'donkey-kong', path: '/series/donkey-kong/', label: 'Jogos de Donkey Kong', heading: 'Donkey Kong: todos os jogos, por qual começar e onde jogar', store: stores.nintendo,
    title: 'Donkey Kong: todos os jogos e onde jogar',
    description: 'Veja por qual Donkey Kong começar no Switch e no Switch 2, quais têm português, quais dá para jogar de dois e onde estão os clássicos.' },
  {
    slug: 'battlefield', path: '/series/battlefield/', label: 'Jogos de Battlefield', heading: 'Jogos de Battlefield: ordem da história e por onde começar',
    title: 'Battlefield: ordem dos jogos e qual jogar primeiro',
    description: 'Veja os jogos de Battlefield para Xbox e PC, a ordem da história, quais têm campanha e português, e o que se sabe sobre o próximo jogo.',
  },
  {
    slug: 'cuphead', path: '/series/cuphead/', label: 'Jogos de Cuphead', heading: 'Cuphead: qual versão comprar e o que vem depois',
    title: 'Cuphead: qual versão comprar e se dá para jogar de dois',
    description: 'Veja se vale comprar Cuphead com a expansão The Delicious Last Course, se tem português, se dá para jogar de dois e o que se sabe de Cuphead 2.',
  },
  {
    slug: 'devil-may-cry', path: '/series/devil-may-cry/', label: 'Jogos de Devil May Cry', heading: 'Devil May Cry: ordem dos jogos e por qual começar',
    title: 'Devil May Cry: ordem e qual jogar primeiro',
    description: 'Veja a ordem da história de Devil May Cry, por qual jogo começar, o que vem em cada pacote, quais têm português e a relação com o anime da Netflix.',
  },
  {
    slug: 'castlevania', path: '/series/castlevania/', label: 'Jogos de Castlevania', heading: 'Castlevania: ordem dos jogos e por onde começar',
    title: 'Castlevania: ordem dos jogos e por onde começar',
    description: 'Veja a ordem da história de Castlevania, por qual jogo começar, o que vem em cada coletânea, quais têm português e em quais jogos o anime se baseia.',
  },
  {
    slug: 'yakuza', path: '/series/yakuza/', label: 'Jogos de Yakuza', heading: 'Yakuza e Like a Dragon: ordem dos jogos e por onde começar',
    title: 'Yakuza: ordem dos jogos e por onde começar',
    description: 'Veja a ordem dos jogos de Yakuza e Like a Dragon, qual jogar primeiro, quais têm legendas em português e onde entram Judgment e Ishin.',
    groups: ['Fase de Kiryu', 'Fase de Ichiban', 'Histórias à parte'],
  },
];

/** As caixas das páginas do jogo, da mais barata para a mais cara. A edição especial repete a caixa da comum, e a página da comum vem antes. No pacote, a da comum fica de fora: o cartão não teria como avisar que ela não traz tudo. */
function gameBoxes(slugs: string[], boxes: ReturnType<typeof boxFinder>, pack: boolean): NonNullable<SeriesGame['box']>[] {
  return slugs.flatMap(slug => boxes.ofPage(slug).map(offer => ({ ...offer, slug })))
    .filter(({ common, special }) => !pack || !common || special)
    .sort((a, b) => a.price - b.price || Number(a.common ?? false) - Number(b.common ?? false))
    .map(({ price, slug, url, expiresAt, console }) => ({ price, slug, url, expiresAt, console }));
}

/** "em 1899" ou "de 1986 a 2001", para completar "a história se passa…". */
export const storyTime = (when: string) => `${/^\d+ a \d/.test(when) ? 'de' : 'em'} ${when}`;

const platforms = ['Switch 2', 'Switch', 'Xbox', 'Steam'];
const icons = ['pad', 'star', 'chat', 'switch'] as const;
const asked = (list: SeriesData['perguntas']): Question[] => list.map(({ pergunta, resposta, nota }, index) => ({ icon: icons[index % icons.length], question: pergunta, answer: resposta, note: nota }));

/** Monta os cartões de jogo com o preço em cada plataforma e a caixa. As páginas dos melhores jogos usam os mesmos. */
export async function gameBuilder() {
  const known = await getGames();
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  const boxes = boxFinder(shopee, guides, editions, now);
  const build = ({ titulo, slugs, ano, ano_versao, tipo, texto, historia = null, quando = null, grupo }: GameEntry): (SeriesGame & { /** Uma caixa por console, da mais barata para a mais cara. */ boxes: NonNullable<SeriesGame['box']>[] })[] => {
    const found = slugs.flatMap(slug => known.get(slug) ?? []);
    if (!found.length) return [];
    // Uma linha por plataforma. Entre a edição comum e a Deluxe, vale a mais barata.
    const versions = platforms.flatMap(platform => found.filter(game => game.platform === platform).sort((a, b) => a.price - b.price).slice(0, 1))
      .map(({ slug, platform, price, regularPrice, discount, endsAt }) => ({ slug, platform, price, regularPrice, discount, endsAt, preorder: Boolean(waitingFor({ editions, today }, slug)) }));
    const inBox = gameBoxes(slugs, boxes, tipo === 'pacote');
    return [{ name: titulo, slug: found[0].slug, cover: found[0].cover, smallCover: found[0].smallCover, year: ano, remade: ano_versao, kind: tipo, text: texto, group: grupo ?? null, story: historia, when: quando,
      versions, box: inBox[0] ?? null, boxes: inBox }];
  };
  return { build, known, boxes, now };
}

async function buildSeries(): Promise<FullSeries[]> {
  const { build, known, now } = await gameBuilder();
  return definitions.map(series => {
    const { resposta, comecar, jogos, pacotes = [], faltam = [], noPs5 = [], cronologia, perguntas, fontes, conferidoEm } = (data as unknown as Record<string, SeriesData>)[series.slug];
    // Na série de um console só, quem compra quer saber o que é mais novo ali. Na outra, vale a ordem em que os jogos nasceram.
    const games = jogos.flatMap(build).sort((a, b) => series.groups ? (b.remade ?? b.year) - (a.remade ?? a.year) || b.year - a.year : a.year - b.year || (a.remade ?? 0) - (b.remade ?? 0));
    const packs = pacotes.flatMap(({ slugs, titulo, jogos: inside }) => build({ titulo, slugs, ano: 0, ano_versao: null, tipo: 'pacote',
      texto: `Traz ${new Intl.ListFormat('pt-BR').format(inside)}.`, grupo: jogos.find(game => game.titulo === inside[0])?.grupo }));
    const bySlug = new Map(jogos.flatMap(({ titulo, slugs }) => slugs.map(slug => [slug, titulo] as const)));
    return {
      ...series, games, packs, answer: resposta, missing: faltam,
      onlyPs5: noPs5.map(({ chave, titulo, texto }) => ({ title: titulo, text: texto, offer: boxOffer(guides, 'ps5', chave, now) })),
      timeline: cronologia ? { title: cronologia.titulo, text: cronologia.texto, questions: asked(cronologia.perguntas ?? []), branches: cronologia.ramos.map(({ nome, texto, jogos: list }) => ({ name: nome, text: texto,
        games: list.map(({ nome: name, ano, onde, slug }) => ({ name, year: ano, where: onde, slug: slug && known.has(slug) ? slug : null, cover: slug && known.get(slug)?.smallCover || null })) })) } : null,
      start: comecar.flatMap(({ slug, para, texto }) => games.filter(game => game.name === bySlug.get(slug)).map(game => ({ game, why: para, text: texto }))),
      questions: asked(perguntas),
      sources: fontes.map(({ nome, url }) => ({ name: nome, url })), checkedAt: conferidoEm,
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
