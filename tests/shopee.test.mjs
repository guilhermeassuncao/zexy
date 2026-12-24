import assert from 'node:assert/strict';
import { test } from 'node:test';
import { physicalOffer, physicalOffers } from '../src/lib/shopee.js';

const now = Date.parse('2027-01-10T12:00:00Z');
const offer = { titulo: 'Jogo', loja: 'Loja', formato: 'Mídia física', preco_centavos: 22990, avisos: ['Importado'],
  afiliado: 'https://s.shopee.com.br/abc', visto_em: '2027-01-10T08:00:00+00:00', vence_em: '2027-01-11T20:00:00+00:00' };

test('a ficha só mostra uma oferta aprovada, com formato combinado, link da Shopee e dentro do prazo', () => {
  assert.deepEqual(physicalOffer(offer, now), { format: 'Mídia física', seller: 'Loja', price: 229.9, url: offer.afiliado,
    notes: ['Importado'], seenAt: Date.parse(offer.visto_em), expiresAt: Date.parse(offer.vence_em), console: null });
  for (const change of [{ formato: 'Digital' }, { formato: undefined }, { preco_centavos: 0 }, { loja: '' }, { vence_em: undefined },
    { vence_em: '2027-01-10T11:00:00Z' }, { afiliado: 'https://shopee.com.br.exemplo.com/a' }, { afiliado: 'javascript:alert(1)' }]) {
    assert.equal(physicalOffer({ ...offer, ...change }, now), null, JSON.stringify(change));
  }
  assert.equal(physicalOffer(undefined, now), null);
});

test('a oferta de Switch 2 sem cartucho ou cartão-chave no anúncio aparece com o formato a confirmar', () => {
  assert.equal(physicalOffer({ ...offer, formato: 'A confirmar' }, now)?.format, 'A confirmar');
  assert.equal(physicalOffer({ ...offer, formato: 'Cartão-chave' }, now)?.format, 'Cartão-chave');
});

test('a ficha mostra a caixa do jogo em cada console, uma oferta por console', () => {
  const list = [{ ...offer, console: 'Switch' }, { ...offer, console: 'PS5', preco_centavos: 19990 }, { ...offer, console: 'PS5', preco_centavos: 9990 },
    { ...offer, console: 'Xbox', vence_em: '2027-01-10T11:00:00Z' }, { ...offer, console: 'PS4', afiliado: 'https://exemplo.com/a' }, null];
  assert.deepEqual(physicalOffers(list, now).map(({ console, price }) => [console, price]), [['Switch', 229.9], ['PS5', 199.9]]);
  // Na lista, a oferta sem console ou de um console que o site não conhece fica de fora: a ficha não saberia onde pôr.
  assert.deepEqual(physicalOffers([{ ...offer, console: 'Dreamcast' }, offer, { ...offer, console: 'PS4' }], now).map(item => item.console), ['PS4']);
  // Até 24/12/2026 o Engine mandava uma oferta só por ficha, sem o console.
  assert.deepEqual(physicalOffers(offer, now), [physicalOffer(offer, now)]);
  for (const nothing of [undefined, null, [], {}, 'texto', [undefined]]) assert.deepEqual(physicalOffers(nothing, now), []);
});
