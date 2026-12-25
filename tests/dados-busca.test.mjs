import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { catalogBlock, catalogBlockCount, catalogCoverBlocks, compactEditions, compactList, compactOffers, coverBlocks, discountOf, inflated, pageSize } from '../src/lib/busca.js';
import { needsGame } from '../src/lib/tipos.js';

// Carrega a leitura usada pela vitrine estática.
const source = readFileSync(new URL('../public/seguindo.js', import.meta.url), 'utf8');
const { expandOffers, expandCover, expandEditions, pageNumbers } = runInNewContext(
  source + '\n({ expandOffers, expandCover, expandEditions, pageNumbers })',
);
const plain = value => JSON.parse(JSON.stringify(value));

test('a busca recebe os mesmos preços, prazos, gêneros e capas da coleta', () => {
  const nintendo = 'https://assets.nintendo.com/image/upload/c_limit,w_768,q_auto,f_auto/store/software/';
  const offers = Array.from({ length: pageSize + 2 }, (_, i) => ({
    slug: `jogo-${i}-switch${i % 2 ? '-2' : ''}`, title: `Jogo "${i}"`, price: (4499 + i * 100) / 100, regularPrice: (29990 + i * 100) / 100,
    endsAt: i % 3 ? '2027-01-05T07:59:59.000Z' : '2027-01-12T07:59:59.000Z',
    genres: i % 2 ? ['Ação', 'RPG'] : [], category: i % 5 ? 'game' : 'dlc',
    plans: [[], ['Game Pass Ultimate', 'EA Play'], ['Ubisoft+']][i % 3],
    cover: i ? `${nintendo}switch/7001000000000${i}/capa` : './_astro/capa.webp',
    smallCover: i ? `${nintendo.replace('w_768', 'w_384')}switch/7001000000000${i}/capa` : './_astro/capa-menor.webp',
  }));
  const games = plain(expandOffers(plain(compactOffers(offers, 1))));
  const covers = plain(coverBlocks(offers));
  assert.equal(covers.length, 2);
  assert.ok(games[0].cover, 'o menor preço já chega com a capa');
  for (const [position, { cover, smallCover, ...offer }] of offers.entries()) {
    const { discount, platform, url, cover: firstCover, smallCover: firstSmallCover, ...game } = games[position];
    assert.deepEqual(game, { position, ...offer });
    assert.equal(platform, position % 2 ? 'Switch 2' : 'Switch');
    const entry = covers[Math.floor(position / pageSize)][offer.slug];
    assert.deepEqual(plain(expandCover(entry, offer.slug)), { cover, smallCover });
    if (firstCover) assert.deepEqual([firstCover, firstSmallCover], [cover, smallCover]);
  }
});

test('o jogo mais barato só para assinantes chega marcado e com a capa certa', () => {
  const cover = 'https://store-images.s-microsoft.com/image/apps.1.2.abc?w=768&h=432&q=80&mode=crop';
  const game = slug => ({ id: '9NB8Z7TGS7LB', slug, title: slug, price: 40, regularPrice: 200, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover, smallCover: cover.replace('w=768&h=432', 'w=384&h=216') });
  const everyone = Array.from({ length: pageSize }, (_, i) => game(`jogo-${i}-xbox`));
  const member = { ...game('so-assinante-xbox'), price: 10, plans: ['Game Pass Ultimate', 'Game Pass Essential'], endsAt: null, memberOnly: true };
  const payload = plain(compactOffers(everyone, 1, [member]));
  assert.equal(payload.covers[pageSize], undefined, 'a primeira página não mostra o preço de assinante');
  const games = plain(expandOffers(payload));
  assert.equal(games.filter(({ memberOnly }) => memberOnly).length, 1);
  assert.deepEqual([games.at(-1).price, games.at(-1).endsAt, games.at(-1).plans], [10, null, member.plans]);
  assert.ok(coverBlocks([...everyone, member])[Math.floor(games.at(-1).position / pageSize)][member.slug]);
});

