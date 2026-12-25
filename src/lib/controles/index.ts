import type { Device } from './tipos';

// O texto das páginas de /controles/. A compatibilidade de cada modelo está em modelos.ts, e as ofertas vêm do Zexy Engine.
export { pads } from './modelos.ts';
export const checkedOn = '2026-12-25';

const nintendoOld = 'https://www.nintendo.com/en-gb/Hardware/Nintendo-Switch-2/Compatibility-with-Nintendo-Switch-accessories-2786091.html';
const drift: [string, string] = ['O que são hall effect e TMR?', 'São alavancas que leem o movimento com ímã, sem uma peça raspar na outra. Por isso, demoram muito mais para dar drift, que é quando o personagem anda sozinho. O TMR é a versão mais nova, com leitura mais fina.'];
const driftSource: [string, string] = ['BGR: hall effect e TMR', 'https://bgr.com/2167212/hall-effect-vs-tmr-controllers-differences-explained'];

export const devices: Device[] = [
  {
    slug: 'switch', name: 'Nintendo Switch', short: 'Switch', on: 'No Switch', heading: ['Controle para', 'Switch 1 e 2'],
    seo: {
      title: 'Controle para Switch e Switch 2: qual comprar | Zexy Games',
      description: 'Compare o Pro Controller e os Joy-Con com os controles da 8BitDo e da GameSir. Veja quais servem no Switch 1 e no Switch 2 e o preço de hoje.',
    },
    answer: 'O Pro do Switch 2 é o melhor, mas custa caro. Um controle Bluetooth da 8BitDo ou da GameSir faz quase tudo por bem menos.',
    facts: [['Procure por', 'Bluetooth'], ['Switch 1 e 2', 'Quase todos'], ['Original', 'Pro ou Joy-Con'], ['Mira por movimento', 'Nem todos têm'], ['Botão C', 'Só no original']],
    originals: {
      title: 'Os originais da Nintendo',
      text: 'Os do Switch 2 não servem no primeiro Switch. Já os do primeiro funcionam nos dois.',
      pads: [
        ['switch-2-pro', 'O mais completo para o Switch 2. Tem dois botões atrás e bateria para cerca de 40 horas.'],
        ['switch-pro', 'Serve no Switch 1 e no 2. No Switch 2, ele não liga o console de longe.'],
        ['joy-con-2', 'O par encaixa no Switch 2, vale por dois controles e também funciona como mouse.'],
        ['joy-con', 'O par encaixa no primeiro Switch. No Switch 2, ele só funciona sem fio e não carrega.'],
      ],
    },
    brands: [
      {
        name: '8BitDo', text: 'A marca é conhecida pelo visual de videogame antigo. Todos estes servem no Switch 1 e no 2.',
        tip: 'Na 8BitDo, confira se o anúncio diz <strong>Bluetooth</strong>. O Ultimate 2C e o Ultimate 2 que dizem <strong>Wireless</strong> ou <strong>2.4G</strong> são para computador.',
        levels: [
          { pads: ['8bitdo-ultimate-2c-bluetooth'], text: 'Simples e bem-feito. Já vem com sensor de movimento, bom para mirar no Zelda.' },
          { pads: ['8bitdo-ultimate-2-bluetooth', '8bitdo-pro-2'], text: 'Tem dois botões atrás e também serve no PC.' },
          { pads: ['8bitdo-pro-3'], text: 'Alavanca mais precisa e base para carregar. Também serve no PC e no celular.' },
        ],
      },
      {
        name: 'GameSir', text: 'Costuma ser a mais barata. Aqui, um modelo só serve no Switch, no PC e no celular.',
        tip: 'O Nova Lite e o Nova Lite 2 <strong>não têm sensor de movimento</strong>. Se você mira mexendo o controle, vá de Super Nova ou Cyclone 2.',
        levels: [
          { pads: ['gamesir-nova-lite', 'gamesir-tegenaria-lite'], text: {
            'gamesir-nova-lite': 'Sem fio no Switch e no PC, por pouco dinheiro.',
            'gamesir-tegenaria-lite': 'Custa pouco, mas só funciona com cabo. Tem dois botões atrás.',
          } },
          { pads: ['gamesir-nova-lite-2'], text: 'O Nova Lite com dois botões atrás.' },
          { pads: ['gamesir-super-nova', 'gamesir-cyclone-2'], text: 'Tem sensor de movimento, botões atrás e uma base para carregar.' },
        ],
      },
    ],
    others: {
      text: 'Mais modelos que funcionam no Switch, para quem não achou o seu ali em cima.',
      pads: [
        ['gamesir-cyclone-2', 'Alavanca mais precisa e sensor de movimento.'],
        ['8bitdo-sn30-pro', 'Igual ao controle do Super Nintendo, só que com alavancas. É pequeno.'],
        ['gamesir-nova-lite', 'Sem fio e barato. Também serve no PC e no celular.'],
        ['gamesir-tegenaria-lite', 'Costuma ser o mais barato, mas só funciona com cabo.'],
        ['horipad-switch', 'Licenciado pela Nintendo. No Switch 2, fica sem o botão C.'],
        ['gulikit-es-pro', 'Alavanca mais precisa, e liga o Switch 2 de longe.'],
        ['gulikit-tt-max', 'Quatro botões atrás, e liga o Switch 2 de longe. É grande para mão pequena.'],
        ['8bitdo-pro-2', 'O mesmo controle no Switch, no PC e no celular.'],
        ['gamesir-g7-pro-8k', 'Feito para o PC, mas também joga no Switch por Bluetooth.'],
      ],
    },
    care: [
      ['Veja se é para o Switch 1 ou o 2', 'O Pro do Switch 2 e o Joy-Con 2 não funcionam no primeiro Switch. O nome é quase igual, então confira o “2” na foto da caixa.'],
      ['Cuidado com a versão de PC', 'O mesmo modelo pode ter uma versão para Switch e outra para computador. O anúncio precisa citar o Switch.'],
      ['Desconfie do Pro barato demais', 'A Nintendo avisa que existem cópias do Pro e do Joy-Con. Caixa borrada e preço muito baixo são sinais disso.'],
    ],
    questions: [
      ['O controle Pro do Switch 1 funciona no Switch 2?', 'Sim, sem fio. Só que ele não liga o Switch 2 de longe e não tem o botão C, que abre o bate-papo. O Joy-Con antigo também funciona, mas não encaixa nem carrega no Switch 2.'],
      ['O controle Pro do Switch 2 funciona no Switch 1?', 'Não. O Pro do Switch 2 e o Joy-Con 2 são só para o Switch 2.'],
      ['Controle de Xbox ou de PlayStation funciona no Switch?', 'Direto, não. Só com um adaptador de outra marca, e nem todos os recursos funcionam.'],
      ['Controle de outra marca liga o Switch 2 de longe?', 'Alguns. Os da GuliKit desta página ligam, e o Ultimate 2 Bluetooth da 8BitDo também, depois de atualizado. Os G7 Pro 8K e G8 Plus da GameSir precisam de uma configuração feita com o Joy-Con 2. Nos outros, ligue o console no botão dele.'],
      drift,
      ['Preciso do sensor de movimento?', 'Ele serve para mirar mexendo o controle, como em Zelda e Splatoon, e para alguns jogos de dança e esporte. Para o resto, não faz falta.'],
    ],
    links: [['Vale a pena comprar o Switch 2?', '/consoles/switch-2/'], ['Acessórios para Switch 2', '/acessorios/switch-2/'], ['Promoções de Switch 2', '/promocoes/switch-2/']],
    sources: [
      ['Nintendo: controle Pro do Switch 2', 'https://www.nintendo.com/au/support/articles/nintendo-switch-2-pro-controller-faq/'], ['Nintendo: acessórios antigos no Switch 2', nintendoOld],
      ['Nintendo: como reconhecer produto falso', 'https://www.nintendo.com/en-gb/Legal-information/Nintendo-s-Intellectual-Property-Enforcement-Program/Hardware-Piracy/Counterfeit-Hardware-including-Controllers/Counterfeit-Hardware-including-Controllers-732249.html'],
      ['BGR: controle de Xbox no Switch', 'https://bgr.com/1930158/how-to-use-xbox-controller-nintendo-switch-2'], driftSource,
    ],
  },
  {
    slug: 'xbox', name: 'Xbox', short: 'Xbox', on: 'No Xbox', heading: ['Controle para', 'Xbox'],
    seo: {
      title: 'Controle de Xbox: original, 8BitDo ou GameSir | Zexy Games',
      description: 'Veja qual controle comprar para Xbox One e Series: o original, os da 8BitDo e os da GameSir. Quais funcionam sem fio, quais usam cabo e o preço de hoje.',
    },
    answer: 'Para jogar sem fio sem pensar muito, compre o original. Os de outras marcas têm alavanca que dura mais, mas quase todos precisam de cabo no Xbox.',
    facts: [['Procure por', 'Para Xbox'], ['Bluetooth', 'Não liga no Xbox'], ['Outra marca sem fio', 'Só alguns'], ['Original', 'Usa pilhas AA'], ['Também serve', 'No PC']],
    originals: {
      title: 'Os originais da Microsoft',
      text: 'Funcionam sem fio no Xbox One e nos Xbox Series. Também servem no PC e no celular.',
      pads: [
        ['xbox', 'O controle que vem com o console. Usa duas pilhas AA, que você troca na hora.'],
        ['xbox-nano', 'Pequeno e leve, bom para criança. A bateria dura até 5 horas, e o cabo é vendido à parte.'],
      ],
    },
    brands: [
      {
        name: '8BitDo', text: 'Só servem os modelos que dizem “para Xbox”. Os outros da marca não ligam no console.',
        tip: 'O <strong>Ultimate 3-mode</strong> é anunciado como sem fio, mas no Xbox ele precisa do cabo. Ele só fica sem fio no PC e no celular.',
        levels: [
          { pads: ['8bitdo-ultimate-c-xbox', '8bitdo-ultimate-3c-xbox'], text: 'Só com cabo. Bom como segundo controle da casa.' },
          { pads: ['8bitdo-ultimate-3-mode-xbox'], text: 'Tem botões atrás e base para carregar. No Xbox, use com o cabo.' },
          { pads: ['8bitdo-ultimate-rare-xbox', '8bitdo-ultimate-3-xbox'], text: 'Funciona sem fio no Xbox, com o adaptador que vem na caixa.' },
        ],
      },
      {
        name: 'GameSir', text: 'Para o Xbox, procure a linha G7 ou o Kaleid Flux. Todos estes têm dois botões atrás.',
        tip: 'O <strong>G7 Pro comum</strong> só fica sem fio no PC. Para jogar sem fio no Xbox, o anúncio precisa dizer edição <strong>Wuchang</strong>, <strong>Zenless Zone Zero</strong> ou <strong>Yakuza</strong>.',
        levels: [
          { pads: ['gamesir-g7-se', 'gamesir-g7-he', 'gamesir-kaleid-flux'], text: {
            'gamesir-g7-se': 'Licenciado pela Xbox e só com cabo. Já tem dois botões atrás.',
            'gamesir-g7-he': 'O G7 SE com botões de clique mais curto. Só com cabo.',
            'gamesir-kaleid-flux': 'Transparente e com luzes coloridas. Só com cabo, com dois botões atrás.',
          } },
          { pads: ['gamesir-g7-pro', 'gamesir-kaleid-flux'], text: 'Alavanca mais precisa e base para carregar. No Xbox, use com o cabo.' },
          { pads: ['gamesir-g7-pro-wireless'], text: 'O G7 Pro que também joga sem fio no Xbox.' },
        ],
      },
    ],
    others: {
      text: 'Mais controles que ligam no Xbox. Todos estes são só com cabo.',
      pads: [
        ['8bitdo-ultimate-c-xbox', 'Simples, bom como segundo controle da casa.'],
        ['8bitdo-ultimate-3c-xbox', 'Alavanca mais precisa e dois botões atrás.'],
        ['gamesir-g7-se', 'Licenciado pela Xbox, com dois botões atrás.'],
        ['gamesir-kaleid-flux', 'Transparente e com luzes coloridas.'],
        ['gamesir-g7-he', 'O G7 SE com botões de clique mais curto.'],
      ],
    },
    care: [
      ['Procure o nome Xbox na caixa', 'O Xbox não tem Bluetooth e só aceita controle licenciado. Servir no PC não quer dizer que serve no console.'],
      ['Sem fio no PC não é sem fio no Xbox', 'Vários anúncios dizem “sem fio” por causa do computador. Leia como ele liga no Xbox antes de pagar.'],
      ['Compre de loja conhecida', 'Existe cópia do controle do Xbox. Desconfie de preço baixo demais e de caixa com erro de escrita.'],
    ],
    questions: [
      ['Controle de Xbox funciona no PC e no celular?', 'Sim. No PC, por Bluetooth ou cabo. No Android e no iPhone, por Bluetooth. Só um controle muito antigo, dos primeiros Xbox One, não tem Bluetooth.'],
      ['Controle de Xbox funciona no PS5?', 'Não. Os jogos de PS5 pedem o DualSense ou um controle licenciado para o PS5.'],
      ['Controle de PlayStation funciona no Xbox?', 'Direto, não, nem com cabo. Só com um adaptador de outra marca, que perde recursos.'],
      ['Por que quase todo controle de outra marca usa cabo no Xbox?', 'Porque o Xbox não tem Bluetooth. Ele fala com o controle por um sinal próprio da Microsoft. Para jogar sem fio, a marca precisa mandar um adaptador que o Xbox aceite.'],
      drift,
      ['Controle de Xbox One funciona no Xbox Series?', 'Sim, e o contrário também. O controle original de um serve no outro.'],
    ],
    links: [['Vale a pena comprar o Xbox Series S?', '/consoles/xbox-series-s/'], ['Acessórios para Xbox', '/acessorios/xbox/'], ['Promoções de Xbox', '/promocoes/xbox/']],
    sources: [
      ['Xbox: controle sem fio', 'https://www.xbox.com/pt-BR/accessories/controllers/xbox-wireless-controller'], ['Xbox: controle Nano', 'https://news.xbox.com/pt-br/2026/10/14/conheca-o-controle-xbox-nano/'],
      ['PlayStation: controles que servem no PS5', 'https://www.playstation.com/en-us/support/games/ps5-backward-compatibility-games/'],
      ['Olhar Digital: controle do PlayStation no Xbox', 'https://olhardigital.com.br/2026/01/04/games-e-consoles/pode-usar-controle-do-playstation-no-xbox/'],
      ['Windows Central: por que o Xbox não usa Bluetooth', 'https://www.windowscentral.com/so-why-doesnt-xbox-one-use-bluetooth-anyway'], driftSource,
    ],
  },
  {
    slug: 'ps5', name: 'PlayStation 5', short: 'PS5', on: 'No PS5', heading: ['Controle para', 'PS5'],
    seo: {
      title: 'Controle de PS5: qual comprar e o que funciona | Zexy Games',
      description: 'DualSense, DualSense Edge ou Access: veja qual controle comprar para o PS5, por que 8BitDo e GameSir não servem e o preço de hoje em loja confiável.',
    },
    answer: 'Compre o DualSense. No PS5, não existe controle barato de outra marca: os que a Sony autoriza custam mais que o original.',
    facts: [['Original', 'DualSense'], ['Outra marca barata', 'Não existe'], ['8BitDo e GameSir', 'Não servem'], ['Controle de PS4', 'Só em jogo de PS4'], ['Também serve', 'No PC e no celular']],
    originals: {
      title: 'Os originais da Sony',
      text: 'São três, para três tipos de jogador. O DualSense é o que vem com o console.',
      pads: [
        ['dualsense', 'O gatilho endurece conforme o jogo, e a vibração muda com o que acontece na tela. É a compra certa para quase todo mundo.'],
        ['dualsense-edge', 'Para quem joga sério. Tem botões atrás, e dá para trocar só a alavanca quando ela gasta.'],
        ['access', 'Feito para pessoas com deficiência. Os botões e a alavanca se montam de vários jeitos.'],
      ],
    },
    brands: [],
    instead: {
      title: 'E os de outras marcas?',
      text: [
        'A 8BitDo e a GameSir não têm controle para PS5. Nenhuma página delas cita o console, e a própria 8BitDo avisa que o Pro 2 e o SN30 Pro não funcionam nele.',
        'A confusão acontece porque alguns têm as alavancas lado a lado, como no controle do PlayStation. É só o formato.',
        'As marcas que a Sony autoriza, como Razer, Nacon e Victrix, fazem controles para competição. Eles custam mais que o DualSense.',
      ],
    },
    others: { text: '', pads: [] },
    care: [
      ['Bluetooth não basta', 'O PS5 só joga os jogos de PS5 com o DualSense ou com um controle autorizado pela Sony. Procure “PS5” na caixa.'],
      ['Teste os gatilhos quando chegar', 'Ligue o controle no PS5 com o cabo e atualize. Na cópia, a atualização e o gatilho que endurece costumam falhar.'],
      ['Edição especial custa mais', 'As cores e as edições de jogos funcionam igual ao DualSense comum. Compare o preço antes de escolher a cor.'],
    ],
    questions: [
      ['Controle de PS4 funciona no PS5?', 'Só nos jogos de PS4. Nos jogos de PS5, o DualShock 4 não funciona.'],
      ['Controle de PS5 funciona no PS4?', 'Não funciona ligado ao PS4. O console não reconhece o DualSense.'],
      ['O DualSense funciona no PC?', 'Sim, por Bluetooth ou cabo, no Windows 10 e no 11. A vibração mais detalhada só funciona com o cabo, em alguns jogos.'],
      ['O DualSense funciona no celular?', 'Sim, por Bluetooth, no Android 12 ou mais novo e no iPhone. No celular, ele perde a vibração mais detalhada, o microfone e a saída de fone.'],
      ['Existe controle da 8BitDo para PlayStation?', 'Não. Os adaptadores da 8BitDo fazem o contrário: ligam o controle do PlayStation no Switch e no PC.'],
      ['O DualSense tem hall effect?', 'Não. Nem o DualSense nem o Edge usam ímã nas alavancas. A vantagem do Edge é poder trocar só a alavanca gasta.'],
    ],
    links: [['Vale a pena comprar o PS5?', '/consoles/ps5/'], ['Acessórios para PS5', '/acessorios/ps5/'], ['Gift card PlayStation', '/gift-cards/playstation/']],
    sources: [
      ['PlayStation: DualSense', 'https://www.playstation.com/pt-br/accessories/dualsense-wireless-controller/'], ['PlayStation: Edge em outros aparelhos', 'https://www.playstation.com/en-us/support/hardware/dualsense-edge-other-devices/'],
      ['PlayStation: controles e jogos de PS4 no PS5', 'https://www.playstation.com/en-us/support/games/ps5-backward-compatibility-games/'], ['PlayStation: Access', 'https://www.playstation.com/pt-br/accessories/access-controller/'],
      ['8BitDo: dúvidas do Pro 2', 'https://support.8bitdo.com/faq/pro2.html'], ['iFixit: por dentro do Edge', 'https://www.ifixit.com/News/71652/the-best-feature-of-sonys-dualsense-edge-controller-is-durability'],
    ],
  },
  {
    slug: 'pc', name: 'PC', short: 'PC', on: 'No PC', heading: ['Controle para', 'computador'],
    seo: {
      title: 'Controle para PC: com fio, sem fio e original | Zexy Games',
      description: 'Veja qual controle comprar para o PC: 8BitDo, GameSir, Xbox ou DualSense. Quais usam cabo, Bluetooth ou adaptador, e o preço de hoje em cada um.',
    },
    answer: 'O PC aceita quase tudo. Um GameSir com fio resolve gastando pouco, e o adaptador 2.4G é o melhor jeito de jogar sem fio.',
    facts: [['Procure por', 'PC ou Windows'], ['Sem fio', 'Adaptador 2.4G'], ['Original', 'Xbox ou PS5'], ['Mais barato', 'Com fio'], ['No Switch', 'Nem todos servem']],
    originals: {
      title: 'Os originais que servem no PC',
      text: 'O do Xbox é reconhecido na hora. O do PS5 também funciona, e fica melhor nos jogos que aceitam os recursos dele.',
      pads: [
        ['xbox', 'O mais simples de usar no Windows: ligou, funcionou. Usa duas pilhas AA.'],
        ['dualsense', 'Com o cabo, alguns jogos usam a vibração mais detalhada, como no PS5.'],
      ],
    },
    brands: [
      {
        name: '8BitDo', text: 'Para o computador, a versão certa é a Wireless. Ela vem com o adaptador na caixa.',
        tip: 'O <strong>Ultimate 2C Wireless</strong> e o <strong>Ultimate 2 Wireless</strong> não funcionam no Switch nem no Xbox. Quer um só para o PC e o Switch? Vá de Pro 3.',
        levels: [
          { pads: ['8bitdo-ultimate-2c-wireless', '8bitdo-ultimate-2c-wired'], text: {
            '8bitdo-ultimate-2c-wireless': 'Sem fio, com alavanca e gatilhos que não gastam por atrito.',
            '8bitdo-ultimate-2c-wired': 'Só com cabo, com alavanca e gatilhos que não gastam por atrito.',
          } },
          { pads: ['8bitdo-ultimate-2-wireless'], text: 'Alavanca mais precisa, botões atrás e base para carregar.' },
          { pads: ['8bitdo-pro-3'], text: 'O mesmo controle no PC, no Switch e no celular.' },
        ],
      },
      {
        name: 'GameSir', text: 'Tem o controle com fio mais barato desta página e um dos mais rápidos.',
        tip: 'O <strong>Tegenaria Lite</strong> aparece nas lojas como <strong>T3 Lite</strong>. É o mesmo controle.',
        levels: [
          { pads: ['gamesir-tegenaria-lite'], text: 'Só com cabo, de 2 metros. Tem botões atrás e alavanca que não gasta por atrito.' },
          { pads: ['gamesir-super-nova', 'gamesir-nova-lite'], text: 'Sem fio, com botões atrás e base para carregar. Também serve no Switch.' },
          { pads: ['gamesir-g7-pro-8k', 'gamesir-cyclone-2'], text: 'Para jogo competitivo: é um dos mais rápidos da marca.' },
        ],
      },
    ],
    others: {
      text: 'Outras marcas e versões que funcionam no computador.',
      pads: [
        ['easysmx-x05-pro', 'Sem fio e barato, com adaptador na caixa.'],
        ['8bitdo-ultimate-2c-wireless', 'O Ultimate 2C sem fio, com adaptador na caixa.'],
        ['8bitdo-ultimate-2c-wired', 'O Ultimate 2C só com cabo.'],
        ['gamesir-nova-lite', 'Sem fio e barato. Também serve no Switch.'],
        ['gamesir-cyclone-2', 'Alavanca mais precisa e sensor de movimento.'],
        ['gulikit-es-pro', 'Alavanca mais precisa. Também serve no Switch.'],
        ['gamesir-g7-se', 'Com cabo. Serve no PC e no Xbox.'],
      ],
    },
    care: [
      ['Prefira o adaptador ao Bluetooth', 'O adaptador 2.4G vai na entrada USB e responde mais rápido. O Bluetooth serve para jogo tranquilo.'],
      ['Tem console também? Leia a caixa', 'Controle que funciona no PC pode não funcionar no Switch, no Xbox ou no PS5. Procure o nome do seu console.'],
      ['Jogo antigo pode não reconhecer', 'Abra o jogo pela Steam: ela faz a ponte e deixa trocar os botões.'],
    ],
    questions: [
      ['Qual é melhor no PC: Bluetooth, adaptador ou cabo?', 'O cabo é o mais rápido. O adaptador 2.4G, que vai na entrada USB, chega perto. O Bluetooth é o mais prático, mas pode atrasar um pouco.'],
      ['Meu PC não tem Bluetooth. E agora?', 'Compre um controle que venha com adaptador 2.4G ou que funcione com cabo. Os dois usam a entrada USB comum.'],
      ['O controle Pro do Switch funciona no PC?', 'Sim, pela Steam. O do primeiro Switch e o do Switch 2 funcionam, e o do Switch 2 precisa do cabo.'],
      ['Controle de Xbox precisa de adaptador no PC?', 'Não. Ele liga por Bluetooth ou por um cabo USB-C. O adaptador da Microsoft é vendido à parte e só ajuda quem não tem Bluetooth.'],
      drift,
      ['Vale a pena um controle de 8.000 Hz?', 'Para a maioria, não. Esse número diz quantas vezes por segundo o controle fala com o PC. Só faz diferença em jogo competitivo e em computador forte.'],
    ],
    links: [['Promoções da Steam', '/promocoes/steam/'], ['Gift card Steam', '/gift-cards/steam/']],
    sources: [
      ['Xbox: controle sem fio', 'https://www.xbox.com/pt-BR/accessories/controllers/xbox-wireless-controller'], ['PlayStation: DualSense no PC', 'https://www.playstation.com/en-us/support/hardware/pair-dualsense-controller-bluetooth/'],
      ['BGR: Bluetooth ou adaptador', 'https://bgr.com/2122270/bluetooth-vs-wireless-controller-better'], driftSource,
    ],
  },
  {
    slug: 'celular', name: 'celular', short: 'Celular', on: 'No celular', heading: ['Controle para', 'celular'],
    seo: {
      title: 'Controle para celular Android e iPhone | Zexy Games',
      description: 'Veja qual controle comprar para o celular: de encaixe USB-C, por Bluetooth ou o do seu console. Quais servem no Android e no iPhone e o preço de hoje.',
    },
    answer: 'Já tem um controle de Xbox ou de PS5? Ele funciona no celular. Para jogar na rua, o de encaixe é mais confortável.',
    facts: [['Já tem console?', 'Use o controle dele'], ['Na rua', 'De encaixe'], ['iPhone', 'Do 15 em diante'], ['Encaixe USB-C', 'Sem pilha'], ['Antes de comprar', 'Veja o jogo']],
    originals: {
      title: 'Os originais que servem no celular',
      text: 'Os dois ligam por Bluetooth, no Android e no iPhone. Para segurar o celular, compre um suporte à parte.',
      pads: [
        ['xbox', 'O mais fácil de ligar. Bom também para jogar pela nuvem com o Game Pass.'],
        ['dualsense', 'Precisa de Android 12 ou mais novo. No celular, perde a vibração mais detalhada.'],
      ],
    },
    brands: [
      {
        name: 'GameSir', text: 'Nestes, o celular fica preso no meio, como em um Switch.',
        tip: 'Os de encaixe USB-C servem no <strong>iPhone 15 em diante</strong>. O iPhone mais antigo tem outra entrada: nele, use um controle por Bluetooth.',
        levels: [
          { pads: ['gamesir-x5-lite'], text: 'Leve e barato. O gatilho só liga e desliga, o que atrapalha em jogo de corrida.' },
          { pads: ['gamesir-g8-galileo'], text: 'Tem o tamanho de um controle de console, com gatilho de verdade e botões atrás.' },
          { pads: ['gamesir-g8-plus'], text: 'Liga por Bluetooth, tem bateria e cabe até tablet pequeno. Serve no Switch também.' },
        ],
      },
      {
        name: '8BitDo', text: 'Controles comuns, que ligam por Bluetooth. O celular fica em um suporte ou na mesa.',
        tip: 'O <strong>Ultimate 2C Wireless</strong> é só para <strong>Android</strong>. No iPhone, o Ultimate 2 Wireless pede o <strong>iOS 26</strong> ou mais novo.',
        levels: [
          { pads: ['8bitdo-ultimate-2c-wireless'], text: 'O mais barato da marca que serve no Android e no PC.' },
          { pads: ['8bitdo-ultimate-2-wireless', '8bitdo-pro-2'], text: 'Serve no Android, no iPhone e no PC, com dois botões atrás.' },
          { pads: ['8bitdo-pro-3'], text: 'O mesmo controle no Android, no iPhone, no Switch e no PC, com base para carregar.' },
        ],
      },
    ],
    others: {
      text: 'Controles comuns, que ligam no celular por Bluetooth.',
      pads: [
        ['gamesir-nova-lite', 'Sem fio e barato. Serve também no Switch e no PC.'],
        ['easysmx-x05-pro', 'Sem fio, com alavanca que não gasta por atrito.'],
        ['gamesir-super-nova', 'Vem com base para carregar e botões atrás.'],
        ['8bitdo-sn30-pro', 'Pequeno, cabe na mochila. Tem o visual do Super Nintendo.'],
        ['8bitdo-pro-2', 'Serve no Android, no iPhone, no Switch e no PC.'],
        ['gamesir-cyclone-2', 'Alavanca mais precisa e sensor de movimento.'],
      ],
    },
    care: [
      ['Veja se o seu jogo aceita controle', 'Os jogos na nuvem aceitam. Já muitos jogos feitos para o toque na tela não respondem ao controle. Pesquise o nome do jogo antes de comprar.'],
      ['Meça o celular', 'O de encaixe tem um tamanho máximo. Capa grossa também pode atrapalhar a entrada USB-C.'],
      ['Confira o seu iPhone', 'Do iPhone 15 em diante, a entrada é USB-C. Nos mais antigos, só o Bluetooth resolve.'],
    ],
    questions: [
      ['O controle de PS4 funciona no celular?', 'Sim, por Bluetooth, no Android 10 ou mais novo e no iPhone. Ele perde a vibração e o sensor de movimento.'],
      ['O controle do Switch funciona no celular?', 'No iPhone, sim: o Pro e os Joy-Con do primeiro Switch ligam por Bluetooth. No Android, depende do aparelho, e a Nintendo não promete.'],
      ['Controle de encaixe gasta a bateria do celular?', 'Os que ligam pelo USB-C usam a bateria do celular, mas o gasto é pequeno perto do que o jogo gasta. O G8 Plus tem bateria própria.'],
      ['Dá para jogar os jogos do Xbox no celular?', 'Sim, pela nuvem, com o Game Pass e uma internet boa. O controle faz muita falta nesse caso, porque poucos jogos têm botões na tela.'],
      drift,
      ['O controle funciona na TV?', 'Em muitas TVs, sim. O do Xbox e o DualSense são os mais aceitos, e são eles que a Samsung e a LG citam para jogar pela nuvem.'],
    ],
    links: [['Gift card Xbox', '/gift-cards/xbox/'], ['Qual console comprar', '/consoles/']],
    sources: [
      ['Xbox: controle sem fio', 'https://www.xbox.com/pt-BR/accessories/controllers/xbox-wireless-controller'], ['PlayStation: DualSense em outros aparelhos', 'https://www.playstation.com/pt-br/accessories/dualsense-wireless-controller/'],
      ['Apple: controles que servem no iPhone', 'https://support.apple.com/en-us/111100'], ['Samsung: jogos na TV', 'https://www.samsung.com/br/tvs/smart-tv/samsung-gaming-hub/'],
      ['GameSir: manual do X5 Lite', 'https://gamesir.com/support/manuals/gamesir-x5-lite'], driftSource,
    ],
  },
];
