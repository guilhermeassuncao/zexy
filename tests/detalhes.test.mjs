import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readingQueue, staleAfter } from '../scripts/detalhes.mjs';
import { readFacts as nintendoFacts } from '../scripts/eshop.mjs';
import { readFacts as steamFacts } from '../scripts/steam.mjs';
import { readFacts as xboxFacts } from '../scripts/xbox.mjs';
import { agreed, countLabel, gameCards, plainKey, portugueseNote, sizeLabel, styleLabels, summaryKey, translatedIn } from '../src/lib/detalhes.js';
import { squareImage, stores } from '../src/lib/lojas.js';

const card = (facts, question, store = stores.nintendo) => gameCards('game', { id: '1', readAt: '2026-12-24', ...facts }, store, 'Nintendo Switch').find(entry => entry.question.startsWith(question));

const nintendoPage = (product, slug = 'tunic-switch') => `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: {
  analytics: { product: { nsuid: '70010000045589' } },
  initialApolloState: { p: { __typename: 'Product', nsuid: '70010000045589', urlKey: slug, locale: 'pt_BR', tags: { features: [], waysToPlay: [] }, ...product } },
} } })}</script>`;
const rom = { romSizes: [{ platform: 'HAC', totalRomSize: '3148873728' }, { platform: 'BEE', totalRomSize: '5148873728' }] };

test('a página da Nintendo dá o português, o estúdio e o tamanho do console certo', () => {
  const page = { supportedLanguages: ['Portuguese', 'Brazilian Portuguese'], softwareDeveloper: ' Finji ', softwareDetails: rom,
    numberOfPlayers: { system: { min: 1, max: null, label: 'Modo para um jogador' }, local: null, online: null },
    tags: { features: [{ label: 'Pixel art' }, { label: '3001' }], waysToPlay: [] },
    'productImage({"shape":"square"})': { url: `https://assets.nintendo.com/image/fetch/q_auto/f_auto/https://atum-img-lp1.cdn.nintendo.net/i/c/${'a1'.repeat(16)}_1024` } };
  assert.deepEqual(nintendoFacts(nintendoPage(page), 'tunic-switch'), { id: '70010000045589', portuguese: true, alone: true, developer: 'Finji',
    size: 3148873728, style: ['Pixel art'], square: `${'a1'.repeat(16)}_1024` });
  assert.equal(nintendoFacts(nintendoPage(page, 'tunic-switch-2'), 'tunic-switch-2').size, 5148873728);
});

test('sem lista de idiomas, a ficha não diz que o jogo não tem português', () => {
  assert.equal('portuguese' in nintendoFacts(nintendoPage({}), 'tunic-switch'), false);
  assert.equal(card({}, 'Tem português'), undefined);
  assert.equal(nintendoFacts(nintendoPage({ supportedLanguages: ['Portuguese'] }), 'tunic-switch').european, true);
});

