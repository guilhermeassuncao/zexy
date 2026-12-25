import { setTimeout } from 'node:timers/promises';
import { gameKey } from '../src/lib/comparar.js';

// O que é igual em todas as lojas, menos a Nintendo: endereços, começo da promoção, travas e histórico.

export async function withRetry(operation, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === attempts) throw error;
      await setTimeout(attempt * 3000);
    }
  }
}

export async function requestJson(store, url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(30000), redirect: 'error' });
  if (!response.ok) throw new Error(`${store} respondeu HTTP ${response.status}.`);
  return response.json();
}

export const cents = value => Math.round(value * 100);
/** A descrição do jogo fala em mais gente. O campo de jogadores da loja às vezes esquece, e aí a ficha não diz que é para um só. */
export const groupPlay = /\bco-?op\b|modos? cooperativ|cooperative mode|multi-?jogador|multi-?player|dois jogadores|tela dividida|ecr[ãa] dividido|split.?screen|colaborativa on-?line|modo on-?line|jogo on-?line para|\b(?:[2-9]|\d{2,})-player\b|invite your friends|com um amigo\b/i;
export const cleanTitle = text => text.replace(/[™®©]/g, '').replace(/\s+/g, ' ').trim();

export function validPrice(price, regularPrice) {
  return Number.isFinite(price) && Number.isFinite(regularPrice) && price >= 0 && regularPrice > 0 && price <= regularPrice
    && Number.isSafeInteger(cents(regularPrice));
}

export function slugFor(title, id, suffix, taken) {
  const name = title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90).replace(/-$/, '');
  const slug = `${name || 'jogo'}-${suffix}`;
  return name && !taken.has(slug) ? slug : `${name ? `${name}-` : ''}${id.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${suffix}`;
}

/** Dá a cada jogo o endereço que ele já tinha. O nome na loja pode mudar, e o link do Zexy não. */
export function withSlugs(deals, history, suffix, nameOf = deal => deal.title) {
  const known = new Map(Object.entries(history).map(([slug, { id }]) => [id, slug]));
  const taken = new Set(known.values());
  return deals.map(deal => {
    const slug = known.get(deal.id) ?? slugFor(nameOf(deal), deal.id, suffix, taken);
    taken.add(slug);
    return { ...deal, slug };
  });
}

/** A lista não informa quando a promoção começou. Vale a primeira coleta em que o Zexy viu este preço. */
export function withStart(deals, previous, checkedAt) {
  const before = new Map(previous.map(deal => [deal.id, deal]));
  return deals.map(deal => {
    const last = before.get(deal.id);
    const same = last && last.price === deal.price && last.regularPrice === deal.regularPrice && Date.parse(last.endsAt) > checkedAt;
    return { ...deal, startsAt: same ? last.startsAt : new Date(checkedAt).toISOString() };
  });
}

/** O que muda na oferta. O nome, a capa e o resto ficam no histórico, pelo mesmo endereço. */
export const offerOf = ({ id, slug, price, regularPrice, startsAt, endsAt, plans }) =>
  ({ id, slug, price, regularPrice, startsAt, endsAt, ...(plans && { plans }) });

export const conditions = deals => Object.fromEntries(deals.map(({ id, price, regularPrice, endsAt, plans }) => [id, [price, regularPrice, endsAt, plans]]));

/**
 * Ofertas que a lista deixou de fora, mas que a página do jogo confirma. A Steam é lida só em parte, e a lista do Xbox
 * às vezes esconde jogos que continuam em promoção: em 23/12/2026, de 160 a 200 por leitura.
 */
export function stillOnSale(confirmed, known, previous) {
  const plansOf = new Map(previous.map(({ id, plans }) => [id, plans]));
  return [...confirmed].filter(([, { endsAt }]) => endsAt).map(([id, price]) => {
    const plans = plansOf.get(id);
    return { ...known.get(id), ...price, ...(plans && { plans }) };
  });
}

/** As imagens da ficha. Um jogo sem capa nenhuma na loja usa a primeira captura no lugar dela. */
export function sheetOf(id, { cover, screenshots, onlyExtras }, listedCover) {
  const mark = onlyExtras && { onlyExtras };
  if (cover || listedCover || !screenshots.length) return { id, cover, screenshots, ...mark };
  return { id, cover: screenshots[0], screenshots: screenshots.slice(1), ...mark };
}

/** A lista da loja não diz quando um pacote vem sem o jogo. Quem sabe é a ficha. */
export const withCategory = (deal, sheet) => sheet?.onlyExtras && deal.category !== 'upgrade' ? { ...deal, category: 'dlc' } : deal;

/** O desconto de assinante de cada jogo, com o preço para todos do lado. */
export const memberOf = ({ id, slug, price, regularPrice, offers }) => ({ id, slug, price, regularPrice, offers });

