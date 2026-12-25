import { giftCard, mercadoLivre, mercadoLivreSources, shopee, shopeeSources } from './tipos.ts';

const support = 'https://www.playstation.com/pt-br/support/store/';

export const card = giftCard({
  slug: 'playstation', name: 'PlayStation', short: 'PlayStation', platforms: [],
  seo: {
    title: 'Gift card PlayStation: valores e onde comprar | Zexy Games',
    description: 'Gift card PlayStation de R$ 60 a R$ 1.000: onde comprar com Pix, como resgatar no PS5 e no PS4 e qual cartão paga cada plano do PS Plus.',
  },
  checkedOn: '2026-12-25',
  answer: 'Ele vira saldo em reais na PlayStation Store. Paga jogos digitais, expansões, moedas de jogo e o PS Plus, no PS5 e no PS4.',
  price: ['Cartões de', 'R$ 60 a R$ 1.000', 'O preço normal é o valor do cartão'],
  faces: [100, 60, 450, 150],
  facts: [['Vira', 'Saldo na PS Store'], ['Funciona no', 'PS5 e PS4'], ['Conta', 'Só do Brasil'], ['Compra jogo em disco?', 'Não'], ['Paga o PS Plus?', 'Sim']],
  spend: {
    title: 'Qual cartão paga o PS Plus', values: [60, 150, 360],
    text: 'O PS Plus é a assinatura para jogar online na maioria dos jogos pagos. Escolha o tempo e veja qual cartão, sozinho, paga o plano Essential.',
    plans: [{ name: 'PS Plus Essential', time: '1 mês', price: 49.9 }, { name: 'PS Plus Essential', time: '3 meses', price: 129.9 }, { name: 'PS Plus Essential', time: '12 meses', price: 359.9 }],
    note: 'Preços publicados em maio de 2026. A Sony só mostra o preço de hoje para quem entra na conta: confira antes.', link: ['Ver jogos de PS5 em caixa', '/consoles/ps5/'],
  },
  shops: {
    text: 'Escolha o valor e a loja. O preço normal é o mesmo nas duas: o valor do cartão.',
    list: [
      shopee({ 60: 'https://s.shopee.com.br/8fUydagRp1', 100: 'https://s.shopee.com.br/6fjuFv0urT', 150: 'https://s.shopee.com.br/7pvre45ge4', 300: 'https://s.shopee.com.br/4fypsepZVA', 360: 'https://s.shopee.com.br/20y4hl8f1F', 450: 'https://s.shopee.com.br/1gLEIjbxlK', 550: 'https://s.shopee.com.br/3g6IgpB2ve', 700: 'https://s.shopee.com.br/2VuLIgSkus', 1000: 'https://s.shopee.com.br/9V45dYAlk8' }),
      mercadoLivre({ 60: 'https://meli.la/24y2LkU', 100: 'https://meli.la/1ZM79ro', 150: 'https://meli.la/2EJzx3c', 300: 'https://meli.la/1HYvMtu', 360: 'https://meli.la/12vC6qa', 450: 'https://meli.la/2fAQbow', 550: 'https://meli.la/1Q5L85K', 700: 'https://meli.la/1ezsnSw', 1000: 'https://meli.la/2oLfhp8' }),
    ],
    note: 'A Shopee e o Mercado Livre não estão na lista de lojas que a Sony indica.',
  },
  sum: {
    title: 'Para sobrar menos',
    text: 'Às vezes, juntar dois ou três cartões deixa menos sobra do que comprar um só. Diga o preço e veja a conta.',
    picks: [['PS Plus Extra, 12 meses', 592.9], ['PS Plus Deluxe, 12 meses', 691.9], ['PS Plus Essential, 3 meses', 129.9]],
    note: 'Mesmo com saldo, a loja pode pedir uma forma de pagamento cadastrada para assinar o PS Plus. A assinatura renova sozinha: se o saldo não der, a Sony cobra nessa forma de pagamento. Se não quiser, cancele a renovação antes.',
  },
  redeem: {
    text: 'O código tem 12 caracteres e só funciona uma vez. Confira qual conta está aberta antes de digitar, porque o saldo não muda de conta depois.',
    ways: [
      { title: 'No PS5', steps: ['Abra a PlayStation Store.', 'Aperte o triângulo e escolha “Mais”.', 'Entre em “Resgatar código”.', 'Digite os 12 caracteres e confirme.'] },
      { title: 'No PS4', steps: ['Abra a PlayStation Store.', 'Desça até o fim do menu do lado.', 'Entre em “Resgatar códigos”.', 'Digite os 12 caracteres e confirme.'] },
      { title: 'No site', steps: ['Abra store.playstation.com e entre na conta.', 'Clique na sua foto, no alto da página.', 'Escolha “Resgatar código”.', 'Digite os 12 caracteres e continue.'] },
    ],
    tip: 'Código com 10 caracteres é cupom de desconto, e não saldo. Ele entra no carrinho, na hora da compra.',
  },
  yes: ['Você quer pagar o PS Plus com saldo, e não direto no cartão de crédito.', 'Você quer comprar com Pix.', 'É presente, ou você quer pôr um limite no gasto.', 'Você achou um cupom que deixa o cartão mais barato que o valor dele.'],
  no: ['Você quer jogo em disco, controle ou console. O saldo só compra itens digitais.', 'Você já paga com cartão de crédito. O preço do jogo é o mesmo.', 'A sua conta é de outro país. O cartão em reais não entra.', 'Você ainda está em dúvida sobre o jogo. Depois de virar saldo, o dinheiro não volta.'],
  care: [
    ['Confira a conta aberta', 'O saldo não passa de uma conta para outra. Conta de criança não tem carteira: use o código na conta do responsável.'],
    ['Compre só cartão do Brasil', 'A conta brasileira só aceita cartão em reais, e o país da conta não pode ser trocado.'],
    ['Não mostre o código', 'Quem tem o código gasta o saldo. Não mande foto dele e não poste em rede social.'],
    ['Ninguém cobra com gift card', 'Dívida, frete, imposto ou prêmio que se paga com cartão-presente é golpe.'],
    ['Veja se há data no cartão', 'Alguns códigos têm data de validade impressa. A Sony manda conferir antes de usar. As regras da Shopee falam em usar em até 180 dias.'],
    ['Guarde o comprovante', 'Se o código não funcionar, pergunte à loja se o cartão foi ativado. Se não resolver, fale com a Sony, que pode pedir a nota da compra e fotos do cartão.'],
  ],
  questions: [
    ['O gift card da PlayStation serve para jogo em disco?', 'Não. O saldo só compra o que é digital na PlayStation Store: jogos, expansões, moedas de jogo, pré-vendas e o PS Plus.'],
    ['Qual cartão comprar para um ano de PS Plus?', 'O de R$ 360. Ele cobre os 12 meses do Essential, que custava R$ 359,90 em maio de 2026.'],
    ['Posso juntar o saldo com o cartão de crédito?', 'Sim. O saldo entra primeiro, e a outra forma de pagamento cobre o que faltar. No navegador, algumas contas já deixam escolher quanto do saldo usar.'],
    ['O saldo compra jogo para maiores de 18 anos?', 'Sim, mas a Sony pede antes uma prova de idade, uma única vez, na conta brasileira de adulto. Vale para jogos como GTA VI. Faça isso antes de comprar o cartão.'],
    ['A PlayStation Store aceita Pix?', 'Em novembro de 2026, sites de jogos mostraram o Pix aparecendo aos poucos, só no navegador. A ajuda da Sony ainda não fala nele. Se não aparecer para você, compre o cartão com Pix.'],
    ['Posso dar o cartão para uma criança?', 'Sim. O responsável usa o código na conta dele e depois libera um limite de gasto por mês para a criança. Esse limite começa em zero.'],
    ['Dá para pagar menos no cartão?', 'Às vezes. O desconto vem de cupom com poucas unidades. Em setembro de 2026, por exemplo, a Shopee teve 7% em cartões da PlayStation. Em dezembro de 2025, o Mercado Livre teve o de R$ 300 por R$ 240.'],
    ['Comprei o cartão errado. Dá para devolver?', 'A Shopee e o Mercado Livre não aceitam devolução de gift card. A Sony não devolve cartão comprado em outra loja nem o dinheiro que já virou saldo.'],
    ['Existe um saldo máximo?', 'Sim, mas a Sony não diz o valor em reais. Se o cartão passar do limite, ele só entra depois que você gastar uma parte do saldo.'],
    ['O saldo vence?', 'Não achamos prazo para o saldo nas regras da Sony. Quem encerra a conta perde o que sobrou.'],
  ],
  sources: [
    ['PlayStation: gift cards', 'https://www.playstation.com/pt-br/playstation-gift-cards/'], ['PlayStation: lojas parceiras no Brasil', 'https://gifting.playstation.com/pt-br'],
    ['PlayStation: resgate do código', `${support}redeem-ps-store-voucher-code/`], ['PlayStation: problemas com o código', `${support}ps-store-voucher-code-problems/`],
    ['PlayStation: saldo da carteira', `${support}ps-store-top-up-wallet/`], ['PlayStation: formas de pagamento', `${support}payment-methods-accepted-on-ps-store/`],
    ['PlayStation: termos de serviço', 'https://www.playstation.com/pt-br/legal/terms-of-service/'], ['PlayStation: cancelamento', 'https://www.playstation.com/pt-br/legal/playstation-store-cancellation-policy/'],
    ['PlayStation: reembolso', `${support}ps-store-refund-request/`], ['Exame: preços do PS Plus em maio de 2026', 'https://exame.com/pop/playstation-plus-veja-quanto-os-planos-vao-custar-no-brasil-apos-aumentos-da-sony/'],
    ['PlayStation: planos do PS Plus', 'https://www.playstation.com/pt-br/ps-plus/'], ['PlayStation: prova de idade no Brasil', 'https://www.playstation.com/pt-br/support/account/age-verification-faq/'],
    ['Canaltech: Pix na PlayStation Store', 'https://canaltech.com.br/games/playstation-store-ganha-opcao-de-pagamento-via-pix/'],
    ...shopeeSources, ...mercadoLivreSources,
    ['Canaltech: cartão de R$ 300 por R$ 240', 'https://canaltech.com.br/games/gift-card-da-playstation-store-saindo-por-r240-no-mercado-livre-com-cupom/'],
    ['Seletronic: cupons de setembro de 2026', 'https://seletronic.com.br/cupons-shopee-gift-cards-ea-sports-fc-27-25-09-2026/'],
    ['Canaltech: golpes com gift card', 'https://canaltech.com.br/games/promocoes-e-gift-cards-como-economizar-no-playstation-sem-cair-em-golpe/'],
  ],
  links: [['PS Plus: preço e planos', '/assinaturas/ps-plus/'], ['Vale a pena comprar o PS5?', '/consoles/ps5/'], ['Qual console comprar?', '/consoles/']],
});
