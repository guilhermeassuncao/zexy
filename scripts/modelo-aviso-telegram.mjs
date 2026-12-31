import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { lastDay } from '../src/lib/agenda.js';
import { storeIcons } from '../src/lib/icones-lojas.js';
import { deviceOf, steamImage, storeOf, storePicture, stores, xboxImage } from '../src/lib/lojas.js';
import { needsGame } from '../src/lib/tipos.js';
import { store as eshop } from './eshop.mjs';
import { productUrl as steamUrl } from './steam.mjs';
import { productUrl as xboxUrl } from './xbox.mjs';

const productUrl = { nintendo: slug => `${eshop}${slug}/`, xbox: (slug, id) => xboxUrl(id), steam: (slug, id) => steamUrl(id) };

const brand = new URL('../src/assets/zexy-games-pixel-v2.png', import.meta.url);
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });
const maxCoverBytes = 4 * 1024 * 1024;

function markup(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function promotionTemplate(slug, game) {
  const store = storeOf(slug);
  const platform = deviceOf(slug);
  const price = money.format(game.price);
  const regular = money.format(game.regularPrice);
  // O arredondamento levaria um jogo de R$ 0,01 a 100%, que só vale para o que é de graça.
  const percent = Math.min(game.price > 0 ? 99 : 100, Math.round(100 * (1 - game.price / game.regularPrice)));
  const deadline = date.format(lastDay(game.endsAt));
  const title = markup(Array.from(game.title.trim()).slice(0, 350).join(''));
  const caption = [
    `<b>${title}</b>`,
    `${platform} · ${store.name}`,
    ...(needsGame[game.category] ? [`⚠️ ${needsGame[game.category]} · precisa do jogo`] : []),
    '',
    `<b>${price}</b>  <s>${regular}</s>  ·  −${percent}%`,
    `Oferta até ${deadline}`,
  ].join('\n');
  const buttons = { inline_keyboard: [
    [{ text: `Ver na ${store.link} ↗`, url: productUrl[store.key](slug, game.id) }],
    [{ text: 'Meus jogos no Zexy', url: 'https://zexy.com.br/#seguindo' }],
  ] };
  return { caption, buttons, store, platform, price, regular, percent, deadline };
}

// O símbolo do console em que a caixa roda, com as cores do cartão da ficha (PhysicalOffer.astro).
const boxMark = name => name.startsWith('Switch') ? { icon: 'switch', color: stores.nintendo.color }
  : name === 'Xbox' ? { icon: 'xbox', color: stores.xbox.color } : { icon: 'playstation', color: '#00439c' };

/**
 * O aviso de menor preço de uma caixa. O botão leva à ficha no Zexy, e nunca ao link de afiliado: os programas não deixam mandar o
 * link por mensagem.
 */
export function boxTemplate(slug, title, box, { previous, lowest }) {
  const price = money.format(box.price);
  const regular = money.format(previous);
  const percent = Math.min(99, Math.round(100 * (1 - box.price / previous)));
  const platform = `Mídia física · ${box.console}`;
  const caption = [
    `<b>${markup(Array.from(title.trim()).slice(0, 350).join(''))}</b>`,
    platform,
    '',
    '🏆 <b>Menor preço que já vimos</b>',
    `<b>${price}</b>  ·  antes, o menor era ${money.format(lowest)}`,
    markup(box.store === 'KaBuM!' ? 'Na KaBuM!, no Pix' : `Na ${box.seller}, pela Shopee`),
    ...(box.format === 'Cartão-chave' ? ['⚠️ Cartão-chave: o jogo é baixado pela internet'] : []),
    '',
    'Preço sem frete. Vale enquanto durar o estoque.',
  ].join('\n');
  const buttons = { inline_keyboard: [
    [{ text: 'Ver o jogo no Zexy ↗', url: `https://zexy.com.br/jogos/${slug}/#physical-title` }],
    [{ text: 'Meus jogos no Zexy', url: 'https://zexy.com.br/#seguindo' }],
  ] };
  return { caption, buttons, store: storeOf(slug), mark: boxMark(box.console), platform, price, regular, percent,
    heading: 'MENOR PREÇO QUE JÁ VIMOS', foot: 'Enquanto durar o estoque' };
}

// O endereço vem dos nossos dados, mas só vale nos servidores de imagem das lojas.
function coverUrl(game, store) {
  if (!game.cover) return null;
  if (store === stores.xbox) return xboxImage.test(game.cover) ? `${storePicture(game.cover, 960)}&format=jpg` : null;
  if (store === stores.steam) return steamImage.test(game.cover) ? game.cover : null;
  const url = new URL(game.cover);
  const path = /^\/image\/upload\/[a-z0-9_,/]+\/store\/software\/switch2?\/(7\d{13})\/[a-z0-9_-]+$/i;
  if (url.origin !== 'https://assets.nintendo.com' || url.pathname.match(path)?.[1] !== game.id) return null;
  url.pathname = url.pathname.replace(/\bw_\d+/, 'w_960');
  return url;
}

async function loadCover(game, store) {
  if (store === stores.nintendo) {
    if (!/^7\d{13}$/.test(game.id)) return null;
    const local = await readFile(new URL(`../src/assets/capas/${game.id}.jpg`, import.meta.url)).catch(() => null);
    if (local) return local;
  }
  const url = coverUrl(game, store);
  if (!url) return null;
  // A loja prepara a imagem na hora do pedido. Medido em 22/12/2026: até 13 segundos no Xbox.
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'error' });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) return null;
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > maxCoverBytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function promotionImage(game, template) {
  try {
    const cover = await loadCover(game, template.store);
    if (!cover) return null;
    const frame = Buffer.from('<svg width="896" height="504"><rect width="896" height="504" rx="18" fill="white"/></svg>');
    const art = await sharp(cover, { limitInputPixels: 10_000_000 }).autoOrient()
      .resize(896, 504, { fit: 'contain', background: '#0e0a18' })
      .composite([{ input: frame, blend: 'dest-in' }]).png().toBuffer();
    const logo = await sharp(await readFile(brand)).trim().resize({ height: 78 }).png().toBuffer();
    const mark = template.mark ?? template.store;
    // O mesmo símbolo que o cartão do site mostra no canto da capa.
    const flag = Buffer.from(`<svg width="76" height="72" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 0H76V60a12 12 0 0 1-12 12H0V18A18 18 0 0 1 18 0Z" fill="${mark.color}"/>
      <svg x="16" y="14" width="44" height="44" viewBox="0 0 16 16" fill="#fff">${storeIcons[mark.icon]}</svg>
    </svg>`);
    const { store, platform, price, regular, percent, deadline, heading = `OFERTA NA ${store.brief.toUpperCase()}`, foot = `Até ${deadline}` } = template;
    const background = Buffer.from(`<svg width="960" height="808" viewBox="0 0 960 808" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="background" x2="0.78" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#271440"/><stop offset="1" stop-color="#120c22"/></linearGradient>
        <pattern id="pixels" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="4" height="4" fill="#9d67e2" opacity=".18"/></pattern>
      </defs>
      <rect width="960" height="808" fill="url(#background)"/>
      <rect x="590" width="370" height="118" fill="url(#pixels)"/>
      <path d="M0 0H256V6H0Z" fill="#bdff00"/>
      <rect x="31" y="112" width="898" height="506" rx="19" fill="none" stroke="#74549e" stroke-width="2"/>
      <path d="M32 642H928" stroke="#5d457d" stroke-width="2"/>
      <g font-family="DejaVu Sans, sans-serif">
        <text x="928" y="51" text-anchor="end" fill="#cbadf0" font-size="17" font-weight="bold" letter-spacing="2.2">${heading}</text>
        <text x="928" y="80" text-anchor="end" fill="#fcfaff" font-size="24" font-weight="bold">${markup(platform)}</text>
        <text x="32" y="676" fill="#cab5e0" font-size="20">De <tspan text-decoration="line-through">${markup(regular)}</tspan></text>
        <text x="29" y="754" fill="#bdff00" font-size="68" font-weight="bold" letter-spacing="-2">${markup(price)}</text>
        <rect x="734" y="665" width="194" height="69" rx="11" fill="#bdff00"/>
        <text x="831" y="712" text-anchor="middle" fill="#182500" font-size="39" font-weight="bold">−${percent}%</text>
        <text x="928" y="769" text-anchor="end" fill="#e2d1f3" font-size="21">${markup(foot)}</text>
      </g>
    </svg>`);
    return await sharp(background).composite([
      { input: logo, top: 18, left: 30 },
      { input: art, top: 113, left: 32 },
      { input: flag, top: 113, left: 32 },
    ]).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  } catch {
    return null;
  }
}

export function promotionSender(telegram, template, game) {
  let image;
  let fileId;
  return async chatId => {
    image ??= promotionImage(game, template);
    const photo = await image;
    const common = { chat_id: chatId, parse_mode: 'HTML', reply_markup: template.buttons };
    if (photo) {
      const body = new FormData();
      body.set('chat_id', String(chatId));
      body.set('parse_mode', common.parse_mode);
      body.set('caption', template.caption);
      body.set('reply_markup', JSON.stringify(template.buttons));
      if (fileId) body.set('photo', fileId);
      else body.set('photo', new Blob([photo], { type: 'image/jpeg' }), 'zexy-oferta.jpg');
      const result = await telegram('sendPhoto', body);
      if (result?.ok) fileId = result.result?.photo?.at(-1)?.file_id || fileId;
      // Only retry as text when Telegram confirms the photo was rejected.
      if (result?.ok !== false || result.error_code !== 400) return result;
      fileId = undefined;
    }
    return telegram('sendMessage', {
      ...common, text: template.caption, link_preview_options: { is_disabled: true },
    });
  };
}