test('só é "um jogador" quando nada na página fala em companhia', () => {
  const solo = { system: { min: 1, max: null, label: 'Modo para um jogador' }, local: null, online: null };
  const read = extra => nintendoFacts(nintendoPage({ numberOfPlayers: solo, ...extra }), 'tunic-switch');
  assert.equal(read({}).alone, true);
  for (const text of ['1 Player', 'Um jogador', 'Single Player Experience', '1']) assert.equal(read({ playerCountDescription: text }).alone, true, text);
  for (const text of ['Até 4 jogadores online.', '1-2 players', '1 jogador, com modo cooperativo']) assert.equal(read({ playerCountDescription: text }).alone, undefined, text);
  for (const description of ['desafie um amigo no modo de ecrã dividido para dois jogadores', 'intense multiplayer matches']) assert.equal(read({ description }).alone, undefined, description);
  assert.equal(read({ description: 'Salve seus amigos sozinho.' }).alone, true);
  const room = codes => { const { alone, same, near, online } = read({ tags: { features: [], waysToPlay: codes.map(code => ({ code })) } }); return { alone, same, near, online }; };
  assert.deepEqual(room(['SHARING']), { alone: undefined, same: true, near: undefined, online: undefined });
  assert.deepEqual(room(['LOCAL_CONNECTION']), { alone: undefined, same: undefined, near: true, online: undefined });
  assert.deepEqual(room(['ONLINE_BATTLE']), { alone: undefined, same: undefined, near: undefined, online: undefined }, 'pode ser só um placar');
  assert.deepEqual([read({ numberOfPlayers: { ...solo, system: { min: 1, max: null, label: '1+' } } })].map(({ alone, same }) => [alone, same]), [[undefined, undefined]]);
  assert.equal(read({ nsoFeatures: [{ code: 'ONLINE_PLAY' }] }).alone, undefined);
  const together = read({ tags: { features: [], waysToPlay: [{ code: 'ONLINE_COOP' }] } });
  assert.deepEqual([together.alone, together.online, together.coop], [undefined, true, ['online']]);
  const party = read({ numberOfPlayers: { system: { min: 1, max: 6, label: '4+' }, local: { min: 4, max: 8, label: '4+' }, online: { min: 2, max: null, label: '2+' } } });
  assert.deepEqual([party.same, party.near, party.online], [6, 8, true], 'sem o máximo, a loja não diz até quantos');
});

test('a Steam separa menus, legendas e voz, e não confunde o Brasil com Portugal', () => {
  const item = { success: 1, appid: 10, supported_languages: [{ elanguage: 0, supported: true, full_audio: true, subtitles: true }, { elanguage: 22, supported: true, full_audio: false, subtitles: true }],
    categories: { supported_player_categoryids: [2, 1, 38, 39, 27] }, reviews: { summary_filtered: { percent_positive: 92, review_count: 894500 } },
    platforms: { steam_deck_compat_category: 3 }, tags: [{ tagid: 1, weight: 5 }, { tagid: 2, weight: 9 }], basic_info: { developers: [{ name: 'Estúdio' }] } };
  const names = new Map([[1, 'Indie'], [2, 'Mundo Aberto']]);
  assert.deepEqual(steamFacts(item, names), { id: '10', portuguese: ['menus', 'legendas'], same: true, online: true, coop: ['same', 'online'], cross: true,
    developer: 'Estúdio', style: ['Mundo Aberto', 'Indie'], deck: 'verified', rating: { percent: 92, count: 894500 } });
  const portugal = steamFacts({ ...item, supported_languages: [{ elanguage: 11, supported: true }] });
  assert.deepEqual([portugal.portuguese, portugal.european], [false, true]);
  assert.equal('portuguese' in steamFacts({ ...item, supported_languages: undefined }), false);
  assert.equal(steamFacts({ ...item, categories: { supported_player_categoryids: [2] } }).alone, true);
  assert.equal(steamFacts({ ...item, categories: { supported_player_categoryids: [2] }, full_description_bbcode: '[b]Multi[/b] sessões e modo Multijogador' }).alone, undefined);
  for (const text of ['uma equipe no [b]modo [/b] [b]Cooperativo[/b]', 'com um amigo no novo Modo de Resistência Colaborativa online', 'jogo online para até 6 jogadores', '8-player LAN sniper battles', 'invite your friends through Steam'])
    assert.equal(steamFacts({ ...item, categories: { supported_player_categoryids: [2] }, full_description_bbcode: text }).alone, undefined, text);
  assert.equal(steamFacts({ ...item, categories: { supported_player_categoryids: [2] }, full_description_bbcode: 'A classic 1-player adventure.' }).alone, true);
  const vague = steamFacts({ ...item, categories: { supported_player_categoryids: [2, 1, 9] }, tags: [] });
  assert.deepEqual([vague.group, vague.same, vague.online], [true, undefined, undefined]);
  assert.deepEqual([card(vague, 'Dá para', stores.steam).answer, card(vague, 'Dá para', stores.steam).note], ['Sim', 'A Steam não diz se é pela internet ou no mesmo PC. Tem modo cooperativo.']);
  assert.equal(steamFacts({ ...item, categories: { supported_player_categoryids: [1, 27] }, tags: [] }).online, true);
  const old = (tag, ids = [2, 1, 9, 24]) => { const { same, online, coop } = steamFacts({ ...item, categories: { supported_player_categoryids: ids } }, new Map([[1, tag]])); return { same, online, coop }; };
  assert.deepEqual(old('Cooperativo On-line'), { same: true, online: true, coop: ['online'] });
  assert.deepEqual(old('Ação'), { same: true, online: undefined, coop: ['same'] });
  assert.equal(steamFacts({ ...item, basic_info: { developers: [{ name: 'Arsi &quot;Hakita&quot; &amp;amp; Bear' }] } }).developer, 'Arsi "Hakita" &amp; Bear');
});

