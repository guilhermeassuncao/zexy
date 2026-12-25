import { glue } from '../guias/tipos.ts';
import type { Subscription } from './tipos.ts';

// O texto das páginas de /assinaturas/. Preços e regras conferidos na loja de cada marca no dia abaixo. Ao conferir de novo, troque a data.
export const subsCheckedOn = '2026-12-25';

const yes = 'Sim', no = 'Não';
const list: Subscription[] = [
  {
    slug: 'game-pass', name: 'Game Pass', card: 'xbox', heading: ['Vale assinar o', 'Game Pass?'], summary: 'Centenas de jogos no Xbox e no PC.',
    seo: {
      title: 'Game Pass: preço de cada plano e qual assinar | Zexy Games',
      description: 'Quanto custa o Game Pass em 2026, o que vem no Essential, no Premium, no Ultimate e no PC Game Pass, para quem vale a pena e como pagar com gift card.',
    },
    answer: 'Vale para quem joga vários jogos por ano. Uma mensalidade do Premium custa bem menos do que um lançamento.',
    from: [43.9, 'por mês', 'No plano Essential'],
    facts: [['Funciona no', 'Xbox e no PC'], ['Cobrança', 'Só por mês'], ['Fidelidade', 'Não tem'], ['Joga online?', 'Sim, nos de console'], ['Se cancelar', 'Perde os jogos']],
    plans: {
      text: 'Todos cobram por mês, e você cancela quando quiser. O que muda é a quantidade de jogos e quando os lançamentos chegam.',
      list: [
        { name: 'Essential', who: 'Para quem quer jogar online e ter alguns jogos.', price: 43.9, per: 'por mês', pays: '1 mês',
          has: ['Mais de 50 jogos', 'Partidas online no console', '5 horas de jogo na nuvem por mês'] },
        { name: 'Premium', tag: 'Para a maioria', who: 'Para quem joga de tudo e não faz questão do dia do lançamento.', price: 59.9, per: 'por mês', pays: '1 mês',
          has: ['Mais de 200 jogos', 'Partidas online no console', '10 horas na nuvem por mês', 'Jogos da Xbox em até um ano'] },
        { name: 'Ultimate', who: 'Para quem quer jogar os lançamentos no primeiro dia.', price: 76.9, per: 'por mês', pays: '1 mês',
          has: ['Mais de 400 jogos', 'Lançamentos no primeiro dia', '15 horas na nuvem por mês', 'EA Play, Ubisoft+ Classics e Clube Fortnite'] },
        { name: 'PC Game Pass', who: 'Para quem só joga no computador.', price: 59.99, per: 'por mês', pays: '1 mês',
          has: ['Mais de 300 jogos', 'Lançamentos no primeiro dia', 'EA Play', 'Não funciona no console'] },
      ],
      note: 'A Microsoft avisa que pode haver imposto na compra. Mesmo com saldo, a loja pode pedir uma forma de pagamento cadastrada, e a assinatura renova sozinha todo mês.',
    },
    table: {
      columns: ['Essential', 'Premium', 'Ultimate', 'PC'],
      rows: [
        ['Jogos', 'Mais de 50', 'Mais de 200', 'Mais de 400', 'Mais de 300'],
        ['Jogar online no console', yes, yes, yes, no],
        ['Lançamento no primeiro dia', no, no, yes, yes],
        ['Jogos da própria Xbox', 'Alguns', 'Em até um ano', 'No primeiro dia', 'No primeiro dia'],
        ['Call of Duty novo no primeiro dia', no, no, no, no],
        ['Jogo na nuvem', '5 h por mês', '10 h por mês', '15 h por mês', no],
        ['EA Play', no, no, yes, yes],
        ['Um ano custa', 'R$ 526,80', 'R$ 718,80', 'R$ 922,80', 'R$ 719,88'],
      ],
    },
    yes: ['Você joga três ou mais jogos diferentes por ano.', 'Você gosta de testar um jogo antes de comprar.', 'Você quer os jogos da Xbox no dia do lançamento, com o Ultimate.', 'Você joga online no Xbox e já pagaria o Essential.'],
    no: ['Você joga um ou dois jogos o ano inteiro. Comprar na promoção sai mais barato.', 'Você só joga Fortnite, Roblox ou outro jogo gratuito. No Xbox, eles não pedem assinatura.', 'Você quer o jogo para sempre. No Game Pass, ele some quando sai do catálogo ou quando você cancela.', 'Você só quer o Call of Duty novo. Ele não entra no dia do lançamento.'],
    care: [
      ['Mudar para o Ultimate não tem volta', 'O tempo que você já pagou vira menos dias de Ultimate. Se o seu plano ainda tem meses, espere acabar.'],
      ['Os jogos saem do catálogo', 'Todo mês entram e saem alguns. Se você está no meio de um deles, o assinante costuma ter desconto para comprar.'],
      ['Desligue a renovação', 'Assinou só para um jogo? Cancele no mesmo dia: você continua jogando até o mês acabar.'],
    ],
    questions: [
      ['Qual plano do Game Pass assinar?', 'Para a maioria, o Premium. Pegue o Ultimate se você quer os lançamentos no primeiro dia ou o EA Play. No computador, vá de PC Game Pass.'],
      ['Preciso do Game Pass para jogar online?', 'No Xbox, só em jogo pago: o Essential já resolve. Jogo gratuito, como Fortnite, Roblox e EA Sports FC 27 Lite, não pede assinatura. No PC, também não precisa.'],
      ['Existe plano anual?', 'A loja brasileira só mostra a cobrança por mês nos quatro planos.'],
      ['Perco os jogos se cancelar?', 'Perde o acesso, mas o progresso continua salvo. Se assinar de novo ou comprar o jogo, você continua de onde parou.'],
      ['Dá para pagar com Pix?', 'Compre um gift card do Xbox com Pix e resgate na sua conta. O saldo paga a assinatura, mas a loja pode pedir uma forma de pagamento cadastrada.'],
      ['Tem reembolso?', 'Sim. A Microsoft aceita o pedido em até 30 dias depois da primeira compra.'],
    ],
    links: [['Gift card Xbox', '/gift-cards/xbox/'], ['Promoções de Xbox', '/promocoes/xbox/'], ['Vale a pena comprar o Series S?', '/consoles/xbox-series-s/']],
    sources: [
      ['Xbox: planos do Game Pass', 'https://www.xbox.com/pt-BR/xbox-game-pass'], ['Xbox: preço do Essential', 'https://www.xbox.com/pt-BR/games/store/xbox-game-pass-essential/CFQ7TTC0K5DJ'],
      ['Xbox: preço do Premium', 'https://www.xbox.com/pt-BR/games/store/xbox-game-pass-premium/CFQ7TTC0P85B'], ['Xbox: preço do Ultimate', 'https://www.xbox.com/pt-BR/games/store/xbox-game-pass-ultimate/CFQ7TTC0KHS0'],
      ['Xbox: preço do PC Game Pass', 'https://www.xbox.com/pt-BR/games/store/pc-game-pass/CFQ7TTC0KGQ8'], ['Xbox: regras da assinatura', 'https://www.xbox.com/pt-BR/legal/subscription-terms'],
      ['Xbox: jogos gratuitos', 'https://www.xbox.com/pt-BR/games/free-to-play'], ['Xbox: jogo na nuvem', 'https://www.xbox.com/pt-BR/cloud-gaming'],
    ],
  },
  {
    slug: 'ps-plus', name: 'PS Plus', card: 'playstation', heading: ['Vale assinar o', 'PS Plus?'], summary: 'Online e 3 jogos por mês no PS5 e no PS4.',
    seo: {
      title: 'PS Plus: preço do Essential, Extra e Deluxe | Zexy Games',
      description: 'Quanto custa o PS Plus em 2026, o que muda do Essential para o Extra e o Deluxe, quanto o plano anual economiza e qual gift card paga cada um.',
    },
    answer: 'Vale para quem joga online em jogo pago. Se for assinar, compre um ano: sai bem mais barato do que pagar mês a mês.',
    from: [49.9, 'por mês', 'No plano Essential'],
    facts: [['Funciona no', 'PS5 e no PS4'], ['Cobrança', '1, 3 ou 12 meses'], ['Melhor preço', '12 meses'], ['Jogo gratuito', 'Quase nunca pede'], ['Se cancelar', 'Perde os jogos']],
    plans: {
      text: 'O preço grande é o de um ano, que é o que compensa. O Essential por mês, durante um ano, custaria R$ 598,80.',
      list: [
        { name: 'Essential', tag: 'Para a maioria', who: 'Para quem quer jogar online e ganhar jogos todo mês.', price: 359.9, per: 'por 12 meses', other: [['1 mês', 49.9], ['3 meses', 129.9]], pays: '12 meses',
          has: ['Partidas online', '3 jogos por mês, às vezes mais', 'Jogo salvo na nuvem', 'Descontos na loja'] },
        { name: 'Extra', who: 'Para quem quer uma biblioteca grande para escolher.', price: 592.9, per: 'por 12 meses', other: [['1 mês', 74.9], ['3 meses', 209.9]], pays: '12 meses',
          has: ['Tudo do Essential', 'Catálogo com centenas de jogos', 'Ubisoft+ Classics'] },
        { name: 'Deluxe', who: 'Para quem gosta de clássicos e de testar antes de comprar.', price: 691.9, per: 'por 12 meses', other: [['1 mês', 86.9], ['3 meses', 249.9]], pays: '12 meses',
          has: ['Tudo do Extra', 'Clássicos dos PlayStation antigos', 'Teste de jogos por algumas horas'] },
      ],
      note: 'Mesmo com saldo, a loja pode pedir uma forma de pagamento cadastrada. A assinatura renova sozinha: se o saldo não der, a Sony cobra nessa forma de pagamento. Se não quiser, desligue a renovação antes.',
    },
    table: {
      columns: ['Essential', 'Extra', 'Deluxe'],
      rows: [
        ['Jogar online', yes, yes, yes], ['Jogos do mês', yes, yes, yes], ['Jogo salvo na nuvem', yes, yes, yes],
        ['Catálogo de jogos', no, 'Centenas', 'Centenas'], ['Ubisoft+ Classics', no, yes, yes], ['Clássicos antigos', no, no, yes], ['Testes de jogos', no, no, yes],
        ['12 meses, por mês', 'R$ 29,99', 'R$ 49,41', 'R$ 57,66'], ['Economia no plano de 12 meses', 'R$ 238,90', 'R$ 305,90', 'R$ 350,90'],
      ],
    },
    library: {
      title: 'O que tem para jogar', text: 'Alguns exemplos de dezembro de 2026. A lista muda todo mês.',
      list: [
        ['Extra e Deluxe', 'Astro Bot, God of War Ragnarök, Cyberpunk 2077, Hogwarts Legacy e Mass Effect Legendary Edition.'],
        ['Só no Deluxe', 'Clássicos dos PlayStation antigos e algumas horas de teste em jogos novos.'],
      ],
    },
    yes: ['Você joga online em jogo pago, como o EA Sports FC 27 ou o GTA Online.', 'Você resgata os jogos todo mês: em um ano, são dezenas.', 'Você não tem quase nenhum jogo de PS5. O Extra enche a biblioteca de uma vez.', 'Você quer o seu jogo salvo na nuvem, caso troque de console.'],
    no: ['Você só joga sozinho. O jogo comprado funciona sem assinatura.', 'Você só joga Fortnite, Apex Legends ou Warzone. Eles não pedem o PS Plus.', 'Você quer os jogos da Sony no dia do lançamento. Eles demoram a entrar no catálogo.', 'Você prefere jogo em disco, que dá para trocar e vender.'],
    care: [
      ['Até o jogo resgatado some', 'Os jogos mensais só abrem com a assinatura ativa. Se ela acaba, eles travam. Se você volta, eles voltam.'],
      ['Subir de plano cobra a diferença', 'Passar do Essential para o Extra custa a diferença pelo tempo que falta. Veja o valor na tela antes de confirmar.'],
      ['PS4 recebe menos jogos', 'Desde janeiro de 2026, os jogos mensais são quase todos de PS5. Se você só tem o PS4, pense bem antes do plano de um ano.'],
    ],
    questions: [
      ['Qual plano do PS Plus assinar?', 'O Essential por 12 meses serve para a maioria. O Extra compensa se você tem poucos jogos e quer uma biblioteca grande.'],
      ['Preciso do PS Plus para jogar online?', 'Em jogo pago, sim. A maioria dos gratuitos não pede, como Fortnite, Apex Legends e Call of Duty: Warzone.'],
      ['Qual gift card comprar para um ano?', 'Para o Essential, o cartão de R$ 360. Para o Extra, dois de R$ 300. Para o Deluxe, o de R$ 700.'],
      ['Dá para dividir com a família?', 'Dá, no mesmo console. No PS5, ligue o compartilhamento do console, e as outras contas dele jogam online e usam o catálogo. Não vale para o console de outra pessoa.'],
      ['O PS Plus tem jogo na nuvem no Brasil?', 'Não encontramos a confirmação da Sony para o Brasil. Não assine o Deluxe contando com isso.'],
      ['Tem reembolso?', 'Sim, em até 14 dias depois da primeira compra. A Sony pode descontar o que você já usou.'],
    ],
    links: [['Gift card PlayStation', '/gift-cards/playstation/'], ['Vale a pena comprar o PS5?', '/consoles/ps5/'], ['Acessórios para PS5', '/acessorios/ps5/']],
    sources: [
      ['PlayStation: planos e preços', 'https://www.playstation.com/pt-br/ps-plus/'], ['PlayStation: jogos do mês', 'https://www.playstation.com/pt-br/ps-plus/whats-new/'],
      ['PlayStation: cancelar o PS Plus', 'https://www.playstation.com/pt-br/support/subscriptions/cancel-playstation-plus/'], ['PlayStation: dividir o PS Plus', 'https://www.playstation.com/pt-br/support/subscriptions/share-playstation-plus/'],
      ['PlayStation: regras de cancelamento', 'https://www.playstation.com/pt-br/legal/playstation-store-cancellation-policy/'], ['PlayStation: catálogo de dezembro', 'https://blog.br.playstation.com/2026/12/09/novidades-de-dezembro-para-o-catalogo-de-jogos-playstation-plus-astro-bot-mass-effect-legendary-edition-dynasty-warriors-origins-e-muito-mais/'],
      ['Olhar Digital: jogos de dezembro', 'https://olhardigital.com.br/2026/11/26/games-e-consoles/ps-plus-dezembro-2026-jogos-mensais/'],
    ],
  },
  {
    slug: 'nintendo-switch-online', name: 'Nintendo Switch Online', card: 'nintendo', heading: ['Vale assinar o', 'Switch Online?'], summary: 'Online e jogos clássicos no Switch 1 e no 2.',
    seo: {
      title: 'Nintendo Switch Online: preço e se vale | Zexy Games',
      description: 'Quanto custa o Nintendo Switch Online no Brasil, o que o Pacote Adicional libera, como a melhoria dos Zelda, e qual gift card comprar para pagar.',
    },
    answer: 'É a assinatura mais barata das três. Vale para jogar online e fica melhor ainda no plano família, que serve para até oito contas.',
    from: [109.9, 'por ano', 'No plano individual. Sai R$ 9,16 por mês'],
    facts: [['Funciona no', 'Switch 1 e no 2'], ['Cobrança', '30 dias ou 1 ano'], ['Teste grátis', '7 dias'], ['Família', 'Até 8 contas'], ['GameChat', 'Pede assinatura']],
    plans: {
      text: 'O plano de um ano custa o mesmo que cinco meses avulsos. O Pacote Adicional soma mais clássicos, três expansões e a melhoria dos dois Zelda.',
      list: [
        { name: 'Individual', tag: 'Para a maioria', who: 'Para uma pessoa jogar online.', price: 109.9, per: 'por 12 meses', other: [['30 dias', 21.9]], pays: '12 meses',
          has: ['Partidas online', 'Clássicos de NES, SNES e Game Boy', 'Jogo salvo na nuvem', 'GameChat no Switch 2'] },
        { name: 'Família', who: 'Para casa com dois ou mais jogadores.', price: 194.9, per: 'por 12 meses', pays: '12 meses', warn: 'A Nintendo também pede um cartão de crédito cadastrado neste plano.',
          has: ['Tudo do Individual', 'Até 8 contas', 'Cada um no seu console'] },
        { name: 'Individual com Pacote', who: 'Para quem é fã dos clássicos.', price: 279.9, per: 'por 12 meses', pays: '12 meses',
          has: ['Tudo do Individual', 'Nintendo 64, Game Boy Advance e Mega Drive', 'GameCube, só no Switch 2', 'Melhoria de Switch 2 para os dois Zelda', 'Expansões de Mario Kart 8, Animal Crossing e Splatoon 2'] },
        { name: 'Família com Pacote', who: 'Para dividir os clássicos com até oito contas.', price: 439.9, per: 'por 12 meses', pays: '12 meses', warn: 'A Nintendo também pede um cartão de crédito cadastrado neste plano.',
          has: ['Tudo do Pacote Adicional', 'Até 8 contas'] },
      ],
      note: 'A assinatura renova sozinha. Para não renovar, desligue pelo menos 48 horas antes do fim. O que sobrar do cartão fica de saldo na eShop.',
    },
    table: {
      columns: ['Individual', 'Família', 'Individual com Pacote', 'Família com Pacote'],
      rows: [
        ['Contas', '1', 'Até 8', '1', 'Até 8'], ['Jogar online', yes, yes, yes, yes], ['NES, SNES e Game Boy', yes, yes, yes, yes],
        ['Nintendo 64 e Game Boy Advance', no, no, yes, yes], ['GameCube', no, no, 'Só no Switch 2', 'Só no Switch 2'], ['Expansões de três jogos', no, no, yes, yes], ['Melhoria dos dois Zelda', no, no, 'Só no Switch 2', 'Só no Switch 2'],
        ['Por mês, no plano de um ano', 'R$ 9,16', 'R$ 16,24', 'R$ 23,33', 'R$ 36,66'],
      ],
    },
    library: {
      title: 'Os clássicos que vêm junto', text: 'São jogos antigos completos, sem pagar nada além da assinatura. Alguns exemplos:',
      list: [
        ['Em todos os planos', 'Super Mario World, Zelda: A Link to the Past e Super Metroid.'],
        ['Com o Pacote Adicional', 'Super Mario 64, Zelda: Ocarina of Time, GoldenEye 007 e Zelda: The Minish Cap.'],
        ['Só no Switch 2, com o Pacote', 'Jogos de GameCube, como Zelda: The Wind Waker.'],
      ],
    },
    // Preços e regras das páginas de cada item na eShop, onde está escrito "Gratuito para assinantes do Nintendo Switch Online + Pacote adicional".
    extras: {
      title: 'O Pacote também libera extras de graça', plan: 'Individual com Pacote', than: 'Individual',
      text: 'Quem assina com o Pacote Adicional não paga por estes cinco. Você só precisa já ter o jogo, em cartucho ou digital.',
      list: [
        { slug: 'the-legend-of-zelda-breath-of-the-wild-nintendo-switch-2-edition-switch-2', title: 'Zelda: Breath of the Wild', kind: 'Melhoria', text: 'Mais nítido, mais fluido e abre mais rápido no Switch 2.', price: 54.9 },
        { slug: 'the-legend-of-zelda-tears-of-the-kingdom-nintendo-switch-2-edition-switch-2', title: 'Zelda: Tears of the Kingdom', kind: 'Melhoria', text: 'A mesma melhoria, para a continuação.', price: 54.9 },
        { slug: 'mario-kart-8-deluxe-switch', title: 'Mario Kart 8 Deluxe', kind: 'DLC', text: 'Passe de pistas: o dobro de pistas para correr.', price: 139.9 },
        { slug: 'animal-crossing-new-horizons-switch', title: 'Animal Crossing', kind: 'DLC', text: 'Happy Home Paradise: crie casas de férias em outras ilhas.', price: 139.9 },
        { slug: 'splatoon-2-switch', title: 'Splatoon 2', kind: 'DLC', text: 'Octo Expansion: uma aventura nova.', price: 109.9 },
      ],
      verdict: 'Só pelos dois Zelda, não compensa: compre as melhorias, e elas ficam suas para sempre.',
      free: {
        title: 'E estes melhoram de graça, sem assinar',
        text: 'No Switch 2, a atualização é grátis para todo mundo que já tem o jogo:',
        list: ['Mario Kart 8 Deluxe', 'Super Mario Odyssey', 'Pokémon Scarlet e Violet', 'Splatoon 3', 'Hades II', 'Hollow Knight: Silksong', 'Stardew Valley', 'No Man’s Sky'],
      },
    },
    yes: ['Você joga Mario Kart, Splatoon ou Smash Bros. contra outras pessoas pela internet.', 'Tem mais de um Switch em casa. No plano família, dois já pagam a diferença.', 'Você quer o jogo salvo na nuvem, para o caso de perder o console.', 'Você usa o GameChat no Switch 2. Desde março de 2026, ele pede assinatura.'],
    no: ['Você só joga sozinho ou com gente no mesmo sofá.', 'Você só joga Fortnite, que não pede assinatura.', 'Você quer jogos novos. Aqui vêm clássicos, e não lançamentos.', 'Você assinaria o Pacote só por uma expansão ou pela melhoria dos Zelda. Comprado sozinho, sai mais barato.'],
    care: [
      ['O teste grátis vira cobrança', 'Quem tem 18 anos ou mais precisa cadastrar um cartão de crédito. Depois dos 7 dias, a Nintendo cobra R$ 21,90 a cada 30 dias. Se não quiser continuar, desligue a renovação.'],
      ['Nem todo jogo salva na nuvem', 'Alguns jogos não deixam. A página de cada jogo na eShop diz se ele aceita.'],
      ['Os extras param com o Pacote', 'As expansões e a melhoria dos Zelda só funcionam com a assinatura ativa. E o jogo principal é vendido à parte.'],
    ],
    questions: [
      ['Quanto custa o Nintendo Switch Online?', 'O individual custa R$ 21,90 por 30 dias ou R$ 109,90 por um ano. O família, R$ 194,90 por um ano.'],
      ['Preciso dele para jogar online?', 'Na maioria dos jogos pagos, sim. O Fortnite, por exemplo, não pede. A página do jogo na eShop avisa.'],
      ['O Pacote Adicional vale a pena?', 'Vale para quem gosta de Nintendo 64 e GameCube. Se o que você quer é só jogar online, o plano comum faz a mesma coisa.'],
      ['A melhoria dos Zelda no Switch 2 é grátis?', 'É, para quem assina com o Pacote Adicional e já tem o jogo. Vale para Breath of the Wild e Tears of the Kingdom. Sem o Pacote, cada uma custa R$ 54,90.'],
      ['A assinatura dá melhoria grátis de outros jogos?', 'Por enquanto, só a dos dois Zelda. Outras são pagas, como a de Pokémon Legends: Z-A, de R$ 54,90. E algumas são grátis para todo mundo, como a de Super Mario Odyssey.'],
      ['Como funciona o plano família?', 'Uma pessoa assina e convida até sete contas por e-mail. Cada uma usa no seu próprio console, com os seus jogos.'],
      ['Qual gift card comprar?', 'Para o individual de um ano, o de R$ 150: o que sobra fica de saldo para um jogo. Para o família, dois de R$ 100, e a Nintendo ainda pede um cartão de crédito cadastrado na conta.'],
      ['A assinatura serve no Switch 1 e no 2?', 'Sim. Ela fica na sua conta, e não no console.'],
    ],
    links: [['Gift card Nintendo', '/gift-cards/nintendo/'], ['Promoções da eShop', '/promocoes/eshop/'], ['Vale a pena comprar o Switch 2?', '/consoles/switch-2/']],
    sources: [
      ['Nintendo: comparar os planos', 'https://www.nintendo.com/pt-br/online/compare-memberships/'], ['Nintendo: preço por 30 dias', 'https://ec.nintendo.com/BR/pt/membership/'],
      ['Nintendo: perguntas sobre a assinatura', 'https://www.nintendo.com/pt-br/online/nintendo-switch-online/'], ['Nintendo: plano família', 'https://www.nintendo.com/pt-br/switch/online/nintendo-switch-online/family-membership/'], ['Nintendo: como assinar o plano família', 'https://pt-americas-support.nintendo.com/app/answers/detail/a_id/45871'],
      ['Nintendo: o que vem no Pacote Adicional', 'https://www.nintendo.com/pt-br/online/nintendo-switch-online/expansion-pack/'], ['Nintendo: preço das melhorias', 'https://www.nintendo.com/pt-br/whatsnew/melhore-sua-experiencia-de-jogo-com-estes-pacotes-de-melhoria-para-o-nintendo-switch-2/'],
      ['Nintendo: jogos com atualização grátis', 'https://www.nintendo.com/pt-br/gaming-systems/switch-2/transfer-guide/games-with-free-updates/'], ['Nintendo: lista dos clássicos', 'https://www.nintendo.com/pt-br/online/nintendo-switch-online/classic-games/'],
    ],
  },
];

export const subscriptions = glue(list) as Subscription[];
