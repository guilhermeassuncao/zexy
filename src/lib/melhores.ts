import guides from '../data/consoles.json';
import data from '../data/melhores.json';
import summaries from '../data/resumos.json';
import type { Question } from './perguntas-eshop.js';
import { boxOffer } from './consoles.js';
import { summaryKey } from './detalhes.js';
import type { ListedGame } from './vitrine';
import { gameBuilder, type SeriesGame } from './series';

// Os melhores jogos pela nota da crítica: de PS5, do ano, de todos os tempos e de alguns gêneros. A nota, a ordem e os textos foram conferidos à mão e
// ficam em src/data/melhores.json. O preço, a capa e as caixas saem da coleta. As listas dos 100 melhores de Switch, Xbox e Steam são
// outra coisa: saem sozinhas dos dados (listas.js), e daqui só usam o quadro do Top 10.
interface Entry { titulo: string; nota: number; plataforma: string; ano: number; slugs: string[]; chave: string | null; genero: string; texto: string }

export interface TopGame extends Pick<SeriesGame, 'name' | 'text' | 'versions' | 'box'> { /** Sem ficha no site, o nome não é link. */ slug: string | null; cover: string | null;
  /** A foto do anúncio, para o jogo sem ficha, e quando ela vence. */ photo: { src: string; expiresAt: number } | null; /** "97", "4,9 de 5" ou "98% gostaram". */ score: string; facts: string[]; /** Na lista do PS5, os outros aparelhos em que o jogo existe. */ also?: string[] }
export interface Top { slug: string; path: string; label: string; short: string; heading: string; title: string; description: string; answer: string; /** O nome do quadro com os dez primeiros. */ first: string; rest: string; questions: Question[]; /** O grupo da lista no alto da página e em /listas/. Sem grupo, é das gerais. */ kind?: 'genero' | 'ano' }

const how = (note: string): Question => ({ icon: 'star', question: 'De onde vem a nota?', answer: 'Da crítica', note: `É a média das análises da imprensa reunida pelo Metacritic, de 0 a 100. ${note}` });
const missing: Question = { icon: 'chat', question: 'E o jogo que eu esperava ver?', answer: 'Pode estar logo abaixo', note: 'Poucos pontos separam um do outro, e nota não mede gosto. Um jogo com nota 85 pode ser o melhor do mundo para você.' };

/** A regra da nota das listas de gênero e de ano. */
const anyScore = 'Vale a maior nota entre as versões com 20 análises ou mais. O cartão mostra em qual aparelho.';

/** O jogo do ano no The Game Awards, que é o que mais se procura junto com o ano. */
const years: [year: number, winner: string, about: string][] = [
  [2025, 'Clair Obscur: Expedition 33', 'Ganhou o The Game Awards. Foi o primeiro jogo do estúdio, que é francês.'],
  [2024, 'Astro Bot', 'Ganhou o The Game Awards. É só de PS5, e por isso aqui aparece o preço da caixa.'],
  [2023, 'Baldur\'s Gate 3', 'Ganhou o The Game Awards, em um ano que também teve um novo Zelda.'],
  [2022, 'Elden Ring', 'Ganhou o The Game Awards, na frente de God of War Ragnarök.'],
  [2021, 'It Takes Two', 'Ganhou o The Game Awards. Só dá para jogar em duas pessoas, no sofá ou pela internet.'],
  [2020, 'The Last of Us Part II', 'Ganhou o The Game Awards. Hoje ele é vendido em versão remasterizada, e por isso não está na lista.'],
  [2019, 'Sekiro: Shadows Die Twice', 'Ganhou o The Game Awards. É da FromSoftware, a mesma de Dark Souls e Elden Ring.'],
  [2018, 'God of War', 'Ganhou o The Game Awards, na frente de Red Dead Redemption 2, que tem nota maior da crítica.'],
  [2017, 'Zelda: Breath of the Wild', 'Ganhou o The Game Awards. Foi um dos primeiros jogos do Switch, lançado junto com o console.'],
  [2016, 'Overwatch', 'Ele ganhou o The Game Awards. Não está na lista porque virou Overwatch 2, que é de graça.'],
];
const yearTops = years.map(([year, winner, about]) => ({ key: String(year) as keyof typeof data.listas, kind: 'ano' as const, slug: `melhores-jogos-${year}`, path: `/listas/melhores-jogos-${year}/`, label: `Melhores jogos de ${year}`, short: String(year),
  heading: `Os melhores jogos de ${year}`, title: `Melhores jogos de ${year}: notas e jogo do ano`,
  description: `Os jogos lançados em ${year} com as maiores notas da crítica, em ordem, e qual foi o jogo do ano. Veja como é cada um e quanto custa hoje.`,
  answer: `São os jogos lançados em ${year} com as maiores notas da crítica, entre os que ainda dá para comprar. Entram jogos novos e os refeitos do zero. Expansão e relançamento ficam de fora.`,
  first: `Top 10 de ${year}`, rest: 'Quase entraram no Top 10',
  questions: [{ icon: 'fire', question: `Qual foi o jogo do ano de ${year}?`, answer: winner, note: about }, how(anyScore),
    { icon: 'search', question: 'Por que falta algum famoso?', answer: 'Pela versão à venda', note: 'Só entra jogo que dá para comprar hoje. Quando sobrou só uma versão remasterizada ou uma coletânea, ela não entra na lista daquele ano.' }, missing] satisfies Question[] }));