test('o jogo de Xbox leva o link da loja junto com a capa', () => {
  const image = 'https://store-images.s-microsoft.com/image/apps.1.2.abc-def';
  const offer = { id: '9NB8Z7TGS7LB', slug: 'jogo-xbox', title: 'Jogo', price: 10, regularPrice: 20, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover: `${image}?w=768&h=432&q=80&mode=crop`, smallCover: `${image}?w=384&h=216&q=80&mode=crop` };
  const [game] = plain(expandOffers(plain(compactOffers([offer], 1))));
  assert.equal(game.platform, 'Xbox');
  assert.equal(game.url, 'https://www.xbox.com/pt-BR/games/store/jogo/9NB8Z7TGS7LB');
  assert.deepEqual([game.cover, game.smallCover], [offer.cover, offer.smallCover]);
  assert.equal(plain(expandCover(coverBlocks([offer])[0]['jogo-xbox'], 'jogo-xbox')).url, game.url);
  const withoutArt = { ...offer, cover: './_astro/a.png', smallCover: './_astro/a.png' };
  assert.deepEqual(plain(expandCover(coverBlocks([withoutArt])[0]['jogo-xbox'], 'jogo-xbox')), { cover: './_astro/a.png', smallCover: './_astro/a.png', url: game.url });
});

test('o jogo da Steam leva o link e a capa dela', () => {
  const cover = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/268910/abc/capsule_616x353.jpg';
  const offer = { id: '268910', slug: 'jogo-steam', title: 'Jogo', price: 10, regularPrice: 20, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover, smallCover: cover };
  const [game] = plain(expandOffers(plain(compactOffers([offer], 1))));
  assert.deepEqual([game.platform, game.url, game.cover, game.smallCover], ['Steam', 'https://store.steampowered.com/app/268910/', cover, cover]);
  const fallback = { ...offer, cover: './_astro/a.png', smallCover: './_astro/a.png' };
  assert.equal(plain(expandCover(coverBlocks([fallback])[0]['jogo-steam'], 'jogo-steam')).url, game.url);
});

test('só o jogo de graça mostra 100% de desconto', () => {
  const game = price => ({ slug: 'jogo-switch', title: 'Jogo', price, regularPrice: 50, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover: './_astro/a.png', smallCover: './_astro/a.png' });
  for (const [price, discount] of [[0.01, 99], [0, 100], [25, 50]]) {
    assert.equal(discountOf(price, 50), discount);
    assert.equal(expandOffers(plain(compactOffers([game(price)], 1)))[0].discount, discount);
  }
});

test('o jogo fora de promoção com ficha chega com nome, preço cheio, capa e endereço da loja', () => {
  const nintendo = 'https://assets.nintendo.com/image/upload/c_limit,w_768,q_auto,f_auto/store/software/switch/70010000000001/capa';
  const xbox = 'https://store-images.s-microsoft.com/image/apps.1.2.abc';
  const edition = (id, cover, prices, category = 'game') => ({ id, title: `Jogo: ${id}`, cover, prices, checkedAt: 5, category });
  const slugs = ['a-switch', 'b-switch', 'c-xbox', 'd-switch'];
  const games = plain(expandEditions(plain(compactEditions(slugs, {
    'a-switch': edition('1', nintendo, [[1, 1000, 38990], [2, 38990, 38990]]),
    'c-xbox': edition('9NB8Z7TGS7LB', xbox, [[1, 1000, 5000]]),
    'd-switch': edition('3', null, [[1, 5000, 5000]], 'dlc'),
  })), slugs));
  assert.deepEqual(games, [
    { slug: 'a-switch', title: 'Jogo: 1', price: 389.9, regularPrice: 389.9, checkedAt: 5, category: 'game', cover: nintendo, smallCover: nintendo.replace('w_768', 'w_384') },
    { slug: 'c-xbox', title: 'Jogo: 9NB8Z7TGS7LB', price: 50, regularPrice: 50, checkedAt: 5, category: 'game', cover: `${xbox}?w=768&h=432&q=80&mode=crop`,
      smallCover: `${xbox}?w=384&h=216&q=80&mode=crop`, url: 'https://www.xbox.com/pt-BR/games/store/jogo/9NB8Z7TGS7LB' },
    { slug: 'd-switch', title: 'Jogo: 3', price: 50, regularPrice: 50, checkedAt: 5, category: 'dlc', cover: null },
  ]);
});

