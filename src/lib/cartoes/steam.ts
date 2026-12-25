import { giftCard } from './tipos.ts';

const help = (id: string) => `https://help.steampowered.com/pt-br/faqs/view/${id}`;
const store = 'https://store.steampowered.com/';

export const card = giftCard({
  slug: 'steam', name: 'Steam', short: 'Steam', platforms: ['Steam'],
  seo: {
    title: 'Gift card Steam: valores e onde comprar | Zexy Games',
    description: 'Gift card Steam de R$ 10 a R$ 200: o cartão de loja saiu de linha. Veja como pôr saldo com Pix, como dar de presente e o que cabe em R$ 50 ou R$ 100.',
  },
  checkedOn: '2026-12-25',
  answer: 'O cartão de loja saiu de linha. Hoje, o melhor caminho é comprar o saldo na própria Steam, que aceita Pix e custa o valor certo.',
  price: ['Valores de', 'R$ 10 a R$ 200', 'Na própria Steam, para você ou para um amigo'],
  faces: [100, 50, 20, 200],
  facts: [['Vira', 'Saldo na Steam'], ['Funciona no', 'PC'], ['Cartão de loja', 'Saiu de linha'], ['Pix', 'A Steam aceita'], ['Dá para sacar?', 'Não']],
  spend: {
    title: 'O que dá para comprar hoje', unit: 'Saldo', values: [50, 100, 200],
    text: 'Escolha o saldo e veja quatro jogos em promoção que cabem nele. A lista muda com as ofertas do dia.',
    note: 'Preços da Steam no Brasil. Confira o preço na loja antes de pagar.', link: ['Ver todas as promoções da Steam', '/promocoes/steam/'],
  },
  shops: {
    text: 'A Steam vende o saldo direto, sem loja no meio. Escolha pelo que você quer fazer.',
    list: [
      { name: 'Saldo para a sua conta', url: `${store}steamaccount/addfunds?l=brazilian`, trust: 'Na própria Steam', official: true, values: [10, 20, 50, 100, 150, 200],
        pay: 'Pix, boleto ou cartão', code: 'Entra direto na conta', refund: 'Até 14 dias. Com Pix ou boleto, não volta ao banco', button: 'Pôr saldo na Steam' },
      { name: 'Vale para um amigo', url: `${store}digitalgiftcards/?l=brazilian`, trust: 'Na própria Steam', official: true, forFriend: true, values: [10, 20, 50, 100, 150, 200],
        pay: 'Não dá para usar o seu saldo', code: 'Pela Steam ou por e-mail', refund: 'Se o amigo não aceitar', button: 'Dar um vale da Steam' },
    ],
    note: 'Cuidado com código vendido por outras lojas: em 25/12/2026, um de R$ 200 custava R$ 210,99. A Valve, dona da Steam, tirou do ar a lista de lojas que revendiam o cartão.',
  },
  sum: {
    title: 'Quanto pôr de saldo',
    text: 'Diga o preço do jogo. A conta mostra quanto pôr na carteira para sobrar menos.',
    note: 'Se faltar pouco, não precisa pôr mais saldo: a Steam deixa pagar a diferença com outra forma de pagamento.',
  },
  redeem: {
    text: 'Só precisa disso quem tem um código. O saldo comprado na própria Steam entra sozinho.',
    ways: [
      { title: 'Tenho um código', steps: ['Entre na sua conta da Steam.', 'Abra store.steampowered.com/account/redeemwalletcode.', 'Digite o código e clique em “Continuar”.', 'O valor entra na Carteira Steam.'] },
      { title: 'Ganhei um vale digital', steps: ['Abra o aviso na Steam ou no e-mail.', 'Entre na sua conta, ou crie uma.', 'Aceite o vale.', 'Pelo e-mail, faça isso em até 30 dias. Depois, o dinheiro volta para quem deu.'] },
    ],
    tip: 'Deu erro? Confira letras parecidas: 0 com O, 1 com I, 8 com B e 6 com G. O cartão antigo guardado na gaveta ainda funciona.',
  },
  yes: ['Você quer dar um presente sem escolher o jogo.', 'Você quer pôr um limite no gasto.', 'Você quer deixar o saldo pronto para a próxima grande promoção.'],
  no: ['Você só quer um jogo agora. Dá para pagar direto com Pix, boleto ou cartão.', 'O código é de outro país. A Steam pode recusar.', 'Você quer tirar o dinheiro depois. O saldo não sai da Steam.'],
  care: [
    ['Prefira a própria Steam', 'Ali não há código para digitar, e o valor é sempre o certo.'],
    ['Compare com o valor do cartão', 'Se a loja cobra mais que o valor do código, você perde dinheiro.'],
    ['Não mostre o código', 'Quem tem o código gasta o saldo. Não mande foto dele e não poste em rede social.'],
    ['Ninguém cobra com gift card', 'Dívida, imposto, frete ou prêmio que se paga com vale da Steam é golpe. Foi por isso que a Valve acabou com o cartão de loja.'],
    ['Só compre código em reais', 'A Steam pode recusar o código em outra moeda, e você pode perder o dinheiro.'],
    ['Pagou com Pix ou boleto? A devolução vira saldo', 'O dinheiro volta para a Carteira Steam, e não para o banco. É igual no cartão, se você pagar pela opção marcada com “Brasil”.'],
  ],
  questions: [
    ['Ainda existe cartão da Steam em loja?', 'Só o que sobrou. A Valve não repõe mais e esperava que tudo acabasse até o fim de 2026. Quem já tem um cartão pode usar quando quiser.'],
    ['Dá para pôr saldo na Steam com Pix?', 'Sim. A Steam lista Pix, boleto e cartões brasileiros entre as formas de pagamento do Brasil. O menor valor é R$ 10.'],
    ['Preciso ter conta na Steam para dar um vale?', 'Não. Você compra como convidado e manda por e-mail. Quem recebe precisa de uma conta para usar.'],
    ['Posso passar o meu saldo para outra conta?', 'Não. Mas dá para usar o saldo e comprar um jogo de presente para um amigo.'],
    ['Posso pagar parte com saldo e parte com cartão?', 'Sim. Se o saldo não bastar, a Steam pede outra forma de pagamento para o que faltar.'],
    ['O saldo da Steam vence?', 'O contrato só fala em prazo para contas do Japão. Não achamos prazo para contas do Brasil.'],
    ['Posso devolver o jogo?', 'Sim, em até 14 dias da compra e com menos de 2 horas de jogo. O saldo que você não usou também tem 14 dias. Mas o que foi pago com Pix ou boleto só volta como saldo na Steam, e não para o banco.'],
    ['Minha conta é nova. O vale me deixa mandar convite de amizade?', 'O vale mandado por um amigo, não. A Steam só libera isso depois que você gasta ou põe na conta o equivalente a US$ 5.'],
  ],
  sources: [
    ['Steam: fim do cartão de loja e uso do código', help('78E3-7431-1E88-AD59')], ['Steam: vale digital', `${store}digitalgiftcards/selectgiftcard?l=brazilian&cc=br`],
    ['Steam: saldo para a própria conta', `${store}steamaccount/addfunds?l=brazilian&cc=br`], ['Steam: Carteira Steam', help('61F0-72B7-9A18-C70B')],
    ['Steam: contrato', `${store}subscriber_agreement/?l=brazilian`], ['Steam: devolução', `${store}steam_refunds/?l=brazilian`],
    ['Steam: formas de pagamento e devolução', `${store}steam_refunds_methods?l=brazilian&cc=br`], ['Steam: contas novas', help('71D3-35C2-AD96-AA3A')],
    ['Steam: golpes com vale', help('09A1-E754-1D86-DDC9')], ['Steam: ativar um código', `${store}account/redeemwalletcode?l=brazilian&cc=br`],
    ['Steam: lista antiga de lojas, que já saiu do ar (cópia de 17/05/2026)', 'https://web.archive.org/web/20260517222349/https://help.steampowered.com/en/faqs/view/5BB2-E986-A733-CF0E'],
    ['GCM Games: preço de um código de R$ 200', 'https://www.gcmgames.com.br/steam-cartao-pre-pago-r-200-reais-p89518/'],
  ],
  links: [['Jogos da Steam até R$ 20', '/promocoes/steam-ate-20-reais/'], ['Próximas promoções', '/guias/proximas-promocoes/']],
});
