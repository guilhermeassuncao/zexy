import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { plain, readingQueue, readLevel, readRequirements, refresh, staleAfter, tidy, withoutDisk } from '../scripts/requisitos.mjs';
import { requirementRows, requirementText } from '../src/lib/requisitos.js';

const read = file => JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const elden = { platforms: { windows: true, mac: false, linux: false }, pc_requirements: {
  minimum: '<strong>Mínimos:</strong><br><ul class="bb_ul"><li>Requer um processador e sistema operacional de 64 bits<br></li><li><strong>SO:</strong> Windows 10<br></li><li><strong>Processador:</strong> INTEL CORE I5-8400 or AMD RYZEN 3 3300X<br></li><li><strong>Memória:</strong> 12 GB de RAM<br></li><li><strong>Placa de vídeo:</strong> NVIDIA GEFORCE GTX 1060 3 GB or AMD RADEON RX 580 4 GB<br></li><li><strong>DirectX:</strong> Versão 12<br></li><li><strong>Armazenamento:</strong> 60 GB de espaço disponível<br></li><li><strong>Outras observações:</strong> </li></ul>',
  recommended: '<strong>Recomendados:</strong><br><ul class="bb_ul"><li><strong>Memória:</strong> 16 GB de RAM<br></li><li><strong>Armazenamento:</strong> 60 GB de espaço disponível<br></li><li><strong>Outras observações:</strong> SSD Required</li></ul>' } };

test('os requisitos da Steam saem limpos e em português', () => {
  assert.deepEqual(readRequirements(elden), {
    min: { so: 'Windows 10', cpu: 'Intel Core i5-8400 ou AMD Ryzen 3 3300X', video: 'Nvidia GeForce GTX 1060 3 GB ou AMD Radeon RX 580 4 GB', ram: '12 GB', disco: '60 GB' },
    rec: { ram: '16 GB', disco: '60 GB', ssd: 'obrigatorio' } });
  assert.equal(plain('Intel® Core™ i7-4770 | AMD FX&trade; or better, with 4GB of VRAM'), 'Intel Core i7-4770 ou AMD FX ou superior, com 4GB de memória de vídeo');
  assert.equal(plain('Windows 7 (64bit) or higher'), 'Windows 7 (64 bits) ou superior');
});

test('lê também o formato dos jogos antigos e a resposta vazia da loja', () => {
  // O Terraria põe o valor dentro do negrito, e outros só trocam de linha.
  assert.deepEqual(readLevel('<h2><strong>REQUIRED</strong></h2><ul><li><strong>OS: Windows Xp, Vista, 7, 8/8.1, 10</strong> <br></li><li><strong>Memory: 2.5GB</strong></li></ul>'),
    { so: 'Windows Xp, Vista, 7, 8/8.1, 10', ram: '2.5 GB' });
  assert.deepEqual(readLevel('<strong>Minimum:</strong><br><strong>OS:</strong> Windows XP<br><strong>Memory:</strong> 512 MB RAM<br>'), { so: 'Windows XP', ram: '512 MB' });
  assert.deepEqual(readRequirements({ pc_requirements: [], platforms: { mac: true, linux: true } }), { mac: true, linux: true });
  assert.equal(readLevel(undefined), null);
});

test('a resposta curta diz a memória, o espaço e o que mais importa', () => {
  const game = { id: '1', readAt: '2026-12-25', ...readRequirements(elden) };
  assert.equal(requirementText(game), 'O PC precisa de pelo menos 12 GB de memória e 60 GB livres no disco. Para jogar com folga, o recomendado são 16 GB de memória.');
  assert.deepEqual(requirementRows(game).map(({ label }) => label), ['Memória', 'Placa de vídeo', 'Processador', 'Espaço livre', 'Sistema']);
  assert.equal(requirementRows(game)[3].rec, '60 GB em SSD');
  const old = { id: '2', readAt: '2026-12-25', min: { so: 'Windows 7', ram: '512 MB' }, mac: true, linux: true };
  assert.equal(requirementText(old), 'O PC precisa de pelo menos 512 MB de memória. A Steam só funciona no Windows 10 ou mais novo, mesmo que o jogo aceite um mais antigo. Também tem versão para Mac e Linux.');
  assert.deepEqual(requirementRows({ id: '3', readAt: '' }), []);
});

