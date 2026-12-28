import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { shareImage, shareSize, stores } from '../src/lib/lojas.js';
import { descriptionLimit, gameSeo, listDescription, organizationSchema, pickHighlights, priceAnswer, productSchema, siteTitle, titleLimit } from '../src/lib/seo.js';

const plain = text => text.replace(/\u00a0/g, ' ');
const offer = { price: 44.99, regularPrice: 59.99, endsAt: '2027-01-04T07:59:59Z' };

test('a oferta aparece na descrição e no link compartilhado, nunca no título da busca', () => {
  const seo = gameSeo({ name: 'Tunic', platform: 'Switch 2', lastPrice: 44.99, offer });
  assert.equal(seo.title, 'Tunic para Switch 2: preço e histórico | Zexy Games');
  assert.equal(plain(seo.shareTitle), 'Tunic por R$ 44,99 (−25%)');
  assert.match(plain(seo.description), /^Tunic para Switch 2 por R\$ 44,99, 25% de desconto na eShop Brasil até 03\/01\/2027\./, 'a oferta que acaba de madrugada vale até a véspera');
});

test('a ficha com os requisitos do PC diz isso no título e na descrição', () => {
  const game = { name: 'Elden Ring', platform: 'PC', store: stores.steam, lastPrice: 274.5, requirements: true, note: 'Tem português do Brasil.' };
  const full = gameSeo(game);
  assert.equal(full.title, 'Elden Ring para PC: preço, histórico e requisitos');
  assert.match(full.description, /Tem português do Brasil\. Veja o histórico, os requisitos mínimos e jogos parecidos\.$/);
  assert.match(gameSeo({ ...game, offer }).description, /Veja o histórico e os requisitos mínimos\.$/);
  assert.equal(gameSeo({ ...game, name: 'Um nome comprido que quase não' }).title, 'Um nome comprido que quase não para PC: preço e requisitos');
  for (const text of [full, gameSeo({ ...game, offer }), gameSeo({ ...game, note: '' })]) {
    assert.ok(text.title.length <= titleLimit && text.description.length <= descriptionLimit);
    assert.doesNotMatch(text.description, / {2}/);
  }
});

test('o menor preço já registrado entra na descrição só quando é verdade', () => {
  const game = { name: 'Tunic', platform: 'Switch 2', lastPrice: 44.99, offer };
  assert.match(gameSeo({ ...game, record: true }).description, /É o menor preço já registrado no Zexy\.$/);
  assert.doesNotMatch(gameSeo(game).description, /menor preço/);
});

test('a página de promoções cita os jogos que couberem, sem edições especiais nem nomes repetidos', () => {
  const start = 'Jogos de Xbox em promoção no Brasil: 3.289 ofertas na loja Xbox Brasil, a partir de R$ 1,90 e com até 95% de desconto.';
  assert.equal(listDescription(start, ['Edição Ultimate do Jogo', 'PEAK', 'PEAK', 'Minecraft', 'Um nome comprido demais para caber no resultado', 'Tunic']),
    `${start} Tem PEAK, Minecraft e Tunic.`);
  assert.ok(listDescription(start, ['Resident Evil Requiem', 'Grand Theft Auto IV', 'Cyberpunk 2077']).length <= descriptionLimit);
  assert.equal(listDescription(start, []), start);
  // Um jogo chamado "OU" no fim da lista parece frase cortada.
  assert.equal(listDescription(start, ['PEAK', 'OU']), `${start} Tem PEAK.`);
  assert.equal(siteTitle('Jogos de Xbox'), 'Jogos de Xbox | Zexy Games');
  assert.equal(siteTitle('Jogos de aventura narrativa em promoção no Switch'), 'Jogos de aventura narrativa em promoção no Switch');
});