const xboxPage = (product, others = {}) => `<script>window.__PRELOADED_STATE__ = ${JSON.stringify({ core2: { products: { productSummaries: { '9NB8Z7TGS7LB': { productId: '9NB8Z7TGS7LB', ...product }, ...others } } } })};
  window.outra = {};</script>`;

test('a página do Xbox dá o limite de jogadores, o idioma e a nota', () => {
  const none = { areSubtitlesSupported: false, isAudioSupported: false, isInterfaceSupported: false };
  const facts = xboxFacts(xboxPage({ languagesSupported: { 'en-US': { ...none, isInterfaceSupported: true }, 'pt-BR': { ...none, isInterfaceSupported: true } },
    capabilities: { SinglePlayer: 'Um jogador', XblLocalCoop: 'Cooperação local do Xbox (2-4)', XblOnlineMultiPlayer: 'Multijogador online  (2-60)', ConsoleGen9Optimized: 'x' },
    averageRating: 4.8, ratingCount: 139223, maxInstallSize: 2324819968, developerName: 'Mojang',
    images: { boxArt: { url: 'https://store-images.s-microsoft.com/image/apps.1.2.quadrada', width: 2160, height: 2160 } } }), '9NB8Z7TGS7LB');
  assert.deepEqual(facts, { id: '9NB8Z7TGS7LB', portuguese: ['menus'], same: 4, online: 60, coop: ['same'], developer: 'Mojang', size: 2324819968,
    style: ['Otimizado para Series X|S'], rating: { score: 4.8, count: 139223 }, square: 'https://store-images.s-microsoft.com/image/apps.1.2.quadrada' });
  assert.equal('portuguese' in xboxFacts(xboxPage({ languagesSupported: { 'pt-BR': none } }), '9NB8Z7TGS7LB'), false);
  assert.equal('rating' in xboxFacts(xboxPage({ averageRating: 5, ratingCount: 3 }), '9NB8Z7TGS7LB'), false);
  assert.throws(() => xboxFacts(xboxPage({}), 'BRQ2SCZCTXF2'), /sem o produto/);
});

test('no Xbox, "um jogador" cai quando a descrição ou outro recurso fala em grupo', () => {
  const read = extra => xboxFacts(xboxPage({ capabilities: { SinglePlayer: 'Um jogador' }, ...extra }), '9NB8Z7TGS7LB');
  assert.equal(read({ description: 'Explore ruínas e ajude um velho amigo.' }).alone, true);
  for (const description of ['em modo solo ou co-op', 'colabore com seus amigos no modo de franquia', 'modo multijogador online']) assert.equal(read({ description }).alone, undefined, description);
  const generations = read({ capabilities: { SinglePlayer: 'Um jogador', XboxLiveCrossGenMP: 'Multijogador entre gerações do Xbox Live' } });
  assert.deepEqual([generations.alone, generations.online], [undefined, true]);
});

test('o jogo que a loja do Xbox marca como em grupo por engano continua para uma pessoa', () => {
  const id = 'C4HXGZ1X0881';
  const page = xboxPage({ capabilities: { XblOnlineCoop: 'Cooperação online (2-4)', XblCrossPlatformCoop: 'x' } }).replaceAll('9NB8Z7TGS7LB', id);
  const { alone, online, coop, cross } = xboxFacts(page, id);
  assert.deepEqual([alone, online, coop, cross], [true, undefined, undefined, undefined]);
});