test('a fila lê primeiro quem não tem requisitos, na ordem da vitrine, e depois os vencidos', () => {
  const now = Date.parse('2026-12-25T12:00:00Z');
  const history = { a: { id: '1' }, b: { id: '2' }, c: { id: '3' }, d: { id: '4' }, e: { id: '5' } };
  const known = { a: { id: '1', readAt: '2026-12-20' }, d: { id: '4', readAt: new Date(now - staleAfter - 86400000).toISOString().slice(0, 10) }, e: { id: 'outro', readAt: '2026-12-24' } };
  assert.deepEqual(readingQueue(history, [{ slug: 'c' }, { slug: 'b' }], known, now), ['c', 'b', 'e', 'd']);
});

test('os requisitos guardados são de jogos do site e não trazem código de página', () => {
  const history = read('historico-steam.json');
  for (const [slug, game] of Object.entries(read('requisitos-steam.json'))) {
    assert.equal(game.id, history[slug]?.id, slug);
    for (const value of [game.min, game.rec].flatMap(level => Object.values(level ?? {}))) assert.doesNotMatch(value, /<|&\w+;|\bundefined\b/, slug);
  }
});

test('o que os estúdios repetem em inglês aparece em português', () => {
  const cases = {
    '6 GB Direct3D 11 capable video card - GeForce GTX 1660Ti or Radeon RX 590': 'Placa de 6 GB compatível com Direct3D 11 - GeForce GTX 1660Ti ou Radeon RX 590',
    'Graphics card (AMD): AMD Radeon HD 7850 2GB Graphics card (NVIDIA): NVIDIA GeForce GTX 660 2GB': 'AMD Radeon HD 7850 2GB / Nvidia GeForce GTX 660 2GB',
    'Intel Core i5-3470 or AMD FX 9370 (AVX support required)': 'Intel Core i5-3470 ou AMD FX 9370 (exige AVX)',
    '3.2 GHz Quad Core CPU or faster': '3.2 GHz quatro núcleos CPU ou superior',
    'Win 7 SP1, Win 8.1 (64-bit Operating System Required)': 'Windows 7 SP1, Windows 8.1 64 bits',
    'Originally released for Windows 7, the game can be played on Windows 10 and Windows 11 OS': 'Windows 7, Windows 10 ou Windows 11',
    '2 GB Dedicated Memory': '2 GB de memória de vídeo',
    'Windows 10 (20H1 version or higher, 64-bit versions)': 'Windows 10 (20H1 versão ou superior, 64 bits)',
    'Windows 7/8/10 (64-bit OS required)': 'Windows 7/8/10 64 bits',
    '&gt;35 GB': '35 GB', 'Mem&oacute;ria': 'Memória',
  };
  for (const [english, portuguese] of Object.entries(cases)) assert.equal(plain(english), portuguese);
  // Um estúdio colou o modelo de ficha inteiro em cada linha.
  const pasted = 'Windows: OS Version: Processor: Memory: 4000 MB Graphics: Network: Broadband';
  assert.deepEqual(readLevel(`<ul><li><strong>SO:</strong> ${pasted}</li><li><strong>Memória:</strong> 4 GB de RAM</li></ul>`), { ram: '4 GB' });
  const storage = readLevel('<li>Storage: At least 10 GB of available space for installation, plus additional space for saved games</li><li>Additional Notes: Storage: SSD required</li><li></li>');
  assert.deepEqual(storage, { disco: '10 GB', ssd: 'obrigatorio' });
});

test('o SSD só é obrigatório quando a frase diz isso', () => {
  const ssd = notes => readLevel(`<li>Storage: 50 GB available space</li><li>Additional Notes: ${notes}</li><li></li>`).ssd;
  for (const text of ['SSD required', 'The game must be installed on a SSD.', 'Low settings. É necessário um SSD', 'Needs an SSD', 'An SSD is required.', 'SSD required, HDD not supported', 'Um SSD é estritamente necessário, e um HD comum não funciona', 'SSD', '150GB SSD Space', 'NVMe necessário', 'SSD (Solid State Drive)']) assert.equal(ssd(text), 'obrigatorio', text);
  for (const text of ['Though not required, SSD for storage is recommended', 'SSD strongly recommended, requirements optimized for 60 FPS', 'SSD (Preferred)', '16 GB required. SSD recommended', 'SSD is not required', 'O SSD não é obrigatório', 'SSD drive needed for optimal gameplay', 'SSD for faster loading time', 'Plays best when loaded from an SSD', 'NVMe disk recommended', 'Solid State Drive highly recommended', 'SSD advised', 'An SSD improves loading times', 'No SSD required', 'SSD or HDD', 'HDD or SSD', 'SSD sugerido', 'Runs better on SSD']) assert.equal(ssd(text), 'recomendado', text);
  assert.equal(ssd('60 FPS'), undefined);
});

