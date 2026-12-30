// As partes do site. Os cards da página inicial (components/Secoes.astro) e o menu das outras páginas (components/Menu.astro) saem daqui.
export const sections = [
  { key: 'jogos', label: 'Jogos', path: 'jogos/', text: 'Switch, Xbox e Steam' },
  { key: 'midia-fisica', label: 'Mídia física', path: 'midia-fisica/', text: 'Shopee e KaBuM!' },
  { key: 'consoles', label: 'Consoles', path: 'consoles/', text: 'Qual comprar' },
  { key: 'controles', label: 'Controles', path: 'controles/', text: 'Originais e mais baratos' },
  { key: 'gift-cards', label: 'Gift cards', path: 'gift-cards/', text: 'Todos os valores' },
  { key: 'acessorios', label: 'Acessórios', path: 'acessorios/', text: 'SSD, headset e base' },
  { key: 'assinaturas', label: 'Assinaturas', path: 'assinaturas/', text: 'Game Pass e PS Plus' },
];
