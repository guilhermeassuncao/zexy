import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { filterGenres, minimumGames, saleThemes, switchGuide, themeLinkGroups, themeLinks, themeOffers } from '../src/lib/temas.js';

const history = (ending, genres) => Array.from({ length: minimumGames }, (_, i) => [`${genres.join('-')}-${i}${ending}`, { genres }]);
const paths = themes => themes.map(theme => theme.path.slice('/promocoes/'.length, -1));
const find = (themes, slug) => themes.find(theme => theme.slug === slug);
const offer = values => ({ platform: 'Switch', genres: [], price: 100, discount: 10, ...values });

test('cada gênero com jogos suficientes ganha uma página, com endereço sem acento', () => {
  const themes = saleThemes(Object.fromEntries([...history('', ['Quebra-cabeça']), ...history('', ['RPG']), ['raro', { genres: ['Fliperama'] }], ['sem', {}]]));
  assert.deepEqual(paths(themes), ['switch-2', 'switch', 'switch-ate-20-reais', 'switch-maiores-descontos', 'quebra-cabeca', 'rpg']);
  assert.equal(find(themes, 'quebra-cabeca').title, 'Jogos de quebra-cabeça em promoção no Switch');
  const offers = [offer({ genres: ['RPG'] }), offer({ platform: 'Switch 2' })];
  assert.deepEqual(themeOffers(find(themes, 'rpg'), offers), [offers[0]]);
  assert.deepEqual(themeOffers(find(themes, 'switch-2'), offers), [offers[1]]);
  assert.deepEqual(themeOffers(find(themes, 'switch'), offers), [offers[0]]);
});

test('o Xbox tem as próprias páginas, e um jogo de uma loja não entra na da outra', () => {
  const themes = saleThemes(Object.fromEntries([...history('-switch', ['Ação']), ...history('-xbox', ['Ação e aventura', 'Jogos de mesa'])]));
  assert.deepEqual(paths(themes), ['switch-2', 'switch', 'switch-ate-20-reais', 'switch-maiores-descontos', 'acao',
    'xbox', 'xbox-ate-20-reais', 'xbox-ate-50-reais', 'xbox-maiores-descontos', 'xbox-acao-e-aventura', 'xbox-jogos-de-mesa']);
  assert.equal(find(themes, 'xbox-jogos-de-mesa').title, 'Jogos de mesa em promoção no Xbox');
  const offers = [offer({ genres: ['Ação', 'Aventura'] }), offer({ platform: 'Xbox', genres: filterGenres(['Ação e aventura']) })];
  assert.deepEqual(themeOffers(find(themes, 'acao'), offers), [offers[0]]);
  assert.deepEqual(themeOffers(find(themes, 'xbox-acao-e-aventura'), offers), [offers[1]]);
  assert.deepEqual(themeOffers(find(themes, 'xbox'), offers), [offers[1]]);
});

test('as páginas de preço e de desconto respeitam o limite do título', () => {
  const themes = saleThemes(Object.fromEntries(history('-steam', ['Ação'])));
  const offers = [offer({ platform: 'Steam', price: 20, discount: 74 }), offer({ platform: 'Steam', price: 20.01, discount: 75 }),
    offer({ platform: 'Steam', price: 50.01, discount: 90 }), offer({ price: 1, discount: 99 })];
  assert.deepEqual(themeOffers(find(themes, 'steam-ate-20-reais'), offers), [offers[0]]);
  assert.deepEqual(themeOffers(find(themes, 'steam-ate-50-reais'), offers), [offers[0], offers[1]]);
  assert.deepEqual(themeOffers(find(themes, 'steam-maiores-descontos'), offers), [offers[1], offers[2]]);
});

test('o guia de até R$ 50 aparece uma vez, no menu do Switch', () => {
  const links = themeLinks(saleThemes(Object.fromEntries([...history('-switch', ['Ação']), ...history('-xbox', ['Ação'])])));
  assert.deepEqual(links.filter(link => link.label === 'Até R$ 50').map(link => link.path), [switchGuide, '/promocoes/xbox-ate-50-reais/']);
});

test('os grupos do menu trazem todos os links, uma vez cada, na mesma ordem', () => {
  const themes = saleThemes(Object.fromEntries(history('-switch', ['Ação', 'RPG'])));
  const groups = themeLinkGroups(themes);
  assert.deepEqual(groups.flatMap(group => group.links), themeLinks(themes));
  assert.deepEqual(groups.map(group => [group.title, group.links.map(link => link.label)]), [
    ['Plataforma', ['Switch 2', 'Switch']], ['Preço e desconto', ['Até R$ 20', 'Até R$ 50', '75% ou mais']], ['Gênero', ['Ação', 'RPG']],
  ]);
});

test('o link para a vitrine usa os mesmos nomes e valores de filtro que ela lê', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const [portal, filters] = ['../public/portal.js', '../src/components/OfferFilters.astro'].map(read);
  const themes = saleThemes(Object.fromEntries(history('-xbox', ['Ação'])));
  const search = slug => new URLSearchParams(find(themes, slug).search);
  assert.equal(search('xbox').get('console'), 'Xbox');
  assert.equal(search('xbox-acao').get('genero'), 'Ação');
  assert.match(portal, /platform: 'console', discount: 'desconto', genre: 'genero'.*price: 'preco'/);
  // A volta da ficha para a vitrine leva os mesmos nomes. Um filtro novo esquecido ali se perderia no caminho.
  const names = [...portal.match(/const filterParams = \{([^}]+)\}/)[1].matchAll(/'(\w+)'/g)].map(match => match[1]);
  const kept = [...read('../public/jogo.js').match(/for \(const name of \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map(match => match[1]);
  assert.deepEqual(kept.toSorted(), [...names, 'busca', 'ordem', 'pagina'].toSorted());
  for (const limit of [20, 50]) {
    assert.equal(search(`xbox-ate-${limit}-reais`).get('preco'), String(limit));
    assert.ok(filters.includes(`['${limit}', 'Até R$ ${limit}']`));
  }
  // O desconto mínimo da página é uma das opções do filtro da vitrine. Outro valor ela ignoraria.
  const discount = search('xbox-maiores-descontos').get('desconto');
  assert.equal(search('xbox-maiores-descontos').toString(), `console=Xbox&desconto=${discount}`);
  assert.equal(find(themes, 'xbox-maiores-descontos').minDiscount, Number(discount));
  assert.ok(filters.includes(`['${discount}', '${discount}% ou mais']`));
  assert.match(portal, /game\.discount >= Number\(selection\.discount\)/);
});