test('a frase usa os mesmos números da tabela, e o SSD aparece mesmo sem o tamanho', () => {
  assert.equal(requirementText({ min: { ram: '4000 MB', disco: '2500 MB' } }), 'O PC precisa de pelo menos 4.000 MB de memória e 2.500 MB livres no disco.');
  const requiem = { min: { ram: '16 GB', ssd: 'obrigatorio' }, rec: { ssd: 'recomendado' } };
  assert.equal(requirementText(requiem), 'O PC precisa de pelo menos 16 GB de memória e um SSD.');
  assert.deepEqual(requirementRows(requiem)[1], { label: 'Espaço livre', min: 'SSD obrigatório', rec: 'De preferência em SSD' });
  assert.equal(requirementText({ min: { cpu: 'Qualquer' } }), '');
});

test('o que sobra em inglês é traduzido, e o aviso à parte sai', () => {
  for (const [from, to] of Object.entries({
    'Any DirectX 11 or 12 compatible card': 'Placa compatível com DirectX 11 ou 12',
    'NVIDIA GeForce GTX 960 or equivalent (Minimum 2GB vram)': 'Nvidia GeForce GTX 960 ou equivalente (no mínimo 2GB de memória de vídeo)',
    'x64 architecture with SSE2 instruction set support': 'Arquitetura x64 com SSE2',
    'Intel Core i7-7700 (quad-core) / AMD Ryzen 5 1600 (hexa-core)': 'Intel Core i7-7700 (quatro núcleos) / AMD Ryzen 5 1600 (seis núcleos)',
    'GTX 1060 (Integrated Graphic Cards are not supported)': 'GTX 1060',
    'Intel HD 4600 or equivalent - This includes most GPUs scoring greater than 950 points': 'Intel HD 4600 ou equivalente',
    'Intel Core i5-2500k/AMD Ryzen 5 1600X. ARM64 installation not recommended': 'Intel Core i5-2500k/AMD Ryzen 5 1600X',
    'Windows 10 x64 20H2 (October 2020 Update)': 'Windows 10 x64 20H2 (atualização de outubro de 2020)',
    // O que já está em português, e o nome que só parece inglês, ficam como estão.
    'Intel Core i7-3770 a 3.4 GHz / AMD FX-8350 a 4.0 GHz': 'Intel Core i7-3770 a 3.4 GHz / AMD FX-8350 a 4.0 GHz',
    'Windows 10 (com as atualizações) ou Windows 11 (com as atualizações)': 'Windows 10 (com as atualizações) ou Windows 11 (com as atualizações)',
    'GTX 960 / R9 290 - 3 GB Video Memory': 'GTX 960 / R9 290 - 3 GB de memória de vídeo',
    'Windows 10 Creators Update': 'Windows 10 Creators Update',
  })) assert.equal(tidy(plain(from)), to);
});

test('o aviso colado na linha sai sozinho, e a peça exigida fica', () => {
  const level = (graphics, name = 'Graphics') => readLevel(`<ul><li><strong>${name}:</strong> ${graphics}<br></li><li><strong>Memory:</strong> 8 GB RAM</li><li></li></ul>`);
  assert.equal(level('Nvidia GTX 750TI or equivalent, integrated graphics not supported').video, 'Nvidia GTX 750TI ou equivalente');
  assert.equal(level('64-bit Windows 10, Mac not supported', 'OS').so, '64 bits Windows 10');
  // Aqui quem não serve é a peça que vem antes da vírgula.
  assert.equal(level('Athlon 64 +2800. Athlon XP series, such as the Athlon XP +2400, are not supported', 'Processor').cpu, 'Athlon 64 +2800');
  assert.equal(level('Any dedicated or modern integrated GPU with DirectX 9+ support').video, 'Qualquer placa de vídeo dedicada ou integrada recente com DirectX 9+');
  assert.equal(level('GTX 660 or over').video, 'GTX 660 ou superior');
  assert.equal(level('Nvidia GTX 660 or equivalent DX11 GPU').video, 'Nvidia GTX 660 ou placa equivalente compatível com DX11');
});

