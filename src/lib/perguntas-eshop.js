// O que mais se pergunta sobre a eShop no Brasil. As respostas saem das páginas de ajuda da Nintendo, conferidas no dia de
// `eshopCheckedAt` (agenda.js). Os endereços estão em `eshopSources`.

/** @typedef {{ icon: 'bag' | 'pad' | 'clock' | 'chart' | 'search' | 'copy' | 'download' | 'star' | 'chat' | 'heart' | 'link' | 'switch', question: string, answer: string, note: string }} Question */

/** @type {Record<string, Question>} */
const questions = {
  brasil: { icon: 'switch', question: 'Tem eShop no Brasil?', answer: 'Sim, em reais',
    note: 'No console, a loja segue o país da Conta Nintendo. Para ver ali os preços daqui, a conta precisa estar com o país Brasil.' },
  pix: { icon: 'bag', question: 'Aceita Pix?', answer: 'Só no cartão-presente',
    note: 'Pix e boleto compram o cartão-presente da eShop, de R$ 30 a R$ 500, e o código vira saldo. Veja onde comprar cada valor na página de gift card da Nintendo, aqui no Zexy. O boleto leva de 2 a 3 dias.' },
  cartoes: { icon: 'copy', question: 'Quais cartões aceita?', answer: 'Visa e Mastercard',
    note: 'O cartão precisa ser emitido no Brasil. A loja não aceita PayPal, e a Nintendo não fala em parcelar.' },
  cupom: { icon: 'star', question: 'Existe cupom de desconto?', answer: 'Não',
    note: 'A Nintendo diz que, no momento, não há código de desconto para a loja do site. O preço cai nas promoções, e algumas ofertas são só para quem assina o Switch Online.' },
  online: { icon: 'pad', question: 'Precisa do Switch Online?', answer: 'Não',
    note: 'Para comprar, basta a Conta Nintendo e o console com internet. A assinatura é para jogar pela internet na maioria dos jogos.' },
  celular: { icon: 'download', question: 'Dá para comprar pelo celular?', answer: 'Sim, no site da Nintendo',
    note: 'O jogo baixa sozinho no console que você escolher. Antes, a conta precisa ter aberto a eShop do console pelo menos uma vez.' },
  devolver: { icon: 'chat', question: 'Dá para devolver um jogo?', answer: 'Pela regra da loja, não',
    note: 'A Nintendo trata a compra como final, salvo quando a lei exigir. O Código de Defesa do Consumidor dá 7 dias para desistir de uma compra pela internet, e o Procon de Aracaju orienta que isso vale para jogo digital.' },
  switch2: { icon: 'link', question: 'Jogo de Switch roda no Switch 2?', answer: 'Quase sempre',
    note: 'A Nintendo avisa que alguns podem não funcionar, ou funcionar só em parte. O contrário não vale: jogo de Switch 2 não abre no Switch.' },
  caixa: { icon: 'heart', question: 'Digital ou caixa?', answer: 'Compare os dois preços',
    note: 'A caixa pode ser revendida e emprestada a qualquer pessoa, não só à família, e às vezes sai mais barata. Quando o Zexy acha a caixa na Shopee, a página do jogo mostra os dois preços.' },
  prazo: { icon: 'clock', question: 'Quanto dura uma promoção?', answer: 'Cerca de duas semanas',
    note: 'É o tempo das grandes promoções da loja. Cada jogo tem a própria data final, que aparece no cartão dele aqui no Zexy.' },
};

/** As da página que explica a loja. */
export const eshopQuestions = [questions.brasil, questions.pix, questions.cartoes, questions.cupom, questions.online, questions.celular, questions.switch2, questions.caixa, questions.devolver];
/** As que cabem embaixo da lista de promoções. */
export const saleQuestions = [questions.cupom, questions.pix, questions.prazo, questions.caixa];

const help = (/** @type {number} */ id) => `https://pt-americas-support.nintendo.com/app/answers/detail/a_id/${id}`;
export const eshopSources = [
  { name: 'O que é a eShop', url: help(26853) },
  { name: 'Compras no Brasil', url: help(53912) },
  { name: 'Formas de pagamento', url: help(53862) },
  { name: 'Cartão-presente com Pix ou boleto', url: help(25252) },
  { name: 'Códigos de desconto', url: help(46081) },
  { name: 'Compra pelo site', url: help(45858) },
  { name: 'País da conta', url: help(23330) },
  { name: 'Switch Online', url: help(25201) },
  { name: 'Jogos de Switch no Switch 2', url: help(69931) },
  { name: 'Reembolso', url: 'https://www.nintendo.com/pt-br/refund-return-policy/digital-products/' },
  { name: 'Procon de Aracaju', url: 'https://www.aracaju.se.gov.br/noticias/96902/no-dia-internacional-do-gamer-procon-aracaju-orienta-sobre-aquisicao-de-jogos-eletronicos' },
];