/**
 * Atualiza os descontos de assinante já conhecidos. O que a loja não respondeu fica como estava até o prazo dele, e o
 * jogo que não tem mais vantagem para o assinante sai.
 */
export function refreshMembers(games, current, now) {
  const valid = ({ endsAt }) => !endsAt || Date.parse(endsAt) > now;
  return games.map(game => {
    const read = current.get(game.id);
    return read ? { ...game, price: read.price, regularPrice: read.regularPrice, offers: read.offers } : { ...game, offers: game.offers.filter(valid) };
  }).filter(({ offers }) => offers.length);
}

/**
 * As assinaturas dos jogos com ficha e sem oferta, pelo endereço, para a ficha dizer que o jogo já está no Game Pass. A loja
 * só informa isso na leitura diária do catálogo (`read`, pelo código). Nas outras coletas vale a última, e o jogo que saiu
 * de promoção leva as assinaturas que a oferta dele tinha.
 */
export function includedPlans(history, offers, previous, read) {
  const last = new Map([...Object.entries(previous.included ?? {}), ...previous.games.flatMap(({ slug, plans }) => plans ? [[slug, plans]] : [])]);
  const active = new Set(offers.map(({ slug }) => slug));
  return Object.fromEntries(Object.entries(history).flatMap(([slug, { id }]) => {
    const plans = active.has(slug) ? null : read ? read.get(id) : last.get(slug);
    return plans ? [[slug, plans]] : [];
  }));
}

/** Uma lista pela metade tiraria do site ofertas que ainda valem. */
export function trustworthy(previous, deals, confirmed, now) {
  const active = new Set(deals.map(({ id }) => id));
  const valid = previous.filter(({ endsAt }) => Date.parse(endsAt) > now);
  const lost = valid.filter(({ id }) => !active.has(id) && !(confirmed.get(id)?.price >= confirmed.get(id)?.regularPrice));
  return lost.length <= valid.length * 0.2;
}

/**
 * As ofertas que vão para o site, ou `null` se a lista não merece confiança. A conferência vem antes do teto da loja:
 * o que ele corta foi lido e continua valendo, e não pode contar como perdido.
 */
export function showcase(available, previous, confirmed, now, { most, accept = false } = {}) {
  return accept || trustworthy(previous, available, confirmed, now) ? available.slice(0, most) : null;
}

/** Guarda só as mudanças de preço, em centavos. Um jogo que some da loja não ganha preço nenhum. */
export function record(history, deals, confirmed, checkedAt) {
  // O pacote que sai mais barato que o jogo sozinho é o da última leitura, e some com ela.
  const setPack = (entry, pack) => { if (pack) entry.pack = pack; else delete entry.pack; };
  const add = (entry, price, regularPrice, time) => {
    const last = entry.prices.at(-1);
    if (!last || last[1] !== cents(price) || last[2] !== cents(regularPrice)) entry.prices.push([time, cents(price), cents(regularPrice)]);
    entry.checkedAt = time;
  };
  for (const { slug, id, price, regularPrice, title, cover, publisher, category, consoles, genres, released, ageRating, pack } of deals) {
    if (!/^[a-z0-9-]+$/.test(slug) || !validPrice(price, regularPrice)) throw new Error(`Registro inválido: ${id}`);
    if (history[slug] && history[slug].id !== id) throw new Error(`O endereço ${slug} já é de outro jogo.`);
    const entry = history[slug] = {
      ...history[slug], id, title, cover: cover ?? history[slug]?.cover ?? null, category, publisher, genres, ...(consoles && { consoles }),
      ...(released && { released }), ...(ageRating && { ageRating }), checkedAt, prices: history[slug]?.prices ?? [],
    };
    add(entry, price, regularPrice, checkedAt);
    setPack(entry, pack);
  }
  for (const entry of Object.values(history)) {
    const current = confirmed.get(entry.id);
    if (!current || current.checkedAt <= entry.checkedAt) continue;
    add(entry, current.price, current.regularPrice, current.checkedAt);
    setPack(entry, current.pack);
  }
  return history;
}

/**
 * O jogo sem desconto cujo nome já tem página fica de fora. A loja vende em separado a versão antiga e a nova do mesmo jogo,
 * e com duas páginas de mesmo nome ninguém sabe em qual delas mostrar a caixa da Shopee.
 */
export function withoutTwins(found, history) {
  const pages = new Map(Object.values(history).map(({ id, title }) => [gameKey(title), id]));
  const known = new Set(Object.values(history).map(({ id }) => id));
  return found.filter(({ id, title, offers }) => offers.length || known.has(id) || !pages.has(gameKey(title)));
}
