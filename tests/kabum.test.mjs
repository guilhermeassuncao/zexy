import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { giftCards } from '../src/lib/cartoes/index.ts';
import { withKabum } from '../src/lib/cartoes/tipos.ts';
import { consoleOffers, currentOffers, storePhoto } from '../src/lib/consoles.js';
import { padOffer } from '../src/lib/controle.js';
import { boxFinder, soldAt, storeLink } from '../src/lib/shopee.js';

const now = Date.parse('2027-01-10T12:00:00Z');
const link = 'https://www.awin1.com/pclick.php?p=1&a=2&m=17729';
const photo = 'https://images1.kabum.com.br/produtos/fotos/1/controle_g.jpg';
const base = { titulo: 'Produto', avisos: [], visto_em: '2027-01-10T08:00:00Z', vence_em: '2027-01-11T20:00:00Z', formato: 'Mídia física', console: 'PS5', de_fora: false };
const kabum = (reais, extra) => ({ ...base, loja: 'KaBuM!', preco_centavos: reais * 100, preco_cartao_centavos: reais * 110, afiliado: link, foto: photo, ...extra });
const shopee = (reais, extra) => ({ ...base, loja: 'Loja', preco_centavos: reais * 100, afiliado: 'https://s.shopee.com.br/abc', ...extra });

test('só o link de afiliado da KaBuM! e a foto dela entram', () => {
  assert.deepEqual(storeLink(link), { url: link, store: 'KaBuM!' });
  for (const bad of [link.replace('https', 'http'), link.replace('17729', '1'), `${link}&ued=https://exemplo.com`, link.replace('awin1.com', 'awin1.com.br')]) assert.equal(storeLink(bad), null, bad);
  assert.equal(storePhoto(photo), photo);
  assert.equal(storePhoto(photo.replace('kabum.com.br', 'kabum.com.br.exemplo.com')), null);
});

test('a ficha mostra as duas lojas de um console, com a mais barata na frente', () => {
  const shown = offers => boxFinder({ ofertas: { 'jogo-steam': offers } }, {}, { 'jogo-steam': { title: 'Jogo', category: 'game' } }, now).ofPage('jogo-steam').map(({ store, price, card }) => [store, price, card]);
  assert.deepEqual(shown([shopee(300), kabum(200)]), [['KaBuM!', 200, 220], ['Shopee', 300, null]]);
  assert.deepEqual(shown([shopee(150), kabum(200)]), [['Shopee', 150, null], ['KaBuM!', 200, 220]]);
  // A loja da KaBuM! na Shopee vende a mesma caixa: aparece só a mais barata das duas.
  assert.deepEqual(shown([shopee(200, { loja: 'Kabum' }), kabum(200)]), [['KaBuM!', 200, 220]]);
  assert.deepEqual(shown([shopee(180, { loja: 'KaBuM!' }), kabum(200)]), [['Shopee', 180, null]]);
});

test('o console diz a loja e que o preço é no Pix', () => {
  const offers = consoleOffers({ consoles: { ps5: [shopee(4600, { modelo: 'PS5 Digital', jogo: null }), kabum(4500, { modelo: 'PS5 Digital', jogo: null })] } }, 'ps5', now);
  assert.deepEqual(offers.map(soldAt), ['na KaBuM!, no Pix', 'na Loja, pela Shopee']);
  assert.equal(currentOffers(offers, { price: 1, label: '', detail: '' })[0][3], 'na KaBuM!, no Pix');
});

test('o controle mostra a loja mais barata e o preço da outra', () => {
  const both = padOffer({ controles: { x: [shopee(300), kabum(200)] } }, 'x', now);
  assert.deepEqual([both.store, both.price, both.rival.store, both.rival.price, both.photo], ['KaBuM!', 200, 'Shopee', 300, photo]);
  assert.equal(padOffer({ controles: { x: [kabum(200)] } }, 'x', now).rival, null);
});

test('o gift card ganha a KaBuM! só com a lista em dia', () => {
  const data = { cartoes: { xbox: { 50: link, 100: 'https://exemplo.com/a' } }, vence_em: base.vence_em };
  const xbox = giftCards.find(({ slug }) => slug === 'xbox');
  const names = card => card.shops.list.map(({ name }) => name);
  assert.deepEqual(names(withKabum(xbox, data, now)), ['Microsoft', 'Shopee', 'KaBuM!', 'Mercado Livre']);
  assert.deepEqual(withKabum(xbox, data, now).shops.list[2].values, [50]);
  for (const [card, broken] of [[xbox, { ...data, vence_em: '2027-01-10T11:00:00Z' }], [xbox, {}], [giftCards.find(({ slug }) => slug === 'steam'), data]]) assert.deepEqual(names(withKabum(card, broken, now)), names(card));
});

test('o arquivo da KaBuM! só tem links dela', () => {
  for (const links of Object.values(JSON.parse(readFileSync('src/data/kabum.json', 'utf8')).cartoes)) for (const url of Object.values(links)) assert.equal(storeLink(url)?.store, 'KaBuM!');
});
