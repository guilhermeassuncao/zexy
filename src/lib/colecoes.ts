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

export interface StoreOffer { id: string; slug: string; price: number; regularPrice: number; startsAt: string; endsAt: string }
export interface StoreSheet { id: string; cover: string | null; screenshots: string[] }
interface Collection { updatedAt: string; checkedAt: number; games: StoreOffer[]; history: Record<string, Edition>;
  sheets: Record<string, StoreSheet>; url: (id: string) => string }

/** Os dados das lojas que seguem o mesmo formato. A Nintendo tem os próprios arquivos. */
export const collections: Record<Exclude<StoreKey, 'nintendo'>, Collection> = {
  xbox: { ...xbox, history: xboxHistory as Record<string, Edition>, sheets: xboxSheets as Record<string, StoreSheet>, url: xboxUrl },
  steam: { ...steam, history: steamHistory as Record<string, Edition>, sheets: steamSheets as Record<string, StoreSheet>, url: steamUrl },
};
