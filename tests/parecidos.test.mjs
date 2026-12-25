import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchTags } from '../scripts/marcas.mjs';
import { ageOf, commonLabel, company, looseKey, sameMaker, seriesKey, similarIn, suits, threeTags, usefulTags } from '../src/lib/parecidos.js';
import { headingName, plainName, publicOf, summaryName, worthOf } from '../src/lib/vale-a-pena.js';

const tags = { souls: ['Soulslike', 'Fantasia Sombria'], 'souls ii': ['Soulslike', 'Fantasia Sombria'], 'souls iii': ['Soulslike', 'Fantasia Sombria'], 'souls iv': ['Soulslike', 'Fantasia Sombria'],
  outro: ['Soulslike', 'Fantasia Sombria', 'Mundo Aberto'], 'outro remastered': ['Soulslike', 'Fantasia Sombria', 'Mundo Aberto'], fazenda: ['Simulador Rural', 'Relaxante'], corrida: ['Corrida'], vazio: [] };
const entry = (name, extra = {}) => ({ slug: `${name.replaceAll(' ', '-')}-steam`, name, title: name, category: 'game', ...extra });
const find = similarIn(Object.keys(tags).map(name => entry(name)), name => tags[name] ?? []);

test('os parecidos têm marcas em comum, sem o próprio jogo, sem a versão refeita dele e com no máximo dois da mesma série', () => {
  assert.deepEqual(find('souls').map(({ slug }) => slug), ['souls-ii-steam', 'souls-iii-steam', 'outro-steam']);
  assert.deepEqual(find('souls')[0].common.toSorted(), ['Fantasia Sombria', 'Soulslike']);
  assert.ok(find('outro').every(({ slug }) => slug !== 'outro-remastered-steam'));
  assert.deepEqual(find('corrida'), []);
  assert.deepEqual(find('vazio'), []);
  assert.deepEqual(find('fora do site'), []);
});

test('entre dois iguais, vem o mais conhecido, e a edição comum representa o jogo', () => {
  const same = { a: ['Corrida', 'Direção'], b: ['Corrida', 'Direção'], c: ['Corrida', 'Direção'], d: ['Terror'] };
  const near = similarIn([entry('a'), entry('b', { count: 20 }), { ...entry('c', { count: 90000 }), slug: 'c-deluxe-steam', title: 'C Deluxe Edition' }, entry('c', { count: 90000 }), entry('d')], name => same[name]);
  assert.deepEqual(near('a').map(({ slug }) => slug), ['c-steam', 'b-steam']);
});

test('as marcas viram palavras comuns, e as que não dizem nada ficam de fora', () => {
  assert.deepEqual(usefulTags(['Um Jogador', 'Terror', '3D', 'Nudez', 'Zumbis']), ['Terror', 'Zumbis']);
  assert.equal(commonLabel(['RPG de Ação', 'Impiedoso', 'Quebra-Cabeça']), 'RPG de ação, desafio alto e quebra-cabeça');
  assert.equal(commonLabel(['Plataforma 2D', 'Tiro em Primeira Pessoa (FPS)']), 'Plataforma 2D e tiro em primeira pessoa');
  assert.equal(looseKey('the witcher 3 wild hunt remastered'), 'the witcher 3 wild hunt');
});

test('as marcas da Steam vão para o jogo de mesmo nome, com o estúdio e a editora', () => {
  const item = (name, count, developer) => ({ name, tags: [1, 2, 3, 4, 5].map(tagid => ({ tagid, weight: tagid })), reviews: { summary_filtered: { review_count: count, percent_positive: 90 } },
    basic_info: { developers: [{ name: developer }] } });
  const games = matchTags([item('Prey', 50, 'Outro'), item('Prey', 9000, 'Arkane Studios'), item('Fora', 9000, 'X'), item('Pouco', 3, 'X'), item('The Witcher 3: Wild Hunt — Remastered', 800, 'CD PROJEKT RED')],
    new Set(['prey', 'pouco', 'the witcher 3 wild hunt']));
  assert.deepEqual(games, { prey: { marcas: [5, 4, 3, 2, 1], gostaram: 90, analises: 9000, empresas: ['arkane'] },
    'the witcher 3 wild hunt': { marcas: [5, 4, 3, 2, 1], gostaram: 90, analises: 800, empresas: ['cdprojektred'] } });
});

