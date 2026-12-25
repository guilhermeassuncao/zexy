import type { Product } from './tipos';

// O que cada acessório é e onde ele serve. Conferido na fabricante, na loja dela ou no suporte do console em 25/12/2026.
const ps = 'https://www.playstation.com/pt-br/support/hardware/';
const nintendo = 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/';
const install: [string, string] = ['PlayStation: SSD que serve no PS5', `${ps}ps5-install-m2-ssd/`];

const ssd = (name: string, tb: number, read: string, extra: string): Product => ({ name, art: 'ssd', tb, facts: [['Leitura', read], ['Dissipador', extra]], source: install });
const drive = (name: string, tb: number): Product => ({ name, art: 'hd-externo', tb, facts: [['Liga por', 'USB 3.0, sem tomada'], ['No PS5', 'Roda só jogo de PS4'], ['No Xbox', 'Não roda jogo de Series']] });
const plug = (name: string, serves: string, facts: [string, string][] = [], source?: [string, string]): Product => ({ name, art: 'headset', facts: [['Liga por', 'Cabo P2, no controle'], ['Serve em', serves], ...facts], source });

export const products: Record<string, Product> = {
  'ssd-kingston-nv3-1tb': ssd('Kingston NV3, 1 TB', 1, '6.000 MB/s', 'Compre à parte'),
  'ssd-adata-legend-860-1tb': ssd('Adata Legend 860, 1 TB', 1, '6.000 MB/s', 'Compre à parte'),
  'ssd-lexar-nm790-512': ssd('Lexar NM790, 512 GB', .512, '7.200 MB/s', 'Compre à parte'),
  'ssd-lexar-nm790-1tb': ssd('Lexar NM790, 1 TB', 1, '7.400 MB/s', 'Compre à parte'),
  'ssd-xpg-s70-512': ssd('XPG S70 Blade, 512 GB', .512, '7.200 MB/s', 'Vem um fino na caixa'),
  'ssd-xpg-s70-1tb': ssd('XPG S70 Blade, 1 TB', 1, '7.400 MB/s', 'Vem um fino na caixa'),
  'ssd-xpg-s70-2tb': ssd('XPG S70 Blade, 2 TB', 2, '7.400 MB/s', 'Vem um fino na caixa'),
  'ssd-kingston-kc3000-1tb': ssd('Kingston KC3000, 1 TB', 1, '7.000 MB/s', 'Compre à parte'),
  'ssd-kingston-kc3000-2tb': ssd('Kingston KC3000, 2 TB', 2, '7.000 MB/s', 'Compre à parte'),
  'ssd-sn850x-1tb': ssd('SN850X, 1 TB', 1, '7.300 MB/s', 'Confira no anúncio'),
  'ssd-sn850x-2tb': ssd('SN850X, 2 TB', 2, '7.300 MB/s', 'Confira no anúncio'),
  'ssd-samsung-990-pro-1tb': ssd('Samsung 990 Pro, 1 TB', 1, '7.450 MB/s', 'Confira no anúncio'),
  'ssd-samsung-990-pro-2tb': ssd('Samsung 990 Pro, 2 TB', 2, '7.450 MB/s', 'Confira no anúncio'),
  'dissipador-ssd': { name: 'Dissipador para SSD', art: 'ssd', facts: [['Tamanho', '2280'], ['Altura máxima', '11,25 mm, já com o SSD']], source: install },

  'sata-kingston-a400-480': { name: 'SSD Kingston A400, 480 GB', art: 'ssd', tb: .48, facts: [['Tipo', 'SATA de 2,5 polegadas'], ['Vai', 'No lugar do HD do PS4']], source: ['PlayStation: trocar o HD do PS4', `${ps}ps4-upgrade-hdd/`] },
  'sata-kingston-a400-960': { name: 'SSD Kingston A400, 960 GB', art: 'ssd', tb: .96, facts: [['Tipo', 'SATA de 2,5 polegadas'], ['Vai', 'No lugar do HD do PS4']], source: ['PlayStation: trocar o HD do PS4', `${ps}ps4-upgrade-hdd/`] },
  'sata-lexar-ns100-1tb': { name: 'SSD Lexar NS100, 1 TB', art: 'ssd', tb: 1, facts: [['Tipo', 'SATA de 2,5 polegadas'], ['Vai', 'No lugar do HD do PS4']], source: ['PlayStation: trocar o HD do PS4', `${ps}ps4-upgrade-hdd/`] },

  'hd-seagate-1tb': drive('HD externo Seagate, 1 TB', 1), 'hd-seagate-2tb': drive('HD externo Seagate, 2 TB', 2),
  'hd-wd-1tb': drive('HD externo WD, 1 TB', 1), 'hd-wd-2tb': drive('HD externo WD, 2 TB', 2),
  'hd-toshiba-1tb': drive('HD externo Toshiba, 1 TB', 1), 'hd-toshiba-2tb': drive('HD externo Toshiba, 2 TB', 2),

  'headset-pulse-elite': { name: 'Pulse Elite, da Sony', art: 'headset', facts: [['Liga por', 'Adaptador USB, sem fio'], ['Serve em', 'PS5, Portal, PC e celular'], ['Microfone', 'Embutido, de puxar']], source: ['PlayStation: Pulse Elite', 'https://www.playstation.com/pt-br/accessories/pulse-elite-wireless-headset/'] },
  'headset-pulse-explore': { name: 'Pulse Explore, da Sony', art: 'headset', facts: [['Liga por', 'Adaptador USB, sem fio'], ['Serve em', 'PS5, Portal, PC e celular'], ['Tipo', 'Fone de encaixar no ouvido']], source: ['PlayStation: Pulse Explore', 'https://www.playstation.com/pt-br/accessories/pulse-explore-wireless-earbuds/'] },
  'headset-havit-h2002d': plug('Havit H2002d', 'Quem tem entrada P2', [['Microfone', 'Sai do fone']], ['Havit Smart: Havit H2002d', 'https://havitsmart.com/products/h2002d-3-5mm-gaming-headphone']),
  'headset-redragon-zeus-lite': plug('Redragon Zeus Lite', 'Quem tem entrada P2', [['Microfone', 'Sai do fone']], ['Redragon Store: Zeus Lite', 'https://www.redragon.store/headset-redragon-zeus-lite-h510-lt-estereo-53mm-microfone-removivel-tecido-confortavel-p3-35mm']),
  'headset-jbl-quantum-100': plug('JBL Quantum 100 M2', 'Todos os consoles', [['Microfone', 'Sai do fone']], ['JBL: Quantum 100 M2', 'https://ca.jbl.com/en_CA/QUANTUM100M2.html']),
  'headset-logitech-g335': plug('Logitech G335', 'Todos os consoles', [['Microfone', 'Levanta para calar']], ['Logitech: G335', 'https://www.logitechg.com/en-us/shop/p/g335-gaming-headset']),
  'headset-logitech-g435': { name: 'Logitech G435', art: 'headset', facts: [['Liga por', 'Adaptador USB, sem fio'], ['Serve em', 'PS5, PS4 e PC']] },
  'headset-cloudx-stinger-2-core': plug('HyperX CloudX Stinger 2 Core', 'Xbox One e Series', [['Licença', 'Oficial do Xbox']], ['HyperX: CloudX Stinger 2 Core', 'https://hyperx.com/products/hyperx-cloudx-stinger-2-core-wired-gaming-headset-xbox']),

  'volante-logitech-g29': { name: 'Logitech G29', art: 'volante', facts: [['Serve em', 'PS5, PS4 e PC'], ['Força no volante', 'Sim'], ['Pedais', 'Três']], source: ['Logitech: G29 e G920', 'https://www.logitechg.com/pt-br/products/driving/driving-force-racing-wheel.html'] },
  'volante-logitech-g920': { name: 'Logitech G920', art: 'volante', facts: [['Serve em', 'Xbox One, Series e PC'], ['Força no volante', 'Sim'], ['Pedais', 'Três']], source: ['Logitech: G29 e G920', 'https://www.logitechg.com/pt-br/products/driving/driving-force-racing-wheel.html'] },
  'volante-logitech-g923-xbox': { name: 'Logitech G923, versão Xbox', art: 'volante', facts: [['Serve em', 'Xbox One, Series e PC'], ['Força no volante', 'Sim'], ['Pedais', 'Três']], source: ['Xbox: volantes licenciados', 'https://news.xbox.com/en-us/2023/10/11/designed-for-xbox-racing-wheels/'] },
  'volante-logitech-g923-ps': { name: 'Logitech G923, versão PlayStation', art: 'volante', facts: [['Serve em', 'PS5, PS4 e PC'], ['Força no volante', 'Sim'], ['Pedais', 'Três']], source: ['Logitech: G923', 'https://www.logitechg.com/pt-br/products/driving/driving-force-racing-wheel.html'] },
  'volante-hori-apex-ps': { name: 'Hori Apex', art: 'volante', facts: [['Serve em', 'PS5, PS4 e PC'], ['Força no volante', 'Não, só vibra'], ['Pedais', 'Dois']], source: ['TechRadar: teste do Hori Apex', 'https://www.techradar.com/gaming/gaming-accessories/hori-racing-wheel-apex-for-playstation-review'] },
  'volante-hori-dlx-xbox': { name: 'Hori Force Feedback DLX', art: 'volante', facts: [['Serve em', 'Xbox One e Series'], ['Força no volante', 'Sim'], ['Pedais', 'Três']], source: ['Best Buy: Hori DLX para Xbox', 'https://www.bestbuy.com/product/hori-force-feedback-racing-wheel-dlx-designed-for-xbox-series-xs-black/J3GTV3L83G'] },
  'volante-hori-mario-kart-mini': { name: 'Hori Mario Kart Pro Mini', art: 'volante', facts: [['Serve em', 'Switch 1, 2 e OLED'], ['Força no volante', 'Não'], ['Pedais', 'Dois']], source: ['HotHardware: volantes da Hori para o Switch 2', 'https://hothardware.com/news/mario-kart-world-gets-official-deluxe-and-mini-racing-wheels-for-switch-2'] },
  'volante-hori-racing-pro-switch': { name: 'Hori Racing Pro Deluxe', art: 'volante', facts: [['Serve em', 'Switch 1, 2 e OLED'], ['Força no volante', 'Não'], ['Pedais', 'Dois']], source: ['Nintendo Life: volantes da Hori para o Switch 2', 'https://nintendolife.com/news/2026/03/mario-kart-world-hori-racing-wheels-releasing-for-switch-2-this-month'] },

  'ps5-base-original': { name: 'Base de carregamento, da Sony', art: 'base', facts: [['Carrega', 'Dois DualSense'], ['Controle de PS4', 'Não serve']], source: ['PlayStation: base de carregamento', 'https://www.playstation.com/pt-pt/accessories/dualsense-charging-station/'] },
  'ps5-base-controles': { name: 'Base para dois controles', art: 'base', facts: [['Carrega', 'Dois DualSense'], ['Marca', 'Varia conforme a loja']] },
  'ps5-base-cooler': { name: 'Base com cooler e carregador', art: 'base', facts: [['Tem', 'Ventoinha e carregador'], ['Confira', 'Se serve no seu PS5']] },
  'ps5-suporte-vertical': { name: 'Suporte para deixar o PS5 em pé', art: 'base', facts: [['Tem', 'Só o apoio, sem cooler'], ['Confira', 'Se serve no seu PS5']], source: ['PlayStation: base vertical', 'https://www.playstation.com/pt-pt/accessories/vertical-stand-for-ps5/'] },
  'playstation-portal': { name: 'PlayStation Portal', art: 'estojo', facts: [['Precisa de', 'Um PS5 ligado e Wi-Fi'], ['Internet', '15 Mbps é o ideal'], ['PS Plus', 'Não precisa']], source: ['PlayStation: Portal', 'https://www.playstation.com/pt-br/accessories/playstation-portal-remote-player/'] },
  'portal-estojo': { name: 'Estojo para o Portal', art: 'estojo', facts: [['Serve em', 'PlayStation Portal'], ['Marca', 'Varia conforme a loja']] },
  'ps4-base-controles': { name: 'Base para dois controles', art: 'base', facts: [['Carrega', 'Dois DualShock 4'], ['Controle de PS5', 'Não serve']] },
  'ps4-base-cooler': { name: 'Base com cooler e carregador', art: 'base', facts: [['Tem', 'Ventoinha e carregador'], ['Confira', 'Fat, Slim ou Pro']] },
  'xbox-base-baterias': { name: 'Base com duas baterias', art: 'base', facts: [['Troca', 'As pilhas AA do controle'], ['Confira', 'One ou Series']], source: ['Xbox: pilhas e baterias do controle', 'https://support.xbox.com/en-AU/help/hardware-network/controller/using-batteries-in-xbox-wireless-controller'] },
  'xbox-series-s-cooler': { name: 'Suporte com cooler para o Series S', art: 'base', facts: [['Tem', 'Ventoinha e carregador'], ['Serve em', 'Só no Series S']] },
  'cabo-usb-c-controle': { name: 'Cabo USB-C comprido', art: 'base', facts: [['Serve em', 'Controle de Series e de PS5'], ['Controle de One', 'Não, é outro cabo']] },

  'microsd-express-samsung-256': { name: 'microSD Express Samsung, 256 GB', art: 'memoria', tb: .256, facts: [['No Switch 2', 'Guarda e roda jogos'], ['No Switch 1', 'Serve, na velocidade comum']], source: ['Nintendo: microSD Express', `${nintendo}68218`] },
  'microsd-express-sandisk-256': { name: 'microSD Express SanDisk, 256 GB', art: 'memoria', tb: .256, facts: [['No Switch 2', 'Guarda e roda jogos'], ['No Switch 1', 'Serve, na velocidade comum']], source: ['Nintendo: microSD Express', `${nintendo}68218`] },
  'microsd-express-512': { name: 'microSD Express, 512 GB', art: 'memoria', tb: .512, facts: [['No Switch 2', 'Guarda e roda jogos'], ['No Switch 1', 'Serve, na velocidade comum']], source: ['Nintendo: microSD Express', `${nintendo}68218`] },
  'microsd-128': { name: 'microSD comum, 128 GB', art: 'memoria', tb: .128, facts: [['No Switch 1', 'Guarda e roda jogos'], ['No Switch 2', 'Não roda jogo']], source: ['Nintendo: microSD no Switch', `${nintendo}22481`] },
  'microsd-256': { name: 'microSD comum, 256 GB', art: 'memoria', tb: .256, facts: [['No Switch 1', 'Guarda e roda jogos'], ['No Switch 2', 'Não roda jogo']], source: ['Nintendo: microSD no Switch', `${nintendo}22481`] },
  'switch-2-pelicula': { name: 'Película de vidro', art: 'estojo', facts: [['Serve em', 'Switch 2, tela de 7,9"'], ['Filme de fábrica', 'Não tire']] },
  'switch-2-estojo': { name: 'Estojo de viagem', art: 'estojo', facts: [['Serve em', 'Switch 2'], ['Marca', 'Varia conforme a loja']] },
  'switch-2-joy-con-carregador': { name: 'Carregador de Joy-Con 2', art: 'base', facts: [['Serve em', 'Joy-Con 2'], ['Joy-Con antigo', 'Veja no anúncio']] },
  'switch-2-joy-con-volante': { name: 'Par de volantes para o Joy-Con 2', art: 'volante', facts: [['Serve em', 'Joy-Con 2'], ['Joy-Con antigo', 'Não, o tamanho é outro']] },
  'camera-nintendo-switch-2': { name: 'Câmera da Nintendo', art: 'headset', facts: [['Liga por', 'USB-C'], ['Serve para', 'GameChat e alguns jogos']], source: ['Nintendo: câmeras no Switch 2', `${nintendo}68390`] },
  'camera-hori-piranha': { name: 'Câmera Hori', art: 'headset', facts: [['Liga por', 'USB-C'], ['Serve para', 'GameChat e alguns jogos']], source: ['Nintendo: câmeras no Switch 2', `${nintendo}68390`] },
  'switch-pelicula': { name: 'Película de vidro', art: 'estojo', facts: [['Escolha', 'Switch, Lite ou OLED'], ['Filme do OLED', 'Não tire o de fábrica']] },
  'switch-estojo': { name: 'Estojo de viagem', art: 'estojo', facts: [['Confira', 'Se cabe o seu modelo'], ['Marca', 'Varia conforme a loja']] },
  'joy-con-carregador': { name: 'Carregador de Joy-Con', art: 'base', facts: [['Serve em', 'Joy-Con do primeiro Switch'], ['Joy-Con 2', 'Veja no anúncio']] },
  'joy-con-volante': { name: 'Par de volantes para o Joy-Con', art: 'volante', facts: [['Serve em', 'Joy-Con do primeiro Switch'], ['Joy-Con 2', 'Não, o tamanho é outro']] },
};
