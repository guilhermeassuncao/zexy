import { glue } from '../guias/tipos.ts';
import type { GearPage } from './tipos';

// O texto das páginas de /acessorios/. Os produtos estão em produtos.ts, e as ofertas vêm do Zexy Engine.
export { products } from './produtos.ts';
export const gearCheckedOn = '2026-12-25';

const hardware = 'https://www.playstation.com/pt-br/support/hardware/';
const nintendo = 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/';
const sources = {
  ssd: ['PlayStation: SSD que serve no PS5', `${hardware}ps5-install-m2-ssd/`],
  usb: ['PlayStation: HD externo no PS5', 'https://www.playstation.com/en-us/support/hardware/ps5-extended-storage/'],
  faq: ['PlayStation: perguntas sobre o PS5', 'https://blog.br.playstation.com/2020/11/09/ps5-o-faq-definitivo/'],
  xboxStorage: ['Xbox: HD externo e espaço', 'https://support.xbox.com/pt-BR/help/hardware-network/storage/manage-storage'],
  xboxHeadset: ['Xbox: fones que servem', 'https://support.xbox.com/en-US/help/hardware-network/accessories/connect-compatible-headset'],
} satisfies Record<string, [string, string]>;

const drives = ['hd-toshiba-2tb', 'hd-seagate-2tb', 'hd-wd-2tb'];
const smallDrives = ['hd-toshiba-1tb', 'hd-seagate-1tb', 'hd-wd-1tb'];