test('a nota da Steam só vale quando a empresa é a mesma ou o jogo é muito conhecido, e os nomes repetidos ficam de fora', () => {
  assert.equal(sameMaker([company('Bandai Namco Entertainment Inc.')], ['BANDAI NAMCO']), true);
  assert.equal(sameMaker([company('2K')], [undefined, '2K Games']), true);
  assert.equal(sameMaker([company('EA')], ['Realmforge Studios']), false);
  const game = (analises, ...empresas) => ({ marcas: [1], gostaram: 80, analises, empresas });
  const data = { seven: game(1442, 'foolstheory'), terraria: game(1257002, 'relogic'), 'resident evil 4': game(198000, 'capcom'), 'resident evil 4 2005': game(80000, 'capcom') };
  const of = (slug, title, ...makers) => publicOf(data, { slug, title, makers })?.analises;
  const checked = (slug, title, ...makers) => publicOf(data, { slug, title, makers })?.confere;
  // Seven, no Switch, é um quebra-cabeça de outra empresa.
  assert.equal(of('seven-switch', 'Seven', 'Max Interactive Studio'), undefined);
  assert.equal(checked('seven-xbox', 'Seven', undefined, "Fool's Theory"), true);
  // Outra editora em um jogo pouco conhecido: as marcas servem para achar os parecidos, e a nota não aparece.
  assert.equal(of('seven-xbox', 'Seven', 'Ratalaika Games'), 1442);
  assert.equal(checked('seven-xbox', 'Seven', 'Ratalaika Games'), false);
  assert.equal(checked('terraria-switch', 'Terraria', '505 Games'), true);
  // O Resident Evil 4 do primeiro Switch é o de 2005, com o nome igual ao do novo.
  assert.equal(of('resident-evil-4-switch', 'resident evil 4', 'CAPCOM'), 80000);
  assert.equal(of('resident-evil-4-steam', 'Resident Evil 4', 'CAPCOM'), 198000);
  assert.equal(headingName('resident evil 4', 'resident-evil-4-switch'), 'Resident Evil 4 (2005)');
  assert.equal(plainName('Call of Duty: Modern Warfare 4 - Edição Cofre'), 'call of duty modern warfare 4');
});

test('um jogo chamado Constructor não derruba a montagem do site', () => {
  // Todo objeto do JavaScript responde por "constructor".
  for (const title of ['Constructor', 'Constructor HD', 'toString', 'valueOf']) {
    assert.equal(worthOf(title), undefined, title);
    assert.equal(publicOf({ halo: { marcas: [1], gostaram: 80, analises: 100, empresas: [] } }, { slug: 'x-xbox', title, makers: ['Deep Silver'] }), undefined, title);
    assert.equal(typeof plainName(title), 'string');
    assert.equal(typeof company(title), 'string');
  }
  const item = { name: 'Constructor', tags: [1, 2, 3, 4, 5].map(tagid => ({ tagid, weight: tagid })), reviews: { summary_filtered: { review_count: 90, percent_positive: 80 } } };
  assert.equal(matchTags([item], new Set(['constructor'])).constructor.analises, 90);
});

test('a ficha de criança não mostra jogo de adulto, e jogo erótico só aparece na ficha de outro', () => {
  const game = (age, ...raw) => ({ ...entry('x'), age, raw });
  const [kids, tenYears, teens] = [game(0, 'Super-Heróis'), game(10, 'Mundo Aberto'), game(14, 'Mundo Aberto')];
  assert.equal(suits(kids, game(18, 'Super-Heróis')), false);
  assert.equal(suits(kids, game(16, 'Super-Heróis')), false);
  assert.equal(suits(kids, game(12, 'Super-Heróis')), true);
  assert.equal(suits(tenYears, game(16, 'Mundo Aberto')), true);
  assert.equal(suits(tenYears, game(18, 'Mundo Aberto')), false);
  assert.equal(suits(teens, game(18, 'Mundo Aberto')), true);
  assert.equal(suits(game(undefined, 'Mundo Aberto'), game(18, 'Mundo Aberto')), true, 'sem a idade, nada muda');
  // A Steam não classifica uns jogos antigos. Sem a idade em loja nenhuma, valem as marcas.
  assert.equal(suits(tenYears, game(undefined, 'Violência Detalhada', 'Crime')), false);
  assert.equal(suits(kids, game(undefined, 'Quebra-Cabeça')), true);
  // Sem a idade e sem as marcas, ninguém sabe se ele serve.
  assert.deepEqual([kids, tenYears, teens].map(from => suits(from, game(undefined))), [false, false, true]);
  // O EA FC e o NBA 2K têm 18 anos pelas compras.
  assert.equal(suits(game(0, 'Futebol'), game(18, 'Futebol', 'Esportes')), true);
  // Na eShop, estes têm 12 ou 14 anos, e a idade sozinha não os seguraria.
  assert.equal(suits(teens, game(14, 'Hentai', 'Anime')), false);
  assert.equal(suits(game(18, 'Hentai'), game(18, 'Hentai')), true);
  assert.equal(suits(kids, game(12, 'Nudez', 'Anime')), false);
  assert.equal(suits(teens, game(18, 'Nudez', 'Mundo Aberto')), true);
  for (const [text, age] of [['Livre', 0], ['Livre para todos os públicos', 0], ['14 anos', 14], ['Não recomendado para menores de dez anos', 10], ['Não recomendado para menores de dezoito anos', 18], [undefined, undefined]]) assert.equal(ageOf(text), age, text);
});

