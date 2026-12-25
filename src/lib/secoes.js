import { pageLink } from './enderecos.js';

// As partes do site. Os cards da página inicial (components/Secoes.astro) e o menu das outras páginas (components/Menu.astro) saem daqui.
export const sections = [
  { key: 'jogos', label: 'Jogos', path: '', text: 'Switch, Xbox e Steam' },
  { key: 'consoles', label: 'Consoles', path: 'consoles/', text: 'Qual comprar' },
  { key: 'controles', label: 'Controles', path: 'controles/', text: 'Originais e mais baratos' },
  { key: 'gift-cards', label: 'Gift cards', path: 'gift-cards/', text: 'Todos os valores' },
  { key: 'acessorios', label: 'Acessórios', path: 'acessorios/', text: 'SSD, headset e base' },
  { key: 'assinaturas', label: 'Assinaturas', path: 'assinaturas/', text: 'Game Pass e PS Plus' },
];

/** Os jogos ficam na página inicial, na lista de ofertas. @param {string} base @param {string} path */
export const sectionLink = (base, path) => path ? pageLink(base, path) : base === './' ? '#ofertas' : `${pageLink(base)}#ofertas`;