export const tops: (Top & { key: keyof typeof data.listas })[] = [
  { key: 'ps5', slug: 'melhores-jogos-ps5', path: '/listas/melhores-jogos-ps5/', label: 'Melhores jogos de PS5', short: 'PS5', heading: 'Os melhores jogos de PS5',
    title: 'Top 10 jogos de PS5: os melhores em disco', description: 'Os jogos de PS5 com as maiores notas da crítica, em ordem, só com os que existem em disco. Veja como é cada um e quanto custa a caixa.',
    answer: 'Só entram jogos que existem em disco, para você poder emprestar, trocar ou vender depois. Quando há oferta de loja de confiança, o preço da caixa aparece no cartão.',
    first: 'Top 10 jogos de PS5', rest: 'Mais dez que valem a pena',
    questions: [how('Vale a nota da versão de PS5, e só entra jogo com 20 análises ou mais.'),
      { icon: 'pad', question: 'Jogo de PS4 roda no PS5?', answer: 'Quase todos rodam', note: 'O PS5 com leitor de disco aceita o disco de PS4. O contrário não funciona: jogo de PS5 não abre no PS4.' },
      { icon: 'switch', question: 'E no PS5 sem leitor?', answer: 'O disco não serve', note: 'O PS5 Digital só roda jogo baixado. Dá para comprar o leitor à parte e encaixar no Digital atual e no Pro.' },
      { icon: 'chat', question: 'Por que GTA VI não está aqui?', answer: 'A caixa não traz disco', note: 'Ele tem nota 98, a maior de 2026, mas a caixa de PS5 vem só com um código para baixar o jogo. Depois de usado, o código não serve para emprestar nem para revender.' }] },
  { key: '2026', kind: 'ano', slug: 'melhores-jogos-2026', path: '/listas/melhores-jogos-2026/', label: 'Melhores jogos de 2026', short: '2026', heading: 'Os melhores jogos de 2026',
    title: 'Melhores jogos de 2026: o top 10 da crítica', description: 'Os jogos lançados em 2026 com as maiores notas da crítica, em ordem. Veja como é cada um, em que aparelho roda e quanto custa hoje.',
    answer: 'São os lançamentos do ano com as maiores notas da crítica. Entram jogos novos e os refeitos do zero. Expansão, relançamento e jogo que já era vendido antes de ficar pronto ficam de fora.',
    first: 'Top 10 de 2026', rest: 'Quase entraram no Top 10',
    questions: [how('Quando o jogo saiu em vários aparelhos, vale a versão com mais análises, que o cartão mostra. Só entra jogo com 20 análises ou mais.'),
      { icon: 'clock', question: 'A lista ainda pode mudar?', answer: 'Pouco', note: 'As notas foram lidas em 29/12/2026. Quem saiu nos últimos dias do ano ainda pode receber análises.' },
      { icon: 'fire', question: 'Vale comprar agora ou esperar?', answer: 'Depende da pressa', note: 'Jogo do ano costuma cair de preço nos primeiros meses. Entre na sua conta e toque em Seguir na página dele para receber o aviso.' }, missing] },
  { key: 'sempre', slug: 'melhores-jogos-de-todos-os-tempos', path: '/listas/melhores-jogos-de-todos-os-tempos/', label: 'Melhores de todos os tempos', short: 'De todos os tempos', heading: 'Os melhores jogos de todos os tempos',
    title: 'Os melhores jogos de todos os tempos: top 10', description: 'Os jogos com as maiores notas da história que ainda dá para comprar para Switch, Xbox ou PC, em ordem, com o preço de hoje em reais.',
    answer: 'São os jogos com as maiores notas da crítica na história, entre os que ainda dá para comprar hoje para Switch, Xbox ou PC.',
    first: 'Top 10 de todos os tempos', rest: 'Mais dez que valem a pena',
    questions: [how('Vale a maior nota que o jogo recebeu, entre as versões com 20 análises ou mais. O cartão mostra em qual aparelho.'),
      { icon: 'clock', question: 'Jogo antigo ainda vale a pena?', answer: 'Estes, sim', note: 'O visual envelhece, a diversão não. Quando existe uma versão refeita ou com imagem melhorada, é ela que está à venda aqui.' },
      { icon: 'switch', question: 'Por que falta algum clássico?', answer: 'Pela versão à venda', note: 'Só entra jogo que dá para comprar hoje nas lojas do Switch, do Xbox ou na Steam. Quando o que se vende é uma versão remasterizada com outro nome, vale a nota dela: Skyrim teve 96 em 2011, mas a edição vendida hoje tem 84.' }, missing] },
  { key: 'rpg', kind: 'genero', slug: 'melhores-jogos-de-rpg', path: '/listas/melhores-jogos-de-rpg/', label: 'Melhores jogos de RPG', short: 'RPG', heading: 'Os melhores jogos de RPG',
    title: 'Melhores jogos de RPG: o top 20 da crítica', description: 'Os jogos de RPG com as maiores notas da crítica, em ordem. Veja como é cada um, se é de turno ou de ação, e quanto custa hoje para Switch, Xbox e PC.',
    answer: 'São os RPGs com as maiores notas da crítica, entre os que dá para comprar hoje para Switch, Xbox ou PC. Tem de turno, de ação e tático, e cada série aparece no máximo duas vezes.',
    first: 'Top 10 de RPG', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore), { icon: 'pad', question: 'De turno ou de ação?', answer: 'Depende do seu ritmo', note: 'No de turno você pensa com calma, como em Persona 5 Royal e Clair Obscur. No de ação a luta é na hora, como em Elden Ring e The Witcher 3.' },
      { icon: 'clock', question: 'Nunca joguei RPG. E agora?', answer: 'Comece por um mais guiado', note: 'Final Fantasy VII Remake leva você pela mão e já é o começo da história. Elden Ring e os mais antigos são mais difíceis para a primeira vez.' }, missing] },
  { key: 'plataforma', kind: 'genero', slug: 'melhores-jogos-de-plataforma', path: '/listas/melhores-jogos-de-plataforma/', label: 'Melhores jogos de plataforma', short: 'Plataforma', heading: 'Os melhores jogos de plataforma',
    title: 'Melhores jogos de plataforma: o top 20 da crítica', description: 'Os jogos de plataforma com as maiores notas da crítica, de Mario a Celeste, em ordem. Veja como é cada um, para quem serve e quanto custa hoje.',
    answer: 'São os jogos de correr e pular com as maiores notas da crítica, entre os que dá para comprar hoje. De Mario entram no máximo três, para sobrar lugar para os outros.',
    first: 'Top 10 de plataforma', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Qual é bom para criança?', answer: 'Mario, para começar', note: 'Super Mario Odyssey e Super Mario Bros. Wonder são fáceis de começar e deixam outra pessoa jogar junto na mesma tela.' },
      { icon: 'fire', question: 'E se eu quiser desafio?', answer: 'Celeste ou Super Meat Boy', note: 'Os dois são difíceis, mas as fases são curtas e você volta na hora depois de errar. Celeste ainda tem um modo de ajuda, que deixa o jogo mais leve.' },
      { icon: 'search', question: 'Cadê Hollow Knight e Ori?', answer: 'Na lista de metroidvania', note: 'Eles também têm muito pulo, mas o centro é explorar um mapa grande. Veja a aba Metroidvania, no alto da página.' }] },
  { key: 'metroidvania', kind: 'genero', slug: 'melhores-jogos-metroidvania', path: '/listas/melhores-jogos-metroidvania/', label: 'Melhores metroidvanias', short: 'Metroidvania', heading: 'Os melhores jogos metroidvania',
    title: 'Melhores jogos metroidvania: top 20 da crítica', description: 'Os metroidvanias com as maiores notas da crítica, de Hollow Knight a Metroid, em ordem. Veja como é cada um, por onde começar e quanto custa hoje.',
    answer: 'Metroidvania é o jogo de explorar um mapa grande que se abre aos poucos: você ganha uma habilidade nova e volta para entrar onde não dava. Estes são os de maior nota que dá para comprar hoje.',
    first: 'Top 10 de metroidvania', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Por onde começar?', answer: 'SteamWorld Dig 2 ou Ori', note: 'SteamWorld Dig 2 explica tudo aos poucos. Ori and the Blind Forest tem pouca luta e deixa escolher a dificuldade. Hollow Knight é ótimo, mas pede mais paciência.' },
      { icon: 'chat', question: 'De onde vem o nome?', answer: 'Metroid e Castlevania', note: 'São as duas séries que fizeram esse jeito de jogar ficar conhecido. As duas estão na lista.' },
      { icon: 'search', question: 'Cadê Dead Cells?', answer: 'É de outro tipo', note: 'A nota dele é alta, 89, mas o castelo muda a cada partida. Aqui só entra jogo de mapa fixo, que você vai descobrindo.' }] },
  { key: 'terror', kind: 'genero', slug: 'melhores-jogos-de-terror', path: '/listas/melhores-jogos-de-terror/', label: 'Melhores jogos de terror', short: 'Terror', heading: 'Os melhores jogos de terror',
    title: 'Melhores jogos de terror: o top 20 da crítica', description: 'Os jogos de terror com as maiores notas da crítica, de Resident Evil a Silent Hill, em ordem. Veja quanto assusta cada um e quanto custa hoje.',
    answer: 'São os jogos de terror com as maiores notas da crítica, entre os que dá para comprar hoje. Tem de susto, de ação e de clima pesado, e cada série aparece no máximo três vezes.',
    first: 'Top 10 de terror', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Nunca joguei terror. Qual escolher?', answer: 'Crow Country ou Little Nightmares', note: 'Crow Country tem um modo sem inimigos. Little Nightmares é curto e assusta mais pelo clima do que por sangue.' },
      { icon: 'fire', question: 'Qual é o que dá mais medo?', answer: 'Alien: Isolation e Amnesia', note: 'Nos dois você quase não tem como se defender: precisa se esconder. Nos de ação, como Dead Space e Resident Evil, você tem armas.' },
      { icon: 'chat', question: 'Dá para jogar com amigos?', answer: 'Left 4 Dead 2 e Reanimal', note: 'Left 4 Dead 2 é para até quatro pessoas contra zumbis. Reanimal é uma aventura para dois.' }] },
  { key: 'soulslike', kind: 'genero', slug: 'melhores-jogos-soulslike', path: '/listas/melhores-jogos-soulslike/', label: 'Melhores jogos soulslike', short: 'Soulslike', heading: 'Os melhores jogos soulslike',
    title: 'Melhores jogos soulslike: o top 20 da crítica', description: 'Os jogos no estilo de Dark Souls com as maiores notas da crítica, em ordem. Veja por onde começar, como é cada um e quanto custa hoje.',
    answer: 'Soulslike é o jogo de ação difícil no estilo de Dark Souls: você estuda o inimigo, erra, volta e tenta de novo. Estes são os de maior nota que dá para comprar hoje.',
    first: 'Top 10 de soulslike', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Por onde começar?', answer: 'Star Wars Jedi ou Elden Ring', note: 'Os dois Star Wars Jedi deixam escolher a dificuldade. Elden Ring é difícil, mas o mundo é aberto: se um chefe travar, dá para ir a outro lugar e voltar mais forte.' },
      { icon: 'chat', question: 'De onde vem o nome?', answer: 'Da série Souls', note: 'Começou com Demon\'s Souls e Dark Souls, da FromSoftware. Outros estúdios gostaram da ideia e fizeram os seus.' },
      { icon: 'search', question: 'Cadê Bloodborne?', answer: 'Não está à venda aqui', note: 'Ele só existe para PlayStation 4, e esta lista tem jogos com preço acompanhado no site.' }] },
  { key: 'corrida', kind: 'genero', slug: 'melhores-jogos-de-corrida', path: '/listas/melhores-jogos-de-corrida/', label: 'Melhores jogos de corrida', short: 'Corrida', heading: 'Os melhores jogos de corrida',
    title: 'Melhores jogos de corrida: o top 20 da crítica', description: 'Os jogos de corrida com as maiores notas da crítica, de Forza a Mario Kart, em ordem. Veja se é simulador ou arcade e quanto custa hoje.',
    answer: 'São os jogos de corrida com as maiores notas da crítica, entre os que dá para comprar hoje. Tem kart, rali, arcade e simulador, e cada série aparece no máximo três vezes.',
    first: 'Top 10 de corrida', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Arcade ou simulador?', answer: 'Arcade para se divertir', note: 'No arcade é só acelerar, como em Burnout e Mario Kart. No simulador, como Gran Turismo 7 e DiRT Rally 2.0, frear na hora certa decide a corrida.' },
      { icon: 'heart', question: 'Qual é bom para jogar em família?', answer: 'Mario Kart 8 Deluxe', note: 'Até quatro pessoas jogam na mesma tela, e a direção assistida ajuda as crianças pequenas.' },
      { icon: 'switch', question: 'Preciso de volante?', answer: 'Não', note: 'Todos funcionam bem com o controle. O volante ajuda mais nos simuladores.' }] },
  { key: 'luta', kind: 'genero', slug: 'melhores-jogos-de-luta', path: '/listas/melhores-jogos-de-luta/', label: 'Melhores jogos de luta', short: 'Luta', heading: 'Os melhores jogos de luta',
    title: 'Melhores jogos de luta: o top 20 da crítica', description: 'Os jogos de luta com as maiores notas da crítica, de Street Fighter a Tekken, em ordem. Veja qual é bom para começar e quanto custa hoje.',
    answer: 'São os jogos de luta com as maiores notas da crítica, entre os que dá para comprar hoje. Cada série aparece no máximo duas vezes.',
    first: 'Top 10 de luta', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Qual é bom para começar?', answer: 'Street Fighter 6', note: 'Ele tem comandos simples, que soltam os golpes sem decorar sequência. Tekken 8 também tem um estilo simplificado.' },
      { icon: 'heart', question: 'E para jogar com a turma?', answer: 'Super Smash Bros. Ultimate', note: 'Até oito pessoas lutam ao mesmo tempo, e ganha quem joga os outros para fora da arena.' },
      { icon: 'fire', question: 'Qual é só para adultos?', answer: 'Os Mortal Kombat', note: 'Mortal Kombat 11 e Mortal Kombat X têm sangue e finalizações bem violentas.' }] },
  { key: 'tiro', kind: 'genero', slug: 'melhores-jogos-de-tiro', path: '/listas/melhores-jogos-de-tiro/', label: 'Melhores jogos de tiro', short: 'Tiro', heading: 'Os melhores jogos de tiro',
    title: 'Melhores jogos de tiro: o top 20 da crítica', description: 'Os jogos de tiro com as maiores notas da crítica, em primeira e terceira pessoa, em ordem. Veja como é cada um e quanto custa hoje.',
    answer: 'São os jogos de tiro com as maiores notas da crítica, em primeira e em terceira pessoa, entre os que dá para comprar hoje. Cada série aparece no máximo duas vezes.',
    first: 'Top 10 de tiro', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'chat', question: 'Primeira ou terceira pessoa?', answer: 'Muda o que você vê', note: 'Na primeira, você vê pelos olhos do personagem, como em Half-Life 2. Na terceira, a câmera fica atrás dele, como em Gears of War.' },
      { icon: 'heart', question: 'Qual é bom para jogar com amigos?', answer: 'Left 4 Dead 2 ou Borderlands 2', note: 'Os dois aceitam até quatro pessoas juntas, do mesmo lado.' },
      { icon: 'search', question: 'Cadê Halo?', answer: 'A nota da versão à venda é outra', note: 'O primeiro Halo teve 97 em 2001. Hoje ele é vendido em uma coletânea ou refeito, e vale a nota do que dá para comprar.' }] },
  { key: 'mundo-aberto', kind: 'genero', slug: 'melhores-jogos-de-mundo-aberto', path: '/listas/melhores-jogos-de-mundo-aberto/', label: 'Melhores jogos de mundo aberto', short: 'Mundo aberto', heading: 'Os melhores jogos de mundo aberto',
    title: 'Melhores jogos de mundo aberto: top 20 da crítica', description: 'Os jogos de mundo aberto com as maiores notas da crítica, de GTA a Zelda, em ordem. Veja como é cada um e quanto custa hoje.',
    answer: 'São os jogos de mapa grande, em que você escolhe aonde ir, com as maiores notas da crítica. Só entram os que dá para comprar hoje, e cada série aparece no máximo três vezes.',
    first: 'Top 10 de mundo aberto', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Qual é bom para criança?', answer: 'Minecraft', note: 'Dá para construir à vontade e jogar sem inimigos. Zelda também é leve, mas pede mais leitura.' },
      { icon: 'fire', question: 'Quais são só para adultos?', answer: 'GTA e Red Dead', note: 'Os dois têm crime, tiro e violência. A classificação no Brasil é de 18 anos.' },
      { icon: 'search', question: 'Cadê Skyrim e Cyberpunk?', answer: 'Ficaram fora do top 20', note: 'A edição de Skyrim vendida hoje tem nota 84, e Cyberpunk 2077 tem 86. Os dois agradam muita gente, mas aqui a ordem é pela nota.' }] },
  { key: 'roguelike', kind: 'genero', slug: 'melhores-jogos-roguelike', path: '/listas/melhores-jogos-roguelike/', label: 'Melhores jogos roguelike', short: 'Roguelike', heading: 'Os melhores jogos roguelike',
    title: 'Melhores jogos roguelike: o top 20 da crítica', description: 'Os roguelikes com as maiores notas da crítica, de Hades a Balatro, em ordem. Veja o que é roguelike, por onde começar e quanto custa hoje.',
    answer: 'Roguelike é o jogo em que cada partida é diferente e, quando você perde, começa de novo. Estes são os de maior nota que dá para comprar hoje.',
    first: 'Top 10 de roguelike', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Por onde começar?', answer: 'Hades ou Vampire Survivors', note: 'Hades tem história e deixa você mais forte a cada tentativa. Em Vampire Survivors você só anda, e as armas atiram sozinhas.' },
      { icon: 'copy', question: 'Gosto de carta. Qual escolher?', answer: 'Balatro ou Slay the Spire', note: 'Balatro usa mãos de pôquer, sem aposta de dinheiro. Slay the Spire mistura baralho com luta por turnos.' },
      { icon: 'chat', question: 'Roguelike e roguelite são iguais?', answer: 'Quase', note: 'No roguelite, alguma melhora fica com você depois de perder. Aqui entram os dois.' }] },
  { key: 'estrategia', kind: 'genero', slug: 'melhores-jogos-de-estrategia', path: '/listas/melhores-jogos-de-estrategia/', label: 'Melhores jogos de estratégia', short: 'Estratégia', heading: 'Os melhores jogos de estratégia',
    title: 'Melhores jogos de estratégia: o top 20 da crítica', description: 'Os jogos de estratégia com as maiores notas da crítica, de Civilization a XCOM, em ordem. Veja por onde começar e quanto custa hoje.',
    answer: 'São os jogos de pensar antes de agir com as maiores notas da crítica, entre os que dá para comprar hoje. Tem por turnos e em tempo real, e cada série aparece no máximo duas vezes.',
    first: 'Top 10 de estratégia', rest: 'Mais dez que valem a pena',
    questions: [how(anyScore),
      { icon: 'pad', question: 'Por onde começar?', answer: 'Plants vs. Zombies ou Pikmin 4', note: 'Os dois têm regras simples e fases leves, boas até para crianças. Into the Breach também é fácil de entender e tem partidas curtas.' },
      { icon: 'clock', question: 'Por turnos ou em tempo real?', answer: 'Por turnos dá mais calma', note: 'No de turnos, o jogo espera você pensar. No de tempo real, tudo acontece ao mesmo tempo.' },
      { icon: 'search', question: 'Cadê Age of Empires?', answer: 'Ficou fora do top 20', note: 'Age of Empires II: Definitive Edition tem nota 84. Ele é muito querido, mas aqui a ordem é pela nota.' }] },
  ...yearTops,
];

