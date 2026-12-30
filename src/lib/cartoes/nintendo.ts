import { giftCard, mercadoLivre, mercadoLivreSources, shopee, shopeeSources } from './tipos.ts';

const help = (id: number) => `https://pt-americas-support.nintendo.com/app/answers/detail/a_id/${id}`;

export const card = giftCard({
  slug: 'nintendo', name: 'Nintendo eShop', short: 'Nintendo', platforms: ['Switch', 'Switch 2'],
  seo: {
    title: 'Gift card Nintendo: valores e onde comprar | Zexy Games',
    description: 'Gift card da Nintendo eShop de R$ 30 a R$ 500: onde comprar com Pix, como resgatar no Switch e quais jogos cabem hoje em um cartão de R$ 50 ou R$ 100.',
  },
  checkedOn: '2026-12-25',
  answer: 'Ele vira saldo em reais na eShop do Switch e do Switch 2. É o caminho para pagar com Pix, e o saldo não vence.',
  price: ['Cartões de', 'R$ 30 a R$ 500', 'O preço normal é o valor do cartão'],
  faces: [100, 50, 200, 300],
  facts: [['Vira', 'Saldo na eShop'], ['Funciona no', 'Switch e Switch 2'], ['Conta', 'Só do Brasil'], ['O saldo vence?', 'Não'], ['Máximo na conta', 'R$ 1.500']],
  spend: {
    title: 'O que dá para comprar hoje', values: [50, 100, 200],
    text: 'Escolha o cartão e veja quatro jogos em promoção que cabem nele. A lista muda com as ofertas do dia.',
    note: 'Preços da Nintendo eShop Brasil. Confira o preço no console antes de pagar.', link: ['Ver todas as promoções da eShop', '/promocoes/eshop/'],
  },
  shops: {
    text: 'Escolha o valor e a loja. O preço normal é o mesmo em todas: o valor do cartão.',
    list: [
      { name: 'Nintendo', url: 'https://store.nintendo.com.br/games', trust: 'Loja da própria Nintendo', official: true, values: [30, 50, 100, 200, 250, 300, 400, 500],
        links: Object.fromEntries([[30, 'nintendo-eshop-r30'], [50, '50-brazilian-ecash'], [100, 'nintendo-eshop-r-100'], [200, 'nintendo-eshop-r200'], [250, 'nintendo-eshop-r-250'], [300, 'nintendo-eshop-r300'], [400, 'nintendo-eshop-r400'], [500, 'nintendo-eshop-r500']]
          .map(([value, page]) => [value, `https://store.nintendo.com.br/${page}`])),
        pay: 'Pix ou boleto', code: 'No e-mail da Conta Nintendo', refund: 'Só se a lei obrigar' },
      shopee({ 50: 'https://s.shopee.com.br/9KkfQo9716', 100: 'https://s.shopee.com.br/9pgw1jKXnH', 150: 'https://s.shopee.com.br/AAJmQLRar3', 250: 'https://s.shopee.com.br/6q3KSdUC29', 300: 'https://s.shopee.com.br/2qXBg02XMv', 400: 'https://s.shopee.com.br/7Kzb2GuCph', 500: 'https://s.shopee.com.br/3LTSGvMDh2' }),
      mercadoLivre({ 50: 'https://meli.la/1tH8LgB', 100: 'https://meli.la/2kxrdCu', 150: 'https://meli.la/126sfjG', 250: 'https://meli.la/1ANqcJN', 300: 'https://meli.la/1yTmRv2', 400: 'https://meli.la/1mRHhyB', 500: 'https://meli.la/1yVHoGH' }),
    ],
    note: 'O boleto leva de 2 a 3 dias para liberar o código. Se a promoção acaba logo, pague com Pix.',
  },
  sum: {
    text: 'Diga o preço do que você quer. A conta mostra quais cartões comprar em cada loja para sobrar menos.',
    picks: [['Switch Online, 12 meses', 109.9], ['Switch Online família, 12 meses', 194.9], ['Switch Online com Pacote Adicional, 12 meses', 279.9]],
    note: 'O plano família do Switch Online pede também um cartão de crédito cadastrado, mesmo pago com saldo.',
  },
  redeem: {
    text: 'O código tem 16 letras e números. Confira qual conta está aberta antes de digitar, porque o saldo não muda de conta depois.',
    ways: [
      { title: 'No Switch ou Switch 2', steps: ['Abra a Nintendo eShop no menu HOME.', 'Escolha a sua conta.', 'Do lado esquerdo da tela, entre em “Utilizar código”.', 'Digite os 16 caracteres, confirme e escolha “Adicionar”.'] },
      { title: 'No site da Nintendo', steps: ['Entre no site com a Conta Nintendo que já abriu a eShop no console.', 'Escolha o jogo e comece a compra.', 'Na hora de adicionar fundos, marque “Cartão Nintendo eShop”.', 'Digite o código e termine a compra.'] },
    ],
    tip: 'O código nunca tem as letras O, I e Z. Se der erro logo depois da compra, espere 24 horas e tente de novo: o cartão pode ainda não estar liberado. O site ec.nintendo.com/redeem pode recusar este cartão: use um dos dois caminhos acima.',
  },
  yes: ['Você quer pagar com Pix ou boleto.', 'Você não tem cartão de crédito ou não quer deixar o seu salvo no console.', 'É presente, ou você quer pôr um limite no gasto.', 'Você achou um cupom que deixa o cartão mais barato que o valor dele.'],
  no: ['Você já paga com Visa ou Mastercard. O preço do jogo é o mesmo.', 'Você quer jogo em caixa ou console. O saldo só vale na eShop.', 'A sua conta é de outro país. O cartão em reais não entra.', 'O seu videogame é o 3DS ou o Wii U. A loja deles não recebe mais saldo.'],
  care: [
    ['Confira a conta aberta', 'O saldo fica preso à conta que usou o código. Contas diferentes no mesmo console não dividem o saldo.'],
    ['Compre só cartão do Brasil', 'O cartão de outro país não entra na conta brasileira, e a Nintendo não troca nem devolve o dinheiro.'],
    ['Não mostre o código', 'Quem tem o código gasta o saldo. Não mande foto dele e não poste em rede social.'],
    ['Ninguém cobra com gift card', 'Dívida, frete, imposto ou prêmio que se paga com cartão-presente é golpe. A Nintendo também nunca pede a sua senha por telefone, e-mail ou mensagem.'],
    ['Pense antes de pagar', 'Depois do pagamento, a Shopee, o Mercado Livre e a KaBuM! não devolvem o dinheiro, nem do cartão que você não usou. A Nintendo só devolve se a lei obrigar.'],
    ['Guarde o comprovante', 'Se o código não funcionar, quem resolve é a loja que vendeu.'],
  ],
  questions: [
    ['O gift card da Nintendo vence?', 'O saldo não vence e não tem taxa, diz a Nintendo. Mas não guarde o código: as regras da Shopee falam em usar em até 180 dias.'],
    ['Dá para pagar a eShop com Pix?', 'A Nintendo só fala em Pix na compra do cartão. Você compra o cartão com Pix, recebe o código e usa o saldo na eShop.'],
    ['Posso juntar o saldo com o cartão de crédito?', 'Sim. O saldo entra primeiro, e um Visa ou Mastercard emitido no Brasil paga o que faltar.'],
    ['Serve para pagar o Nintendo Switch Online?', 'Sim. O plano individual custa R$ 21,90 por 30 dias ou R$ 109,90 por ano. Um cartão de R$ 100 não cobre o ano inteiro. A renovação automática fica ligada: desligue até 48 horas antes se não quiser continuar.'],
    ['Serve para comprar na pré-venda?', 'Sim, mas a Nintendo só cobra na semana antes do lançamento. Se o saldo não bastar nesse dia, o pedido é cancelado.'],
    ['Dá para pagar menos no cartão?', 'Às vezes. O desconto vem de cupom com poucas unidades. Em setembro de 2026, por exemplo, a Shopee teve 12% em cartões da Nintendo.'],
    ['Comprei o cartão errado. Dá para devolver?', 'Na Shopee, no Mercado Livre e na KaBuM!, não. Na loja da Nintendo, só se a lei obrigar. A lei dá 7 dias para desistir de compra pela internet, mas não fala de código que já apareceu.'],
    ['Vou mudar de país. O que acontece com o saldo?', 'Gaste antes. A Nintendo não deixa trocar o país da conta enquanto houver saldo.'],
    ['O cartão ainda dá Pontos de Ouro?', 'Não, desde março de 2025. Alguns anúncios antigos ainda prometem.'],
  ],
  sources: [
    ['Nintendo: cartões à venda', 'https://store.nintendo.com.br/games'], ['Nintendo: regras do cartão e do saldo', 'https://store.nintendo.com.br/nintendo-eshop-r-100'], ['Nintendo: compra com Pix ou boleto', help(25252)], ['Nintendo: como usar o saldo no Brasil', help(53862)],
    ['Nintendo: compras no Brasil', help(53912)], ['Nintendo: resgate do código', 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/22429'],
    ['Nintendo: cartão ainda não liberado', 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/22630'], ['Nintendo: compra pelo site', help(45852)],
    ['Nintendo: cartão de outro país', 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/22283'], ['Nintendo: troca de país com saldo', 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/25847'],
    ['Nintendo: erro no site de resgate', 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/17409'], ['Nintendo: Switch Online por 30 dias', 'https://ec.nintendo.com/BR/pt/membership'],
    ['Nintendo: planos do Switch Online', 'https://www.nintendo.com/pt-br/online/compare-memberships/'], ['Nintendo: renovação automática', 'https://ec.nintendo.com/BR/pt/support/subscription'], ['Nintendo: plano família', help(45871)],
    ['Nintendo: pré-venda cancelada', 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/50286'], ['Nintendo: fim dos Pontos de Ouro', help(67663)], ['Nintendo: 3DS e Wii U', help(57919)],
    ...shopeeSources, ...mercadoLivreSources,
    ['Seletronic: cupons de setembro de 2026', 'https://seletronic.com.br/cupons-shopee-gift-cards-ea-sports-fc-27-25-09-2026/'],
    ['Código de Defesa do Consumidor, artigo 49', 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm'],
  ],
  links: [['Switch Online: preço e planos', '/assinaturas/nintendo-switch-online/'], ['O que é a eShop', '/guias/nintendo-eshop/'], ['Vale a pena comprar o Switch 2?', '/consoles/switch-2/'], ['Jogos de Switch até R$ 50', '/guias/jogos-switch-ate-50-reais/']],
});
