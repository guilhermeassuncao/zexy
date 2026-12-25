import { readFile } from 'node:fs/promises';
import { productSlug } from './historico.mjs';
import { promotionSender, promotionTemplate } from './modelo-aviso-telegram.mjs';

const readData = async file => JSON.parse(await readFile(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const random = list => list[Math.floor(Math.random() * list.length)];

// Uma promoção de cada loja, com capa e ainda no prazo. O sorteio mostra jogos diferentes a cada pedido.
export async function exampleGames(now = Date.now(), pick = random) {
  const nintendo = (await readData('offers.json')).games.map(game => ({ slug: productSlug(game), game }));
  const others = await Promise.all(['xbox', 'steam'].map(async key => {
    const [offers, history, sheets] = await Promise.all([`${key}.json`, `historico-${key}.json`, `fichas-${key}.json`].map(readData));
    return offers.games.filter(({ slug }) => history[slug]).map(offer => ({
      slug: offer.slug,
      game: { ...offer, title: history[offer.slug].title, category: history[offer.slug].category, cover: sheets[offer.slug]?.cover ?? history[offer.slug].cover },
    }));
  }));
  const valid = ({ slug, game }) => slug && game.cover && game.price > 0 && game.price < game.regularPrice && Date.parse(game.endsAt) > now;
  return [nintendo, ...others].map(list => pick(list.filter(valid))).filter(Boolean);
}

// O exemplo vai a uma conversa só e não grava aviso nenhum. Sem a conversa do dono, vale a única que segue jogos:
// com duas ou mais, o envio é recusado, para um teste nunca chegar a quem usa o site.
export async function sendExamples({ telegram, db, owner, games }) {
  let chat = Number(owner);
  if (!owner) {
    const ends = await Promise.all([true, false].map(ascending => db.from('telegram_seguimentos').select('chat_id')
      .order('chat_id', { ascending }).limit(1)));
    if (ends.some(({ error }) => error)) throw new Error('Falha ao consultar as conversas conectadas.');
    const [first, last] = ends.map(({ data }) => data[0]?.chat_id);
    if (first === undefined) throw new Error('Nenhuma conversa conectada segue jogos. Siga um jogo ou informe TELEGRAM_CHAT_DONO.');
    if (first !== last) throw new Error('Mais de uma conversa segue jogos. Informe TELEGRAM_CHAT_DONO para receber o exemplo.');
    chat = first;
  }
  if (!Number.isSafeInteger(chat) || chat <= 0) throw new Error('A conversa do exemplo não é uma conversa privada do Telegram.');
  let sent = 0;
  for (const { slug, game } of games ?? await exampleGames()) {
    const result = await promotionSender(telegram, promotionTemplate(slug, game), game)(chat);
    if (result?.ok) sent++;
    console.log(`${result?.ok ? 'Exemplo enviado' : 'Exemplo não confirmado pelo Telegram'}: ${slug}`);
  }
  return sent;
}
