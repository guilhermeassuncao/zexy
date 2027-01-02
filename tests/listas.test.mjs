import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { compactList } from '../src/lib/busca.js';
import { gameKey } from '../src/lib/comparar.js';
import { summaryKey } from '../src/lib/detalhes.js';
import { filterGroups } from '../src/lib/filtros.js';
import { bestGames, byFame, dubbedGames, inGamePass, inPortuguese, letterOrder, lightGames, lists, listTabs, mostBest, playModes, playTogether, waitingFor } from '../src/lib/listas.js';
import { platformOf } from '../src/lib/lojas.js';
import { descriptionLimit, siteTitle, titleLimit } from '../src/lib/seo.js';

const read = file => JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
/** Um catálogo pequeno: cada jogo é [título, dados da loja, resto da ficha]. */
const catalog = (games, rest = {}) => ({
  editions: Object.fromEntries(Object.entries(games).map(([slug, [title, , more]]) => [slug, { id: slug, title, category: 'game', ...more }])),
  facts: Object.fromEntries(Object.entries(games).map(([slug, [, facts]]) => [slug, { id: slug, ...facts }])),
  scores: {}, dubbed: new Set(), coop: new Set(), today: '2026-12-25', ...rest,
});
const slugs = picks => picks.map(({ slug }) => slug);
const votes = (count, percent = 97) => ({ rating: { percent, count } });

test('o mesmo jogo em três lojas não abre a lista com três cartões iguais', () => {
  const games = catalog({
    'grande-steam': ['Grande', votes(900_000)], 'grande-xbox': ['Grande', {}], 'grande-switch': ['Grande', {}],
    'medio-steam': ['Médio', votes(500_000)], 'medio-switch': ['Médio', {}], 'pequeno-steam': ['Pequeno', votes(300_000)],
  });
  const order = slugs(byFame(Object.keys(games.editions).map(slug => ({ slug, note: '' })), games));
  assert.equal(new Set(order.slice(0, 3).map(slug => games.editions[slug].title)).size, 3, order.join(' '));
  assert.equal(new Set(order.slice(0, 2).map(platformOf)).size, 2, 'as plataformas se alternam');
  assert.equal(order.length, 6, 'nenhuma versão some');
});

test('por letra: os conhecidos na frente, cada nome uma vez e a DLC no fim', () => {
  const games = catalog({
    'vagalume-switch': ['Vagalume', {}], 'vento-dlc-steam': ['Vento: Roupas', votes(900_000), { category: 'dlc' }],
    'vento-deluxe-steam': ['Vento Edição Deluxe', votes(500_000)], 'vento-switch': ['Vento™', {}], 'vulto-xbox': ['Vulto', votes(80_000)],
    'veu-switch': ['Véu', {}, { chosen: true }], 'veu-steam': ['Véu', votes(300)], 'vila-switch': ['Vila', {}, { chosen: true }], 'voo-switch': ['Voo', {}],
  }, { scores: { 'voo-switch': { nota: 95, analises: 4 } } });
  const { slugs: order, names, total } = letterOrder(Object.keys(games.editions), games);
  assert.deepEqual(names, ['Vulto', 'Vento', 'Vila', 'Véu'], 'sem quem ninguém mostra que é conhecido, sem a marca e sem a edição');
  assert.deepEqual(order.slice(-1), ['vento-dlc-steam']);
  assert.ok(order.indexOf('vagalume-switch') > order.indexOf('vulto-xbox'));
  assert.deepEqual([order.length, total], [9, 6]);
});