/** O texto curto do cartão: as primeiras frases do resumo da ficha, até caberem em umas quatro linhas. */
const short = (text: string) => text.split(/(?<=[.!?]) /).reduce((all, sentence) => !all ? sentence : `${all} ${sentence}`.length <= 175 ? `${all} ${sentence}` : all, '');

async function buildTops() {
  const { build, now } = await gameBuilder();
  const entries = data.listas as Record<string, Entry[]>;
  return tops.map(({ key, ...top }) => ({ ...top, checkedAt: data.lidasDepois[key as keyof typeof data.lidasDepois] ?? data.conferidoEm, games: entries[key].map(({ titulo, nota, plataforma, ano, slugs, chave, genero, texto }): TopGame => {
    const [game] = build({ titulo, slugs, ano, ano_versao: null, tipo: 'principal', texto });
    // Na lista do PS5, a caixa é a de PS5. O jogo sem ficha tem a do guia do console.
    const guide = chave ? boxOffer(guides, 'ps5', chave, now) : null;
    const ps5 = game && key === 'ps5' ? game.boxes.find(({ console }) => console === 'PS5') ?? null : game?.box ?? null;
    const box = ps5 ?? (guide && { price: guide.price, console: 'PS5', slug: null, url: guide.url, expiresAt: guide.expiresAt });
    return { name: titulo, text: texto, slug: game?.slug ?? null, cover: game?.cover ?? null, versions: key === 'ps5' ? [] : game?.versions ?? [], also: key === 'ps5' ? (game?.versions ?? []).map(({ platform }) => platform === 'Steam' ? 'PC' : platform) : [], box, photo: !game && guide ? { src: guide.photo, expiresAt: guide.expiresAt } : null,
      score: String(nota), facts: key === 'ps5' ? [String(ano), genero] : [`Nota no ${plataforma}`, ...top.kind === 'ano' ? [] : [String(ano)], genero] };
  }) }));
}

let built: ReturnType<typeof buildTops> | undefined;
export const getTops = () => {
  if (import.meta.env.DEV) return buildTops();
  return built ??= buildTops();
};

/** Os dez primeiros de uma lista dos 100 melhores, com o resumo da ficha. O jogo sem resumo sai sem texto. */
export async function firstTen(games: ListedGame[]): Promise<TopGame[]> {
  const { build } = await gameBuilder();
  return games.slice(0, 10).flatMap(({ title, slug, note }) => {
    const texts = summaries as Record<string, string>;
    const [, score = ''] = note?.split(' · ') ?? [];
    return build({ titulo: title, slugs: [slug], ano: 0, ano_versao: null, tipo: 'principal', texto: short(texts[summaryKey(title)] ?? '') })
      .map(({ name, text, cover, versions, box }) => ({ name, text, slug, cover, versions, box, photo: null, score: score.replace(/^nota | da crítica$/g, ''), facts: [] }));
  });
}
