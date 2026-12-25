import assert from 'node:assert/strict';
import test from 'node:test';
import { boxOffer, consoleOffers, currentOffers } from '../src/lib/consoles.js';

const now = Date.parse('2026-12-25T12:00:00Z');
const offer = { modelo: 'Switch 2', titulo: 'Console Nintendo Switch 2', loja: 'Kabum', jogo: null, avisos: [], preco_centavos: 449900,
  afiliado: 'https://s.shopee.com.br/abc', visto_em: '2026-12-25T11:00:00+00:00', vence_em: '2026-12-26T23:00:00+00:00' };
const offers = (...list) => consoleOffers({ consoles: { 'switch-2': list } }, 'switch-2', now);

test('mostra a oferta válida, da mais barata para a mais cara', () => {
  assert.deepEqual(offers(offer, { ...offer, loja: 'NegociuN', preco_centavos: 425990 }).map(({ seller, price }) => [seller, price]),
    [['NegociuN', 4259.9], ['Kabum', 4499]]);
});

test('esconde a oferta vencida ou com campo fora do combinado', () => {
  for (const change of [{ vence_em: '2026-12-25T11:59:00Z' }, { visto_em: '2026-12-26T00:00:00Z' }, { preco_centavos: 0 }, { loja: ' ' },
    { modelo: undefined }, { afiliado: 'https://exemplo.com/' }, { afiliado: 'http://s.shopee.com.br/abc' }]) assert.equal(offers({ ...offer, ...change }).length, 0, JSON.stringify(change));
});

test('o pacote diz o jogo ou manda ver no anúncio', () => {
  const list = offers({ ...offer, jogo: 'Astro Bot' }, { ...offer, jogo: 'A confirmar', preco_centavos: 460000 }, { ...offer, preco_centavos: 470000 });
  assert.deepEqual(list.map(({ game, bundle }) => [game, bundle]),
    [['Astro Bot', 'com Astro Bot'], [null, 'em pacote (veja no anúncio o que vem junto)'], [null, null]]);
  assert.deepEqual(currentOffers(list, { price: 1, label: '', detail: '' }).slice(0, 3).map(([, label]) => label),
    ['Com jogo, a partir de', 'Em pacote, a partir de', 'A partir de']);
});

test('o quadro de preço leva todas as ofertas, para a próxima entrar quando a mais barata vencer', () => {
  const list = offers({ ...offer, jogo: 'Mario Kart World', loja: 'NegociuN', preco_centavos: 425990, vence_em: '2026-12-25T13:00:00Z' }, offer);
  const prices = currentOffers(list, { price: 4999, label: 'Preço sugerido', detail: 'Sem oferta' });
  assert.deepEqual(prices, [
    [Date.parse('2026-12-25T13:00:00Z'), 'Com jogo, a partir de', 'R$\u00a04.259,90', 'na NegociuN, pela Shopee'],
    [Date.parse(offer.vence_em), 'A partir de', 'R$\u00a04.499,00', 'na Kabum, pela Shopee'],
    [null, 'Preço sugerido', 'R$\u00a04.999,00', 'Sem oferta']]);
});

test('sem ofertas do console, a lista vem vazia', () => {
  assert.deepEqual(consoleOffers({ consoles: {} }, 'ps5', now), []);
  assert.deepEqual(consoleOffers(null, 'ps5', now), []);
});

const box = { titulo: 'Saros - PS5', loja: 'Kabum', avisos: [], preco_centavos: 22900, afiliado: 'https://s.shopee.com.br/abc',
  foto: 'https://cf.shopee.com.br/file/br-11134207-abc_1', visto_em: '2026-12-25T11:00:00+00:00', vence_em: '2026-12-26T23:00:00+00:00' };
const boxed = change => boxOffer({ caixas: { ps5: { saros: { ...box, ...change } } } }, 'ps5', 'saros', now);

test('o jogo em caixa sai com preço, loja e a foto leve', () => {
  const { price, seller, photo } = boxed();
  assert.deepEqual([price, seller, photo], [229, 'Kabum', 'https://cf.shopee.com.br/file/br-11134207-abc_1@resize_w450_nl.webp']);
});

test('a caixa vencida, com link estranho ou com foto de fora da Shopee não aparece', () => {
  for (const change of [{ vence_em: '2026-12-25T11:59:00Z' }, { afiliado: 'https://exemplo.com/' }, { foto: null },
    { foto: 'https://exemplo.com/file/a' }, { foto: 'https://cf.shopee.com.br/file/a"onload=' }]) assert.ok(!boxed(change), JSON.stringify(change));
  assert.ok(!boxOffer({}, 'ps5', 'saros', now));
  assert.ok(!boxOffer({ caixas: { ps5: {} } }, 'ps5', 'saros', now));
});
