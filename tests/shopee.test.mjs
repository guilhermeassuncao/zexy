import assert from 'node:assert/strict';
import { test } from 'node:test';
import { physicalOffer } from '../src/lib/shopee.js';

const now = Date.parse('2027-01-10T12:00:00Z');
const offer = { titulo: 'Jogo', loja: 'Loja', formato: 'Mídia física', preco_centavos: 22990, avisos: ['Importado'],
  afiliado: 'https://s.shopee.com.br/abc', visto_em: '2027-01-10T08:00:00+00:00', vence_em: '2027-01-11T20:00:00+00:00' };

test('a ficha só mostra uma oferta aprovada, com formato confirmado, link da Shopee e dentro do prazo', () => {
  assert.deepEqual(physicalOffer(offer, now), { format: 'Mídia física', seller: 'Loja', price: 229.9, url: offer.afiliado,
    notes: ['Importado'], seenAt: Date.parse(offer.visto_em), expiresAt: Date.parse(offer.vence_em) });
  for (const change of [{ formato: 'A confirmar' }, { preco_centavos: 0 }, { loja: '' }, { vence_em: undefined },
    { vence_em: '2027-01-10T11:00:00Z' }, { afiliado: 'https://shopee.com.br.exemplo.com/a' }, { afiliado: 'javascript:alert(1)' }]) {
    assert.equal(physicalOffer({ ...offer, ...change }, now), null, JSON.stringify(change));
  }
  assert.equal(physicalOffer(undefined, now), null);
});
