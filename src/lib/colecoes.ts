import steamSheets from '../data/fichas-steam.json';
import xboxSheets from '../data/fichas-xbox.json';
import steamHistory from '../data/historico-steam.json';
import xboxHistory from '../data/historico-xbox.json';
import steam from '../data/steam.json';
import xbox from '../data/xbox.json';
import { productUrl as steamUrl } from '../../scripts/steam.mjs';
import { productUrl as xboxUrl } from '../../scripts/xbox.mjs';
import type { Edition } from './edicoes';
import type { StoreKey } from './lojas.js';
import { wasChosen } from './teto.js';

export interface StoreOffer { id: string; slug: string; price: number; regularPrice: number; startsAt: string; endsAt: string;
  /** Só no Xbox: as assinaturas que já incluem o jogo. */ plans?: string[] }
/** O que uma ou mais assinaturas pagam por um jogo. Sem `endsAt`, a loja não informa até quando vale. */
export interface MemberOffer { plans: string[]; price: number; endsAt?: string }
/** Um jogo mais barato para quem assina, com o preço para todos. */
export interface MemberDeal { id: string; slug: string; price: number; regularPrice: number; offers: MemberOffer[] }
export interface StoreSheet { id: string; cover: string | null; screenshots: string[] }
interface Collection { updatedAt: string; checkedAt: number; games: StoreOffer[]; members?: { checkedAt: number; games: MemberDeal[] };
  /** Só no Xbox: as assinaturas em que já vem cada jogo sem oferta. */ included?: Record<string, string[]>; history: Record<string, Edition>;
  sheets: Record<string, StoreSheet>; url: (id: string) => string }

/**
 * A hospedagem aceita 20 mil arquivos, e na Steam os jogos em promoção mudam o ano inteiro. Além das ofertas ativas,
 * ficam com página os incluídos à mão e os jogos que saíram de promoção por último. O histórico
 * guarda todos, e os avisos continuam.
 */
const mostPages = 4000;
function withPages(history: Record<string, Edition>, games: StoreOffer[]) {
  const changedAt = (slug: string) => history[slug].prices.at(-1)![0];
  const active = new Set(games.map(({ slug }) => slug));
  const chosen = (slug: string) => Number(wasChosen(history[slug]));
  const others = Object.keys(history).filter(slug => !active.has(slug)).sort((a, b) => chosen(b) - chosen(a) || changedAt(b) - changedAt(a));
  const kept = new Set([...active, ...others].slice(0, mostPages));
  return Object.fromEntries(Object.entries(history).filter(([slug]) => kept.has(slug)));
}

/** Os dados das lojas que seguem o mesmo formato. A Nintendo tem os próprios arquivos. */
export const collections: Record<Exclude<StoreKey, 'nintendo'>, Collection> = {
  xbox: { ...xbox, history: xboxHistory as Record<string, Edition>, sheets: xboxSheets as Record<string, StoreSheet>, url: xboxUrl },
  steam: { ...steam, history: withPages(steamHistory as Record<string, Edition>, steam.games), sheets: steamSheets as Record<string, StoreSheet>, url: steamUrl },
};
