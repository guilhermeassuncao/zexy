import assert from 'node:assert/strict';
import { test } from 'node:test';
import { batchPrices } from '../scripts/precos-nintendo.mjs';

test('a consulta em lote confirma o preço cheio e aceita apenas promoções ativas em BRL', () => {
  const checkedAt = Date.parse('2026-12-23T12:00:00Z');
  const product = {
    title_id: 70010000071047, sales_status: 'onsale',
    regular_price: { currency: 'BRL', raw_value: '73.99' },
  };
  const sale = { currency: 'BRL', raw_value: '29.59',
    start_datetime: '2026-12-22T00:00:00Z', end_datetime: '2027-01-13T00:00:00Z' };
  const payload = prices => ({ country: 'BR', personalized: false, prices });
  const ids = [String(product.title_id)];
  const lookup = data => batchPrices(payload(data), ids, checkedAt).get(ids[0]);
  assert.deepEqual(lookup([product]), { price: 73.99, regularPrice: 73.99, checkedAt });
  assert.deepEqual(lookup([{ ...product, discount_price: sale }]), {
    price: 29.59, regularPrice: 73.99, checkedAt, startsAt: sale.start_datetime, endsAt: sale.end_datetime,
  });
  assert.equal(lookup([{ ...product, discount_price: { ...sale, end_datetime: '2026-12-23T11:00:00Z' } }]), undefined);
  assert.equal(lookup([{ ...product, discount_price: { ...sale, currency: 'USD' } }]), undefined);
  assert.equal(lookup([{ ...product, sales_status: 'not_found' }]), undefined);
  assert.deepEqual(lookup([{ ...product, sales_status: 'preorder' }]), { price: 73.99, regularPrice: 73.99, checkedAt }, 'a pré-venda já tem preço');
  assert.throws(() => lookup([product, product]), /duplicado/);
  assert.throws(() => batchPrices({ ...payload([product]), country: 'US' }, ids, checkedAt), /Brasil/);
});