test('em jogo de criança, a marca de terror só vale quando é das primeiras', () => {
  const joke = ['Terror Psicológico', 'Cuidados', 'Educativo'];
  assert.deepEqual(usefulTags(joke, 0), ['Cuidados', 'Educativo']);
  assert.deepEqual(usefulTags(joke, 14), joke);
  assert.deepEqual(usefulTags(['Terror', ...joke], 0), ['Terror', ...joke]);
});

test('quem só tem em comum o jeito de jogar junto não é parecido', () => {
  const same = { tetris: ['Cooperativo Local', 'Competitivo', 'Para Toda a Família', 'Quebra-Cabeça', 'Relaxante'], futebol: ['Cooperativo Local', 'Competitivo', 'Para Toda a Família', 'Futebol'], blocos: ['Quebra-Cabeça', 'Relaxante'], outro: ['Tiro', 'Futebol'] };
  assert.deepEqual(similarIn(Object.keys(same).map(name => entry(name)), name => same[name])('tetris').map(({ slug }) => slug), ['blocos-steam']);
});

test('dois jogos feitos para jogar em dupla continuam parecidos quando têm mais em comum', () => {
  const duo = ['Cooperativo On-line', 'Cooperativo Local', 'Tela Dividida', 'Plataforma 3D', 'Comovente'];
  const near = similarIn([entry('it takes two'), entry('split fiction'), entry('corrida')], name => name === 'corrida' ? ['Corrida'] : duo);
  assert.deepEqual(near('it takes two').map(({ slug }) => slug), ['split-fiction-steam']);
  // Em A Way Out, a dupla é o jogo inteiro, e só isso já aproxima os dois.
  const only = duo.slice(0, 3);
  const raw = { 'a way out': only, 'it takes two': only, futebol: ['Futebol', 'Esportes', 'Simulação', 'Arcade', ...only] };
  const pairs = similarIn(Object.keys(raw).map(name => entry(name, { raw: raw[name] })), () => only);
  assert.deepEqual(pairs('a way out').map(({ slug }) => slug), ['it-takes-two-steam']);
});

test('a coletânea que já traz o jogo não aparece na ficha dele, e Pokémon conta como uma série só', () => {
  const names = ['pokemon sword', 'pokemon shield', 'pokemon sword and pokemon shield double pack', 'pokemon scarlet', 'pokemon violet', 'nexomon', 'mass effect', 'mass effect 2', 'mass effect 3', 'outra galaxia'];
  const tagsFor = name => name.startsWith('mass') || name.startsWith('outra') ? ['Ópera Espacial', 'Exploração'] : ['Coleção de Criaturas', 'JRPG'];
  const near = similarIn(names.map(name => entry(name)), tagsFor);
  const of = (name, slug) => near(name, slug).map(({ slug }) => slug);
  assert.ok(!of('pokemon sword').includes('pokemon-sword-and-pokemon-shield-double-pack-steam'));
  assert.equal(of('pokemon sword').filter(slug => slug.startsWith('pokemon')).length, 2);
  assert.ok(of('pokemon sword').includes('nexomon-steam'));
  assert.equal(seriesKey('pokemon legends arceus'), 'pokemon');
  // A Legendary Edition tem o nome do primeiro jogo e traz os três. Na ficha do primeiro, os outros dois podem aparecer.
  assert.deepEqual(of('mass effect', 'mass-effect-legendary-edition-steam'), ['outra-galaxia-steam']);
  assert.ok(of('mass effect', 'mass-effect-steam').includes('mass-effect-2-steam'));
});

test('o que os jogos têm em comum não repete a mesma ideia', () => {
  assert.deepEqual(threeTags(['Cooperativo', 'Cooperativo On-line', 'Terror', 'Tiro']), ['Cooperativo On-line', 'Terror', 'Tiro']);
  assert.deepEqual(threeTags(['Terror Psicológico', 'Terror', 'Zumbis', 'Sobrevivência', 'Tiro']), ['Terror Psicológico', 'Zumbis', 'Sobrevivência']);
  assert.equal(commonLabel(['Corredor', 'Em Grupos']), 'Corrida sem fim e jogo de festa');
});

test('a ficha do Resident Evil 4 de 2005 usa o resumo dele', () => {
  assert.equal(summaryName('resident evil 4', 'resident-evil-4-switch'), 'resident evil 4 2005');
  assert.equal(summaryName('Resident Evil 4', 'resident-evil-4-steam'), 'resident evil 4');
});