test('no Xbox, o cooperativo no sofá pode ser para menos gente que a disputa', () => {
  const read = (coop, versus, id = '9NB8Z7TGS7LB') => {
    const { same, coop: modes, coopSame } = xboxFacts(xboxPage({ capabilities: { XblLocalCoop: `Cooperação local do Xbox (2-${coop})`, XblLocalMultiPlayer: `Multijogador local (2-${versus})` } }).replaceAll('9NB8Z7TGS7LB', id), id);
    return [same, modes, coopSame];
  };
  assert.deepEqual(read(2, 4), [4, ['same'], 2]);
  assert.deepEqual(read(4, 4), [4, ['same'], undefined]);
  assert.deepEqual(read(8, 4), [4, ['same'], undefined], 'o cooperativo não passa do total');
  assert.deepEqual(read(4, 4, 'C135285K8B33'), [4, undefined, undefined], 'Stick Fight é só de luta');
});

test('"um jogador" cai quando outra loja cita um modo em grupo no mesmo jogo', () => {
  const facts = { id: '1', readAt: '2026-12-24', alone: true, size: 5 };
  assert.equal(agreed(facts, [undefined, { id: '2', readAt: '2026-12-24', online: true }]).alone, undefined);
  assert.equal(agreed(facts, [undefined, { id: '2', readAt: '2026-12-24', alone: true }]), facts);
  assert.equal(agreed(undefined, []), undefined);
});

test('um conjunto de jogos do Xbox fica sem o tamanho e sem o "um jogador" da página', () => {
  const bundle = (...titles) => {
    const inside = Object.fromEntries(titles.map((title, index) => [`JOGO${index}`, { productKind: 'Game', title }]));
    const { size, alone } = xboxFacts(xboxPage({ capabilities: { SinglePlayer: 'Um jogador' }, maxInstallSize: 24479002624, bundledProductIds: Object.keys(inside) }, inside), '9NB8Z7TGS7LB');
    return { size, alone };
  };
  assert.deepEqual(bundle('Far Cry 5', 'Far Cry New Dawn'), { size: undefined, alone: undefined });
  assert.deepEqual(bundle('Dying Light', 'Dying Light 2: Stay Human'), { size: undefined, alone: undefined });
  for (const second of ['Hogwarts Legacy Versão Xbox One', 'Hogwarts Legacy Ultimate Edition - Xbox Series X|S', 'Hogwarts Legacy Digital Artbook & Soundtrack', 'Hogwarts Legacy - Digital Art Pack', 'Digital Extras'])
    assert.deepEqual(bundle('Hogwarts Legacy', second), { size: 24479002624, alone: true }, second);
});

test('a edição maior sabe qual é o jogo comum', () => {
  assert.equal(plainKey('Warhammer 40,000: Rogue Trader - Deluxe Edition'), 'warhammer 40 000 rogue trader');
  assert.equal(plainKey('Warhammer 40,000: Rogue Trader Voidfarer Edition'), 'warhammer 40 000 rogue trader');
  assert.equal(plainKey('Tunic - Edição Deluxe'), 'tunic');
  assert.equal(plainKey('Medieval Dynasty (Xbox One)'), null);
  assert.equal(agreed({ alone: true }, [{ group: true }]).alone, undefined);
});

test('o pacote não mostra o tamanho nem o "um jogador" de um dos jogos, e o extra fica sem respostas', () => {
  const facts = { id: '1', readAt: '2026-12-24', alone: true, size: 30395682816, portuguese: false };
  const questions = (category, extra) => gameCards(category, { ...facts, ...extra }, stores.xbox, 'Xbox').map(({ question }) => question);
  assert.deepEqual(questions('bundle'), ['Tem português?']);
  assert.deepEqual([...questions('dlc'), ...questions('upgrade', { portuguese: ['menus'] })], []);
  assert.deepEqual(gameCards('game', undefined, stores.xbox, 'Xbox'), []);
  assert.equal(questions('game', { size: 10612736 }).includes('Quanto espaço ocupa?'), false);
});