test('jogar junto: a loja diz o coop, e na Nintendo vale a outra loja ou a conferência', () => {
  const games = catalog({
    'dupla-xbox': ['Dupla', { same: 2, coop: ['same', 'online'] }], 'dupla-switch': ['Dupla', { same: 2 }],
    'corrida-switch': ['Corrida', { same: 4 }], 'conferido-switch': ['Conferido', { same: 4 }], 'longe-steam': ['Longe', { online: true, coop: ['online'] }],
    'festa-xbox': ['Festa', { same: 1000 }], 'sozinho-steam': ['Sozinho', { alone: true }],
  }, { coop: new Set(['conferido-switch']) });
  const found = Object.fromEntries(playTogether(games).map(({ slug, note, modes }) => [slug, [note, modes.join(' ')]]));
  assert.deepEqual(found, {
    'dupla-xbox': ['Coop, 2 no sofá', 'coop-tela coop-online tela'], 'dupla-switch': ['Coop, 2 no sofá', 'coop-tela tela'],
    'corrida-switch': ['Até 4 no sofá', 'tela tela-4'], 'conferido-switch': ['Coop, até 4 no sofá', 'coop-tela tela tela-4'],
    'longe-steam': ['Coop pela internet', 'coop-online'], 'festa-xbox': ['Multijogador no sofá', 'tela'],
  });
  const known = new Set(playModes.map(([value]) => value));
  assert.ok(Object.values(found).every(([, modes]) => modes.split(' ').every(mode => known.has(mode))), 'todo modo tem opção no filtro');
});

test('jogar junto: o número é de quem se ajuda, e não de quem disputa', () => {
  const games = catalog({
    'muitos-xbox': ['Muitos', { same: 8, coop: ['same'], coopSame: 4 }], 'muitos-switch': ['Muitos', { same: 8 }], 'historia-switch': ['História', { same: 8 }],
    'antigo-steam': ['Antigo', { coop: ['same'], group: true }], 'fora-xbox': ['Fora', { same: 4, coop: ['same'] }],
  }, { coop: new Set(['historia-switch']), coopPeople: { 'historia-switch': 2 }, hidden: new Set(['fora-xbox']) });
  const found = Object.fromEntries(playTogether(games).map(({ slug, note, modes }) => [slug, [note, modes.join(' ')]]));
  assert.deepEqual(found, {
    'muitos-xbox': ['Coop para 4, até 8 no sofá', 'coop-tela tela tela-4'], 'muitos-switch': ['Coop para 4, até 8 no sofá', 'coop-tela tela tela-4'],
    'historia-switch': ['Coop para 2, até 8 no sofá', 'coop-tela tela tela-4'], 'antigo-steam': ['Tem modo coop', ''],
  });
});

test('português: só o do Brasil, e a voz só depois de conferida', () => {
  const games = catalog({
    'brasil-switch': ['Brasil', { portuguese: true }], 'portugal-switch': ['Portugal', { european: true }], 'nenhum-steam': ['Nenhum', { portuguese: [] }],
    'dublado-steam': ['Dublado', { portuguese: ['menus', 'voz'] }], 'mudo-steam': ['Mudo', { portuguese: ['menus', 'legendas', 'voz'] }],
    'so-voz-xbox': ['Só Voz', { portuguese: ['voz'] }], 'dublado-xbox': ['Dublado', { portuguese: ['menus'] }],
  }, { dubbed: new Set(['dublado', 'so voz']) });
  assert.deepEqual(Object.fromEntries(inPortuguese(games).map(({ slug, note }) => [slug, note])), {
    'brasil-switch': 'Textos em português', 'dublado-steam': 'Voz e textos em português', 'mudo-steam': 'Textos em português', 'dublado-xbox': 'Textos em português',
  });
  assert.deepEqual(slugs(dubbedGames(games)).sort(), ['dublado-steam', 'so-voz-xbox'], 'a versão sem voz na loja não entra');
  assert.ok(slugs(dubbedGames({ ...games, voiced: new Set(['brasil-switch']) })).includes('brasil-switch'), 'no Switch, vale a conferência de cada um');
});