test('o nome do processador não é traduzido, e o texto que não responde nada sai', () => {
  const level = (cpu, so = 'Windows 10') => readLevel(`<ul><li><strong>OS:</strong> ${so}<br></li><li><strong>Processor:</strong> ${cpu}</li><li><strong>Memory:</strong> 4 GB RAM</li><li></li></ul>`);
  assert.equal(level('Intel Pentium Dual Core E2180').cpu, 'Intel Pentium Dual Core E2180');
  assert.equal(level('Dual Core 2.4 GHz').cpu, 'Dois núcleos 2.4 GHz');
  assert.deepEqual(level('potato', 'TBD'), { ram: '4 GB' });
  assert.equal(level('64', '10').so, 'Windows 10');
  assert.equal(level('i5', 'WIN7-64 bits').so, 'Windows 7 64 bits');
  assert.equal(level('i5', 'Windows 7x64').so, 'Windows 7 64 bits');
  assert.deepEqual(level('Intel Core i3-2100, 6GB RAM').cpu, 'Intel Core i3-2100, 6GB de RAM', 'com a linha de memória, a do processador fica como veio');
});

test('a memória e o disco que só estão nas observações entram na tabela', () => {
  const read = (...lines) => readLevel(`<ul>${lines.map(line => `<li><strong>${line.replace(':', ':</strong>')}<br></li>`).join('')}<li></li></ul>`);
  assert.deepEqual(read('OS: Windows 10', 'Additional Notes: SSD with 102 GB available space at launch'), { so: 'Windows 10', disco: '102 GB', ssd: 'obrigatorio' });
  assert.deepEqual(read('OS: Windows 10', 'Additional Notes: RAM: 16 GB (2x8); SSD Recommended'), { so: 'Windows 10', ram: '16 GB', ssd: 'recomendado' });
  assert.deepEqual(read('OS: Windows 10', 'Processor: AMD FX-4100, 6GB RAM'), { so: 'Windows 10', cpu: 'AMD FX-4100', ram: '6 GB' });
  assert.deepEqual(read('OS Version: Windows 10 64-bit', 'Memory: 1 MB RAM'), { so: 'Windows 10 64 bits' }, 'um megabyte é erro de digitação');
});

test('lê os requisitos em uma frase só e o recomendado dentro do mínimo', () => {
  const read = minimum => readRequirements({ pc_requirements: { minimum } });
  assert.deepEqual(read('<p><strong>Mínimo:</strong> processador de 500 MHz, 96 MB de RAM, placa de vídeo com 16 MB, Windows XP, mouse<br /></p><p><strong>Recomendado:</strong> processador de 800 MHz, 128 MB de RAM, placa de vídeo com 32 MB ou mais, Windows XP<br /></p>'), {
    min: { so: 'Windows XP', cpu: '500 MHz', video: 'Placa de vídeo com 16 MB', ram: '96 MB' }, rec: { so: 'Windows XP', cpu: '800 MHz', video: 'Placa de vídeo com 32 MB ou mais', ram: '128 MB' } });
  const lists = read('<strong>Minimum:</strong><br><ul><li><strong>Processor:</strong> 1GHz<br></li><li><strong>Memory:</strong> 192 MB RAM</li></ul><strong>Recommended:</strong><br><ul><li><strong>Processor:</strong> 2GHz<br></li><li><strong>Memory:</strong> 512 MB RAM</li></ul>');
  assert.deepEqual([lists.min.ram, lists.rec.ram], ['192 MB', '512 MB']);
  assert.deepEqual(read('<p>Um aviso qualquer, sem peças.</p>'), {});
});

test('com um tamanho para cada Windows, a frase usa o que vale hoje', () => {
  assert.match(requirementText({ min: { ram: '1.5 GB Windows XP / 2 GB Windows Vista - Windows 7', so: 'Windows XP' } }), /^O PC precisa de pelo menos 2 GB de memória\./);
  assert.match(requirementText({ min: { ram: '2 GB no 32 bits ou 4 GB no 64 bits' } }), /pelo menos 4 GB/);
  assert.match(requirementText({ min: { ram: '2 GB a 8 GB' } }), /pelo menos 2 GB/);
});