test('as respostas da ficha dizem o que a loja informa', () => {
  const portuguese = (value, store) => { const { answer, note } = card({ portuguese: value }, 'Tem português', store); return `${answer} | ${note}`; };
  assert.equal(portuguese(true), 'Sim, do Brasil | Informado pela Nintendo eShop.');
  assert.equal(portuguese(['menus', 'legendas', 'voz'], stores.steam), 'Sim, com voz | Menus, legendas e voz em português do Brasil.');
  assert.equal(portuguese(['menus', 'legendas'], stores.steam), 'Sim, nos textos | Menus e legendas em português do Brasil.');
  assert.equal(portuguese(['menus'], stores.xbox), 'Sim | Menus em português do Brasil. A loja Xbox não cita as legendas.');
  assert.equal(portuguese(['voz'], stores.xbox), 'Só a voz | Os menus e as legendas não estão em português do Brasil.');
  assert.equal(portuguese(false, stores.xbox), 'Não | A loja Xbox não lista o português entre os idiomas.');
  assert.equal(card({ portuguese: false, european: true }, 'Tem português', stores.steam).answer, 'Só o de Portugal');
  assert.equal(card({ portuguese: false, european: true }, 'Tem português').note, 'A Nintendo eShop informa português, sem dizer se é o do Brasil.');
  assert.equal(card({ same: 1000 }, 'Dá para jogar', stores.xbox).note, 'No mesmo console.');

  assert.equal(card({ alone: true }, 'Dá para jogar').answer, 'Não');
  assert.deepEqual(card({ same: 4, online: 8, coop: ['online'], cross: true }, 'Dá para jogar'), { icon: 'pad', question: 'Dá para jogar com alguém?', answer: 'Sim, até no sofá',
    note: 'Até 4 no mesmo console e até 8 pela internet. Tem modo cooperativo. Joga com quem está em outra plataforma.' });
  assert.equal(card({ near: 8 }, 'Dá para jogar').answer, 'Sim, por perto');
  assert.equal(card({ cross: true }, 'Dá para jogar'), undefined);
  assert.equal(card({ rating: { percent: 92, count: 894500 } }, 'O que acha', stores.steam).note, 'De 894 mil análises na Steam.');
  assert.equal(card({ rating: { score: 4.8, count: 21 } }, 'O que acha', stores.xbox).answer, 'Nota 4,8 de 5');
  // A eShop não publica avaliações, e a nota emprestada diz de onde vem.
  assert.equal(card({ rating: { percent: 92, count: 894500, pc: true } }, 'O que acha', stores.nintendo).note, 'De 894 mil análises da versão de PC, na Steam.');
});

test('o tamanho segue o que a loja mostra', () => {
  assert.deepEqual([50331648, 1025507328, 3148873728, 66667413504, 344349188096, 200].map(sizeLabel), ['48 MB', '978 MB', '2,9 GB', '62 GB', '320 GB', 'Menos de 1 MB']);
  assert.deepEqual([999, 1009, 139223, 1230000, 4188383].map(countLabel), ['999', 'mil', '139 mil', '1,2 milhão de', '4,1 milhões de']);
});

test('a descrição da busca só promete português do Brasil quando há texto traduzido', () => {
  assert.equal(portugueseNote({ portuguese: true }), 'Tem português do Brasil.');
  for (const portuguese of [false, undefined, ['voz']]) assert.equal(portugueseNote({ portuguese }), '');
  assert.equal(portugueseNote(undefined), '');
});

test('o resumo vale para as edições do mesmo jogo, e não para a continuação', () => {
  assert.equal(summaryKey('Hogwarts Legacy: Edição Digital Deluxe'), 'hogwarts legacy');
  assert.equal(summaryKey('Hogwarts Legacy'), 'hogwarts legacy');
  assert.equal(summaryKey('Edição Ultimate do EA SPORTS FC™ 27'), summaryKey('EA SPORTS FC™ 27'));
  assert.equal(summaryKey('Skyrim Anniversary Edition'), 'skyrim');
  assert.notEqual(summaryKey('Tomb Raider: Anniversary'), summaryKey('Tomb Raider: Definitive Edition'));
  assert.notEqual(summaryKey('Hades II'), summaryKey('Hades'));
  assert.deepEqual(styleLabels(['Indie', 'Mundo Aberto', 'Ação']), ['Mundo Aberto']);
});

