import { giftCard, mercadoLivre, mercadoLivreSources, shopee, shopeeSources } from './tipos.ts';

const support = 'https://support.xbox.com/pt-BR/help/subscriptions-billing/';
const microsoft = 'https://support.microsoft.com/pt-br/';

export const card = giftCard({
  slug: 'xbox', name: 'Xbox', short: 'Xbox', platforms: ['Xbox'],
  seo: {
    title: 'Gift card Xbox: valores e onde comprar | Zexy Games',
    description: 'Gift card Xbox de R$ 10 a R$ 200: onde comprar, como resgatar, quanto precisa para o Game Pass e quais jogos cabem hoje em um cartão de R$ 50 ou R$ 100.',
  },
  checkedOn: '2026-12-25',
  answer: 'Ele vira saldo em reais na loja do Xbox. Paga jogos, DLC e o Game Pass, no console e no PC, e o saldo não vence.',
  price: ['Cartões de', 'R$ 10 a R$ 200', 'O preço normal é o valor do cartão'],
  faces: [100, 50, 200, 60],
  facts: [['Vira', 'Saldo na loja Xbox'], ['Funciona no', 'Console e no PC'], ['Conta', 'Só do Brasil'], ['O saldo vence?', 'Não'], ['Paga o Game Pass?', 'Sim']],
  spend: {
    title: 'O que dá para comprar hoje', values: [50, 100, 200],
    text: 'Escolha o cartão e veja quatro jogos em promoção que cabem nele. A lista muda com as ofertas do dia.',
    note: 'Preços da loja Xbox Brasil. Confira o preço na loja antes de pagar.', link: ['Ver todas as promoções de Xbox', '/promocoes/xbox/'],
  },
  shops: {
    text: 'Escolha o valor e a loja. O preço normal é o mesmo em todas: o valor do cartão.',
    list: [
      { name: 'Microsoft', url: 'https://www.microsoft.com/pt-br/p/cartao-presente-do-xbox-codigo-digital/cfq7ttc0k63g', trust: 'Loja da própria Microsoft', official: true, values: [30, 50, 100],
        code: 'Por e-mail', refund: 'Só se a lei obrigar' },
      shopee({ 10: 'https://s.shopee.com.br/30qbtbiS3t', 15: 'https://s.shopee.com.br/115XVw37v0', 20: 'https://s.shopee.com.br/4fypsfy6Z6', 25: 'https://s.shopee.com.br/W9Gv1R65W', 40: 'https://s.shopee.com.br/5Av6TAblji', 50: 'https://s.shopee.com.br/6fjuFveVvq', 60: 'https://s.shopee.com.br/2Lav60L59P', 70: 'https://s.shopee.com.br/7pvreV832T', 100: 'https://s.shopee.com.br/907p2G8phD', 200: 'https://s.shopee.com.br/70MkeaPB4E' }),
      mercadoLivre({ 10: 'https://meli.la/1XfsXMz', 15: 'https://meli.la/2Wz7P2Y', 20: 'https://meli.la/1DCvfHU', 25: 'https://meli.la/1bD8C8d', 40: 'https://meli.la/2ovSxTs', 50: 'https://meli.la/2XfeMUo', 60: 'https://meli.la/2tJw4o9', 70: 'https://meli.la/2VsgB1K', 100: 'https://meli.la/1yhQHHS', 200: 'https://meli.la/2KZfttp' }),
    ],
    note: 'Confira se o anúncio diz “Brasil” e se não é um código do Game Pass. Esse código é outro produto: vira tempo de assinatura, e não saldo.',
  },
  sum: {
    text: 'Diga o preço do que você quer. A conta mostra quais cartões comprar em cada loja para sobrar menos.',
    picks: [['Game Pass Essential, 1 mês', 43.9], ['Game Pass Premium, 1 mês', 59.9], ['PC Game Pass, 1 mês', 59.99], ['Game Pass Ultimate, 1 mês', 76.9]],
    note: 'A Microsoft avisa que pode haver imposto na compra. Veja o total na tela de pagamento antes de escolher o cartão. Mesmo com saldo, a loja pode pedir uma forma de pagamento cadastrada para assinar o Game Pass.',
  },
  redeem: {
    text: 'O código tem 25 letras e números. Confira qual conta está aberta antes de digitar, porque o saldo não muda de conta depois. No primeiro código, a Microsoft pode pedir uma forma de pagamento e o seu endereço, mas não cobra nada nessa hora.',
    ways: [
      { title: 'No navegador', steps: ['Abra xbox.com/redeem no celular ou no computador.', 'Entre com a sua conta Microsoft.', 'Digite os 25 caracteres.', 'Confira o valor e confirme.'] },
      { title: 'No console', steps: ['Aperte o botão Xbox e abra a Loja.', 'Aperte o botão Exibir para abrir o menu do lado.', 'Escolha “Resgatar”.', 'Digite o código e siga as telas.'] },
      { title: 'No aplicativo do PC', steps: ['Abra o aplicativo Xbox no Windows.', 'Clique na sua foto e em Configurações.', 'Escolha “Resgatar um código”.', 'Digite o código e confirme.'] },
    ],
    tip: 'O código nunca tem as letras A, E, I, O, U, L e S, nem os números 0, 1 e 5. O que parece S ou 5 pode ser 8.',
  },
  yes: ['Você quer pagar o Game Pass com saldo, e não direto no cartão de crédito.', 'Você quer comprar com Pix.', 'É presente, ou você quer pôr um limite no gasto.', 'Você achou um cupom que deixa o cartão mais barato que o valor dele.'],
  no: ['Você já paga com cartão de crédito. O preço do jogo é o mesmo.', 'Você quer jogo em caixa. O saldo não vale em loja física.', 'A sua conta é de outro país. O cartão em reais não entra.', 'Você só quer o Microsoft 365. O saldo do cartão não paga essa assinatura.'],
  care: [
    ['Confira a conta aberta', 'Depois de usado, o código não passa para outra conta, nem com ajuda do suporte.'],
    ['Compre só cartão do Brasil', 'O cartão em reais só entra em conta do Brasil. O de outro país dá erro, e o saldo não é convertido.'],
    ['Não mostre o código', 'Quem tem o código gasta o saldo. Não mande foto dele e não poste em rede social.'],
    ['Ninguém cobra com gift card', 'Dívida, frete, imposto ou prêmio que se paga com cartão-presente é golpe. A Microsoft diz que nunca cobra suporte assim.'],
    ['Pense antes de pagar', 'Depois do pagamento, a Shopee, o Mercado Livre e a KaBuM! não devolvem o dinheiro, nem do cartão que você não usou. A Microsoft só devolve se a lei obrigar.'],
    ['Guarde o comprovante', 'Se o código não funcionar em 24 horas, quem resolve é a loja que vendeu.'],
  ],
  questions: [
    ['O gift card do Xbox vence?', 'O saldo de cartão comprado não vence e não tem taxa. Mas não guarde o código: as regras da Shopee falam em usar em até 180 dias. O cartão trocado por pontos do Microsoft Rewards vence em 90 dias.'],
    ['Quanto preciso para um mês de Game Pass?', 'O Essential custa R$ 43,90, o Premium, R$ 59,90, o PC Game Pass, R$ 59,99, e o Ultimate, R$ 76,90. Um cartão de R$ 60 cobre um mês do Premium, se a tela de pagamento não somar imposto.'],
    ['Gift card ou código do Game Pass?', 'O gift card vira saldo e paga jogos, DLC e o Game Pass. O código do Game Pass só vira assinatura. Se você já tem um plano melhor, o código de um plano menor rende menos dias.'],
    ['Posso juntar o saldo com o cartão de crédito?', 'Sim. A loja usa o saldo primeiro e cobra o resto na outra forma de pagamento da conta.'],
    ['Serve para comprar na pré-venda?', 'Sim. Com saldo, o dinheiro sai na hora. Com cartão de crédito, a cobrança vem cerca de 10 dias antes do lançamento.'],
    ['Dá para pagar menos no cartão?', 'Às vezes. O desconto vem de cupom com poucas unidades. Em setembro de 2026, por exemplo, a Shopee teve 10% em cartões do Xbox.'],
    ['Comprei o cartão errado. Dá para devolver?', 'Na Shopee, no Mercado Livre e na KaBuM!, não. Na loja da Microsoft, só se a lei obrigar. A lei dá 7 dias para desistir de compra pela internet, mas não fala de código que já apareceu.'],
    ['Vou mudar de país. O que acontece com o saldo?', 'Gaste antes. Quem muda o país da conta Microsoft não leva o saldo junto.'],
    ['Funciona no Xbox 360?', 'A loja do Xbox 360 fechou em julho de 2024. O saldo vale para comprar no Xbox One, no Series X, no Series S, no PC e no site.'],
  ],
  sources: [
    ['Microsoft: cartão-presente do Xbox', 'https://www.microsoft.com/pt-br/p/cartao-presente-do-xbox-codigo-digital/cfq7ttc0k63g'], ['Xbox: onde usar o código', 'https://www.xbox.com/pt-BR/redeem'],
    ['Xbox: resgate do código', `${support}redeem-codes-gifting/redeem-prepaid-codes`], ['Xbox: problemas com o código', `${support}redeem-codes-gifting/digital-code-solution`],
    ['Microsoft: regras do cartão-presente', `${microsoft}accounts-billing/microsoft-gift-cards-terms-and-conditions`], ['Microsoft: como gastar o saldo', `${microsoft}accounts-billing/spend-the-money-in-my-microsoft-account`],
    ['Microsoft: saldo com cartão de crédito', `${microsoft}accounts-billing/how-to-spend-all-of-your-microsoft-gift-card-money`], ['Microsoft: troca de país', `${microsoft}accounts-billing/change-your-country-or-region-in-microsoft-store`],
    ['Xbox: saldo e imposto', `${support}buy-games-apps/account-balance-purchase`], ['Xbox: pré-venda', `${support}buy-games-apps/pre-order-faq`],
    ['Xbox: conversão do Game Pass', `${support}manage-subscriptions/xbox-game-pass-conversions`], ['Xbox: preços do Game Pass', 'https://www.xbox.com/pt-br/games/store/xbox-game-pass-ultimate/cfq7ttc0khs0'],
    ['Microsoft Rewards: prazo de 90 dias', 'https://rewards.bing.com/redeem/000409000023'], ['Microsoft: como evitar golpes', `${microsoft}support/protect-yourself-from-online-scams-and-attacks`],
    ['Xbox: fim da loja do Xbox 360', 'https://support.xbox.com/pt-BR/help/xbox-360/store/xbox-360-marketplace-update'],
    ...shopeeSources, ...mercadoLivreSources,
    ['Seletronic: cupons de setembro de 2026', 'https://seletronic.com.br/cupons-shopee-gift-cards-ea-sports-fc-27-25-09-2026/'],
    ['Código de Defesa do Consumidor, artigo 49', 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm'],
  ],
  links: [['Game Pass: preço e planos', '/assinaturas/game-pass/'], ['Vale a pena comprar o Series S?', '/consoles/xbox-series-s/'], ['Vale a pena comprar o Series X?', '/consoles/xbox-series-x/'], ['Jogos de Xbox até R$ 50', '/promocoes/xbox-ate-50-reais/']],
});