test('os melhores: pouca avaliação não passa na frente, e cada jogo aparece uma vez', () => {
  const games = catalog({
    'classico-steam': ['Clássico', votes(900_000, 97)], 'novo-steam': ['Novo', votes(12_000, 97)], 'raro-steam': ['Raro', votes(900, 100)],
    'classico-edicao-deluxe-steam': ['Clássico Deluxe Edition', votes(900_000, 97)], 'futuro-steam': ['Futuro', votes(50_000, 99), { released: '2027-01-10' }],
  });
  assert.deepEqual(bestGames(games, 'steam'), [{ slug: 'classico-steam', note: '1º · 97% gostaram' }, { slug: 'novo-steam', note: '2º · 97% gostaram' }]);
  assert.deepEqual([waitingFor(games, 'futuro-steam'), waitingFor(games, 'novo-steam')], ['2027-01-10', undefined]);
  // O pacote conferido à mão entra; o que ninguém conferiu, não.
  const nintendo = catalog({ 'a-switch': ['A', {}, { category: 'bundle' }], 'b-switch-2': ['B', {}], 'c-switch': ['C', {}], 'd-steam': ['D', { portuguese: true }, { category: 'bundle' }] },
    { scores: { 'a-switch': { nota: 90 }, 'b-switch-2': { nota: 97 } } });
  assert.deepEqual(inPortuguese(nintendo), []);
  assert.deepEqual(bestGames(nintendo, 'nintendo').map(({ note }) => note), ['1º · nota 97 da crítica', '2º · nota 90 da crítica']);
  // No Switch, fica a edição de nota maior. Nas outras lojas, a comum, mesmo quando a outra tem nome próprio.
  const editions = catalog({ 'e-switch-2': ['E', {}], 'e-switch': ['E', {}], 'g-xbox': ['G', { rating: { score: 4.8, count: 3000 } }],
    'g-expansao-xbox': ['G Expansão', { rating: { score: 4.8, count: 3100 } }], 'pacote-xbox': ['Pacote', { rating: { score: 5, count: 9000 } }] },
  { scores: { 'e-switch-2': { nota: 86 }, 'e-switch': { nota: 91 } }, sameAs: { 'g expansao': 'g' }, mixed: new Set(['pacote-xbox']) });
  assert.deepEqual(slugs(bestGames(editions, 'nintendo')), ['e-switch']);
  assert.deepEqual(slugs(bestGames(editions, 'xbox')), ['g-xbox']);
});

test('a página e o navegador leem a mesma lista', () => {
  const source = readFileSync(new URL('../public/seguindo.js', import.meta.url), 'utf8');
  const { expandOffers } = runInNewContext(source + '\n({ expandOffers })');
  const game = { price: 10, regularPrice: 20, endsAt: null, genres: [], category: 'game', plans: [], cover: './a.webp', smallCover: './a.webp' };
  const games = [{ ...game, slug: 'a-switch', title: 'A', note: 'Coop na mesma tela', modes: ['coop-tela', 'tela'] }, { ...game, slug: 'b-switch', title: 'B', note: 'Coop pela internet', modes: ['coop-online'] }];
  const read = JSON.parse(JSON.stringify(expandOffers(JSON.parse(JSON.stringify(compactList(games, 1))), '../../')));
  assert.deepEqual(read.map(({ note, modes }) => [note, modes]), games.map(({ note, modes }) => [note, modes]));
  const plain = compactList([{ ...game, slug: 'a-switch', title: 'A' }], 1);
  assert.ok(!('notes' in plain) && !('modes' in plain), 'a lista de A a Z continua do mesmo tamanho');
});

test('o filtro de jogar junto só existe na lista dele', () => {
  assert.ok(!filterGroups().some(({ key }) => key === 'mode'));
  assert.deepEqual(filterGroups({ tabs: listTabs.together }).find(({ key }) => key === 'mode').options.slice(1), playModes);
  assert.equal(filterGroups().find(({ key }) => key === 'discount').options[1][0], '25', 'na vitrine, tudo já está em promoção');
});

test('Game Pass: todo jogo diz o plano, e o que só vem em outra assinatura fica fora', () => {
  const games = catalog({ 'a-xbox': ['A', {}], 'b-xbox': ['B', {}], 'c-xbox': ['C', {}], 'd-xbox': ['D', {}], 'e-xbox': ['E', {}, { category: 'dlc' }] }, { plans: {
    'a-xbox': ['Game Pass Ultimate', 'Game Pass Premium', 'PC Game Pass'], 'b-xbox': ['Game Pass Ultimate', 'EA Play'], 'c-xbox': ['Ubisoft+'], 'e-xbox': ['Game Pass Ultimate'] } });
  assert.deepEqual(inGamePass(games).map(({ slug, note, modes }) => [slug, note, modes]), [
    ['a-xbox', 'No Ultimate, Premium e PC', ['Game Pass Premium', 'PC Game Pass']], ['b-xbox', 'Só no Ultimate', []]]);
});