test('a página de uma letra recebe os jogos fora de promoção e as capas com o caminho dela', () => {
  const nintendo = width => `https://assets.nintendo.com/image/upload/c_limit,w_${width},q_auto,f_auto/store/software/switch/70010000000001/capa`;
  const game = { price: 100, regularPrice: 100, endsAt: null, genres: ['RPG'], category: 'game', plans: [] };
  const games = [
    { ...game, slug: 'a-switch', title: 'A', cover: './_astro/a.webp', smallCover: './_astro/a-menor.webp' },
    { ...game, slug: 'b-switch', title: 'B', price: 25, endsAt: '2027-01-05T07:59:59.000Z', cover: nintendo(768), smallCover: nintendo(384) },
  ];
  const [first, second] = plain(expandOffers(plain(compactList(games, 1)), '../../'));
  assert.deepEqual([first.price, first.discount, first.endsAt, first.cover, first.smallCover], [100, 0, null, '../../_astro/a.webp', '../../_astro/a-menor.webp']);
  assert.deepEqual([second.discount, second.cover], [75, nintendo(768)], 'toda capa vem junto, sem outro pedido');
});

test('a etiqueta de quem precisa do jogo é a mesma no site montado e no navegador', () => {
  const { needsGame: inBrowser, extraLabel } = runInNewContext(source + '\n({ needsGame, extraLabel })');
  assert.deepEqual(plain(inBrowser), needsGame);
  assert.equal(extraLabel('fantasia-70050000012345-switch', undefined), needsGame.dlc, 'sem ficha, o código do endereço já diz');
  assert.equal(extraLabel('colecao-70070000012345-switch-2', undefined), '');
  assert.equal(extraLabel('passe-70070000012345-switch', 'dlc'), needsGame.dlc);
  assert.equal(extraLabel('hades-switch', 'game'), '');
});

test('sem ficha, a melhoria e o passe se conhecem pelo nome, e o que traz o jogo fica sem etiqueta', () => {
  const { extraLabel } = runInNewContext(source + '\n({ extraLabel })');
  for (const slug of ['stardew-valley-nintendo-switch-2-edition-upgrade-pack-switch-2', 'minecraft-dungeons-ii-deluxe-upgrade-70070000099999-switch-2']) {
    assert.equal(extraLabel(slug), needsGame.upgrade, slug);
  }
  for (const slug of ['mario-kart-8-deluxe-booster-course-pass-70070000013726-switch', 'mario-plus-rabbids-kingdom-battle-season-pass-70070000000121-switch', 'splatoon-3-expansion-pass-switch']) {
    assert.equal(extraLabel(slug), needsGame.dlc, slug);
  }
  for (const slug of ['jogo-upgrade-edition-switch', 'friends-pass-switch', 'overpass-switch', 'jogo-plus-expansion-pass-switch', 'jogo-digital-deluxe-edition-70070000012345-switch', 'hades-switch', 'hades-xbox']) {
    assert.equal(extraLabel(slug), '', slug);
  }
});

test('na ordem de maior desconto, o preço cheio inventado da eShop fica no fim', () => {
  const { inflated: inBrowser } = runInNewContext(source + '\n({ inflated })');
  const game = (slug, price, regularPrice) => ({ id: '9NB8Z7TGS7LB', slug, title: slug, price, regularPrice, endsAt: '2027-01-05T07:59:59.000Z', genres: [], category: 'game', plans: [],
    cover: `./_astro/${slug}.webp`, smallCover: './_astro/menor.webp' });
  const [fake, complete] = [game('falso-switch', 11.99, 2250), game('completa-xbox', 89.99, 599.95)];
  for (const [offer, end] of [[fake, 1], [{ ...fake, slug: 'falso-switch-2' }, 1], [complete, 0], [game('normal-switch', 29.99, 299.9), 0], [game('no-limite-switch', 40, 400), 0],
    // A edição completa de um jogo grande, que custa isso mesmo.
    [game('borderlands-collection-switch', 199.97, 799.9), 0]]) {
    assert.deepEqual([inflated(offer), inBrowser(offer)], [end, end], offer.slug);
  }
  // As capas que vão junto com a lista são as da primeira página de cada ordem.
  const rest = Array.from({ length: pageSize }, (_, i) => game(`jogo-${i}-switch`, 5, 50));
  const { covers } = plain(compactOffers([...rest, { ...fake, endsAt: '2027-02-05T07:59:59.000Z' }], 1));
  assert.equal(covers[pageSize], undefined);
  assert.match(readFileSync(new URL('../public/portal.js', import.meta.url), 'utf8'), /field === 'discount' \? inflated\(a\) - inflated\(b\) : 0/);
});

