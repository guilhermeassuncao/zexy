import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxFinder, physicalOffer, physicalOffers } from '../src/lib/shopee.js';

const now = Date.parse('2027-01-10T12:00:00Z');
const offer = { titulo: 'Jogo', loja: 'Loja', formato: 'Mídia física', preco_centavos: 22990, avisos: ['Importado'],
  afiliado: 'https://s.shopee.com.br/abc', visto_em: '2027-01-10T08:00:00+00:00', vence_em: '2027-01-11T20:00:00+00:00' };

test('a ficha só mostra uma oferta aprovada, com formato combinado, link da Shopee e dentro do prazo', () => {
  assert.deepEqual(physicalOffer(offer, now), { format: 'Mídia física', seller: 'Loja', price: 229.9, url: offer.afiliado, store: 'Shopee', card: null,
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

const page = (title, category = 'game') => ({ title, category });
const box = (console, reais, extra) => ({ ...offer, console, avisos: [], preco_centavos: reais * 100, ...extra });
// Como em src/data/consoles.json: sem o formato e sem o console.
const guideBox = (reais, extra) => ({ titulo: 'Jogo PS5', loja: 'Outra', avisos: [], preco_centavos: reais * 100, afiliado: 'https://s.shopee.com.br/ps5', visto_em: offer.visto_em, vence_em: offer.vence_em, ...extra });
const finder = (editions, ofertas, ps5 = {}) => boxFinder({ ofertas }, { caixas: { ps5 } }, editions, now);
const shown = (boxes, slug) => boxes.ofPage(slug).map(({ console, price, notes }) => [console, price, ...notes]);

test('a ficha mostra a caixa mais barata das duas buscas, igual em todas as lojas', () => {
  const editions = { 'mortal-kombat-1-steam': page('Mortal Kombat 1'), 'mortal-kombat-1-xbox': page('Mortal Kombat™ 1'), 'ea-sports-fc-27-steam': page('EA SPORTS FC™ 27') };
  const boxes = finder(editions, { 'mortal-kombat-1-steam': [box('PS5', 359), box('PS4', 199)], 'ea-sports-fc-27-steam': [box('PS5', 299)] },
    { 'mortal-kombat-1': guideBox(230), 'ea-sports-fc-27': guideBox(349) });
  for (const slug of ['mortal-kombat-1-steam', 'mortal-kombat-1-xbox']) assert.deepEqual(shown(boxes, slug), [['PS4', 199], ['PS5', 230]], slug);
  assert.deepEqual(shown(boxes, 'ea-sports-fc-27-steam'), [['PS5', 299]]);
  // A página do PS5 mostra os mesmos preços que as fichas.
  assert.deepEqual(['mortal-kombat-1', 'ea-sports-fc-27', 'astro-bot'].map(key => boxes.ofGuide('ps5', key)?.price), [230, 299, undefined]);
  assert.equal(boxes.ofPage('mortal-kombat-1-xbox')[1].format, 'Mídia física');
  assert.deepEqual(finder(editions, {}, { 'mortal-kombat-1': guideBox(230, { vence_em: '2027-01-10T11:00:00Z' }) }).ofPage('mortal-kombat-1-steam'), []);
});

test('a caixa que só a página do PS5 tem vai para o jogo certo', () => {
  const titles = ['Grand Theft Auto V', 'Grand Theft Auto V Enhanced', 'Grand Theft Auto VI', 'Grand Theft Auto IV', 'The Last of Us™ Part I', 'The Last of Us™ Parte II Remastered',
    'Ghost of Tsushima VERSÃO DO DIRETOR', 'Marvel’s Spider-Man 2', "Marvel's Spider-Man Remastered", 'Horizon Forbidden West™: Edição Completa', 'Horizon Zero Dawn Remastered'];
  const boxes = finder(Object.fromEntries(titles.map((title, index) => [`jogo-${index}-steam`, page(title)])), {}, { 'grand-theft-auto-v': guideBox(170), 'the-last-of-us-part-i': guideBox(350),
    'the-last-of-us-part-ii-remastered': guideBox(280), 'ghost-of-tsushima': guideBox(259), 'marvels-spider-man-2': guideBox(157), 'horizon-forbidden-west': guideBox(169) });
  assert.deepEqual(Object.fromEntries(titles.map((title, index) => [title, boxes.ofPage(`jogo-${index}-steam`)[0]?.price])), {
    'Grand Theft Auto V': 170, 'Grand Theft Auto V Enhanced': 170, 'Grand Theft Auto VI': undefined, 'Grand Theft Auto IV': undefined, 'The Last of Us™ Part I': 350,
    'The Last of Us™ Parte II Remastered': 280, 'Ghost of Tsushima VERSÃO DO DIRETOR': 259, 'Marvel’s Spider-Man 2': 157, "Marvel's Spider-Man Remastered": undefined,
    'Horizon Forbidden West™: Edição Completa': 169, 'Horizon Zero Dawn Remastered': undefined });
});

test('a edição especial sem caixa mostra a da edição comum, com o aviso', () => {
  const editions = { 'hogwarts-legacy-xbox': page('Hogwarts Legacy'), 'hogwarts-deluxe-xbox': page('Hogwarts Legacy: Edição Digital Deluxe', 'bundle'), 'hogwarts-dlc-xbox': page('Hogwarts Legacy', 'dlc'),
    'hogwarts-legacy-2-xbox': page('Hogwarts Legacy 2 Deluxe Edition') };
  const note = 'Caixa da edição comum';
  const common = { 'hogwarts-legacy-xbox': [box('PS4', 174), box('PS5', 179)] };
  const boxes = finder(editions, common);
  assert.deepEqual(shown(boxes, 'hogwarts-deluxe-xbox'), [['PS4', 174, note], ['PS5', 179, note]]);
  assert.equal(boxes.ofPage('hogwarts-deluxe-xbox')[0].common, true);
  assert.deepEqual([shown(boxes, 'hogwarts-legacy-xbox'), shown(boxes, 'hogwarts-dlc-xbox'), shown(boxes, 'hogwarts-legacy-2-xbox')], [[['PS4', 174], ['PS5', 179]], [], []]);
  // A caixa da própria edição vale mais, mesmo quando a comum é mais barata, e não vai para a ficha da comum.
  const both = finder(editions, { ...common, 'hogwarts-deluxe-xbox': [box('PS5', 249)] });
  assert.deepEqual(shown(both, 'hogwarts-deluxe-xbox'), [['PS4', 174, note], ['PS5', 249]]);
  assert.deepEqual(shown(both, 'hogwarts-legacy-xbox'), [['PS4', 174], ['PS5', 179]]);
  // O anúncio da página do PS5 às vezes já é o de uma edição maior.
  const complete = finder({ 'horizon-steam': page('Horizon Forbidden West: Edição Completa') }, {}, { 'horizon-forbidden-west': guideBox(169, { titulo: 'Horizon Forbidden West Complete Edition PS5' }) });
  assert.deepEqual(shown(complete, 'horizon-steam'), [['PS5', 169]]);
});

test('jogos diferentes de mesmo nome não dividem a caixa', () => {
  const editions = { 'resident-evil-4-switch': page('Resident Evil 4'), 'resident-evil-4-xbox': page('Resident Evil 4'), 'resident-evil-4-steam': page('Resident Evil 4') };
  const boxes = finder(editions, { 'resident-evil-4-xbox': [box('PS5', 150)], 'resident-evil-4-switch': [box('Switch', 200)] });
  assert.deepEqual(['switch', 'xbox', 'steam'].map(store => shown(boxes, `resident-evil-4-${store}`)), [[['Switch', 200]], [['PS5', 150]], [['PS5', 150]]]);
});

test('a caixa de Switch na ficha da edição de Switch 2 avisa que vem sem as melhorias', () => {
  const editions = { 'metroid-switch': page('Metroid Prime 4: Beyond'), 'metroid-switch-2': page('Metroid Prime 4: Beyond – Nintendo Switch 2 Edition') };
  const boxes = finder(editions, { 'metroid-switch': [box('Switch', 314)], 'metroid-switch-2': [box('Switch', 320), box('Switch 2', 399)] });
  assert.deepEqual(shown(boxes, 'metroid-switch-2'), [['Switch', 314, 'Versão de Switch: roda no Switch 2, sem as melhorias desta edição'], ['Switch 2', 399]]);
  assert.deepEqual(shown(boxes, 'metroid-switch'), [['Switch', 314], ['Switch 2', 399]]);
});