test('os recados dos estúdios viram uma informação curta em português', () => {
  const said = text => tidy(plain(text));
  assert.equal(said('AMD / Intel at 3.5 GHz or higher (AMD FX-6300 series or Intel Core i3-8100 or higher is recommended)'), 'AMD / Intel a 3.5 GHz ou superior (recomendado: AMD FX-6300 series ou Intel Core i3-8100 ou superior)');
  assert.equal(said('A gaming graphics card with at least 4GB VRAM – Some examples (but not limited to): NVIDIA GeForce GTX 1060'), 'Placa de vídeo com pelo menos 4GB de memória de vídeo - exemplos: Nvidia GeForce GTX 1060');
  assert.equal(said('A placa de vídeo precisa ter 128 MB'), 'A placa de vídeo precisa ter 128 MB');
  assert.equal(said("Windows 7 (64-bit) or later. Doesn't support Mac OS"), 'Windows 7 (64 bits) ou superior');
  assert.equal(said('ATI or NVIDIA card w/512 MB RAM'), 'Placa da ATI ou Nvidia com 512 MB de RAM');
  assert.equal(said('NVIDIA GTX 970 equivalent (for VR)'), 'Nvidia GTX 970 equivalente (para VR)');
});

test('quando o estúdio só informa o recomendado, a frase diz isso', () => {
  assert.equal(requirementText({ rec: { ram: '2 GB', so: 'XP/Vista/Windows7' } }), 'O estúdio só informou o recomendado, que são 2 GB de memória. A Steam só funciona no Windows 10 ou mais novo, mesmo que o jogo aceite um mais antigo.');
  assert.equal(requirementText({ rec: { cpu: 'i5' } }), 'O estúdio só informou o recomendado.');
});

test('os números escritos de um jeito raro são lidos certo', () => {
  const read = (memory, storage) => readLevel(`<ul><li><strong>Memory:</strong> ${memory}<br></li><li><strong>Storage:</strong> ${storage}</li><li></li></ul>`);
  assert.deepEqual(read('8 DDR4 GB RAM', '1,650 MB available space'), { ram: '8 GB', disco: '1650 MB' });
  assert.deepEqual(read('４ GB RAM', '2 MB available space'), { ram: '4 GB' });
  assert.deepEqual(read('4,096 MB RAM', '35 MB available space'), { ram: '4096 MB', disco: '35 MB' });
  assert.equal(requirementText({ min: { ram: '8 GB', disco: '1650 MB' } }), 'O PC precisa de pelo menos 8 GB de memória e 1.650 MB livres no disco.');
  assert.equal(readLevel('<li>Video Card (ATI): Radeon HD 5450</li><li>Video Card (NVidia): GeForce 6100</li><li></li>').video, 'Radeon HD 5450');
});

test('a frase que envelhece e o "não informado" ficam fora da ficha', () => {
  const read = (graphics, cpu = 'Intel Core i5-4460') => readLevel(`<li><strong>Processor:</strong> ${cpu}</li><li><strong>Graphics:</strong> ${graphics}</li><li></li>`);
  assert.equal(read('Graphics Card made within the last 4 years (Pixel Shader 3.0, Vertex Shader 3.0)').video, 'Placa de vídeo (Pixel Shader 3.0, Vertex Shader 3.0)');
  assert.equal(read('Not specified').video, undefined);
  // O "não recomendado" nunca pode virar "recomendado".
  assert.equal(read('NVIDIA GeForce 8800 or ATI Radeon X1900 (integrated graphics card not recommended)').video, 'Nvidia GeForce 8800 ou ATI Radeon X1900');
  assert.equal(read('GeForce GTX 1060', 'Anything made after 2012').cpu, 'Qualquer um lançado depois de 2012');
});

test('a palavra que sobrava em inglês é traduzida, e o nome da peça fica', () => {
  for (const [from, to] of Object.entries({
    '64 MB shader-capable video card': 'Placa de vídeo de 64 MB com shader',
    'A 256 MB Radeon 9800 Pro or GeForce 6600 or equivalent supported': '256 MB Radeon 9800 Pro ou GeForce 6600 ou equivalente',
    'Windows XP, x64 or 2000 with latest service pack installed': 'Windows XP, x64 ou 2000 com as atualizações',
    'Open GL compliant video card': 'Placa compatível com OpenGL', 'WebGL 2 capable GPU, Intel HD Graphics 520 or higher': 'Placa compatível com WebGL 2, Intel HD Graphics 520 ou superior',
    'DirectX 11 compatible GPU, integrated graphics supported': 'Placa compatível com DirectX 11, vídeo integrado também serve',
    'GeForce GTX 650 (2GB) or better (DirectX 11 card)': 'GeForce GTX 650 (2GB) ou superior (DirectX 11)', 'Integrated Graphics Card will do': 'Vídeo integrado serve',
    'NV8600 512 Mb RAM, or AMD equivalent': 'NV8600 512 MB de RAM, ou AMD equivalente', 'Intel i5 or AMD Ryzen 7 from 2018 or newer': 'Intel i5 ou AMD Ryzen 7 de 2018 ou mais novo',
    'Intel HD Graphics 4000-5000 series': 'Intel HD Graphics 4000-5000 series', 'AMD Radeon RX 580 (driver 21.3.1)': 'AMD Radeon RX 580 (driver 21.3.1)',
  })) assert.equal(tidy(plain(from)), to);
  assert.equal(readLevel('<li>Armazenamento: 5available space GB de espaço disponível</li><li></li><li></li>').disco, '5 GB');
});