test('PC fraco: até 4 GB, sem placa separada, e só com o que o estúdio informou', () => {
  const needs = {
    'intel-steam': ['4 GB', 'Intel HD 4000 ou GeForce GTX 560'], 'simples-steam': ['512 MB', 'Placa compatível com DirectX 9'], 'antiga-steam': ['2 GB', 'ATI Radeon X800, Nvidia 6600'],
    'placa-steam': ['4 GB', 'Nvidia GeForce GTX 660'], 'radeon-steam': ['4 GB', 'ATI Radeon HD 7750'], 'nova-steam': ['4 GB', 'Intel Iris Xe G7'], 'pesada-steam': ['8 GB', 'Intel HD 4000'],
    'video-steam': ['4 GB', '2 GB de memória de vídeo'], 'separada-steam': ['4 GB', 'Placa dedicada'], 'nada-steam': ['2 GB'],
  };
  const games = catalog(Object.fromEntries(Object.keys(needs).map(slug => [slug, [slug, {}]])),
    { needs: Object.fromEntries(Object.entries(needs).map(([id, [ram, video]]) => [id, { id, min: { ram, video } }])) });
  assert.deepEqual(Object.fromEntries(lightGames(games).map(({ slug, note, modes }) => [slug, [note, modes.join(' ')]])), {
    'intel-steam': ['Pede 4 GB de memória', ''], 'simples-steam': ['Pede 1 GB de memória', '1 2'], 'antiga-steam': ['Pede 2 GB de memória', '2'],
  });
});

test('os textos das listas cabem no resultado da busca', () => {
  assert.equal(new Set(lists.map(({ path }) => path)).size, lists.length);
  for (const { title, description, questions } of lists) {
    assert.ok(siteTitle(title).length <= titleLimit, title);
    assert.ok(description.length <= descriptionLimit, `${description.length}: ${description}`);
    assert.equal(questions.length, 4);
  }
});

const editions = { ...read('historico.json'), ...read('historico-xbox.json'), ...read('historico-steam.json') };

test('o que foi conferido à mão aponta para jogos que existem', () => {
  const { coopSwitch, notasSwitch, dublados, dubladosSwitch, pessoasNoCoop, mesmoJogo, pacotes, foraDasListas, foraDosMelhores } = read('listas.json');
  for (const name of Object.entries(mesmoJogo).flat()) assert.equal(summaryKey(name), name);
  for (const slug of [...coopSwitch, ...dubladosSwitch, ...Object.keys(pessoasNoCoop), ...pacotes, ...foraDasListas, ...foraDosMelhores, ...Object.keys(notasSwitch)]) assert.ok(['game', 'bundle'].includes(editions[slug]?.category), slug);
  for (const { nota } of Object.values(notasSwitch)) assert.ok(nota >= 80 && nota <= 100);
  assert.ok(Object.keys(notasSwitch).length >= mostBest, 'a lista promete os 100 melhores');
  assert.equal(new Set(dublados).size, dublados.length);
});

