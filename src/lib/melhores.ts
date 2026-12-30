import guides from '../data/consoles.json';
import data from '../data/melhores.json';
import summaries from '../data/resumos.json';
import type { Question } from './perguntas-eshop.js';
import { boxOffer } from './consoles.js';
import { summaryKey } from './detalhes.js';
import type { ListedGame } from './vitrine';
import { gameBuilder, type SeriesGame } from './series';

// Os melhores jogos pela nota da crítica: de PS5, do ano e de todos os tempos. A nota, a ordem e os textos foram conferidos à mão e
// ficam em src/data/melhores.json. O preço, a capa e as caixas saem da coleta. As listas dos 100 melhores de Switch, Xbox e Steam são
// outra coisa: saem sozinhas dos dados (listas.js), e daqui só usam o quadro do Top 10.
interface Entry { titulo: string; nota: number; plataforma: string; ano: number; slugs: string[]; chave: string | null; genero: string; texto: string }

export interface TopGame extends Pick<SeriesGame, 'name' | 'text' | 'versions' | 'box'> { /** Sem ficha no site, o nome não é link. */ slug: string | null; cover: string | null;
  /** A foto do anúncio da Shopee, para o jogo sem ficha, e quando ela vence. */ photo: { src: string; expiresAt: number } | null; /** "97", "4,9 de 5" ou "98% gostaram". */ score: string; facts: string[]; /** Na lista do PS5, os outros aparelhos em que o jogo existe. */ also?: string[] }
export interface Top { slug: string; path: string; label: string; short: string; heading: string; title: string; description: string; answer: string; /** O nome do quadro com os dez primeiros. */ first: string; rest: string; questions: Question[] }

const how = (note: string): Question => ({ icon: 'star', question: 'De onde vem a nota?', answer: 'Da crítica', note: `É a média das análises da imprensa reunida pelo Metacritic, de 0 a 100. ${note}` });
const missing: Question = { icon: 'chat', question: 'E o jogo que eu esperava ver?', answer: 'Pode estar logo abaixo', note: 'Poucos pontos separam um do outro, e nota não mede gosto. Um jogo com nota 85 pode ser o melhor do mundo para você.' };

export const tops: (Top & { key: keyof typeof data.listas })[] = [
  { key: 'ps5', slug: 'melhores-jogos-ps5', path: '/listas/melhores-jogos-ps5/', label: 'Melhores jogos de PS5', short: 'PS5', heading: 'Os melhores jogos de PS5',
    title: 'Top 10 jogos de PS5: os melhores em disco', description: 'Os jogos de PS5 com as maiores notas da crítica, em ordem, só com os que existem em disco. Veja como é cada um e quanto custa a caixa.',
    answer: 'Só entram jogos que existem em disco, para você poder emprestar, trocar ou vender depois. Quando há oferta de loja de confiança na Shopee, o preço da caixa aparece no cartão.',
    first: 'Top 10 jogos de PS5', rest: 'Mais dez que valem a pena',
    questions: [how('Vale a nota da versão de PS5, e só entra jogo com 20 análises ou mais.'),
      { icon: 'pad', question: 'Jogo de PS4 roda no PS5?', answer: 'Quase todos rodam', note: 'O PS5 com leitor de disco aceita o disco de PS4. O contrário não funciona: jogo de PS5 não abre no PS4.' },
      { icon: 'switch', question: 'E no PS5 sem leitor?', answer: 'O disco não serve', note: 'O PS5 Digital só roda jogo baixado. Dá para comprar o leitor à parte e encaixar no Digital atual e no Pro.' },
      { icon: 'chat', question: 'Por que GTA VI não está aqui?', answer: 'A caixa não traz disco', note: 'Ele tem nota 98, a maior de 2026, mas a caixa de PS5 vem só com um código para baixar o jogo. Depois de usado, o código não serve para emprestar nem para revender.' }] },
  { key: '2026', slug: 'melhores-jogos-2026', path: '/listas/melhores-jogos-2026/', label: 'Melhores jogos de 2026', short: 'De 2026', heading: 'Os melhores jogos de 2026',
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
];

/** O texto curto do cartão: as primeiras frases do resumo da ficha, até caberem em umas quatro linhas. */
const short = (text: string) => text.split(/(?<=[.!?]) /).reduce((all, sentence) => !all ? sentence : `${all} ${sentence}`.length <= 175 ? `${all} ${sentence}` : all, '');

async function buildTops() {
  const { build, now } = await gameBuilder();
  const entries = data.listas as Record<string, Entry[]>;
  return tops.map(({ key, ...top }) => ({ ...top, games: entries[key].map(({ titulo, nota, plataforma, ano, slugs, chave, genero, texto }): TopGame => {
    const [game] = build({ titulo, slugs, ano, ano_versao: null, tipo: 'principal', texto });
    // Na lista do PS5, a caixa é a de PS5. O jogo sem ficha tem a do guia do console.
    const guide = chave ? boxOffer(guides, 'ps5', chave, now) : null;
    const ps5 = game && key === 'ps5' ? game.boxes.find(({ console }) => console === 'PS5') ?? null : game?.box ?? null;
    const box = ps5 ?? (guide && { price: guide.price, console: 'PS5', slug: null, url: guide.url, expiresAt: guide.expiresAt });
    return { name: titulo, text: texto, slug: game?.slug ?? null, cover: game?.cover ?? null, versions: key === 'ps5' ? [] : game?.versions ?? [], also: key === 'ps5' ? (game?.versions ?? []).map(({ platform }) => platform === 'Steam' ? 'PC' : platform) : [], box, photo: !game && guide ? { src: guide.photo, expiresAt: guide.expiresAt } : null,
      score: String(nota), facts: key === 'ps5' ? [String(ano), genero] : [`Nota no ${plataforma}`, ...key === 'sempre' ? [String(ano)] : [], genero] };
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