test('a paginação mostra as pontas, as vizinhas e um salto só onde há mais de uma página', () => {
  const pages = (current, count) => plain(pageNumbers(current, count));
  assert.deepEqual(pages(1, 407), [1, 2, 0, 407]);
  assert.deepEqual(pages(4, 407), [1, 2, 3, 4, 5, 0, 407]);
  assert.deepEqual(pages(6, 407), [1, 0, 5, 6, 7, 0, 407]);
  assert.deepEqual(pages(404, 407), [1, 0, 403, 404, 405, 406, 407]);
  assert.deepEqual(pages(1, 4), [1, 2, 3, 4]);
});

test('o jogo sem ficha recebe a capa pelo bloco do endereço dele, que a página e a busca calculam igual', async () => {
  const slugs = ['hades-switch', 'special-costume-for-hades-70050000012345-switch', 'com-ficha-switch', 'ficha-sem-capa-switch-2', 'jogo-xbox'];
  const covers = [
    'com-ficha-switch\tswitch/70010000000001/aaa', 'ficha-sem-capa-switch-2\tswitch2/70010000000002/bbb',
    'fora-da-busca-switch\tswitch/70010000000003/ccc', 'hades-switch\tswitch/70010000033131/dbc8',
    'special-costume-for-hades-70050000012345-switch\tswitch/70050000012345/eee', '',
  ].join('\n');
  const blocks = catalogCoverBlocks(covers, slugs);
  assert.equal(blocks.length, catalogBlockCount);
  // O jogo com ficha também entra, para a lista de quem a pessoa segue. Quem está fora da busca não ocupa espaço.
  assert.deepEqual(Object.assign({}, ...blocks), {
    'hades-switch': 'switch/70010000033131/dbc8', 'special-costume-for-hades-70050000012345-switch': 'switch/70050000012345/eee',
    'com-ficha-switch': 'switch/70010000000001/aaa', 'ficha-sem-capa-switch-2': 'switch2/70010000000002/bbb',
  });

  // A busca pede o bloco pelo mesmo número e monta o endereço da Nintendo nas duas larguras.
  const requested = [];
  const window = {};
  let offline = false;
  const document = {
    createElement: () => ({ remove() {} }),
    head: { append(script) {
      const block = script.src.match(/^\.\/capas\/(c?\d+)\.js\?v=7$/)[1];
      requested.push(block);
      if (offline) return script.onerror();
      (window.zexyCovers ??= {})[block] = block.startsWith('c') ? blocks[Number(block.slice(1))] : { 'oferta-switch': 'switch/70010000000009/fff' };
      script.onload();
    } },
  };
  const { createCoverLoader, catalogBlock: blockInSearch } = runInNewContext(source + '\n({ createCoverLoader, catalogBlock })', { window, document });
  const coverAt = createCoverLoader({ release: 7, size: pageSize });
  for (const slug of ['hades-switch', 'special-costume-for-hades-70050000012345-switch', 'ficha-sem-capa-switch-2']) {
    assert.equal(blockInSearch(slug), catalogBlock(slug), slug);
    assert.ok(Object.hasOwn(blocks[catalogBlock(slug)], slug), slug);
  }
  const address = 'https://assets.nintendo.com/image/upload/c_limit,w_';
  assert.deepEqual(plain(await coverAt({ slug: 'hades-switch' })), {
    cover: `${address}768,q_auto,f_auto/store/software/switch/70010000033131/dbc8`,
    smallCover: `${address}384,q_auto,f_auto/store/software/switch/70010000033131/dbc8`,
  });
  assert.deepEqual(requested, [`c${catalogBlock('hades-switch')}`]);
  // O jogo em oferta continua no bloco da posição dele na vitrine.
  assert.ok((await coverAt({ slug: 'oferta-switch', position: pageSize * 2 + 1 })).cover.endsWith('/switch/70010000000009/fff'));
  assert.equal(requested.at(-1), '2');
  await assert.rejects(coverAt({ slug: 'jogo-xbox' }), /Capa indisponível/);

  // O arquivo que falhou não é pedido de novo logo em seguida, a cada pausa na digitação.
  offline = true;
  const before = requested.length;
  await assert.rejects(coverAt({ slug: 'oferta-switch', position: pageSize * 5 }), /Capas indisponíveis/);
  await assert.rejects(coverAt({ slug: 'oferta-switch', position: pageSize * 5 }), /Capas indisponíveis/);
  assert.equal(requested.length, before + 1);
});
