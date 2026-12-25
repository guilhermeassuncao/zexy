import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeIndexedOffers, catalogCovers, gamesWithoutPage, readCatalog } from '../scripts/promocoes.mjs';

// Imita a busca da Nintendo: mil produtos por consulta, contagem exata só nos grupos menores, e o produto
// sem preço fora de qualquer filtro de preço.
function fakeIndex(records, exactUpTo = 3000) {
  const requests = [];
  const values = (record, facet) => [record[facet]].flat().filter(value => value != null).map(String);
  const matches = (record, clause) => {
    const numeric = clause.match(/^price\.regPrice (>=|<) ([\d.]+)$/);
    if (numeric) {
      const price = record.price.regPrice;
      return price != null && (numeric[1] === '<' ? price < Number(numeric[2]) : price >= Number(numeric[2]));
    }
    const [, not, facet, value] = clause.match(/^(NOT )?(\w+):(".*")$/);
    return values(record, facet).includes(JSON.parse(value)) !== Boolean(not);
  };
  async function query({ filters, facets, hitsPerPage }) {
    requests.push(filters);
    const found = records.filter(record => !filters || filters.split(' AND ').every(clause => matches(record, clause)));
    const counts = {};
    for (const facet of facets ?? []) {
      counts[facet] = {};
      for (const record of found) for (const value of values(record, facet)) counts[facet][value] = (counts[facet][value] ?? 0) + 1;
    }
    const exact = found.length <= exactUpTo;
    return { hits: found.slice(0, hitsPerPage), nbHits: exact ? found.length : found.length + 37, nbPages: 1, exhaustiveNbHits: exact, facets: counts };
  }
  return { query, requests };
}

const product = (id, fields) => ({ objectID: String(id), platform: 'Nintendo Switch', hasDlc: false, priceRange: 'R$ 0,01 - R$ 49,99',
  contentRatingCode: 'L', price: { regPrice: 19.99 }, ...fields });
const ids = list => list.map(record => record.objectID).sort();
const many = (length, first, fields) => Array.from({ length }, (_, i) => product(first + i, fields(i)));

test('o catálogo inteiro é lido em partes de até mil, com o produto sem preço e o de graça', async () => {
  const records = [
    // Milhares de jogos pagos na mesma faixa só se repartem pelo preço.
    ...many(4000, 0, i => ({ price: { regPrice: (199 + i % 900 * 5) / 100 }, hasDlc: i % 2 === 0 })),
    ...many(300, 10000, () => ({ platform: 'Nintendo Switch 2', priceRange: 'R$ 250+', price: { regPrice: 99999.99 } })),
    // Mais de mil de graça, com o mesmo preço: sobra a característica.
    ...many(1300, 20000, i => ({ priceRange: 'Gratuito', price: { regPrice: 0 }, hasDlc: i % 2 === 0 })),
    // Sem preço: uns com faixa, outros sem faixa nenhuma. O filtro de preço não alcança nenhum deles.
    ...many(30, 30000, () => ({ priceRange: 'Gratuito', price: { regPrice: null } })),
    ...many(1100, 40000, i => ({ priceRange: null, price: { regPrice: null }, platform: i % 3 ? 'Nintendo Switch' : 'Nintendo Switch 2' })),
  ];
  const { query, requests } = fakeIndex(records);
  const read = await readCatalog(query, ['objectID']);
  assert.deepEqual(ids(read), ids(records));
  assert.ok(requests.length < 70, `${requests.length} consultas`);
});

test('o produto sem preço no meio de um grupo grande de pagos também é lido', async () => {
  const records = [
    ...many(1300, 0, i => ({ price: { regPrice: (199 + i % 900 * 5) / 100 }, availability: 'Já disponível' })),
    ...many(200, 5000, i => ({ price: { regPrice: null }, availability: i % 2 ? 'Em breve' : null, gameGenreLabels: ['Ação', 'Aventura'] })),
  ];
  const read = await readCatalog(fakeIndex(records).query, ['objectID']);
  assert.deepEqual(ids(read), ids(records));
});