test('a resposta de quanto custa diz o preço, o prazo e o menor valor registrado', () => {
  const [before, after] = [Date.parse('2026-09-04T12:00:00Z'), Date.parse('2026-12-23T12:00:00Z')];
  const game = { name: 'Tunic', platform: 'Switch 2', store: stores.nintendo, checkedAt: after, latest: { price: 4499, regular: 5999 },
    points: [{ time: before, price: 5999 }, { time: after, price: 4499 }] };
  const deal = priceAnswer({ ...game, offer });
  assert.equal(deal.question, 'Quanto custa Tunic no Switch 2?');
  assert.equal(plain(deal.now), 'Está por R$ 44,99 na eShop Brasil até 03/01/2027, com 25% de desconto. Fora da promoção, custa R$ 59,99.');
  assert.equal(plain(deal.record), 'O menor preço já registrado foi R$ 44,99, em 23/12/2026.');
  assert.match(plain(deal.ended), /valeu até 03\/01\/2027\. O preço cheio era R\$ 59,99\.$/);

  assert.match(plain(priceAnswer(game).now), /^A última promoção .* foi de R\$ 44,99, e já acabou\./);
  const full = priceAnswer({ ...game, store: stores.xbox, platform: 'Xbox', name: 'NHL 27 para Xbox', latest: { price: 5999, regular: 5999 }, points: [game.points[0]] });
  assert.equal(full.question, 'Quanto custa NHL 27 para Xbox?');
  assert.equal(plain(full.now), 'Na última conferência, em 23/12/2026, custava R$ 59,99 na loja Xbox Brasil.');
  assert.match(full.record, /^O Zexy acompanha este preço desde 04\/09\/2026\.$/);
});

test('sem oferta, o texto fala em último preço e não promete desconto', () => {
  const seo = gameSeo({ name: 'Tunic', platform: 'Switch', lastPrice: 29.99 });
  assert.match(plain(seo.description), /^Último preço de Tunic para Switch na Nintendo eShop Brasil: R\$ 29,99\./);
  assert.doesNotMatch(`${seo.shareTitle} ${seo.description}`, /desconto|%/);
});

test('a ficha do Xbox fala da loja certa', () => {
  const game = { name: 'Tunic', platform: 'Xbox', store: stores.xbox, lastPrice: 44.99 };
  const seo = gameSeo({ ...game, offer });
  assert.equal(seo.title, 'Tunic para Xbox: preço e histórico | Zexy Games');
  assert.match(plain(seo.description), /^Tunic para Xbox por R\$ 44,99, 25% de desconto na loja Xbox Brasil até 03\/01\/2027\./);
  assert.doesNotMatch(`${seo.description} ${gameSeo(game).description}`, /eShop/);
  assert.equal(gameSeo({ ...game, name: 'NHL 27 para XBOX Series X|S' }).title.match(/xbox/gi).length, 1);
});

test('o console não se repete quando já está no nome', () => {
  const { title } = gameSeo({ name: 'Absolum - Nintendo Switch 2 Edition', platform: 'Switch 2', lastPrice: 1 });
  assert.equal(title.match(/Switch/g).length, 1);
});

test('nos jogos reais, os textos cabem na busca e cada console tem o seu título', () => {
  const history = JSON.parse(readFileSync(new URL('../src/data/historico.json', import.meta.url), 'utf8'));
  const owners = new Map();
  for (const [slug, game] of Object.entries(history)) {
    const platform = slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch';
    const { title, description } = gameSeo({ name: game.title, platform, lastPrice: 199.9, offer: { ...offer, price: 199.9, regularPrice: 399.9 } });
    const name = game.title.replace(/\s+/g, ' ').trim();
    if (name.length + 14 <= titleLimit) assert.ok(title.length <= titleLimit, title);
    if (name.length <= 70) assert.ok(description.length <= descriptionLimit, description);
    // Só pode repetir quando a própria Nintendo usa o mesmo nome no mesmo console.
    const owner = owners.get(title);
    if (owner) assert.equal(owner.toLowerCase(), `${name}|${platform}`.toLowerCase());
    owners.set(title, `${name}|${platform}`);
  }
});

test('a capa vira JPG de 1200 por 630, e endereço de fora não é aceito', () => {
  const base = 'https://assets.nintendo.com/image/upload/';
  assert.equal(shareImage(`${base}c_limit,w_768,q_auto,f_auto/store/a/b`), `${base}c_fill,w_1200,h_630,f_jpg,q_auto/store/a/b`);
  assert.equal(shareImage('https://exemplo.test/capa.jpg'), null);
  assert.equal(shareImage(null), null);
  const xbox = 'https://store-images.s-microsoft.com/image/apps.1.2.abc';
  assert.equal(shareImage(xbox), `${xbox}?w=1200&h=630&q=80&mode=crop&format=jpg`);
  assert.deepEqual(shareSize(shareImage(xbox)), [1200, 630]);
  const steam = name => shareSize(shareImage(`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/10/abc/${name}.jpg`));
  assert.deepEqual(['capsule_616x353', 'capsule_616x353_brazilian', 'capsule_616x353_2x', 'capsule_616x353_brazilian_2x', 'header'].map(steam),
    [[616, 353], [616, 353], [1232, 706], [1232, 706], [460, 215]], 'a Steam só tem tamanhos prontos');
});

