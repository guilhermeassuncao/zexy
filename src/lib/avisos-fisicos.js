import { boxAlert } from './historico-fisico.js';
import { platformOf } from './lojas.js';
import { boxFinder, boxKey } from './shopee.js';

/**
 * Os consoles que interessam a quem segue cada ficha. Quem joga no PlayStation só tem a ficha da Steam para seguir, porque a loja
 * da PlayStation não está no site.
 * @type {Record<string, string[]>}
 */
const wanted = { Switch: ['Switch'], 'Switch 2': ['Switch 2', 'Switch'], Xbox: ['Xbox'], Steam: ['PS5', 'PS4'] };

/**
 * As caixas que chegaram hoje ao menor preço, entre os jogos seguidos. As fichas do mesmo jogo saem com a mesma `key`, para a pessoa
 * que segue duas receber um aviso só.
 * @param {string[]} slugs
 * @param {{ found: any, guides: any, editions: Record<string, { title: string, category: string }>, history: import('./historico-fisico.js').BoxHistory, now: number }} data
 */
export function boxAlerts(slugs, { found, guides, editions, history, now }) {
  const boxes = boxFinder(found, guides, editions, now);
  return slugs.filter(slug => editions[slug]).flatMap(slug => {
    const key = boxKey(slug, editions[slug]);
    const own = boxes.ofPage(slug).filter(box => !box.common);
    return wanted[platformOf(slug)].flatMap(name => {
      // Num console, a mais barata vem na frente.
      const box = own.find(({ console: other }) => other === name);
      const record = box && boxAlert(history[key]?.[name], box.price, now);
      return record ? [{ slug, title: editions[slug].title, box, record, key: `caixa ${name}: ${key}` }] : [];
    });
  });
}