test('a contagem aproximada de um grupo grande não basta: ele se reparte até a conta fechar', async () => {
  const records = many(4000, 0, i => ({ price: { regPrice: (199 + i % 900 * 5) / 100 }, contentRatingCode: i % 2 ? 'L' : 'E12' }));
  const { query, requests } = fakeIndex(records);
  const read = await readCatalog(query, ['objectID']);
  assert.deepEqual(ids(read), ids(records));
  assert.ok(requests.some(filters => /contentRatingCode:"E12"$/.test(filters)));
  // Sem nada que reparta o grupo, não há como provar que ninguém ficou de fora.
  const same = many(4000, 0, i => ({ price: { regPrice: (199 + i % 900 * 5) / 100 } }));
  await assert.rejects(readCatalog(fakeIndex(same).query, ['objectID']), /excedeu o limite/);
});

test('um grupo que nada reparte interrompe a leitura, em vez de sair pela metade', async () => {
  // Com o mesmo preço.
  await assert.rejects(readCatalog(fakeIndex(many(1200, 0, () => ({}))).query, ['objectID']), /excedeu o limite/);
  // Sem preço nenhum, e sozinhos ou junto de um grupo de pagos.
  const unpriced = many(1200, 5000, () => ({ priceRange: null, price: { regPrice: null } }));
  await assert.rejects(readCatalog(fakeIndex(unpriced).query, ['objectID']), /excedeu o limite/);
  const mixed = [...many(1300, 0, i => ({ price: { regPrice: (199 + i % 900 * 5) / 100 } })), ...many(1200, 5000, () => ({ price: { regPrice: null } }))];
  await assert.rejects(readCatalog(fakeIndex(mixed).query, ['objectID']), /excedeu o limite/);
});

test('a capa do catálogo guarda só o fim do endereço, e o jogo erótico fica sem capa', () => {
  const image = 'store/software/switch/70010000033131/dbc8c55a21688b44';
  const covers = catalogCovers([
    { urlKey: 'hades-switch', title: 'Hades', productImage: image, softwarePublisher: 'Supergiant Games' },
    { urlKey: 'jogo-switch-2', title: 'Jogo', productImage: 'store/software/switch2/70010000105526/4ea19bfc' },
    { urlKey: 'very-scary-game-switch', title: 'Very Scary Game', productImage: image, softwarePublisher: '17Studio' },
    { urlKey: 'hentai-girls-office-romance-switch', title: 'Office Romance', productImage: image },
    { urlKey: 'sem-imagem-switch', title: 'Sem imagem', productImage: null },
    { urlKey: 'fora-da-pasta-switch', title: 'Fora', productImage: 'store/software/switch/../../outro' },
    { urlKey: 'outro-endereco-switch', title: 'Outro', productImage: 'https://example.com/a.png' },
    { urlKey: 'aplicativo-ios', title: 'Aplicativo', productImage: image },
  ]);
  assert.deepEqual([...covers], [
    ['hades-switch', 'switch/70010000033131/dbc8c55a21688b44'],
    ['jogo-switch-2', 'switch2/70010000105526/4ea19bfc'],
  ]);
});

test('o jogo da própria Nintendo sem ficha é reconhecido mesmo a preço cheio', () => {
  const zelda = { nsuid: '70010000130792', title: 'The Legend of Zelda™: Ocarina of Time™', urlKey: 'ocarina-switch-2', platform: 'Nintendo Switch 2',
    softwarePublisher: 'Nintendo', gameGenreLabels: ['Aventura'], releaseDate: '2026-11-05T00:00:00.000Z', eshopDetails: { currency: 'BRL', regularPrice: 329.9, isPurchasable: true } };
  const records = [zelda,
    { ...zelda, nsuid: '70010000000002', urlKey: 'com-ficha-switch', platform: 'Nintendo Switch' },
    { ...zelda, nsuid: '70050000000003', urlKey: 'passe-switch-2', eshopDetails: { productType: 'ADD_ON_CONTENT' } },
    { ...zelda, nsuid: '70010000000004', urlKey: 'melhoria-switch-2', topLevelFilters: ['Pacote de melhoria'] },
    { ...zelda, nsuid: '70010000000005', urlKey: 'so-para-quem-assina-switch-2', requiresSubscription: true }];
  assert.deepEqual(gamesWithoutPage(records, { 'com-ficha-switch': {} }), [{
    slug: 'ocarina-switch-2', id: '70010000130792', title: 'The Legend of Zelda: Ocarina of Time', platform: 'Switch 2',
    url: 'https://www.nintendo.com/pt-br/store/products/ocarina-switch-2/', cover: null, publisher: 'Nintendo', genres: ['Aventura'], category: 'game',
    details: { released: '2026-11-05' },
  }]);
  assert.equal(activeIndexedOffers(records).size, 0, 'sem desconto, ele não entra nas ofertas');
});