test('o preço para os buscadores vale até o fim da oferta, e promoção vencida fica de fora', () => {
  const game = { id: '70010000000001', slug: 'tunic-switch', name: 'Tunic', description: 'Texto', image: 'https://a.test/capa.jpg',
    publisher: 'Finji', genres: ['Aventura'], store: 'https://www.nintendo.com/pt-br/store/products/tunic-switch/', lastPrice: 72.99, lastRegular: 145.99 };
  const schema = productSchema({ ...game, offer });
  assert.equal(schema.offers.price, '44.99');
  assert.equal(schema.offers.priceValidUntil, '2027-01-04T07:59:59.000Z');
  assert.equal(schema.url, 'https://zexy.com.br/jogos/tunic-switch/');
  assert.equal(productSchema(game), null);
  const full = productSchema({ ...game, lastPrice: 145.99 });
  assert.equal(full.offers.price, '145.99');
  assert.equal('priceValidUntil' in full.offers, false);
  assert.equal(full.offers.availability, 'https://schema.org/InStock');
  assert.equal(productSchema({ ...game, lastPrice: 145.99, preorder: true }).offers.availability, 'https://schema.org/PreOrder');
});

test('o jogo que a loja parou de vender perde o preço para os buscadores', () => {
  const now = Date.parse('2026-12-23T12:00:00Z');
  const day = 86400_000;
  const game = { id: '1', slug: 'tunic-switch', name: 'Tunic', description: 'Texto', image: 'https://a.test/capa.jpg',
    store: 'https://a.test/', lastPrice: 145.99, lastRegular: 145.99, newestCheck: now };
  assert.ok(productSchema({ ...game, checkedAt: now }));
  assert.ok(productSchema({ ...game, checkedAt: now - 14 * day }));
  assert.equal(productSchema({ ...game, checkedAt: now - 15 * day }), null);
  assert.equal(productSchema({ ...game, checkedAt: now - 15 * day, offer }), null);
});

test('os destaques mudam de uma ficha para outra, são sempre os mesmos na mesma ficha e não incluem o próprio jogo', () => {
  const games = Array.from({ length: 80 }, (_, index) => ({ id: String(70010000000000 + index), title: `Jogo ${index}` }));
  const linked = new Set();
  for (const { id } of games) {
    const chosen = pickHighlights(games, id);
    assert.deepEqual(chosen, pickHighlights(games, id));
    assert.equal(new Set(chosen).size, 4);
    assert.ok(chosen.every(game => game.id !== id));
    for (const game of chosen) linked.add(game.id);
  }
  assert.ok(linked.size > 60, `só ${linked.size} jogos receberam links`);
  assert.deepEqual(pickHighlights(games.slice(0, 1), games[0].id), []);
  const editions = [{ id: 'a', title: 'Tunic' }, { id: 'b', title: 'Tunic' }, { id: 'c', title: 'PEAK' }];
  assert.equal(pickHighlights(editions, 'z').length, 2);
});

test('o jogo que saiu da loja não anuncia o preço antigo na busca', () => {
  const { description } = gameSeo({ name: 'LEGO The Incredibles', platform: 'PC', store: stores.steam, lastPrice: 8.99, note: 'Tem português do Brasil.', gone: true });
  assert.equal(description, 'Não achamos LEGO The Incredibles para PC à venda na Steam. Tem português do Brasil. Veja o histórico de preços e jogos parecidos.');
});

test('a página Sobre está no mapa do site, no rodapé e se apresenta com um símbolo que existe', () => {
  assert.match(readFileSync('src/pages/sitemap.xml.ts', 'utf8'), /\['\/sobre\/'\]/);
  assert.match(readFileSync('src/components/Rodape.astro', 'utf8'), /page\('sobre\/'\)/);
  assert.ok(readFileSync(`public${new URL(organizationSchema.logo).pathname}`).length > 0);
  const page = readFileSync('src/pages/sobre.astro', 'utf8');
  const [, title] = page.match(/const title = '([^']+)'/) ?? [], [, description] = page.match(/const description = '([^']+)'/) ?? [];
  assert.ok(title.length <= titleLimit && description.length <= descriptionLimit, `${title.length} e ${description.length}`);
});