/** As chaves dos jogos em caixa que a página do PS5 conhece. */
const ps5Boxes = new Set([...readFileSync(new URL('../src/lib/guias/ps5.ts', import.meta.url), 'utf8').matchAll(/key: '([^']+)'/g)].map(([, key]) => key));

test('cada série tem tudo o que a página mostra, sem jogo repetido', () => {
  const kinds = ['principal', 'remake', 'remaster', 'derivado'];
  for (const [name, { resposta, comecar, jogos, pacotes = [], noPs5 = [], perguntas, fontes }] of Object.entries(read('series.json'))) {
    const all = [...jogos.flatMap(({ slugs }) => slugs), ...pacotes.flatMap(({ slugs }) => slugs)];
    assert.equal(new Set(all).size, all.length, `${name}: jogo repetido`);
    // O complemento não entra: quem compra só ele não consegue jogar.
    for (const slug of all) assert.ok(['game', 'bundle'].includes(editions[slug]?.category), `${name}: ${slug}`);
    for (const { titulo, ano, ano_versao: version, tipo, texto } of jogos) {
      assert.ok(kinds.includes(tipo) && texto && ano >= 1981 && (version === null || version >= ano), `${name}: ${titulo}`);
    }
    assert.ok(resposta && comecar.length === Math.min(3, jogos.length) && perguntas.length === 4 && fontes.length, name);
    assert.ok(jogos.length || noPs5.length, `${name}: página sem jogo nenhum`);
    for (const { chave, titulo, texto } of noPs5) assert.ok(ps5Boxes.has(chave) && titulo && texto, `${name}: ${titulo}`);
    for (const { slug } of comecar) assert.ok(jogos.some(({ slugs }) => slugs.includes(slug)), `${name}: ${slug}`);
  }
});

test('a série não diz que falta um jogo que a página do PS5 mostra em caixa', () => {
  assert.ok(ps5Boxes.has('demons-souls'));
  for (const [name, { faltam = [] }] of Object.entries(read('series.json'))) {
    for (const missing of faltam) assert.ok(!ps5Boxes.has(gameKey(missing.replace(/ \(\d{4}\)$/, '')).replaceAll(' ', '-')), `${name}: ${missing}`);
  }
});

test('a linha do tempo leva a fichas que existem e cabe no quadro', () => {
  for (const [name, { cronologia, jogos }] of Object.entries(read('series.json'))) {
    if (!cronologia) continue;
    const { titulo, texto, ramos } = cronologia;
    assert.ok(titulo && texto && ramos.length, name);
    // Com um caminho só, o nome dele repetiria o título. Com mais de um, cada um precisa dizer o que é.
    for (const { nome, texto: about } of ramos) assert.equal(Boolean(nome && about), ramos.length > 1, `${name}: ${nome}`);
    const own = new Set(jogos.flatMap(({ slugs }) => slugs));
    const games = ramos.flatMap(branch => branch.jogos);
    assert.equal(new Set(games.map(({ nome, ano }) => nome + ano)).size, games.length, `${name}: jogo repetido na linha do tempo`);
    for (const { nome, ano, onde, slug } of games) {
      assert.ok(nome && ano >= 1981 && ano <= 2027 && onde && onde.length <= 62, `${name}: ${nome}`);
      assert.ok(slug === null || own.has(slug) || editions[slug], `${name}: ${slug}`);
    }
  }
});

test('os melhores pela nota da crítica vêm em ordem, e todo jogo leva a algum lugar', () => {
  const { conferidoEm, lidasDepois, listas } = read('melhores.json');
  for (const day of [conferidoEm, ...Object.values(lidasDepois)]) assert.match(day, /^\d{4}-\d{2}-\d{2}$/);
  for (const [name, games] of Object.entries(listas)) {
    assert.ok(games.length >= 10, `${name}: ${games.length} jogos`);
    assert.equal(new Set(games.map(({ titulo }) => titulo)).size, games.length);
    for (const [index, { titulo, nota, ano, plataforma, genero, texto, slugs, chave }] of games.entries()) {
      assert.ok(index === 0 || nota <= games[index - 1].nota, `${name}: ${titulo} fora da ordem`);
      assert.ok(nota >= 80 && nota <= 100 && ano >= 1986 && plataforma && genero && texto, `${name}: ${titulo}`);
      for (const slug of slugs) assert.ok(['game', 'bundle'].includes(editions[slug]?.category), `${name}: ${slug}`);
      // Só o jogo de PS5 pode não ter ficha, e aí ele precisa da caixa.
      assert.ok(slugs.length || (name !== 'sempre' && chave), `${name}: ${titulo} sem ficha e sem caixa`);
    }
  }
});

test('os títulos das séries e dos melhores cabem no resultado da busca', () => {
  for (const file of ['series.ts', 'melhores.ts']) {
    const source = readFileSync(new URL(`../src/lib/${file}`, import.meta.url), 'utf8');
    const text = quoted => quoted.replace(/\\'/g, "'");
    const titles = [...source.matchAll(/[ {]title: '((?:[^'\\]|\\.)+)'/g)].map(([, title]) => text(title));
    const descriptions = [...source.matchAll(/ description: '((?:[^'\\]|\\.)+)'/g)].map(([, about]) => text(about));
    assert.ok(titles.length && titles.length === descriptions.length, file);
    for (const title of titles) assert.ok(siteTitle(title).length <= titleLimit, title);
    for (const about of descriptions) assert.ok(about.length <= descriptionLimit, `${about.length}: ${about}`);
    assert.equal(new Set(titles).size, titles.length);
  }
});
