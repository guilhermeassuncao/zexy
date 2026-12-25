import { readFile, rename, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';

// O que o PC precisa ter para rodar cada jogo da Steam, em src/data/requisitos-steam.json.
// Uso: node scripts/requisitos.mjs [quantos]
// A loja só responde um jogo por vez e recusa quem pede mais de uns 40 por minuto. Por isso cada execução lê poucos:
// primeiro os que ainda não têm, dos mais procurados para os menos, e depois os lidos há mais tempo.
const day = 86400000;
export const staleAfter = 120 * day;
const pause = 1500;
/** Tantas falhas seguidas querem dizer que a loja está recusando. Insistir só piora. */
const tooManyFailures = 4;

/** Os nomes de cada linha na página da loja. Jogos antigos ficaram em inglês. */
const labels = [
  ['so', /^(?:sos?|os|(?:supported )?os(?: version)?|sos suportados|sistemas? operaciona(?:l|is)|operating systems?|supported operating systems?)$/i],
  ['cpu', /^(?:processador|processor|cpu)$/i],
  ['ram', /^(?:mem[óo]ria(?: ram)?|(?:system )?memory|(?:system )?ram)$/i],
  ['video', /^(?:placa (?:de v[íi]deo|gr[áa]fica)|gr[áa]ficos?|graphics|graphics card|video card(?: \((?:ATI|AMD|Nvidia|Intel)\))?|v[íi]deo|gpu)$/i],
  ['disco', /^(?:armazenamento|storage|hard (?:drive|disk)(?: space)?|hdd?(?: space)?|(?:free )?disk space|disco r[íi]gido|espa[çc]o (?:em|no|livre em) disco)$/i],
  ['notas', /^(?:outras observa[çc][õo]es|additional notes|additional|other requirements)$/i],
];
const brands = ['Intel', 'Core', 'Ryzen', 'Nvidia', 'GeForce', 'Radeon', 'Windows', 'DirectX'];
/** O que os estúdios mais repetem em inglês. A ordem importa: a frase comprida vem antes da palavra. O "Dual Core" seguido de um modelo, como "Dual Core E2180", é nome. */
const words = [
  [/\s*\b(?:graphics card|video card|processor) \((AMD|ATI|NVIDIA|Intel)\)\s*:\s*/gi, ' / $1: '], [/^[\s/]+/, ''], [/\b(AMD|NVIDIA|Intel): (?=\1\b)/gi, ''], [/^(?:processor|(?:graphics|video)(?: card)?)\s*:\s*/i, ''], [/\s*\((?:see supported list|more details here|versions 64 bits uniquement)\)/gi, ''],
  [/\boriginally released for (Windows 7), the game can be played on (Windows 10) and (Windows 11)(?: OS)?/gi, '$1, $2 ou $3'],
  [/\bMicrosoft (?=Windows)/gi, ''], [/\bWin (?=\d|XP|Vista)/gi, 'Windows '], [/\b(?:free )?(?:hard(?:ware)? drive|HDD?|disk) space\b|\bfree space\b/gi, 'available space'],
  [/\b((?:Direct ?X|Direct3D|OpenGL|Vulkan|DX|Shader Model)\s?[\d.]*c?)[-–\s]*(?:compatible|capable|compliant)(?: (?:graphics|video|graphic))?(?: ?(?:card|GPU|adapter|graphics))?\b/gi, 'placa compatível com $1'],
  [/\bany (?=(?:graphics|video) card)/gi, 'qualquer '], [/\bdedicated (?:graphics|video) ?card\b/gi, 'placa de vídeo dedicada'], [/\b(?:graphics|video) ?cards?\b/gi, 'placa de vídeo'],
  [/\b(\d+ ?[MG]B) (?:of )?(?:dedicated )?(?:video )?memory (minimum|recommended)\b/gi, (_, size, level) => `${size} ${/^m/i.test(level) ? 'no mínimo' : 'de preferência'}`],
  [/\b(\d+ ?[MG]B) (?:of )?dedicated (?:video )?(?:memory|VRAM|RAM)\b/gi, '$1 de memória de vídeo'], [/\breq\. (?=\d)/gi, ''],
  [/\(((?:AVX|SSE)[^()]*?) (?:support )?(?:is )?required\)/gi, '(exige $1)'], [/\b(AVX2?|SSE ?[\d.]+|Vulkan(?: [\d.]+)?) support(?: (?:is )?required)?\b/gi, '$1'],
  [/\b(\d+)(?:st|nd|rd|th)[- ]gen(?:eration)?\b/gi, '$1ª geração'], [/\b(\d+)[- ]cores?\b/gi, '$1 núcleos'], [/\b(?:running )?at (?=\d)/gi, 'a '], [/\s+processors?\b/gi, ''],
  [/\bexamples?:/gi, 'exemplos:'], [/\bfor (?=Intel|AMD|Nvidia)/gi, 'para '], [/\s*\(latest\)/gi, ' atualizado'], [/\bwith (?:latest )?updates\b/gi, 'com as atualizações'],
  [/\b(?:or|and) (?:higher|greater|above|better|up|later|newer|more|faster)\b/gi, 'ou superior'], [/\bor (?:an? )?(?:equivalent|equal|similar|comparable)\b/gi, 'ou equivalente'], [/\bequivalent\b/gi, 'equivalente'],
  [/\b(?:64|32)[- ]?bits?\b/gi, text => `${text.slice(0, 2)} bits`], [/\s*\(64 bits (?:versions? only|(?:(?:operating system|OS) )?required|only|operating system|OS|versions?)\)/gi, ' 64 bits'],
  [/\b64 bits (?:versions? only|(?:(?:operating system|OS) )?required|only|operating system|OS|versions?)\b/gi, '64 bits'],
  [/\(Exige 64 bits\)/gi, '64 bits'],
  [/\b(?:latest|current) (?:service pack|update|version)\b/gi, 'com as atualizações'], [/\bdual[- ]core\b(?!\s+(?:processor\s+)?(?:[A-Z]\d{3,4}|\d{4}))/gi, 'dois núcleos'], [/\bsix[- ]core\b/gi, 'seis núcleos'], [/\beight[- ]core\b/gi, 'oito núcleos'], [/\bof memory\b/gi, 'de memória'], [/ capabilit(?:y|ies)\b/gi, ''], [/\bquad[- ]core\b(?!\s+(?:processor\s+)?(?:[A-Z]\d{3,4}|\d{4}))/gi, 'quatro núcleos'],
  [/\bof (?:VRAM|video (?:memory|RAM))\b/gi, 'de memória de vídeo'], [/\b(\d+ ?[MG]B) VRAM\b/g, '$1 de memória de vídeo'], [/\b(\d+ ?[MG]B) (?:of )?RAM\b/g, '$1 de RAM'], [/\bwith at least\b/gi, 'com pelo menos'], [/\bat least\b/gi, 'pelo menos'],
  [/\bor\b/gi, 'ou'], [/\band\b/gi, 'e'], [/\s+\|\s+/g, ' ou '], [/\bversion\b/gi, 'versão'], [/\bI([3579])([- ]\d)/g, 'i$1$2'], [/\bwith\b/gi, 'com'], [/\bintegrated graphics\b/gi, 'vídeo integrado'],
];
const entities = { quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', amp: '&' };
const accents = { acute: '\u0301', grave: '\u0300', circ: '\u0302', tilde: '\u0303', cedil: '\u0327' };

/** Um valor da loja sem marcas, sem código de página e com as palavras mais comuns em português. */
export function plain(html) {
  let text = html.replace(/<[^>]*>/g, ' ').replace(/&#0?39;/g, "'").replace(/&(quot|apos|lt|gt|nbsp|amp);/g, (_, name) => entities[name]);
  text = text.replace(/&(\w)(acute|grave|circ|tilde|cedil);/g, (_, letter, mark) => (letter + accents[mark]).normalize('NFC')).replace(/&#?\w{2,8};/g, ' ').replace(/^\s*[<>]\s*(?=\d)/, '').replace(/</g, ' menos de ').replace(/[™®©†]|\((?:TM|R)\)|(?<=[a-z])TM(?=[\d\s])/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.)])/g, '$1').trim();
  // "1,650 MB" tem a vírgula do milhar em inglês, e uns estúdios do Japão usam o algarismo de largura dupla.
  text = text.replace(/(\d)[.,](\d{3})(?=\s*MB\b)/gi, '$1$2').replace(/[\uFF10-\uFF19]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0xFEE0));
  for (const [from, to] of words) text = text.replace(from, to);
  for (const brand of brands) text = text.replace(new RegExp(`\\b${brand}\\b`, 'gi'), brand);
  return text.replace(/\s+/g, ' ').replace(/^[\s:*.-]+|[\s.;,|/*]+$/g, '').replace(/^(\d+) ?([MG]B) placa/, 'placa de $1 $2')
    .replace(/^(?:placa|qualquer|pelo menos)\b/, start => start[0].toUpperCase() + start.slice(1));
}

const months = { january: 'janeiro', february: 'fevereiro', march: 'março', april: 'abril', may: 'maio', june: 'junho', july: 'julho', august: 'agosto', september: 'setembro', october: 'outubro', november: 'novembro', december: 'dezembro' };
/** A segunda passada, já com "ou", "com" e "superior" no lugar: os pedaços mais raros. */
const leftovers = [
  // Avisos que não dizem nada na ficha.
  [/\s*[-(*]*\s*see (?:supported list|notes|below)[*)]*/gi, ''], [/^we recommend (?:an? )?/i, ''], [/^recommend(?:ed)? (?:pelo menos )?(?:an? )?/i, ''], [/\s+so you can\b.*$/i, ''], [/,? such as /gi, ', como '], [/\bperformance (?=equivalente to\b)/gi, 'desempenho '], [/\b(?:equivalente|equal|similar|comparable) to(?: an?)?\b/gi, 'equivalente a'], [/\bto (?=\d|Nvidia|AMD|ATI|Intel|GeForce|Radeon)/gi, 'até '], [/\brequires (?=Direct ?X|Vulkan|OpenGL|Shader|\d)/gi, 'Precisa de '], [/\(generally /gi, '(em geral, '], [/\(current equivalente /gi, '(equivalente atual: '], [/\*?\s*\(only\)|\s+only$/gi, ''],
  // Windows.
  [/\b(?:requires? an? )?((?:64|32) bits)(?: processor)? e operating system\b/gi, '$1'], [/\bany supported (?=Windows)/gi, ''], [/\bWindow (?=\d)/g, 'Windows '], [/\bWindows(?=(?:7|8|10|11)\b)/gi, 'Windows '], [/\bWIN(\d+)-(?=64 bits)/gi, 'Windows $1 '], [/\b(Windows [\d.]+)x64\b(?=.*64 bits)/gi, '$1'], [/\b(Windows [\d.]+)x64\b/gi, '$1 64 bits'], [/\bWindows(?=1[01]\b)/g, 'Windows '], [/\(use the ([^)]*)\)/gi, '($1)'], [/\bou superior versions?\b/gi, 'ou superior'],
  [/\((32|64) bits versions?\)/gi, '($1 bits)'], [/\bboth (?=32|64)/gi, ''], [/\b(?:the )?latest (?:feature update|SP\b|service packs?|(?:Windows )?updates?)(?: e updates)?(?: installed)?/gi, 'com as atualizações'], [/\ball available (?:Windows )?updates\b/gi, 'todas as atualizações'],
  [new RegExp(`\\b(${Object.keys(months).join('|')}) (20\\d\\d) update\\b`, 'gi'), (_, month, year) => `atualização de ${months[month.toLowerCase()]} de ${year}`],
  // Processador.
  [/\bcore\s*(?=i\d)/gi, 'Core '], [/\b(\d+) ou superior (?:hardware |logical )?(cores|threads)\b/gi, (_, count, kind) => `${count} ou mais ${/^c/i.test(kind) ? 'núcleos' : 'threads'}`], [/\b(\d+) physical cores minimum\b/gi, 'no mínimo $1 núcleos físicos'], [/\b(\d+\+?)[- ](?:physical |logical )?cores?\b/gi, '$1 núcleos'],
  [/\bsingle[- ]cores?\b/gi, 'um núcleo'], [/\b(?:hexa|six)[- ]cores?\b/gi, 'seis núcleos'], [/\b(?:octa|octo|eight)[- ]cores?\b/gi, 'oito núcleos'], [/\bhardware (?:CPU )?threads\b/gi, 'threads'], [/^processor /i, ''], [/\bfourth generation\b/gi, '4ª geração'], [/^(um|dois|quatro|seis|oito) núcleos CPU\b/i, (_, count) => `Processador de ${count.toLowerCase()} núcleos`], [/\b(\d+)-thread CPU\b/gi, '$1 threads'], [/\b(x64|x86|ARM64) architecture\b/gi, 'arquitetura $1'], [/\bx86 compatible\b/gi, 'x86'],
  [/,? requires? (?:an? )?(?:CPU )?(?:com )?(?:the )?(AVX2?|SSE ?[\d.]*)/gi, ', com $1'], [/\b(AVX2?|SSE ?[\d.]*) instruction set(?: support)?\b/gi, '$1'], [/\b(\d+) gen\b/gi, '$1ª geração'], [/\brecent generation\b/gi, 'geração recente'], [/,? com an average (?:CPU )?Passmark (?:score|G3D Mark) of (\d+)/gi, ', com nota $1 no Passmark'],
  // Memória de vídeo.
  [/\bGPU RAM: (\d+ ?[MG]B)(?: (?:video memory|VRAM))?/gi, '$1 de memória de vídeo'], [/\b(\d+\+? ?[MG]B) (?:of )?(?:dedicated )?(?:(?:video|graphics|display|GPU|placa de vídeo) (?:memory|RAM)|VRAM)\b/gi, '$1 de memória de vídeo'], [/\bde vídeo memory\b/gi, 'de vídeo'], [/^(\d+ ?[MG]B) dedicated$/i, '$1 de memória de vídeo'], [/\b(\d+ ?[MG]B) memory\b/gi, '$1 de memória'], [/\b(memória de vídeo) card\b/gi, '$1'],
  [/\b(\d+ ?[MG]B(?: de memória(?: de vídeo)?)?) minimum\b/gi, 'no mínimo $1'], [/\b(?:a )?min(?:imum)?(?: of)? (?=\d)/gi, 'no mínimo '],
  // Placa de vídeo.
  [/\bOpenGL ES 2\.0 hardware driver support required for WebGL acceleration\b\.?/gi, 'placa compatível com OpenGL ES 2.0'], [/\bgraphic cards?\b/gi, 'placa de vídeo'], [/\b(?:dedicated|discrete) placa de vídeo\b/gi, 'placa de vídeo dedicada'], [/\b(\d+ ?MB) 3D card\b/gi, 'placa 3D de $1'], [/\b(DirectX \d+) feature level (AMD ou Nvidia) card\b/gi, 'placa $2 compatível com $1'], [/\b(DirectX \d+\w?) placa de vídeo com\b/gi, 'placa compatível com $1 com'], [/\bsupported (?=placa)/gi, ''], [/\bou superior compatible driver\b/gi, 'ou superior'], [/\b32 bits color support\b/gi, 'cor de 32 bits'], [/\b(?:hardware )?ray ?-?tracing[- ]capable GPU\b/gi, 'placa de vídeo com ray tracing'],
  [/\b(?:any )?((?:Direct ?X|DX|OpenGL) ?[\d.]+c?(?: ou (?:(?:Direct ?X|DX) ?)?[\d.]+c?)*)[- ](?:compatible|capable|class) (?:placa de vídeo|card|GPU)\b/gi, 'placa compatível com $1'], [/^(DX ?\d+ \([^)]*\)) capable\b/i, 'placa compatível com $1'], [/\b(Vulkan|OpenGL|DirectX) supported (?:placa de vídeo|GPU)\b/gi, 'placa compatível com $1'],
  [/^(Vulkan|OpenGL) placa de vídeo\b/i, 'placa compatível com $1'], [/\bou equivalente performance (?:&|e) VRAM\b/gi, 'ou equivalente em desempenho e memória de vídeo'], [/\bIntel discrete GPU equivalente\b/gi, 'placa dedicada equivalente da Intel'], [/\b(?:an? )?(?:dedicated|discrete) ou modern integrated GPU\b/gi, 'placa de vídeo dedicada ou integrada recente'], [/\b(?:an? )?(?:dedicated|discrete) GPU\b/gi, 'placa de vídeo dedicada'], [/\b(?:onboard|integrated) (?:graphics(?: chipset)?|GPU)\b/gi, 'vídeo integrado'], [/^integrated (?=Intel|AMD)/i, 'vídeo integrado '],
  [/\(shared\)/gi, '(compartilhada)'], [/\bintegrated\b/gi, 'integrado'], [/\bdedicated\b/gi, 'dedicada'], [/\b(equivalente|series) card\b/gi, '$1'], [/\b(ou (?:equivalente|superior)) performance\b/gi, '$1'], [/(^|: )an? placa (?=compatível|de vídeo (?:com|dedicada))/gi, '$1placa '], [/\b((?:AMD|Nvidia)(?:(?:\/| ou )(?:AMD|Nvidia))?) (placa de vídeo (?:dedicada|com ray tracing))\b/g, '$2 da $1'], [/\bfor (?=\d+p\b|ray ?tracing)/gi, 'para '], [/^GPU: ?/i, ''],
  [/,? ?(?:\b(?:com )?support (?:for|of)|\bsupport(?:ing|s)?|\bcapable of|\busing) (?=Direct ?X|Direct3D|OpenGL|Vulkan|DX|(?:Pixel )?Shader)/gi, ' compatível com '], [/\b((?:Direct ?X|Direct3D|OpenGL|Vulkan|DX|WebGL|GLSL|Shader Model|Shader) ?[\d.]*c?\+?) support(?:ed)?\b/gi, '$1'],
  [/\b(?:relatively )?(?:modern|recent) placa de vídeo dedicada\b/gi, 'placa de vídeo dedicada recente'], [/\s*\bMonitor Resolution: ?/gi, ', tela de '], [/\((high|ultra|low|medium) settings\)/gi, (_, level) => `(qualidade ${{ high: 'alta', ultra: 'ultra', low: 'baixa', medium: 'média' }[level.toLowerCase()]})`],
  // Frases inteiras, e a ordem do inglês.
  [/^(?:integrated graphics|vídeo integrado) should be enough$/i, 'Vídeo integrado basta'], [/^most (?:dedicated|dedicada) GPUs should work$/i, 'Quase toda placa de vídeo dedicada serve'], [/^you will need a (?=placa de vídeo)/i, ''], [/\b(placa de vídeo) that\s+(?=compatível)/gi, '$1 '],
  [/(?:\s+(?:ou|e))?\s+over\b(?=\s*(?:,|ou\b|$))/gi, ' ou superior'], [/\s+up to date\b/gi, ' com as atualizações'], [/\b(\d+)\+? gigs of RAM(?: GB)?/gi, '$1 GB'], [/(GHz) to (?=dois|quatro|\d)/gi, '$1 a '], [/\bbits of (?=Windows)/gi, 'bits, '], [/\bno more than (\d+) generations old\b/gi, 'de no máximo $1 gerações atrás'],
  [/ level\)/gi, ')'], [/\bcom ARB extensions acceptable\)/gi, 'com extensões ARB também serve)'], [/\bfour plus cores?\b/gi, 'quatro ou mais núcleos'], [/\bfour-cores?\b/gi, 'quatro núcleos'], [/^OS:? (?=Windows)/i, ''], [/(Windows \S+(?: \S+ bits)?) OS\b/g, '$1'],
  [/\bou equivalente (placa (?:compatível com \S+(?: \d+)?|de vídeo dedicada|de vídeo))/gi, 'ou $1 equivalente'], [/\bou placa compatível com (\S+) equivalente/gi, 'ou placa equivalente compatível com $1'], [/\bou equivalente (DX\d+) GPU\b/gi, 'ou placa equivalente compatível com $1'], [/\bou equivalente (AMD|Intel)(?: (dois|quatro) núcleos)?(?: CPU|-Hardware)?\b/gi, (_, maker, cores) => `ou equivalente da ${maker}${cores ? ` de ${cores} núcleos` : ''}`], [/\bAGP placa de vídeo\b/gi, 'placa de vídeo AGP'], [/ com hardware (?:T&L|transform & lighting) support\b/gi, ' com T&L'], [/(compatível com DirectX [\d.]+) placa de vídeo AGP\b/gi, '$1, AGP,'],
  [/\bPlaca de (\d+ ?[MG]B) de vídeo\b/gi, 'Placa de vídeo de $1'], [/(^|, )(\d+ ?[MG]B) placa de vídeo\b/gi, '$1placa de vídeo de $2'],
  [/\s+w\/ ?/gi, ' com '], [/[–-] Some examples(?: \([^)]*\))?:/gi, '- exemplos:'], [/^a gaming /i, ''], [/^(?:a )?VESA compatible Super VGA card/i, 'placa Super VGA compatível com VESA'], [/\bof dedicada VRAM\b/gi, 'de memória de vídeo dedicada'], [/\b(\d+\+? ?[MG]B) available (?:video|graphics) memory\b/gi, '$1 de memória de vídeo'], [/^the (?=\d)/i, ''], [/^operating system: ?/i, ''], [/\(all (64 bits)\)/gi, '($1)'], [/^requires (?:a )?(?=64 bits)/i, ''], [/^requires GPU\b/i, 'Placa de vídeo'], [/ \/ SSD recommended$/i, ''], [/\s+if you\b.*$/i, ''],
  [/\bbetter than (?=Intel|Nvidia|AMD)/gi, 'melhor que '], [/^current gen /i, 'Geração atual do '], [/\b(Core i\d) of ([\w ]+?) generation\b/gi, '$1 da geração $2'], [/\b(\d+)th e (\d+)ª geração(?: CPUs)?/gi, '$1ª e $2ª geração'], [/\b(Windows \d+) recommended\b(?!\))/gi, '$1 recomendado'], [/\breally just about anything made after (\d{4})/gi, 'quase qualquer um feito depois de $1'],
  [/(?: architectures)? (?:is|are) recommended\)/gi, ' recommended)'], [/,? (?:is|are) recommended(?: placa de vídeo)?\b(?!\))/gi, ' (recomendado)'], [/\(recommended\)/gi, '(recomendado)'], [/\(minimum\)/gi, '(mínimo)'], [/(\dghz) minimum\b/gi, '$1 no mínimo'], [/\bfor (?=\d+[pk]|VR\b|Rift)/gi, 'para '], [/(\d+ ?(?:p|K)) on (High|Low) Settings/gi, (_, size, level) => `${size} em qualidade ${/high/i.test(level) ? 'alta' : 'baixa'}`],
  [/\b(?:WebGL|3D) compatible placa de vídeo\b/gi, 'placa de vídeo compatível com WebGL'], [/^3D (?:capable )?placa de vídeo\b/i, 'placa de vídeo 3D'], [/\bhardware accelerated graphics\b/gi, 'placa de vídeo'], [/\b3D Hardware Accelerator Card\b/gi, 'placa 3D'], [/\b([MG]B) dedicada memory\b/gi, '$1 de memória dedicada'], [/\bdedicada (?:memory|VRAM ou shared RAM)\b/gi, text => /shared/i.test(text) ? 'dedicada ou compartilhada' : 'memória dedicada'], [/\bcompatible (?=com )/gi, 'compatível '],
  [/\b((?:ATI|AMD|Nvidia) ou (?:ATI|AMD|Nvidia)) card\b/gi, 'placa da $1'], [/^(\d+ ?[MG]B) placa da (.+)/i, 'placa da $2 de $1'], [/^(\d+ ?[MG]B) placa 3D\b/i, 'placa 3D de $1'], [/\bou AMD equivalents?\b/gi, 'ou equivalente da AMD'], [/\bou equivalente (DirectX \d+)[- ]card\b/gi, 'ou placa equivalente compatível com $1'], [/\bqualquer card\b/gi, 'qualquer placa'], [/\bdedicada newer than (\d{4})/gi, 'dedicada de $1 em diante'], [/ ou superior desktop resolution\b/gi, ' ou superior'],
  [/^Monitor Resolution:? ?/i, 'tela de '], [/\.? ?16:9 aspect ratio for fullscreen/gi, ''], [/,? system memory\b/gi, ''],
  [/^not specified$/i, ''], [/\banything (?:made|released) after (\d{4})\b/gi, 'qualquer um lançado depois de $1'], [/\b(?:qualquer|any(?:thing)?)(?: made)? within the last decade\b/gi, 'qualquer um dos últimos 10 anos'],
  [/\b(?:qualquer|any(?:thing)?)(?: made)? within the last (\d+) years\b/gi, 'qualquer um dos últimos $1 anos'], [/ made within the last \d+ years\b/gi, ''], [/\bintegrad[oa] will run (?:at|a) (\d+p)/gi, 'a integrada roda em $1'], [/\bpost-(\d{4}) graphics hardware\b/gi, 'placa de vídeo lançada depois de $1'], [/^anything should do$/i, 'Qualquer um serve'],
  [/\b1?00% compatible CPU\b/gi, '100% compatível'], [/\((\d+) ou mais logical\)/gi, '($1 threads)'], [/ ?\((\d+)\+ logical\)/gi, ' ($1 ou mais threads)'], [/\bcom HyperThreading technology\b/gi, 'com HyperThreading'],
  [/\b(\d+)[- ]Thread\b(?: CPU)?/g, '$1 threads'], [/\(only 64 bits(?: OSs?)?\)?/gi, '(só 64 bits)'], [/\((\w+) update ou superior\)/gi, '(versão $1 ou superior)'], [/\b(\d+ ?x ?\d+) minimum resolution\b/gi, 'tela de $1 ou maior'],
  [/\b(\d+ ?[MG]B) Full HD resolution\b/gi, '$1, em Full HD'], [/\bplaca compatível com ((?:DirectX|OpenGL) [\d.]+c?) (?:GFX card|hardware accelerated placa de vídeo)\b/gi, 'placa compatível com $1'],
  [/^100% placa compatível/i, 'placa 100% compatível'], [/\bcom shader versão ([\d.]+) support\b/gi, 'e shader $1'], [/\s*\(See Steam forum for details\)/gi, ''], [/\s*\(Current available GPU [^)]*\)/gi, ''], [/, each com (?=\d)/gi, ', com '], [/\bdedicada recommended\b/gi, 'dedicada (recomendado)'], [/\bdedicada made after ~?(\d{4})/gi, 'dedicada lançada depois de $1'],
  [/\bplaca de vídeo and driver\b/gi, 'placa de vídeo'], [/\((\d+p) (low|high|ultra|extreme)\)/gi, (_, size, level) => `(${size}, qualidade ${{ low: 'baixa', high: 'alta', ultra: 'ultra', extreme: 'máxima' }[level.toLowerCase()]})`],
  // Palavras soltas.
  [/\s*\([^()]*\bnot recommended\)/gi, ''], [/\s*\(see additional notes[^)]*\)/gi, ''], [/\(([^()]*?) recommended\)/gi, '(recomendado: $1)'], [/\s*& (?:above|up|higher|better)\b/gi, ' ou superior'], [/\bou similar\b/gi, 'ou equivalente'], [/\bou the (?:newer )?/gi, 'ou '], [/\bou other\b/gi, 'ou outra com'], [/\bfrom (?=Nvidia|AMD|Intel)/gi, 'da '], [/\b(?:relatively )?(?:modern|recent)\s+/gi, ''],
  [/\bany (?:GPU|placa de vídeo)\b/gi, 'qualquer placa de vídeo'], [/\bany (dois|quatro|seis|oito) núcleos\b/gi, 'qualquer um de $1 núcleos'], [/\bany (\d[\d.]* ?GHz\+?) (?:CPU\b)?(Intel ou AMD)?/gi, (_, clock, makers) => makers ? `qualquer ${makers} de ${clock}` : `qualquer um de ${clock}`], [/\bany\b/gi, 'qualquer'], [/(?<!not )(?<!un)\s*\b(?:is |are )?(?:required|mandatory|needed)\b/gi, ''], [/(ou superior|\d) supported\b/gi, '$1'], [/\s*[([]\s*[)\]]/g, ''], [/\b(com|ou) (?:the )?\1\b/gi, '$1'],
  [/\.?\s*\(recomendado: if running [^()]*\)/gi, ''],
];
/** A terceira passada: o que ainda sobrava em inglês nos 3.115 jogos lidos até 25/12/2026. */
const api = String.raw`(?:DirectX|Direct3D|DX|OpenGL|WebGL|Vulkan)(?: API)?(?: ?[\d.]+[abc]?\+?(?:\/[\d.]+)?)?(?: ou superior| \([^()]*\)|\/shader ?[\d.]+| shader model \w+)?`;
const lastWords = [
  // Nomes escritos de um jeito raro, para as regras de baixo os reconhecerem.
  [/ГБ/g, 'GB'], [/\bOpen GL\b/gi, 'OpenGL'], [/\b(?:Direct X|DxX) ?(?=\d)/gi, 'DirectX '], [/\(w\/ ?/gi, '(com '], [/(\d)-threads\b/gi, '$1 threads'], [/\b(\d+) HW threads\b/gi, '$1 threads'],
  // Memória e disco.
  [/(\d) ?([MG])b(\+?) (?:of )?(?:system )?ram\b/gi, (_, digit, unit, plus) => `${digit} ${unit.toUpperCase()}B${plus} de RAM`], [/\b(512|1024|2048) RAM\b/g, '$1 MB de RAM'], [/(\d) ?gb v-ram\b/gi, '$1 GB de memória de vídeo'],
  [/(\d ?[MG]B\+?) (?:video memory|VRAM)\b/gi, '$1 de memória de vídeo'], [/\bGraphic Memory (\d+ ?GB) ou superior/gi, 'memória de vídeo de $1 ou mais'], [/\bit needs (\d+ ?GB de memória) allocation\b/gi, 'precisa de $1'],
  // Placa de vídeo.
  [new RegExp(String.raw`\b(${api})[- ](?:compatible|compatibe|compliant|capable|based|supporting)\b(?: (?:placa de vídeo|GPU|hardware)\b)?`, 'gi'), 'placa compatível com $1'], [/^compatible (?=OpenGL)/i, 'placa compatível com '], [/^com (?=compatível com )/i, 'placa '],
  [/(?<=compatível com (?:DirectX|DX|Vulkan) ?[\d.]+(?: ou \d+)?) (?:hardware|driver|for Windows)\b/gi, ''], [/(placa compatível com .+) e driver$/i, '$1'], [/^placa compatível com Vulkan API (Nvidia) \/ (AMD) GPU\b/i, 'placa $1 ou $2 compatível com Vulkan,'], [/^(DirectX \d+) Graphics Adapter\b/i, 'placa compatível com $1'],
  [/^(DirectX \d+) GPU com hardware (\S+) decode\b/i, 'placa compatível com $1 e vídeo $2'], [/^(\d+ ?[MG]B) (?:100% )?(DirectX \d+) e shaders? ([\d.]+) compatible (?=AMD|Nvidia)/i, 'placa de $1 compatível com $2 e shader $3: '], [/^(\d+ ?[MG]B) shader-capable placa de vídeo/i, 'placa de vídeo de $1 com shader'],
  [/, 32 bits 3D Accelerated placa de vídeo supporting hardware Pixel shaders \(versão (\d)\)/gi, ' e pixel shader $1'], [/, (shader [\d.]+)[–-]enabled placa de vídeo based on /gi, ' e $1, como '], [/\bhardware-accelerated (?=WebGL)/gi, ''], [/\(support (?=WebGL)/gi, '(compatível com '], [/\bcom (?:full (?=Vulkan)|hardware (?=T&L))/gi, 'com '],
  [/^(\d+ ?[MG]B) 3D placa de vídeo\b/i, 'placa de vídeo 3D de $1'], [/^(\d+ ?[MG]B) placa compatível\b/i, 'placa de $1 compatível'], [/ e the (\w+) extension\b/gi, ' e a extensão $1'], [/\bqualquer entry-level GPU\b/gi, 'qualquer placa de entrada'], [/\boff-board placa de vídeo of (?=pelo menos)/gi, 'placa de vídeo dedicada com '], [/\bcom base frequency (?=\d)/gi, 'com frequência base de '],
  [/^dedicada graphics: /i, 'placa de vídeo dedicada com '], [/^dedicada graphics\b/i, 'placa de vídeo dedicada'], [/\bdedicada graphics\b/gi, 'dedicada'], [/^integrado placa de vídeo will do$/i, 'Vídeo integrado serve'], [/^onboard$/i, 'vídeo integrado'], [/\bvídeo integrado supported\b/gi, 'vídeo integrado também serve'], [/^no GPU$/i, 'Não precisa de placa de vídeo dedicada'],
  [/ cards?(?= ou superior|\)|$)/gi, ''], [/ class(?: placa de vídeo)?(?=\)| ou |$)/gi, ''], [/\ball (?=Nvidia|ATI|AMD)/gi, ''], [/ chipsets\b/gi, ''], [/ family ?(?=\()/gi, ' '], [/ family\b/gi, ''], [/\(excluding /gi, '(menos '], [/\s*-\s*latest drivers$/i, ''], [/\b(\w+) architecture\b/gi, 'arquitetura $1'],
  [/\b(shader model [\d./]+) support\b/gi, '$1'], [/, com a placa (?=compatível)/gi, ', '], [/(compatível com DirectX [\d.]+) (?=\d+ ?[MG]B)/gi, '$1 com '], [/\b(de RAM)\(/g, '$1 ('],
  // Processador.
  [/^64 bits Intel compatible (dois|quatro) núcleos CPU$/i, 'Processador de 64 bits de $1 núcleos'], [/^(.+?) high end (dois|quatro) núcleos CPU$/i, '$2 núcleos a $1, de linha alta'], [/^high-performance (dois|quatro) núcleos CPU ou quatro núcleos CPU$/i, '$1 núcleos rápidos ou quatro núcleos'], [/^high-range (.+)$/i, '$1 de linha alta'], [/^Prozessor (quatro núcleos) CPU\b/i, '$1'],
  [/\b(SSE\d|AVX2?) compatible instruction set\b/gi, 'processador com $1'], [/\bx86-compatible\b/gi, 'x86'], [/ for netbook class devices\b/gi, ' em netbook'], [/^com a clock frequency of /i, ''], [/\s*\(for MP host\)/gi, ''], [/\bup (?=até )/gi, ''], [/\bat (?=~?\d)/gi, 'a '],
  [/\bfrom (?:around )?(20\d\d) ou superior\b/gi, 'de $1 ou mais novo'], [/^from (?=\d)/i, 'a partir de '],
  // Windows.
  [/^Precisa de 64 bits Operating system: /i, ''], [/(com as atualizações) installed\b/gi, '$1'], [/\((64 bits) supported\)/gi, '(inclusive $1)'], [/(?<=\d) all x64\b/gi, ' 64 bits'], [/\bcom Platform Update for Windows Vista\b/gi, 'com a atualização de plataforma'],
  // Tela, qualidade e recados.
  [/\b(\d+) ?hz monitor\b/gi, 'tela de $1 Hz'], [/\(game in (\d+p)\)/gi, '(em $1)'], [/^(\d+x\d+) High Color ?\+?$/i, 'tela de $1 ou maior'], [/\bpreset (low|high)\b/gi, (_, level) => `qualidade ${/low/i.test(level) ? 'baixa' : 'alta'}`], [/\bhardware ray tracing (on|off)\b/gi, (_, state) => `${/on/i.test(state) ? 'com' : 'sem'} ray tracing`],
  [/\(Non-VR\/Minimum VR\)/gi, ' (sem VR, ou o mínimo para VR)'], [/\(Recommended VR\)/gi, '(recomendado para VR)'], [/\bruns on (?=Intel)/gi, 'Roda em '], [/\((\d{4}) onwards\)/gi, '(de $1 em diante)'], [/\(i\.e\. /gi, '(como '], [/^an? (?=\d)/i, ''], [/\b(ou equivalente) supported\b/gi, '$1'],
  [/ for really nice \w+$/i, ''], [/^(?:.*\btsp of\b.*|you'll need a screen|HyperRomance GPU\b.*)$/i, ''],
  // O que cada estúdio escreve do seu jeito, visto nos 3.129 jogos lidos até 25/12/2026.
  [/\bmust (?=compatível)/gi, 'placa '], [/\. placa de vídeo must have (?=\d)/gi, ', com '], [/\bfully (?=placa)/gi, ''], [/\bcom full (?=OpenGL|Vulkan|Direct)/gi, 'com '],
  [/^true (dois|quatro) núcleos CPU\b/i, '$1 núcleos'], [/\bsince (\d{4})\b/gi, 'de $1 em diante'], [/\bcom release date (\d{4}) ou superior\b/gi, 'de $1 ou mais novo'],
  [/\bafter (?=atualização)/gi, 'com a '], [/\s*\(admin rights\)/gi, ''], [/^FOR (?=\(SP3\))/, 'Windows XP '], [/\bcom DirectX 11 update(?: \([^)]*\))?/gi, 'com a atualização do DirectX 11'],
  [/\. Platform Update for Windows 7 SP1 e Windows Server 2008 R2 SP1$/i, ', com a atualização de plataforma'], [/\bcom Platform Update(?: for Windows 7)?\b/gi, 'com a atualização de plataforma'],
  [/\bou analogue\b/gi, 'ou equivalente'], [/\be equivalents\b/gi, 'ou equivalente'], [/\bnew-gen (i\d)\b/gi, '$1 recente'], [/\bmid-range GPU\b/gi, 'placa de linha média'],
  [/\b(i\d) Generation\b/gi, '$1'], [/\((\d+)\/(\d+) Generation\)/gi, '($1ª ou $2ª geração)'], [/\b(i\d) gen (\d+)\b/gi, '$1 de $2ª geração'], [/\{(?=\d+ núcleos\))/g, '('],
  [/\bmin[iu]mum (?=\d)/gi, 'no mínimo '], [/\bde memória allocation\b/gi, 'de memória'], [/\bno ((?:32|64) bits)(?: OS)?\b/gi, 'em $1'], [/(\d ?[GM]B\b[^()]*(?:\([^()]*\)|de vídeo)) [GM]B$/, '$1'], [/^(\d+) ?\(Dual-channel\) GB$/i, '$1 GB (dual-channel)'], [/\)"$/, ')'],
  [/\(DLSS enabled\)/gi, '(com DLSS)'], [/(?:\bcom )?\b(?:ReBAR|Resizable BAR) (?:on|enabled)\b/gi, 'com Resizable BAR ligado'], [/\bIntel vídeo integrado (HD \d+)/gi, 'vídeo integrado Intel $1'],
  [/, framebuffer object support\. E\.g\. /gi, ' e framebuffer object, como '], [/\be\.g\.,? ?/gi, 'como '], [/, vertex texture fetch support\b/gi, ' e vertex texture fetch'],
  [/\bintegrado ou dedicada\b/gi, 'integrada ou dedicada'], [/\bou a (?=vídeo integrado)/gi, 'ou '], [/-series placa de vídeo\b/gi, ''], [/\bcompatível (?=Pixel Shader)/gi, 'compatível com '],
  [/ ou (\d+x\d+) over display\b/gi, ', tela de $1 ou maior'], [/^(\d+x\d+) pixel ou superior$/i, 'tela de $1 ou maior'], [/, DirectX ?(\d+) GPU$/i, ' e DirectX $1'],
  [/^(Shader Model [\d.]+ \([^)]*\)) support \+ /i, 'placa compatível com $1 e '], [/^Pixelshader ([\d.]+) enabled placa de vídeo ?\(placa (?=compatível)/i, 'placa de vídeo com pixel shader $1 ('],
  [/^DX10, DX11, e placa compatível com DX12 GPUs\b/i, 'placa compatível com DX10, DX11 e DX12'],
];
const english = new Set('the is are not that this you we so may should can could will be been have has for from to of below such which than some most an it if when however please note only allows due unsupported supported enhanced specific released requires your our'.split(' '));
/** Uma frase em que sobraram várias palavras do inglês. Uma só, como em "Creators Update", é nome. */
const foreign = phrase => /\b(?:not|un)\s?(?:supported|recommended)\b|\bno support\b|\bnot guaranteed\b|\bmight not\b|\b(?:doesn't|don't|does not) support\b/i.test(phrase) || phrase.split(/[^\p{L}']+/u).filter(word => english.has(word.toLowerCase())).length > 1;
/** O valor de uma linha da tabela em português. A frase que continua em inglês sai: ela é sempre um aviso à parte. */
export function tidy(text) {
  for (const [from, to] of [...leftovers, ...lastWords]) text = text.replace(from, to);
  // "GTX 1060, Intel Arc not supported" perde só o aviso. Em "a série X, como a Y, are not supported", quem não serve é a frase toda.
  text = text.replace(/,(?!\s*(?:is|are|not|but)\b)[^,;.()]*\b(?:not|un)\s?(?:supported|recommended)\b[^,;.()]*/gi, '');
  text = text.replace(/\s*[([]([^()[\]]*)[)\]]/g, (all, inside) => foreign(inside) ? '' : all)
    .split(/(?<=[.;]\s)|(?=\s-\s)/).filter(phrase => !foreign(phrase)).join('');
  return text.replace(/\s+/g, ' ').replace(/\s+([,.;)])/g, '$1').replace(/([([])\s+/g, '$1').replace(/^[\s:*,.-]+|[\s.;,|/*-]+$/g, '').replace(/^compatível com/, 'placa compatível com')
    .replace(/^(?:placa|processador|a partir|qualquer|pelo menos|no mínimo|vídeo|arquitetura|para|tela|melhor|quase|equivalente|um|dois|quatro|seis|oito)\b/, start => start[0].toUpperCase() + start.slice(1));
}

/** O tamanho em uma linha: "60 GB de espaço disponível" vira "60 GB". */
const amount = text => text.replace(/ de (?:RAM|espaço disponível)$/i, '').replace(/(\d)\s?([MG]B)\b/gi, (_, digit, unit) => `${digit} ${unit.toUpperCase()}`)
  .replace(/ (?:of )?(?:RAM|available space|free|de espaço livre)$/i, '');

/** "1 MB" é erro de digitação do estúdio: nem o Half-Life de 1998 cabe em tão pouco. */
const tooSmall = size => /MB/i.test(size) && parseFloat(size) < 16;

/** A memória com um tamanho só fica no número. Uns jogos antigos têm um para cada Windows, e o texto continua. */
const memory = value => {
  // Em "8 DDR4 GB", o tamanho é o 8.
  const text = value.replace(/(\d)\s*DDR\d\w*\s*(?=[GM]B)/gi, '$1 ');
  const sizes = text.match(/\d[\d.,]*\s*[GM]B\b/gi) ?? [];
  if (sizes.length === 1 && tooSmall(sizes[0])) return '';
  return amount(sizes.length === 1 ? sizes[0] : text.replace(/(B) to (?=\d)/g, '$1 a ').replace(/ (?:for|on) (?=Windows|Vista|XP|32|64)/g, ' no '));
};

/** "16 MB" num jogo de Windows 10 é GB escrito errado: nenhum Windows desses abre com tão pouco. */
const sensible = level => {
  if (/Windows (?:7|8|10|11)\b/.test(level.so ?? '') && /^[\d.]+ MB$/.test(level.ram ?? '') && parseFloat(level.ram) < 32) delete level.ram;
  return level;
};

/** O disco só precisa do número: "Pelo menos 10 GB of available space for installation, plus…" vira "10 GB". */
const space = text => {
  // Em "5available space GB", o texto pronto da loja entrou no meio do número.
  const [, size, unit] = text.replace(/(\d)\s*available space\s*(?=[GMT]B)/i, '$1 ').match(/(\d[\d.,]*)\+?\s*(?:SSD\s*)?([GMT]B)\b/i) ?? [];
  const read = size ? `${size} ${unit.toUpperCase()}` : amount(text);
  return size && tooSmall(read) ? '' : read;
};

/** Se o jogo pede SSD ou só recomenda, pela frase que fala dele. "50 GB SSD" pede, e "SSD needed for optimal gameplay" é só um conselho. */
const solidState = text => {
  const phrases = text.split(/[.;|](?!\d)/).filter(phrase => /\b(?:SSD|NVMe|solid[- ]state)\b/i.test(phrase));
  if (!phrases.length) return null;
  // Só a negação colada na exigência conta: em "SSD required, HDD not supported", o SSD continua obrigatório.
  const denied = /\bno SSD\b|\b(?:not|n[ãa]o(?: [ée])?)\s+(?:\w+\s+)?(?:requir|need|necess|mandatory|obrigat|exig|requer|precis)\w*/i;
  const advice = /recom+end|preferenc|prefer[êe]nc|preferred|ideal|for (?:an? )?(?:optim|best|better|smooth|fast|quick|short)|best (?:when|experienced|played)|aconselh|optional|opcional|advis|suggest|sugerid|indicad|encourag|desir|helps?\b|improv|faster|reduc|better on|\bou HDD?\b|\bor HDD?\b|HDD? (?:ou|or)\b/i;
  const forced = phrases.some(phrase => !denied.test(phrase) && !advice.test(phrase));
  return forced ? 'obrigatorio' : 'recomendado';
};

/** Um dos dois blocos, o mínimo ou o recomendado. Sem nenhuma linha conhecida, null. */
export function readLevel(html) {
  if (typeof html !== 'string') return null;
  const found = {};
  // A maioria vem em itens de lista. Uns jogos antigos só trocam de linha.
  for (const line of html.split(/<li\b[^>]*>/).flatMap((part, _, all) => all.length > 2 ? [part] : part.split(/<br\s*\/?>|<\/p>/i))) {
    const [, name, value] = line.replace(/<[^>]*>/g, ' ').match(/^\s*([^:]{2,40}?)[\s*]*:([\s\S]*)$/) ?? [];
    const key = name && labels.find(([, pattern]) => pattern.test(name.trim()))?.[0];
    const text = key && plain(value);
    // Um estúdio colou o modelo de ficha inteiro em cada linha, e isso não responde nada.
    const pasted = key !== 'notas' && (text?.length > 320 || /\b(?:processor|memory|graphics|storage|disk space):/i.test(text ?? ''));
    if (text && !pasted && !found[key]) found[key] = text;
  }
  // "TBD", "potato" e o processador "64" não respondem nada.
  for (const key of Object.keys(found)) if (/^(?:tb[dca]|n\/?a|yes|no|none|-+|\?+|potato.*)$/i.test(found[key]) || (key === 'cpu' && /^(?:64|32)$/.test(found[key]))) delete found[key];
  if (/^\d+(?:\.\d)?(?:, ?\d+)*$/.test(found.so ?? '')) found.so = `Windows ${found.so}`;
  // Uns poucos só dizem o disco ou a memória nas observações, ou põem a memória no fim do processador.
  if (!found.disco) {
    const about = (found.notas ?? '').split(/[.;|](?!\d)/).filter(phrase => /\b(?:SSD|HDD?|space|espaço|storage)\b/i.test(phrase)).join(' ');
    const [size] = about.match(/\b\d[\d.,]*\s*[GT]B\b(?!\s*(?:de )?(?:RAM|VRAM|mem))/i) ?? [];
    if (size) found.disco = size;
  }
  if (!found.ram) {
    const [, size] = found.notas?.match(/\b(?:RAM|Memory|Memória):\s*(\d+\s*GB)/i) ?? found.cpu?.match(/,\s*(\d+\s*GB) de RAM$/i) ?? [];
    if (size) { found.ram = size; if (found.cpu) found.cpu = found.cpu.replace(/,\s*\d+\s*GB de RAM$/i, ''); }
  }
  const { notas = '', ram, disco, ...rest } = found;
  for (const key of Object.keys(rest)) if (!(rest[key] = tidy(rest[key]))) delete rest[key];
  const storage = `${disco ?? ''} ${notas}`;
  // O disco comum não serve, ou serve mal. A loja só tem as observações para dizer isso.
  const ssd = solidState(storage);
  const size = ram && tidy(memory(ram));
  const disk = disco && space(disco);
  const level = sensible({ ...rest, ...(size && { ram: size }), ...(disk && { disco: disk }), ...(ssd && { ssd }) });
  return Object.keys(level).length ? level : null;
}

/** Uns jogos antigos trazem tudo em uma frase só: "processador de 500 MHz, 96 MB de RAM, placa de vídeo com 16 MB, Windows XP". */
function readPhrase(html) {
  if (typeof html !== 'string') return null;
  const parts = plain(html.replace(/<[^>]*>/g, ' ').replace(/^\s*(?:Minimum|Mínimo|Recommended|Recomendado)\s*:/i, '')).split(/,(?![^(]*\))/).map(part => part.trim());
  const part = pattern => parts.find(text => pattern.test(text));
  const [so, cpu, video, ram] = [part(/^Windows\b/i), part(/\bprocessador\b/i), part(/\bplaca de vídeo\b/i), part(/\bRAM\b/)?.match(/\d[\d.,]*\s*[MG]B/i)?.[0]];
  // Sem o processador e a memória, a frase é outra coisa.
  if (!cpu || !ram) return null;
  return { ...(so && { so: tidy(so) }), cpu: tidy(cpu.replace(/^processador (?:de )?/i, '')), ...(video && { video: tidy(video) }), ram: amount(ram) };
}

/** O que a ficha mostra. `data` é a resposta da loja para um jogo. */
export function readRequirements(data) {
  const pc = Array.isArray(data?.pc_requirements) ? {} : data?.pc_requirements ?? {};
  // Em uns poucos, o recomendado vem dentro do bloco mínimo.
  const [first, ...rest] = typeof pc.minimum === 'string' && !pc.recommended ? pc.minimum.split(/\b(?:Recommended|Recomendado)\s*:/i) : [pc.minimum];
  const second = rest.length ? rest.join(' ') : pc.recommended;
  const [min, rec] = [readLevel(first) ?? readPhrase(first), readLevel(second) ?? readPhrase(second)];
  return { ...(min && { min }), ...(rec && { rec }), ...(data?.platforms?.mac && { mac: true }), ...(data?.platforms?.linux && { linux: true }) };
}

/** A leitura guardada passa de novo pela tradução. Assim, uma regra nova vale na coleta seguinte, sem esperar o prazo nem pedir nada à loja. */
export function refresh(game) {
  const again = ([key, value]) => [key, key === 'ssd' ? value : key === 'disco' ? space(value) : tidy(value)];
  for (const name of ['min', 'rec']) if (game[name]) {
    game[name] = sensible(Object.fromEntries(Object.entries(game[name]).map(again).filter(([, value]) => value)));
    if (!Object.keys(game[name]).length) delete game[name];
  }
  return game;
}

/**
 * O pacote com vários jogos, como a trilogia do GTA, é lido na página de um deles. A máquina serve para todos, mas o espaço em disco
 * é só o daquele jogo: a ficha fica sem a linha.
 */
export function withoutDisk(game) {
  for (const name of ['min', 'rec']) if (game[name]) {
    const { disco, ssd, ...rest } = game[name];
    if (Object.keys(rest).length) game[name] = rest; else delete game[name];
  }
  return game;
}

/** Quem ler agora: sem leitura primeiro, na ordem da vitrine, e depois os vencidos. */
export function readingQueue(history, offers, known, now) {
  const order = new Map(offers.map(({ slug }, position) => [slug, position]));
  const age = slug => known[slug]?.id === history[slug].id ? Date.parse(known[slug].readAt) || 0 : 0;
  return Object.keys(history).filter(slug => now - age(slug) > staleAfter)
    .sort((a, b) => age(a) - age(b) || (order.get(a) ?? Infinity) - (order.get(b) ?? Infinity) || 0);
}

async function run() {
  const count = Number(process.argv[2] ?? 30);
  if (!(count > 0)) throw new Error('Uso: node scripts/requisitos.mjs [quantos]');
  const folder = new URL('../src/data/', import.meta.url);
  const read = async (file, empty) => readFile(new URL(file, folder), 'utf8').then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT' && empty) return empty;
    throw error;
  });
  const [offers, history, known] = await Promise.all([read('steam.json'), read('historico-steam.json'), read('requisitos-steam.json', {})]);
  Object.values(known).forEach(refresh);
  const readAt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format();
  let [done, streak] = [0, 0];
  // A coleta dá dois minutos a este passo. Com a loja lenta, é melhor guardar o que já veio.
  const deadline = Date.now() + Math.max(90, count * 2) * 1000;
  for (const slug of readingQueue(history, offers.games, known, Date.now()).slice(0, count)) {
    if (Date.now() > deadline) break;
    const { id } = history[slug];
    try {
      const response = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&l=brazilian&cc=br&filters=basic,platforms`, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { success, data } = (await response.json())?.[id] ?? {};
      if (success === undefined) throw new Error('resposta vazia');
      const found = success ? readRequirements(data) : {};
      // Um jogo que saiu da loja, ou que veio sem os blocos, guarda os requisitos de antes, e só volta para a fila no prazo.
      known[slug] = found.min || found.rec ? { id, readAt, ...found } : { ...(known[slug]?.id === id && known[slug]), id, readAt };
      done++; streak = 0;
    } catch (error) {
      console.warn(`${slug}: ${error.message}`);
      if (++streak >= tooManyFailures) break;
    }
    await setTimeout(pause);
  }
  for (const slug of Object.keys(known)) if (history[slug]?.category === 'bundle') withoutDisk(known[slug]);
  if (!done && streak) throw new Error('A Steam não respondeu. Os requisitos de antes foram mantidos.');
  const rows = Object.entries(known).filter(([slug]) => history[slug]).sort(([a], [b]) => a.localeCompare(b))
    .map(([slug, entry]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(entry)}`);
  const output = new URL('requisitos-steam.json', folder);
  const temp = new URL(`${output.href}.${process.pid}.tmp`);
  await writeFile(temp, `{\n${rows.join(',\n')}\n}\n`);
  await rename(temp, output);
  console.log(`${done} jogos com requisitos lidos, ${rows.length} de ${Object.keys(history).length} no total.`);
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) await run();