const pages: GearPage[] = [
  {
    slug: 'ps5', name: 'PlayStation 5', short: 'PS5', on: 'no PS5', summary: 'SSD, base, headset, volante e Portal.', heading: ['Acessórios para', 'PS5'],
    seo: {
      title: 'Acessórios para PS5: o que vale a pena | Zexy Games',
      description: 'SSD, base com cooler, headset, volante e PlayStation Portal: veja quais acessórios servem no PS5, quais não servem e o preço de hoje na Shopee.',
    },
    answer: 'Comece pelo espaço: o PS5 enche rápido. Depois vêm a base para carregar os controles e um headset com cabo.',
    facts: [['Mais procurado', 'SSD de 1 TB'], ['Fone com cabo', 'Liga no controle'], ['Fone Bluetooth', 'Não serve'], ['HD externo', 'Só jogo de PS4'], ['Controle de PS4', 'Base é outra']],
    groups: [
      { id: 'espaco', icon: 'copy', title: 'Mais espaço para jogos', text: 'O SSD vai dentro do PS5 e roda qualquer jogo. O HD externo custa menos por TB, mas só roda jogos de PS4.',
        tip: 'Quer comparar tamanhos e velocidades? Veja a página só de <a href="/acessorios/ssd-ps5/">SSD para PS5</a>.',
        picks: [
          ['ssd-kingston-nv3-1tb', 'Dobra o espaço da maioria dos PS5 e passa da velocidade que a Sony recomenda.'],
          ['ssd-adata-legend-860-1tb', 'Mesma velocidade do NV3. Vale o que estiver mais barato no dia.'],
          [drives, 'Para os jogos de PS4 e para guardar os de PS5 sem baixar tudo de novo.'],
        ] },
      { id: 'bases', icon: 'pad', title: 'Bases e suportes', text: 'A base carrega dois controles e libera as entradas do console. As que têm cooler também servem de apoio.',
        tip: 'O PS5 comum, o Slim e o Pro têm <strong>tamanhos diferentes</strong>. Antes de pagar, veja se o anúncio cita o seu.',
        picks: [
          ['ps5-base-original', 'O controle encaixa sem cabo e carrega na mesma velocidade do console.'],
          ['ps5-base-controles', 'Faz o mesmo que a da Sony e costuma custar menos.'],
          ['ps5-base-cooler', 'Segura o console em pé, carrega dois controles e tem ventoinha. O PS5 já se resfria sozinho: o cooler é um extra.'],
          ['ps5-suporte-vertical', 'Para quem só quer deixar o console em pé e ganhar espaço na estante.'],
        ] },
      { id: 'headsets', icon: 'sound', title: 'Headsets', text: 'Qualquer fone com plugue P2 liga no controle do PS5. Os sem fio precisam de um adaptador próprio, que vem na caixa.',
        picks: [
          ['headset-havit-h2002d', 'Um dos headsets com cabo mais vendidos na Shopee.'],
          ['headset-redragon-zeus-lite', 'Fone grande, que cobre a orelha toda.'],
          ['headset-jbl-quantum-100', 'Leve e simples. Serve em todos os consoles.'],
          ['headset-logitech-g335', 'Bem leve, com faixa que se ajusta à cabeça.'],
          ['headset-logitech-g435', 'Sem fio e leve. O adaptador vai na entrada USB do console.'],
          ['headset-pulse-explore', 'Fone pequeno, sem fio, com som pensado para o PS5.'],
          ['headset-pulse-elite', 'O headset sem fio da Sony, com suporte que carrega.'],
        ] },
      { id: 'mais', icon: 'star', title: 'Volante e Portal', text: 'Para quem joga corrida e para quem disputa a TV com o resto da casa.',
        tip: 'O Portal <strong>não tem jogos dentro</strong>. Ele mostra, pela internet, o jogo que está rodando no seu PS5.',
        picks: [
          ['volante-hori-apex-ps', 'Para começar. Ele vibra, mas não faz força contra a sua mão.'],
          [['volante-logitech-g29', 'volante-logitech-g923-ps'], 'O volante faz força nas curvas, como num carro. Tem três pedais.'],
          ['playstation-portal', 'Para jogar o seu PS5 no sofá ou na cama, com a TV desligada.'],
          ['portal-estojo', 'Protege a tela e as alavancas do Portal na mochila.'],
        ] },
    ],
    works: [['Fone com plugue P2', 'Liga no controle, no buraco de baixo.'], ['SSD M.2 NVMe Gen4', 'Vai dentro do console, com dissipador.'], ['HD externo USB 3.0', 'Roda jogos de PS4 e guarda os de PS5.'], ['Volante que diz PS5 na caixa', 'G29, Hori Apex e a versão PlayStation do G923.']],
    fails: [['Fone Bluetooth comum', 'O PS5 não aceita, nem os de celular mais caros.'], ['SSD SATA ou NVMe Gen3', 'O console não reconhece ou recusa por ser lento.'], ['Volante de Xbox', 'O G920 e a versão Xbox do G923 não funcionam.'], ['Base de controle de PS4', 'O encaixe do DualShock 4 é outro.']],
    care: [
      ['Descubra qual é o seu PS5', 'O primeiro modelo, o Slim e o Pro usam tampas e bases diferentes. O número que começa com CFI fica na parte de trás do console.'],
      ['Leitor de disco à parte', 'Ele só serve no Slim e no Pro. Na primeira vez, o console precisa de internet para liberar o leitor.'],
      ['Desconfie do HD de 16 TB barato', 'HD ou SSD externo enorme por menos de R$ 200 costuma ser falso: aceita os arquivos e depois perde tudo.'],
    ],
    questions: [
      ['Fone Bluetooth funciona no PS5?', 'Não. O PS5 só aceita fone com cabo P2, por USB ou com o adaptador próprio da marca. O Bluetooth dele é para controles.'],
      ['HD externo roda jogo de PS5?', 'Não. Ele só guarda. Para jogar, você copia o jogo de volta para o console, o que é bem mais rápido do que baixar de novo.'],
      ['Preciso de cooler no PS5?', 'Não. O console já tem ventoinha. O que ajuda de verdade é deixar espaço livre em volta e tirar a poeira das entradas de ar.'],
      ['A base do PS5 comum serve no PS5 Pro?', 'A base vertical nova da Sony serve em todos. A que vinha com o primeiro PS5 não encaixa no Pro. Nas de outras marcas, veja a lista no anúncio.'],
      ['O PlayStation Portal funciona sem PS5?', 'No Brasil, não. Ele precisa de um PS5 seu, ligado ou em repouso, e de Wi-Fi com pelo menos 5 Mbps. O ideal é 15.'],
      ['Headset de Xbox funciona no PS5?', 'O com cabo P2, sim. O sem fio de Xbox, não, porque usa um sinal que só o Xbox entende.'],
    ],
    links: [['Vale a pena comprar o PS5?', '/consoles/ps5/'], ['Controles para PS5', '/controles/ps5/'], ['Gift card PlayStation', '/gift-cards/playstation/']],
    sources: [sources.ssd, sources.usb, sources.faq, ['PlayStation: acessórios no PS5 Pro', `${hardware}compatibility-ps5-pro/`], ['PlayStation: leitor de disco', `${hardware}ps5-disc-drive-set-up/`]],
  },
  {
    slug: 'ssd-ps5', name: 'SSD para PS5', short: 'SSD para PS5', on: 'no PS5', summary: 'Qual serve, qual tamanho e como instalar.', heading: ['Qual SSD', 'serve no PS5?'],
    seo: {
      title: 'SSD para PS5: qual comprar e como instalar | Zexy Games',
      description: 'Veja qual SSD serve no PS5, se precisa de dissipador, quanto custa cada TB hoje e como instalar em seis passos. Só modelos que passam na regra da Sony.',
    },
    answer: 'Procure um M.2 NVMe Gen4, tamanho 2280, com 5.500 MB/s ou mais. O de 1 TB é o que mais compensa para quase todo mundo.',
    facts: [['Tipo', 'M.2 NVMe Gen4'], ['Tamanho', '2280'], ['Velocidade', '5.500 MB/s ou mais'], ['Dissipador', 'Obrigatório'], ['Espaço', '250 GB a 8 TB']],
    groups: [
      { id: 'um-tb', icon: 'star', title: 'De 1 TB: o que mais compensa', text: 'Dobra o espaço da maioria dos PS5. Todos passam da velocidade que a Sony recomenda, então a diferença entre eles, no jogo, é pequena.',
        picks: [
          ['ssd-kingston-nv3-1tb', 'O mais vendido e quase sempre o mais barato.'],
          ['ssd-adata-legend-860-1tb', 'Mesma velocidade do NV3. Compare o preço dos dois.'],
          [['ssd-lexar-nm790-1tb', 'ssd-xpg-s70-1tb', 'ssd-kingston-kc3000-1tb', 'ssd-sn850x-1tb', 'ssd-samsung-990-pro-1tb'], 'Mais rápido no papel. Vale se o preço chegar perto dos outros.'],
        ] },
      { id: 'dois-tb', icon: 'bag', title: 'De 2 TB: para quem não quer apagar nada', text: 'Custa mais, mas dá para deixar dezenas de jogos instalados.',
        picks: [
          ['ssd-xpg-s70-2tb', 'Já traz um dissipador fino na caixa.'],
          ['ssd-kingston-kc3000-2tb', 'Rápido e da mesma marca do NV3.'],
          [['ssd-sn850x-2tb', 'ssd-samsung-990-pro-2tb'], 'Rápido e conhecido. Existe com e sem dissipador.'],
        ] },
      { id: 'economia', icon: 'copy', title: 'Para gastar menos', text: 'Os de 512 GB custam menos na hora, mas cada TB sai mais caro. O dissipador é a peça que quase todo SSD precisa.',
        tip: 'Se o SSD já vem com dissipador, <strong>não ponha outro por cima</strong>: o conjunto não pode passar de 11,25 mm de altura.',
        picks: [
          ['ssd-lexar-nm790-512', 'Cabem mais alguns jogos grandes.'],
          ['ssd-xpg-s70-512', 'Rápido e com dissipador fino na caixa.'],
          ['dissipador-ssd', 'Esfria o SSD. A Sony exige um, e ele vai colado por cima.'],
        ] },
    ],
    steps: {
      title: 'Como instalar', text: 'Leva uns 15 minutos e só pede uma chave Phillips. Atualize o console antes de começar.',
      list: [
        ['Desligue tudo', 'Desligue o PS5 por completo, tire os cabos e espere esfriar.'],
        ['Tire a tampa', 'Ponha o console numa mesa com um pano e puxe a tampa do lado que tem a entrada do SSD.'],
        ['Abra a portinha', 'Tire o parafuso da tampa de metal comprida. O SSD vai ali dentro.'],
        ['Acerte o tamanho', 'Mude o parafuso e o espaçador para o furo marcado com 80, que é o do 2280.'],
        ['Encaixe o SSD', 'Entre com ele inclinado, abaixe e aperte o parafuso, sem forçar.'],
        ['Feche e formate', 'Recoloque a portinha, a tampa e os cabos. Ao ligar, o PS5 mostra o SSD novo e pede para formatar.'],
      ],
      tip: 'Abrir a tampa e instalar o SSD é previsto pela Sony: o passo a passo com vídeo está no site dela.',
    },
    works: [['M.2 NVMe Gen4', 'É o que os anúncios chamam de PCIe 4.0 ou 4.0 x4.'], ['Tamanho 2280', 'O mais comum. O PS5 também aceita de 2230 a 22110.'], ['De 250 GB a 8 TB', 'Menor ou maior que isso, o console não aceita.'], ['Com dissipador', 'De fábrica ou comprado à parte.']],
    fails: [['SSD SATA', 'Mesmo o que tem formato M.2. Procure a palavra NVMe.'], ['NVMe Gen3', 'É mais lento do que o PS5 aceita.'], ['SSD externo, por USB', 'Guarda os jogos de PS5, mas não roda.'], ['SSD de notebook sem dissipador', 'Esquenta demais dentro do console.']],
    care: [
      ['Preço bom demais é golpe', 'SSD de 4 TB por R$ 150 não existe. Aqui só entra loja de confiança, que dá nota fiscal e garantia.'],
      ['Leia a velocidade', 'A Sony recomenda 5.500 MB/s de leitura. O NV3 de 500 GB, por exemplo, fica abaixo disso. O de 1 TB passa.'],
      ['Meça com o dissipador', 'O SSD com dissipador pode ter até 25 mm de largura e 11,25 mm de altura. Os feitos para PC, com ventoinha, não cabem.'],
    ],
    questions: [
      ['Kingston NV3 funciona no PS5?', 'O de 1 TB ou mais, sim: lê a 6.000 MB/s, acima do que a Sony recomenda. O de 500 GB lê a 5.000 MB/s e fica abaixo. Nos dois casos, compre o dissipador à parte.'],
      ['Precisa mesmo de dissipador?', 'Sim. A Sony diz que o SSD precisa de um, já montado de fábrica ou colocado por você.'],
      ['O jogo fica mais lento no SSD novo?', 'Não, se ele seguir a recomendação da Sony. Você pode instalar e jogar direto dele.'],
      ['Um SSD mais rápido melhora os jogos?', 'Quase nada. Acima de 5.500 MB/s, a diferença no carregamento é pequena. Prefira mais espaço a mais velocidade.'],
      ['Perco os jogos ao instalar?', 'Não. O espaço do console continua como está, e o SSD só soma. Depois, dá para mover os jogos de um para o outro.'],
      ['Serve no PS5 Slim e no Pro?', 'Sim. Todos os PS5 têm a mesma entrada e a mesma regra.'],
    ],
    links: [['Outros acessórios para PS5', '/acessorios/ps5/'], ['Vale a pena comprar o PS5?', '/consoles/ps5/']],
    sources: [sources.ssd, sources.usb, ['Kingston: ficha do NV3', 'https://www.kingston.com/datasheets/snv3s_br.pdf'], ['Lexar: NM790', 'https://americas.lexar.com/what-every-pc-builder-needs-to-know-about-the-nm790-heatsink/']],
  },
  {
    slug: 'ps4', name: 'PlayStation 4', short: 'PS4', on: 'no PS4', summary: 'HD externo, SSD, base e headset.', heading: ['Acessórios para', 'PS4'],
    seo: {
      title: 'Acessórios para PS4: HD, SSD, base e headset | Zexy Games',
      description: 'HD externo ou SSD para o PS4? Veja o que serve no Fat, no Slim e no Pro, qual headset funciona, qual base carrega o controle e o preço de hoje.',
    },
    answer: 'O HD externo é a melhor compra: liga no USB e já roda os jogos. O SSD deixa o console mais rápido, mas vai por dentro.',
    facts: [['Mais espaço', 'HD externo'], ['Mais rapidez', 'SSD SATA'], ['Fone com cabo', 'Liga no controle'], ['Fone Bluetooth', 'Não serve'], ['HD externo', 'Até 8 TB']],
    groups: [
      { id: 'espaco', icon: 'copy', title: 'HD externo', text: 'Ligue no USB, formate pelo próprio PS4 e jogue direto dele. Não precisa abrir o console.',
        picks: [
          [smallDrives, 'Dobra o espaço da maioria dos PS4.'],
          ['hd-toshiba-2tb', 'Cabe muito mais jogo por pouca diferença.'],
          ['hd-seagate-2tb', 'Pequeno, liga só com o cabo USB.'],
          ['hd-wd-2tb', 'O Elements da WD, simples e sem luzes.'],
        ] },
      { id: 'ssd', icon: 'star', title: 'SSD para o lugar do HD', text: 'O PS4 usa um disco comum, que é lento. Com o SSD, o console liga e abre os jogos mais rápido.',
        tip: 'A troca <strong>apaga o que está no console</strong>. Antes, copie os seus jogos salvos para um pen drive ou para a nuvem do PS Plus.',
        picks: [
          ['sata-kingston-a400-480', 'O mais barato. Tem o mesmo espaço do PS4 de 500 GB.'],
          ['sata-kingston-a400-960', 'O dobro do espaço, da mesma linha.'],
          ['sata-lexar-ns100-1tb', 'Alternativa de 1 TB. Compare o preço com o da Kingston.'],
        ] },
      { id: 'bases', icon: 'pad', title: 'Base e volante', text: 'Para carregar os controles sem ocupar o console e para jogar corrida.',
        picks: [
          ['ps4-base-controles', 'Carrega dois DualShock 4 ao mesmo tempo, na tomada ou no USB.'],
          ['ps4-base-cooler', 'Apoio com ventoinha para o console. Confira se é para Fat, Slim ou Pro.'],
          ['volante-hori-apex-ps', 'Para começar. Também serve no PS5, se você trocar de console.'],
          [['volante-logitech-g29', 'volante-logitech-g923-ps'], 'O volante faz força nas curvas. Também serve no PS5.'],
        ] },
      { id: 'headsets', icon: 'sound', title: 'Headsets', text: 'Todos ligam por cabo na entrada do controle, sem configurar nada.',
        picks: [
          ['headset-havit-h2002d', 'Um dos mais vendidos na Shopee.'],
          ['headset-redragon-zeus-lite', 'Fone grande, que cobre a orelha toda.'],
          ['headset-jbl-quantum-100', 'Leve e simples. Serve em todos os consoles.'],
          ['headset-logitech-g335', 'Bem leve, com faixa que se ajusta à cabeça.'],
        ] },
    ],
    works: [['HD externo USB 3.0', 'De 250 GB a 8 TB, ligado direto no console.'], ['SSD ou HD SATA de 2,5"', 'Com até 9,5 mm de altura, no lugar do disco.'], ['Fone com plugue P2', 'Liga no controle.'], ['Volante que diz PS4 na caixa', 'G29, Hori Apex e a versão PlayStation do G923.']],
    fails: [['SSD M.2 NVMe', 'É o do PS5. O PS4 não tem essa entrada.'], ['Fone Bluetooth comum', 'O PS4 não reconhece.'], ['Dois HDs externos juntos', 'O PS4 usa um de cada vez para jogos.'], ['HD ligado num hub USB', 'Precisa ir direto na entrada do console.']],
    care: [
      ['Formatar apaga o HD', 'Na primeira vez, o PS4 formata o HD externo. Tire antes tudo o que estiver nele.'],
      ['O jogo salvo fica no console', 'O HD externo leva os jogos, mas não os seus saves. Eles continuam dentro do PS4.'],
      ['Pensa em ir para o PS5?', 'O HD externo com os jogos de PS4 funciona no PS5: é só ligar. Já o SSD SATA não vai dentro dele.'],
    ],
    questions: [
      ['Qual HD externo funciona no PS4?', 'Qualquer um com USB 3.0, de 250 GB a 8 TB. Todos os desta página servem no Fat, no Slim e no Pro.'],
      ['Vale a pena pôr SSD no PS4?', 'Vale se o console vai ficar com você por um bom tempo. Os jogos abrem mais rápido, mas a imagem não muda. Se a ideia é trocar de console logo, guarde o dinheiro.'],
      ['Dá para usar o SSD por fora, no USB?', 'Dá, com uma case USB 3.0. Você não precisa abrir o PS4, e os jogos também abrem mais rápido do que no HD.'],
      ['Preciso formatar o HD no computador antes?', 'Não. O PS4 oferece a formatação na hora em que você liga o HD.'],
      ['Quem entra sem o HD consegue jogar?', 'Só os jogos que estão dentro do console. Os que estão no HD externo pedem que ele esteja ligado.'],
      ['O controle do PS5 funciona no PS4?', 'Não. O do PS4 é o DualShock 4. A base que carrega um também não serve no outro, porque o encaixe é diferente.'],
    ],
    links: [['Acessórios para PS5', '/acessorios/ps5/'], ['Vale a pena comprar o PS5?', '/consoles/ps5/'], ['Gift card PlayStation', '/gift-cards/playstation/']],
    sources: [['PlayStation: HD externo no PS4', `${hardware}ps4-external-hdd-support/`], ['PlayStation: trocar o HD do PS4', `${hardware}ps4-upgrade-hdd/`], ['PlayStation: perguntas sobre o PS4', 'https://blog.playstation.com/2013/10/30/ps4-the-ultimate-faq-north-america/'], sources.usb],
  },
  {
    slug: 'xbox', name: 'Xbox', short: 'Xbox', on: 'no Xbox', summary: 'Bateria, HD externo, headset e volante.', heading: ['Acessórios para', 'Xbox'],
    seo: {
      title: 'Acessórios para Xbox Series e Xbox One | Zexy Games',
      description: 'Bateria para o controle, HD externo, headset e volante: veja o que serve no Xbox Series X, no Series S e no Xbox One e o preço de hoje na Shopee.',
    },
    answer: 'A primeira compra é a bateria recarregável, porque o controle vem com pilhas. Depois, um HD externo para os jogos antigos.',
    facts: [['Controle', 'Usa pilhas AA'], ['HD externo', 'Jogos até o One'], ['Jogo de Series', 'Só no interno'], ['Fone com cabo', 'Liga no controle'], ['Fone Bluetooth', 'Não serve']],
    groups: [
      { id: 'bateria', icon: 'pad', title: 'Chega de pilha', text: 'Com a base, você troca as pilhas AA por baterias que carregam enquanto você não joga.',
        tip: 'O controle do <strong>Xbox One</strong> e o do <strong>Series</strong> têm tampas diferentes. O anúncio precisa citar o seu.',
        picks: [
          ['xbox-base-baterias', 'Uma bateria no controle e outra carregando. As marcas não são da Microsoft.'],
          ['cabo-usb-c-controle', 'Para jogar ligado na tomada. Com cabo, o controle nem precisa de pilha.'],
          ['xbox-series-s-cooler', 'Apoio com ventoinha e lugar para carregar os controles. Só para o Series S.'],
        ] },
      { id: 'espaco', icon: 'copy', title: 'Mais espaço para jogos', text: 'O HD externo roda os jogos de Xbox One, 360 e do primeiro Xbox. Os de Series só ficam guardados nele.',
        tip: 'Para <strong>rodar</strong> jogos de Series fora do espaço interno, só o cartão de expansão da Seagate ou da WD. Hoje não achamos nenhum em loja de confiança na Shopee.',
        picks: [
          ['hd-toshiba-2tb', 'Costuma ser o de 2 TB mais barato.'],
          ['hd-seagate-2tb', 'Pequeno, liga só com o cabo USB.'],
          ['hd-wd-2tb', 'O Elements da WD, simples e sem luzes.'],
        ] },
      { id: 'headsets', icon: 'sound', title: 'Headsets', text: 'Os com cabo P2 ligam direto no controle. Para usar sem fio, a caixa precisa dizer “Xbox”.',
        picks: [
          ['headset-cloudx-stinger-2-core', 'Feito para o Xbox, com licença oficial.'],
          ['headset-havit-h2002d', 'Um dos mais vendidos na Shopee.'],
          ['headset-jbl-quantum-100', 'Leve e simples. Serve em todos os consoles.'],
          ['headset-logitech-g335', 'Bem leve, com faixa que se ajusta à cabeça.'],
        ] },
      { id: 'volantes', icon: 'star', title: 'Volantes', text: 'Para o Forza Horizon e outros jogos de corrida. O volante precisa ser da versão Xbox.',
        picks: [
          ['volante-hori-dlx-xbox', 'Tamanho grande, três pedais e força no volante.'],
          [['volante-logitech-g923-xbox', 'volante-logitech-g920'], 'O mais conhecido, com três pedais. Também serve no PC.'],
        ] },
    ],
    works: [['Fone com plugue P2', 'Liga no controle que tem essa entrada.'], ['HD externo USB 3.0', 'Com 128 GB ou mais, para jogos até o Xbox One.'], ['Cartão de expansão', 'O único que roda jogos de Series fora do interno.'], ['Acessório “Designed for Xbox”', 'É a licença oficial, escrita na caixa.']],
    fails: [['Fone Bluetooth', 'O Xbox não tem Bluetooth.'], ['SSD M.2 dentro do console', 'Não existe entrada para ele.'], ['Volante de PlayStation', 'O G29 e o Hori Apex não funcionam.'], ['Headset sem fio de PlayStation', 'O adaptador não é reconhecido.']],
    care: [
      ['Controle antigo sem entrada P2', 'Os primeiros controles de Xbox One não têm o buraco do fone. Neles, é preciso um adaptador vendido à parte.'],
      ['O G923 tem duas versões', 'Uma é de Xbox e a outra é de PlayStation, com o mesmo nome. Leia “Xbox” no anúncio antes de pagar.'],
      ['Cabo de Series é USB-C', 'O controle do Xbox Series usa USB-C. O do Xbox One usa o Micro USB, mais antigo.'],
    ],
    questions: [
      ['HD externo roda jogo de Xbox Series?', 'Não. Ele guarda, e você copia para o console na hora de jogar. Já os de Xbox One, 360 e do primeiro Xbox rodam direto do HD.'],
      ['Vale a pena o cartão de expansão?', 'Ele é prático, porque roda tudo, mas custa caro e é difícil de achar no Brasil. Para a maioria, um HD externo e um pouco de arrumação resolvem.'],
      ['Posso usar pilha recarregável comum?', 'Pode. O controle aceita qualquer pilha AA. A base com bateria só é mais prática.'],
      ['Fone Bluetooth funciona no Xbox?', 'Não. Use um com cabo P2 no controle ou um sem fio que diga “Xbox” na caixa.'],
      ['O volante G29 funciona no Xbox?', 'Não. O G29 é de PlayStation. No Xbox, procure o G923 versão Xbox ou o G920.'],
      ['Acessório de Xbox One serve no Series?', 'Quase tudo: controles, fones com cabo, HDs e volantes. O que muda é a bateria do controle, porque a tampa é outra.'],
    ],
    links: [['Controles para Xbox', '/controles/xbox/'], ['Vale a pena comprar o Series S?', '/consoles/xbox-series-s/'], ['Gift card Xbox', '/gift-cards/xbox/']],
    sources: [sources.xboxStorage, sources.xboxHeadset, ['Xbox: cartão de expansão', 'https://news.xbox.com/en-us/2020/09/24/xbox-series-x-and-xbox-series-s-custom-storage-solution-primer/'], ['Xbox: volantes licenciados', 'https://news.xbox.com/en-us/2023/10/11/designed-for-xbox-racing-wheels/'], ['Seagate: HD externo no Xbox Series', 'https://www.seagate.com/support/kb/using-an-external-usb-drive-with-an-xbox-series-x-or-s/']],
  },
  {
    slug: 'switch-2', name: 'Nintendo Switch 2', short: 'Switch 2', on: 'no Switch 2', summary: 'Cartão Express, película, estojo e câmera.', heading: ['Acessórios para', 'Switch 2'],
    seo: {
      title: 'Acessórios para Switch 2: cartão e película | Zexy Games',
      description: 'O Switch 2 só roda jogo em cartão microSD Express. Veja qual comprar, qual película e estojo servem, a câmera do GameChat e o preço de hoje.',
    },
    answer: 'Compre primeiro a película e o estojo. O cartão vem depois, e precisa ser microSD Express: o comum não roda jogo.',
    facts: [['Cartão', 'microSD Express'], ['Cartão comum', 'Não roda jogo'], ['Tela', '7,9 polegadas'], ['Base do Switch 1', 'Não serve'], ['Carregador', '60 W na TV']],
    groups: [
      { id: 'cartao', icon: 'copy', title: 'Cartão de memória', text: 'O console tem 256 GB. Se você compra jogo digital, o cartão faz falta logo. Procure a palavra Express.',
        tip: 'O jogo salvo fica <strong>sempre no console</strong>. O cartão guarda só os jogos.',
        picks: [
          ['microsd-express-samsung-256', 'Feito com a Nintendo para o Switch 2. Dobra o espaço do console.'],
          ['microsd-express-sandisk-256', 'Faz a mesma coisa. Compare o preço com o da Samsung.'],
          ['microsd-express-512', 'Para deixar muito mais jogos instalados. Custa bem mais.'],
        ] },
      { id: 'proteger', icon: 'bag', title: 'Para levar e proteger', text: 'O Switch 2 é maior que o primeiro. Película e estojo do Switch antigo não encaixam.',
        tip: 'A tela vem com um filme de fábrica. <strong>Não tire</strong>: a película vai por cima dele.',
        picks: [
          ['switch-2-pelicula', 'O primeiro acessório a comprar. Alguns anúncios vêm com duas.'],
          ['switch-2-estojo', 'Protege a tela na mochila e tem lugar para os cartuchos.'],
          ['switch-2-joy-con-carregador', 'Carrega os Joy-Con fora do console. É de outra marca, e não da Nintendo.'],
        ] },
      { id: 'corrida', icon: 'star', title: 'Para jogar Mario Kart', text: 'O volante de plástico veste o Joy-Con e custa pouco. O da Hori vai preso na mesa, com pedais.',
        picks: [
          ['switch-2-joy-con-volante', 'Bom para criança e para jogar em dupla.'],
          ['volante-hori-mario-kart-mini', 'Volante menor, com pedais e licença da Nintendo.'],
          ['volante-hori-racing-pro-switch', 'Do tamanho de um volante de verdade, com pedais.'],
        ] },
      { id: 'camera', icon: 'tv', title: 'Câmera', text: 'Serve para aparecer no GameChat, a conversa por vídeo do Switch 2, e em alguns jogos. Não é obrigatória.',
        picks: [
          ['camera-hori-piranha', 'Costuma ser mais barata que a da Nintendo.'],
          ['camera-nintendo-switch-2', 'A oficial, com imagem mais aberta, boa para a sala.'],
        ] },
    ],
    works: [['microSD Express', 'De 128 GB a 2 TB. O nome Express precisa estar no cartão.'], ['Fone com plugue P2', 'Liga no console ou no controle Pro novo.'], ['Fone Bluetooth', 'Serve para ouvir. O microfone dele não funciona.'], ['Joy-Con e Pro do Switch 1', 'Funcionam sem fio, mas não encaixam nem carregam.']],
    fails: [['microSD comum', 'Só copia fotos e vídeos do Switch antigo.'], ['Base do primeiro Switch', 'O console não encaixa e não vai para a TV.'], ['Película do Switch OLED', 'A tela do Switch 2 é maior.'], ['Volante do Joy-Con antigo', 'O Joy-Con 2 é mais comprido.']],
    care: [
      ['Base de outra marca pode parar', 'Uma atualização do console, em 2025, fez várias bases de outras marcas pararem de funcionar na TV. Prefira a original.'],
      ['Carregador fraco não liga na TV', 'O carregador do primeiro Switch até carrega o Switch 2 na mão, mas não serve na base. O do Switch 2 funciona nos dois.'],
      ['Cartão “para Switch 2” pode ser comum', 'Muitos anúncios usam o nome do console num cartão comum. Se não está escrito Express, não compre.'],
    ],
    questions: [
      ['O cartão do meu Switch serve no Switch 2?', 'Não para jogos. O microSD comum só serve para copiar as fotos e os vídeos do console antigo. Os jogos digitais você baixa de novo, de graça.'],
      ['Qual o tamanho ideal de cartão?', 'O de 256 GB dobra o espaço e resolve para a maioria. Os maiores ainda são caros no Brasil.'],
      ['Preciso de cartão se compro jogo em cartucho?', 'Menos. Só que alguns cartuchos do Switch 2 trazem apenas a chave, e o jogo inteiro é baixado. A caixa avisa.'],
      ['Posso usar webcam de computador?', 'Muitas câmeras USB funcionam no Switch 2, mas a Nintendo não promete todas. A da Nintendo e a da Hori são garantidas.'],
      ['Fone Bluetooth funciona no Switch 2?', 'Para ouvir, sim. Para falar, use o microfone do próprio console ou um headset com cabo.'],
      ['O estojo do Switch OLED serve?', 'Não. O Switch 2 é mais comprido. Procure um estojo que diga Switch 2.'],
    ],
    links: [['Vale a pena comprar o Switch 2?', '/consoles/switch-2/'], ['Controles para Switch 2', '/controles/switch/'], ['Promoções de Switch 2', '/promocoes/switch-2/']],
    sources: [['Nintendo: microSD Express', `${nintendo}68218`], ['Nintendo: cartões no Switch 1 e no 2', `${nintendo}68425`], ['Nintendo: acessórios antigos no Switch 2', `${nintendo}68426`], ['Nintendo: carregadores', `${nintendo}68464`], ['Nintendo: câmeras no Switch 2', `${nintendo}68390`], ['Nintendo: fone Bluetooth', `${nintendo}68350`]],
  },
  {
    slug: 'switch', name: 'Nintendo Switch', short: 'Switch', on: 'no Switch', summary: 'Cartão, película, estojo e volante.', heading: ['Acessórios para', 'Switch'],
    seo: {
      title: 'Acessórios para Nintendo Switch e OLED | Zexy Games',
      description: 'Cartão de memória, película, estojo e volante para Mario Kart: veja o que serve no Switch comum, no Lite e no OLED e o preço de hoje na Shopee.',
    },
    answer: 'Película, estojo e cartão de memória, nessa ordem. Veja antes se o seu é o comum, o Lite ou o OLED: as telas são diferentes.',
    facts: [['Cartão', 'microSD comum'], ['Tamanho', 'Até 2 TB'], ['Tela comum', '6,2 polegadas'], ['Tela do OLED', '7 polegadas'], ['Tela do Lite', '5,5 polegadas']],
    groups: [
      { id: 'proteger', icon: 'bag', title: 'Para levar e proteger', text: 'São baratos e evitam o conserto mais caro, que é o da tela.',
        tip: 'O OLED vem com um filme de fábrica na tela. <strong>Não tire</strong>: a película vai por cima dele.',
        picks: [
          ['switch-pelicula', 'Escolha no anúncio o seu modelo. Cada tela tem um tamanho.'],
          ['switch-estojo', 'Leva o console, os Joy-Con e alguns cartuchos.'],
          ['joy-con-carregador', 'Carrega os Joy-Con fora do console. É de outra marca, e não da Nintendo.'],
        ] },
      { id: 'cartao', icon: 'copy', title: 'Cartão de memória', text: 'O Switch comum tem 32 GB, e o OLED, 64 GB. Um cartão é quase obrigatório para quem compra jogo digital.', byPrice: true,
        tip: 'Vai trocar pelo Switch 2? O <strong>microSD Express</strong> serve nos dois. O comum não roda jogo no console novo.',
        picks: [
          ['microsd-128', 'O tamanho para começar: cabem vários jogos.'],
          ['microsd-256', 'O tipo que o Switch usa. Só vale a pena se custar menos que o Express.'],
          ['microsd-express-samsung-256', 'No primeiro Switch, funciona como um cartão comum. No Switch 2, também roda jogos.'],
        ] },
      { id: 'corrida', icon: 'star', title: 'Para jogar Mario Kart', text: 'O volante de plástico veste o Joy-Con e custa pouco. O da Hori vai preso na mesa, com pedais.',
        picks: [
          ['joy-con-volante', 'Bom para criança e para jogar em dupla.'],
          ['volante-hori-mario-kart-mini', 'Volante menor, com pedais e licença da Nintendo.'],
          ['volante-hori-racing-pro-switch', 'Do tamanho de um volante de verdade, com pedais.'],
        ] },
    ],
    works: [['microSD comum', 'Qualquer um de marca conhecida, até 2 TB.'], ['microSD Express', 'Funciona, na velocidade do comum.'], ['Fone com plugue P2', 'Liga direto no console.'], ['Carregador do Switch 2', 'Serve no primeiro Switch também.']],
    fails: [['Joy-Con 2', 'É só do Switch 2.'], ['Base do Switch 2', 'O primeiro Switch não vai para a TV nela.'], ['Película trocada', 'A do comum não cobre o OLED, e a do OLED não cabe no comum.'], ['Base no Switch Lite', 'O Lite não liga na TV, com nenhuma base.']],
    care: [
      ['Cartão falso é comum', 'Cartão de 1 TB por R$ 50 mostra um tamanho que não tem e apaga os jogos. Só entra aqui cartão de loja de confiança.'],
      ['Base de outra marca', 'A Nintendo não garante base e carregador de outras marcas. Para ligar na TV, a original é a mais segura.'],
      ['O jogo salvo fica no console', 'O cartão guarda só os jogos. Os saves ficam no Switch ou na nuvem, com o Nintendo Switch Online.'],
    ],
    questions: [
      ['Qual cartão de memória comprar para o Switch?', 'Um microSD de marca conhecida, como SanDisk ou Samsung, com 128 GB ou mais. A velocidade UHS-I já é o máximo que o console usa.'],
      ['A película do Switch serve no OLED?', 'Não. A tela do OLED tem 7 polegadas, e a do comum, 6,2. A do Lite tem 5,5.'],
      ['Posso trocar o cartão sem perder os jogos?', 'Pode. Copie o conteúdo para o computador e depois para o cartão novo, ou baixe tudo de novo na eShop, sem pagar.'],
      ['Volante de Joy-Con serve no Mario Kart 8?', 'Sim. O jogo lê o movimento do Joy-Con. O volante só deixa mais fácil de segurar.'],
      ['Preciso de carregador original?', 'É o mais seguro. Para carregar na base e jogar na TV, o Switch precisa de um carregador de 39 W, e nem todo carregador de celular chega lá.'],
      ['Fone Bluetooth funciona no Switch?', 'Para ouvir, sim, desde uma atualização de 2021. O microfone do fone não funciona.'],
    ],
    links: [['Vale a pena comprar o Switch?', '/consoles/switch/'], ['Acessórios para Switch 2', '/acessorios/switch-2/'], ['Promoções de Switch', '/promocoes/switch/']],
    sources: [['Nintendo: microSD no Switch', `${nintendo}22481`], ['Nintendo: cartões no Switch 1 e no 2', `${nintendo}68425`], ['Nintendo: modelo OLED', `${nintendo}55834`], ['Nintendo: carregadores', `${nintendo}68464`]],
  },
];

export const gearPages = glue(pages) as GearPage[];