test('a leitura começa pelos jogos procurados que ainda não têm detalhes', () => {
  const now = Date.parse('2026-12-24T12:00:00Z');
  const history = Object.fromEntries(['velho', 'fora', 'extra', 'primeiro', 'recente', 'trocado'].map(slug => [slug, { id: slug, category: slug === 'extra' ? 'dlc' : 'game' }]));
  const known = { velho: { id: 'velho', readAt: new Date(now - staleAfter - 2 * 86400000).toISOString().slice(0, 10) }, recente: { id: 'recente', readAt: '2026-12-20' }, trocado: { id: 'outro', readAt: '2026-12-20' } };
  assert.deepEqual(readingQueue(history, [{ slug: 'primeiro' }, { slug: 'extra' }, { slug: 'velho' }, { slug: 'recente' }], known, now), ['primeiro', 'extra', 'fora', 'trocado', 'velho']);
  // Quem não respondeu espera uns dias e volta no fim, para não segurar os outros.
  const failed = date => ({ ...known, primeiro: { id: 'primeiro', failedAt: date } });
  const offers = [{ slug: 'primeiro' }, { slug: 'extra' }];
  assert.equal(readingQueue(history, offers, failed('2026-12-23'), now).includes('primeiro'), false);
  assert.deepEqual(readingQueue(history, offers, failed('2026-12-20'), now), ['extra', 'fora', 'trocado', 'primeiro', 'velho']);
});

test('a arte quadrada só aceita o endereço das lojas', () => {
  assert.match(squareImage(`${'a1'.repeat(16)}_1024`), /^https:\/\/assets\.nintendo\.com\/image\/fetch\/c_fill,w_1200,h_1200/);
  assert.match(squareImage('https://store-images.s-microsoft.com/image/apps.1.2.a'), /w=1200&h=1200/);
  for (const bad of [undefined, 'https://exemplo.com/a.jpg', '../a_1024']) assert.equal(squareImage(bad), null);
});

test('quando outra loja tem o jogo em português, a ficha não diz só "Não"', () => {
  const facts = { portuguese: false };
  const read = (own, ...elsewhere) => gameCards('game', translatedIn(own, elsewhere), stores.steam, 'PC').find(entry => entry.question === 'Tem português?');
  const xbox = portuguese => ({ store: stores.xbox, facts: { portuguese } });
  assert.deepEqual([read(facts, xbox(['menus', 'legendas']))].map(({ answer, note }) => [answer, note]), [['A loja não informa', 'Na loja Xbox, o mesmo jogo tem português do Brasil.']]);
  for (const other of [xbox(false), xbox(['voz']), xbox(undefined), { store: stores.xbox }]) assert.equal(read(facts, other).answer, 'Não');
  assert.equal(read({ portuguese: ['menus'] }, xbox(true)).answer.startsWith('Sim'), true);
  assert.equal(read({ portuguese: false, european: true }, xbox(true)).answer, 'Só o de Portugal');
  assert.equal(translatedIn(undefined, [xbox(true)]), undefined);
});

test('o jogo pela internet sem o número de pessoas não repete a resposta', () => {
  const note = facts => card(facts, 'Dá para jogar', stores.xbox);
  assert.deepEqual([note({ online: true }).answer, note({ online: true }).note], ['Sim, pela internet', 'A loja Xbox não diz quantos jogam.']);
  assert.equal(note({ online: true, coop: ['online'] }).note, 'Tem modo cooperativo.');
  assert.match(note({ online: 4 }).note, /4/);
});

test('o que há no jogo não entra como característica dele', () => {
  assert.deepEqual(styleLabels(['Conteúdo Sexual', 'RPG', 'Nudez', 'Rico em História', 'Hentai', 'NSFW']), ['Rico em História']);
});