test('o que já está guardado se corrige sozinho, e a segunda passada não muda mais nada', () => {
  const game = { id: '1', readAt: '2026-12-25', min: { video: 'Open GL compliant placa de vídeo', ram: '256 MB of ram', disco: '5available space GB', ssd: 'recomendado' }, rec: { video: "you'll need a screen" }, mac: true };
  const fixed = { id: '1', readAt: '2026-12-25', min: { video: 'Placa compatível com OpenGL', ram: '256 MB de RAM', disco: '5 GB', ssd: 'recomendado' }, mac: true };
  assert.deepEqual(refresh(game), fixed);
  assert.deepEqual(refresh(game), fixed);
  for (const [slug, saved] of Object.entries(read('requisitos-steam.json'))) {
    const once = JSON.stringify(refresh(saved));
    assert.equal(JSON.stringify(refresh(saved)), once, slug);
  }
});

test('as frases raras dos estúdios também ficam em português', () => {
  for (const [from, to] of Object.entries({
    'Must compatível com OpenGL 2.1 ou superior': 'Placa compatível com OpenGL 2.1 ou superior', 'Fully placa compatível com DX9 com 256MB': 'Placa compatível com DX9 com 256MB',
    'True dois núcleos CPU (Intel, AMD)': 'Dois núcleos (Intel, AMD)', 'Nvidia since 2006 (GeForce 8)': 'Nvidia de 2006 em diante (GeForce 8)',
    'Intel Core i3 com release date 2014 ou superior': 'Intel Core i3 de 2014 ou mais novo', 'Windows XP (admin rights)/Windows Vista (admin rights)': 'Windows XP/Windows Vista',
    'FOR (SP3), Vista (SP1) ou Windows 7': 'Windows XP (SP3), Vista (SP1) ou Windows 7', 'GeForce 1050 ou analogue': 'GeForce 1050 ou equivalente',
    'Windows 10 64 bits (After atualização de novembro de 2019)': 'Windows 10 64 bits (com a atualização de novembro de 2019)', 'Intel i5 gen 2': 'Intel i5 de 2ª geração',
    'Qualquer mid-range GPU (e.g., Nvidia GTX 750)': 'Qualquer placa de linha média (como Nvidia GTX 750)', '16(Dual-channel) GB': '16 GB (dual-channel)',
    'Intel Arc A750 (8GB, ReBAR on)': 'Intel Arc A750 (8GB, com Resizable BAR ligado)', '1 GB (2 GB no Vista) GB': '1 GB (2 GB no Vista)', '3M Cache, up até 3.10 GHz': '3M Cache, até 3.10 GHz',
    'Nvidia GeForce 8800 GT 512 MB': 'Nvidia GeForce 8800 GT 512 MB', 'Placa de vídeo (128 MB)': 'Placa de vídeo (128 MB)',
  })) assert.equal(tidy(from), to);
});

test('16 MB de memória em um jogo de Windows 10 é erro de digitação, e no de Windows 95 não', () => {
  const memoryOf = (so, ram) => readLevel(`<li>SO: ${so}</li><li>Memória: ${ram}</li><li>Processador: Core i5</li>`).ram;
  assert.equal(memoryOf('Windows 10', '16 MB'), undefined);
  assert.equal(memoryOf('Windows 95', '16 MB'), '16 MB');
  assert.equal(memoryOf('Windows 10', '512 MB'), '512 MB');
  assert.equal(memoryOf('Windows 10', '16 GB'), '16 GB');
});

test('o pacote com vários jogos não mostra o espaço em disco de um só', () => {
  assert.deepEqual(withoutDisk({ id: '1', min: { ram: '8 GB', disco: '19 GB', ssd: 'recomendado' }, rec: { disco: '19 GB' } }), { id: '1', min: { ram: '8 GB' } });
});
