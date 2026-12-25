import offerData from '../../data/acessorios.json';
import { cheapestFirst, gearOffer, type ShopOffer } from '../controle.js';
import { products } from './produtos.ts';
import type { GearPage, Group, Product } from './tipos';

export interface Shown { key: string; product: Product; offer: ShopOffer | null; text: string }
const keysOf = (key: string | string[]) => Array.isArray(key) ? key : [key];

/** Os produtos de um grupo com a oferta de agora. O que está sem oferta só entra se, sem ele, sobrar menos de dois. */
export function shownIn(group: Group, now: number): Shown[] {
  const all = group.picks.map(([keys, text]) => {
    const offers = keysOf(keys).map(key => ({ key, offer: gearOffer(offerData, key, now) }));
    const best = offers.filter(({ offer }) => offer).sort((a, b) => a.offer!.price - b.offer!.price)[0] ?? offers[0];
    return { ...best, product: products[best.key], text };
  });
  const open = all.filter(({ offer }) => offer);
  const shown = open.length >= 2 ? open : all;
  return group.byPrice ? cheapestFirst(shown) : shown;
}

/** Os menores preços de uma página e de quem são, para o cartão dela. No do SSD só conta SSD: o dissipador custa muito menos e enganaria. */
export const cheapestOf = (page: GearPage, now: number) => page.groups
  .flatMap(({ picks }) => picks.flatMap(([keys]) => keysOf(keys)))
  .filter(key => page.slug !== 'ssd-ps5' || key.startsWith('ssd-'))
  .flatMap(key => { const offer = gearOffer(offerData, key, now); return offer ? [{ ...offer, name: products[key].name }] : []; })
  .filter(({ abroad }) => !abroad)
  .sort((a, b) => a.price - b.price);
