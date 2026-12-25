function eShopProductSlug(term) {
  return term.match(/^https:\/\/www\.nintendo\.com\/pt-br\/store\/products\/([a-z0-9-]+)\/?(?:[?#].*)?$/)?.[1];
}

const gameSlug = /^[a-z0-9-]+-(?:switch(?:-2)?|xbox|steam)$/;
const platformSuffix = /-(?:switch(?:-2)?|xbox|steam)$/;
const platformOf = slug => slug.endsWith('-steam') ? 'Steam' : slug.endsWith('-xbox') ? 'Xbox' : slug.endsWith('-switch-2') ? 'Switch 2' : 'Switch';
// O filtro Nintendo reúne os dois consoles.
const onPlatform = (platform, choice) => choice === 'all' || platform === choice || (choice === 'Nintendo' && platform.startsWith('Switch'));
const onNintendo = slug => platformOf(slug).startsWith('Switch');

// A mesma consulta alimenta a grade, a contagem da gaveta e a busca no catálogo. O nome do jogo e o que a pessoa
// digita passam pela mesma conta: "GTA V" e "gta 5" viram o mesmo texto, com ou sem acento, apóstrofo e hífen.
const sameWord = new Map([...'ii iii iv v vi vii viii ix x xi xii xiii xiv xv xvi'.split(' ').map((roman, i) => [roman, String(i + 2)]),
  ['edicao', 'edition'], ['parte', 'part']]);
const plainText = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/['’‘´`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const searchText = value => plainText(value).split(' ').map(word => sameWord.get(word) ?? word).join(' ');
// No endereço, o apóstrofo virou um hífen: "assassin-s-creed" volta a ser "assassins creed".
const searchSlug = slug => searchText(slug.replace(platformSuffix, '').replace(/([a-z]{2})-([st])(?=-|$)/g, '$1$2'));

// Os apelidos que as pessoas digitam. Os da segunda lista só valem com o número: "re4", "ff7".
const nicknames = new Map(Object.entries({ gta: 'grand theft auto', tlou: 'the last of us', rdr: 'red dead redemption', cod: 'call of duty', gow: 'god of war', nfs: 'need for speed',
  botw: 'breath of the wild', totk: 'tears of the kingdom', mgs: 'metal gear solid', dmc: 'devil may cry', dbz: 'dragon ball z', kof: 'the king of fighters', acnh: 'animal crossing new horizons',
  dbd: 'dead by daylight', fnaf: 'five nights at freddys', lol: 'league of legends', ets: 'euro truck simulator', l4d: 'left 4 dead', csgo: 'counter strike', tmnt: 'teenage mutant ninja turtles', poe: 'path of exile', smtv: 'shin megami tensei 5',
  fifa: 'ea sports fc', pes: 'efootball', 'homem aranha': 'spider man', 'tartarugas ninja': 'teenage mutant ninja turtles', 'bob esponja': 'spongebob', 'guerra nas estrelas': 'star wars',
  'senhor dos aneis': 'lord of the rings', 'guardioes da galaxia': 'guardians of the galaxy', 'liga da justica': 'justice league', 'esquadrao suicida': 'suicide squad' }));
const numbered = new Map(Object.entries({ re: 'resident evil', ff: 'final fantasy', mk: 'mortal kombat', sf: 'street fighter', kh: 'kingdom hearts', bf: 'battlefield', bo: 'black ops', mw: 'modern warfare', ds: 'dark souls', bg: 'baldurs gate', cs: 'counter strike', hl: 'half life', p: 'persona' }));
const nickname = new RegExp(`(^| )(?:(${[...nicknames.keys()].join('|')}) ?(\\d*)|(${[...numbered.keys()].join('|')}) ?(\\d+))(?= |$)`, 'g');
const fullName = phrase => phrase.replace(nickname, (_, space, name, number, short, shortNumber) =>
  [`${space}${nicknames.get(name) ?? numbered.get(short)}`, number || shortNumber].filter(Boolean).join(' '));

// "elden ring xbox" procura Elden Ring no Xbox. O PlayStation não tem loja aqui: vale o jogo em qualquer uma, que mostra a caixa.
const devices = [[/(^| )(?:nintendo )?switch 2(?= |$)/, 'Switch 2'], [/(^| )(?:nintendo switch|switch|nintendo)(?= |$)/, 'Nintendo'],
  [/(^| )xbox(?: series| one)?(?: [xs]| 10| 360)?(?= |$)/, 'Xbox'], [/(^| )(?:steam|pc)(?= |$)/, 'Steam'], [/(^| )(?:play ?station|ps|play)(?: ?[45])(?= |$)|(^| )playstation(?= |$)/, 'all']];
const filler = /(^| )(?:jogos?|games?|promoc(?:ao|oes)|ofertas?|precos?|comprar|baratos?|para|pra|do|da|de|no|na|em)(?= |$)/g;

function wanted(phrase) {
  const words = phrase.split(' ');
  const joined = phrase.replaceAll(' ', '');
  // São 37 mil nomes por letra digitada: a maior palavra descarta quase todos antes da conta completa.
  return { phrase, words, joined, longest: words.reduce((a, b) => b.length > a.length ? b : a), start: joined.slice(0, 3) };
}

/** 0 é o nome exato, e quanto maior, mais longe. -1 não serve. */
function nameRank(text, { phrase, words, joined, longest, start }) {
  if (!text || !phrase) return -1;
  const glued = () => joined.length > 5 && text.includes(start) && text.replaceAll(' ', '').includes(joined) ? 5 : -1;
  if (!text.includes(longest)) return glued();
  if (text === phrase) return 0;
  if (text.startsWith(phrase + ' ')) return 1;
  const spaced = ` ${text} `;
  if (spaced.includes(` ${phrase} `)) return 2;
  if (words.every(word => spaced.includes(` ${word} `))) return 3;
  // Uma palavra curta no meio de outra não conta: "gta" não é "IGTAP".
  if (words.every(word => word.length > 3 ? text.includes(word) : spaced.includes(` ${word}`))) return 4;
  return glued();
}

/** Se dá para trocar uma palavra pela outra com poucas letras: a mais, a menos, erradas ou fora de lugar. */
function nearly(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return false;
  let older = [], old = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(old[j] + 1, row[j - 1] + 1, old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1);
    }
    if (Math.min(...row) > limit) return false;
    [older, old] = [old, row];
  }
  return old[b.length] <= limit;
}

/** Aceita o nome com erro de digitação. As palavras se repetem muito entre os jogos, e cada uma é comparada uma vez só. */
function misspelling({ phrase, words }) {
  if (phrase.length < 5) return () => false;
  const tests = words.map(word => {
    const seen = new Map([[word, true]]);
    const strict = !/^\p{L}+$/u.test(word) || word.length < (phrase.length > 7 ? 3 : 5);
    return name => {
      if (!seen.has(name)) seen.set(name, !strict && name.length > 2 && nearly(word, name, word.length > 7 ? 2 : 1));
      return seen.get(name);
    };
  });
  return text => {
    const names = text.split(' ');
    return tests.every(test => names.some(test));
  };
}

/** Diz o quanto cada jogo combina com a busca. Com `loose`, aceita erro de digitação. */
function gameQuery(term, loose = false) {
  const slug = eShopProductSlug(term.toLowerCase());
  const phrase = searchText(term);
  const complete = fullName(phrase);
  // Quem digita "v" pode querer "GTA V" ou estar começando "Vice City".
  const typed = [...new Set([complete, phrase, plainText(term)])].map(wanted);
  const [device, platform] = devices.find(([pattern]) => pattern.test(complete)) ?? [null, 'all'];
  const rest = wanted((device ? complete.replace(device, ' ') : complete).replace(filler, ' ').replace(/ +/g, ' ').trim());
  const misspelled = loose && misspelling(rest);
  return (id, title, alias) => {
    if (slug) return id === slug ? 0 : -1;
    if (!phrase) return -1;
    let best = Infinity;
    for (const query of typed) for (const text of alias === title ? [title] : [title, alias]) {
      const rank = nameRank(text, query);
      if (rank >= 0 && rank < best) best = rank;
    }
    if (best < Infinity) return best;
    if (platform !== 'all' && !onPlatform(platformOf(id), platform)) return -1;
    if (!rest.phrase) return platform === 'all' ? -1 : 12;
    if (rest.phrase !== complete) {
      const rank = Math.max(nameRank(title, rest), nameRank(alias, rest));
      if (rank >= 0) return 6 + rank;
    }
    return misspelled && (misspelled(title) || misspelled(alias)) ? 13 : -1;
  };
}

// O mesmo limite de src/lib/busca.js: só o que é de graça chega a 100%.
const discountOf = (price, regularPrice) => Math.min(price > 0 ? 99 : 100, Math.round(100 * (1 - price / regularPrice)));
// `root` é o caminho da página até a raiz do site: "./" na inicial e "../../" nas listas.
const gamePage = (slug, root = './') => `./jogos/${slug}/index.html`.replace('./', root);
// As mesmas etiquetas de src/lib/tipos.js.
const needsGame = { dlc: 'DLC', upgrade: 'Melhoria' };
// Sem ficha, o tipo sai do endereço da Nintendo: o código 7005 é conteúdo extra, e o 7007 mistura pacotes com melhorias e
// passes, que se conhecem pelo nome. A "Upgrade Edition" e o pacote de jogo com passe trazem o jogo e ficam sem etiqueta.
function guessCategory(slug) {
  const [, name = '', code] = slug.match(/^(.+?)(?:-(70\d\d)\d{10})?-switch(?:-2)?$/) ?? [];
  if (code === '7005') return 'dlc';
  if (/(?:^|-)upgrade(?:-pack|-pass|-kit)?$/.test(name) || (code === '7007' && /(?:^|-)upgrade-/.test(name))) return 'upgrade';
  const extra = code === '7007' ? /(?:^|-)(?:dlcs?|seasonpass|pass|expansion|add-on|costumes?|outfit|skins)(?:-|$)/.test(name)
    : /-(?:season|expansion|course)-pass$/.test(name) && !/-(?:plus|and)-/.test(name);
  return extra ? 'dlc' : 'game';
}
const extraLabel = (slug, category) => needsGame[category ?? guessCategory(slug)] ?? '';
// O preço cheio que a eShop deixa inventar, igual à conta de src/lib/busca.js. Nas ordens por desconto, ele vai para o fim.
const inflated = ({ slug, price, regularPrice }) => Number(regularPrice > 400 && price / regularPrice < 0.22 && onNintendo(slug));
// A ordem das páginas de promoção, igual à de src/lib/temas.js, que monta os primeiros cartões: os jogos completos
// antes do resto e, na página dos maiores descontos, quem mais baixou em reais.
const themeOrder = bySaving => (a, b) => (bySaving ? inflated(a) - inflated(b) : 0) || (b.category === 'game') - (a.category === 'game')
  || (bySaving ? (b.regularPrice - b.price) - (a.regularPrice - a.price) : 0);
// Se a plataforma escolhida tem jogo do gênero. A lista de cada gênero vem pronta na página (src/lib/filtros.js).
const genreFits = (platforms, { genre, platform }) => platforms[genre]?.some(name => onPlatform(name, platform)) ?? true;
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dayAndMonth = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
// O último dia inteiro da oferta: a eShop encerra às 4h59, e o Xbox, às 6h59. A mesma conta está em src/lib/agenda.js.
const lastDay = endsAt => new Date(new Date(endsAt).getTime() - 8 * 3600_000);
const storePage = (platform, id) => platform === 'Steam' ? `https://store.steampowered.com/app/${id}/` : `https://www.xbox.com/pt-BR/games/store/jogo/${id}`;

// Desfaz o formato compacto criado por src/lib/busca.js.
function expandOffers(payload, root) {
  return payload.slugs.map((slug, position) => {
    const price = payload.prices[position] / 100;
    const regularPrice = payload.regularPrices[position] / 100;
    return {
      position, slug, title: payload.titles[position], price, regularPrice,
      endsAt: payload.endings[payload.ending[position]],
      genres: payload.genre[position].map(genre => payload.genres[genre]),
      category: payload.categories[payload.category[position]],
      plans: payload.plans[payload.plan[position]] ?? [],
      discount: discountOf(price, regularPrice),
      platform: platformOf(slug),
      ...(position >= payload.members && { memberOnly: true }),
      ...(payload.notes && { note: payload.notes[payload.note[position]] }),
      ...(payload.modes && { modes: payload.modes[payload.mode[position]] }),
      ...(onNintendo(slug) && { url: `https://www.nintendo.com/pt-br/store/products/${slug}/` }),
      ...(payload.covers[position] && expandCover(payload.covers[position], slug, root)),
    };
  });
}

// Os jogos fora de promoção que têm ficha chegam com o catálogo, com nome, preço cheio e capa.
function expandEditions(entries, slugs, root) {
  return entries.map(([position, title, cents, checkedAt, cover, category = 'game']) => {
    const slug = slugs[position];
    return { slug, title, price: cents / 100, regularPrice: cents / 100, checkedAt, category, cover: null, ...(cover && expandCover(cover, slug, root)) };
  });
}

// As páginas que a navegação mostra: a primeira, a última e as vizinhas da atual. O zero marca um salto.
function pageNumbers(current, count) {
  const shown = [];
  for (let page = 1; page <= count; page += 1) {
    // Um salto de uma página só ocuparia o mesmo lugar que o número dela.
    const near = Math.abs(page - current) <= 1 || (page === 2 && current === 4) || (page === count - 1 && current === count - 3);
    if (page === 1 || page === count || near) shown.push(page);
    else if (shown.at(-1) !== 0) shown.push(0);
  }
  return shown;
}

function expandCover(entry, slug, root = './') {
  if (Array.isArray(entry)) {
    const [cover, smallCover] = entry.map(src => src.replace(/^\.\//, root));
    return { cover, smallCover, ...(entry[2] && { url: storePage(platformOf(slug), entry[2]) }) };
  }
  const xbox = entry.match(/^x\/([A-Z0-9]+)\/(.+)$/);
  if (xbox) {
    const picture = width => `https://store-images.s-microsoft.com/image/${xbox[2]}?w=${width}&h=${width * 9 / 16}&q=80&mode=crop`;
    return { cover: picture(768), smallCover: picture(384), url: storePage('Xbox', xbox[1]) };
  }
  const steam = entry.match(/^s\/(\d+)\/(.+)$/);
  if (steam) {
    const cover = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steam[1]}/${steam[2]}`;
    return { cover, smallCover: cover, url: storePage('Steam', steam[1]) };
  }
  const address = width => `https://assets.nintendo.com/image/upload/c_limit,w_${width},q_auto,f_auto/store/software/${entry}`;
  return { cover: address(768), smallCover: address(384) };
}

// O bloco de um jogo fora da vitrine sai do endereço dele. A mesma conta está em src/lib/busca.js.
function catalogBlock(slug) {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i += 1) hash = Math.imul(hash ^ slug.charCodeAt(i), 16777619);
  return (hash >>> 0) % 256;
}

// O nome de um jogo sem ficha sai do endereço dele.
function titleFrom(slug) {
  return slug.replace(/(-7\d{13})?-(switch(-2)?|xbox|steam)$/, '').split('-').filter(Boolean)
    .map((word, i) => {
      if (i && ['a','of','the','and','in','to','for','de','da','do'].includes(word)) return word;
      if (word === 'pokemon') return 'Pokémon';
      if (/^(ii|iii|iv|vi|vii|viii|ix|dlc|hd|rpg|dx|vr)$/.test(word)) return word.toUpperCase();
      return word[0].toUpperCase() + word.slice(1);
    }).join(' ');
}

// Preenche o modelo de src/components/OfferCard.astro. A capa vem depois, de quem chama.
function fillCard(card, game, root) {
  card.dataset.slug = game.slug;
  card.dataset.platform = game.platform;
  const onSale = game.price < game.regularPrice;
  const deal = card.querySelector('.deal');
  deal.textContent = `-${game.discount}%`;
  const label = card.querySelector('.needs-game');
  label.textContent = extraLabel(game.slug, game.category);
  label.hidden = !label.textContent;
  card.querySelector('.console-name').textContent = game.platform;
  const time = card.querySelector('time');
  time.dateTime = game.endsAt ?? '';
  time.textContent = game.endsAt ? `Até ${dayAndMonth.format(lastDay(game.endsAt))}` : onSale ? 'Sem prazo' : 'Sem promoção';
  const gameLink = card.querySelector('.card-game');
  gameLink.textContent = game.title;
  gameLink.href = gamePage(game.slug, root);
  const fact = card.querySelector('.fact');
  fact.textContent = game.note ?? '';
  fact.hidden = !game.note;
  const fullPrice = card.querySelector('.prices s');
  fullPrice.textContent = money.format(game.regularPrice);
  deal.hidden = fullPrice.hidden = !onSale;
  card.querySelector('.prices strong').textContent = money.format(game.price);
  const link = card.querySelector('.buy a');
  const store = { Xbox: 'loja Xbox', Steam: 'Steam' }[game.platform] ?? 'Nintendo eShop';
  link.href = game.url ?? gameLink.href;
  link.title = `Ver na ${store}`;
  link.setAttribute('aria-label', `Ver ${game.title} na ${store}`);
  link.querySelector('span').textContent = { Xbox: 'Loja', Steam: 'Steam' }[game.platform] ?? 'eShop';
}

function markFollowed(card, { title, platform }, following) {
  const button = card.querySelector('.watch-card');
  button.setAttribute('aria-pressed', String(following));
  button.querySelector('span').textContent = following ? 'Seguindo' : 'Seguir';
  button.title = following ? 'Deixar de seguir' : 'Seguir este jogo';
  button.setAttribute('aria-label', `${following ? 'Seguindo · Deixar de seguir' : 'Seguir'} ${title} · ${platform}`);
}

async function showCover(card, game, coverAt) {
  const image = card.querySelector('.cover img');
  // Se o bloco de capas falhar, vale o que já se sabe do jogo.
  if (!game.cover || !game.url) Object.assign(game, await coverAt(game).catch(() => null));
  if (game.url) card.querySelector('.buy a').href = game.url;
  if (!game.cover) return;
  if (game.smallCover && game.smallCover !== game.cover) image.srcset = `${game.smallCover} 384w, ${game.cover} 768w`;
  image.src = game.cover;
}

// As capas chegam em blocos, só quando um jogo daquele trecho da vitrine aparece na tela.
function createCoverLoader({ release, size, root = './' }) {
  const blocks = new Map();
  const failures = new Map();
  function load(block) {
    // O arquivo que falhou só é pedido de novo depois de um minuto, e não a cada pausa na digitação.
    if (Date.now() - failures.get(block) < 60000) return Promise.reject(new Error('Capas indisponíveis'));
    if (!blocks.has(block)) blocks.set(block, new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        script.remove();
        blocks.delete(block);
        failures.set(block, Date.now());
        reject(new Error('Capas indisponíveis'));
      };
      script.src = `${root}capas/${block}.js?v=${release}`;
      script.onload = () => {
        script.remove();
        resolve(window.zexyCovers?.[block] || {});
      };
      script.onerror = fail;
      document.head.append(script);
    }));
    return blocks.get(block);
  }
  // Sem posição, o jogo está fora da vitrine, e a capa dele vem dos blocos do catálogo.
  return async ({ position, slug }) => {
    const covers = await load(position == null ? `c${catalogBlock(slug)}` : Math.floor(position / size));
    if (!Object.hasOwn(covers, slug)) throw new Error('Capa indisponível');
    return expandCover(covers[slug], slug, root);
  };
}

// The name index is local. Ask the server for the current results and tracked games.
function createWatchlist({ find, notify, update, knownGames, requireLogin, coverAt, release, root = './' }) {
  const panel = find('.watch-results');
  const items = find('.watch-items');
  const template = find('#watch-template');
  const more = find('#more-games');
  const known = new Map(knownGames.map(game => [game.slug, game]));
  const withDetails = new Set(known.keys());
  const store = 'https://www.nintendo.com/pt-br/store/products/';
  let account = null;
  const currency = value => money.format(value);
  const onSale = game => game?.price < game?.regularPrice && (!game.endsAt || Date.parse(game.endsAt) > Date.now());
  const local = location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const api = location.protocol === 'file:' ? 'http://127.0.0.1:4738/api/preco' : `${root}api/preco`;
  const waiting = new Set();
  const changing = new Set();
  const failed = new Set();
  const queue = new Set();
  let searchTimer;
  let tracked = new Map();
  let index;
  let searchable = [];
  let asked = {};
  const aliases = new Map();
  const titles = new Map();
  let loading = false;
  let indexError = false;
  let limit = 8;
  let lastView;
  // A capa dos jogos sem ficha, que não entram na lista de jogos conhecidos.
  const catalogArt = new Map();

  function readLocal(key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      return new Map(saved.filter(([slug, state]) => gameSlug.test(slug) && state));
    } catch { return new Map(); }
  }
  function setAccount(user, slugs) {
    account = user;
    const previous = user ? readLocal('zexy-seguindo-' + user.id) : new Map();
    tracked = new Map(slugs.map(slug => [slug, previous.get(slug) || known.get(slug) || {}]));
    for (const slug of tracked.keys()) if (known.has(slug)) applyPrice(slug, known.get(slug));
    save();
    refresh();
  }

  function addGames(games, checkedAt) {
    for (const game of games) {
      const current = known.get(game.slug);
      withDetails.add(game.slug);
      const snapshot = { checkedAt, ...game };
      if ((current?.checkedAt ?? 0) > snapshot.checkedAt) continue;
      known.set(game.slug, snapshot);
      if (tracked.has(game.slug)) applyPrice(game.slug, snapshot);
    }
  }

  function save() {
    if (!account) return;
    try { localStorage.setItem('zexy-seguindo-' + account.id, JSON.stringify([...tracked])); }
    catch { notify('A lista só ficará salva nesta aba.'); }
  }

  function titleOf(slug) {
    return tracked.get(slug)?.title || known.get(slug)?.title || titleFrom(slug);
  }

  function loadIndex() {
    if (loading || index) return;
    loading = true;
    const script = document.createElement('script');
    script.src = `${root}catalogo.js?v=${release}`;
    script.onload = () => {
      index = window.eshopIndex ? window.eshopIndex.split('\n') : [];
      addGames(expandEditions(window.eshopDetails || [], index, root));
      indexError = !index.length;
      update();
    };
    script.onerror = () => { indexError = true; update(); };
    document.head.append(script);
  }

  function aliasText(slug) {
    if (!aliases.has(slug)) aliases.set(slug, searchSlug(slug));
    return aliases.get(slug);
  }

  function titleText(slug) {
    const title = known.get(slug)?.title ?? '';
    if (!titles.has(title)) titles.set(title, searchText(title));
    return titles.get(title);
  }

  // O erro de digitação só entra quando nada tem o nome escrito como a pessoa digitou, nem em promoção nem no catálogo.
  function query(term) {
    // O índice traz só os jogos fora da vitrine. As ofertas entram pela lista conhecida.
    if (searchable.known !== known.size || searchable.index !== index) {
      searchable = Object.assign([...new Set([...known.keys(), ...index || []])], { known: known.size, index });
    }
    if (asked.term !== term || asked.searchable !== searchable) {
      const exact = gameQuery(term);
      const found = !index || searchable.some(slug => exact(slug, titleText(slug), aliasText(slug)) >= 0);
      asked = { term, searchable, score: found ? exact : gameQuery(term, true) };
    }
    return asked.score;
  }

  function matches(term, platform) {
    const score = query(term);
    const results = [];
    for (const slug of searchable) {
      if (!onPlatform(platformOf(slug), platform)) continue;
      const rank = score(slug, titleText(slug), aliasText(slug));
      if (rank >= 0) results.push({ slug, rank });
    }
    return results.sort((a,b) => a.rank - b.rank || withDetails.has(b.slug) - withDetails.has(a.slug) || a.slug.length - b.slug.length).map(result => result.slug);
  }

  function showAlerts(viewing) {
    const unseen = [...tracked].filter(([, state]) => state.unread && onSale(state));
    const strip = find('.alert-strip');
    const badge = find('#unread');
    strip.hidden = badge.hidden = !unseen.length || viewing;
    badge.textContent = unseen.length;
    if (unseen.length) find('.alert-strip span').textContent = unseen.length === 1
      ? `${titleOf(unseen[0][0])} entrou em oferta por ${currency(unseen[0][1].price)}!`
      : `${unseen.length} jogos que você segue entraram em oferta!`;
  }

  // Guarda a capa com o jogo seguido. Quando a oferta acaba, ela deixa de vir nos blocos.
  // Fora da vitrine, só a Nintendo tem jogo sem ficha, e a linha da busca usa a capa menor.
  async function loadCover(slug) {
    const game = known.get(slug);
    const offered = game?.position != null;
    if (!offered && !onNintendo(slug)) return;
    try {
      const art = await coverAt(offered ? game : { slug });
      const cover = offered ? art.cover : art.smallCover;
      if (known.has(slug)) known.get(slug).cover = cover;
      else catalogArt.set(slug, cover);
      if (tracked.has(slug)) {
        tracked.get(slug).cover = cover;
        save();
      }
      return cover;
    } catch { /* A linha continua útil sem a capa. */ }
  }

  const coverOf = slug => known.get(slug)?.cover || tracked.get(slug)?.cover || catalogArt.get(slug);

  function row(slug) {
    const node = template.content.firstElementChild.cloneNode(true);
    const following = tracked.has(slug);
    const game = tracked.get(slug) || known.get(slug);
    const title = titleOf(slug);
    const button = node.querySelector('.follow');
    const cover = coverOf(slug);
    node.dataset.slug = slug;
    node.dataset.platform = platformOf(slug);
    const productLink = node.querySelector('a');
    // Das outras lojas, só dá para seguir um jogo que já tem ficha.
    const hasDetails = !onNintendo(slug) || withDetails.has(slug);
    productLink.href = hasDetails ? gamePage(slug, root) : store + slug + '/';
    if (hasDetails) productLink.removeAttribute('target');
    node.querySelector('.row-store').hidden = hasDetails;
    node.querySelector('.row-info small').textContent = platformOf(slug);
    node.querySelector('.row-info strong').textContent = title;
    const label = node.querySelector('.needs-game');
    label.textContent = extraLabel(slug, game?.category);
    label.hidden = !label.textContent;
    const img = node.querySelector('img');
    img.onload = () => { img.hidden = false; };
    img.onerror = () => { img.hidden = true; };
    if (cover) img.src = cover;
    // A capa de um jogo fora da vitrine espera a digitação parar. Quem pede é a lista, em render.
    else if (known.get(slug)?.position != null) loadCover(slug).then(loaded => { if (loaded) img.src = loaded; });
    const value = node.querySelector('.price-amount span');
    const detail = node.querySelector('.row-price small');
    if (game?.price != null && (!game.endsAt || Date.parse(game.endsAt) > Date.now())) {
      value.textContent = currency(game.price);
      if (onSale(game) && !failed.has(slug)) {
        node.classList.add('discounted');
        const tag = node.querySelector('.discount-tag');
        const original = node.querySelector('.price-amount s');
        const percent = discountOf(game.price, game.regularPrice);
        tag.textContent = `-${percent}%`;
        tag.setAttribute('aria-label', `${percent}% de desconto`);
        original.textContent = currency(game.regularPrice);
        tag.hidden = original.hidden = false;
        detail.classList.add('sr-only');
        detail.textContent = 'Em oferta';
        if (game.endsAt) {
          const time = node.querySelector('time');
          time.dateTime = game.endsAt;
          time.querySelector('span').textContent = `Até ${dayAndMonth.format(lastDay(game.endsAt))}`;
          time.hidden = false;
        }
      } else {
        detail.textContent = 'Sem promoção';
      }
      value.title = 'Consultado em ' + new Date(game.checkedAt).toLocaleDateString('pt-BR', { timeZone:'UTC' });
    } else {
      // Sem ficha, o próprio link da linha já diz que o preço está na eShop.
      detail.textContent = local && onNintendo(slug) ? 'Consultando…' : hasDetails ? 'Ver preço na ficha' : '';
    }
    if (failed.has(slug)) {
      detail.textContent = value.textContent ? 'Último preço conhecido' : 'Preço indisponível';
      const retry = document.createElement('button');
      retry.className = 'retry-price';
      retry.textContent = 'Tentar novamente';
      node.querySelector('.price-amount').append(retry);
    }
    node.querySelector('.row-price').hidden = !value.textContent && !detail.textContent;
    button.setAttribute('aria-pressed', String(following));
    button.setAttribute('aria-label', `${following ? 'Deixar de seguir' : 'Seguir'} ${title} · ${platformOf(slug)}`);
    button.title = following ? 'Deixar de seguir' : 'Seguir este jogo';
    button.querySelector('span').textContent = following ? 'Seguindo' : 'Seguir';
    return node;
  }

  /** Devolve quantos jogos a lista encontrou, ou zero enquanto ela não aparece. */
  function render({ term, platform, watching, total, categorized, offerSlugs }) {
    const view = [term, platform, watching].join('|');
    if (lastView !== view) limit = 8;
    lastView = view;
    clearTimeout(searchTimer);
    for (const slug of queue) if (!tracked.has(slug)) queue.delete(slug);
    showAlerts(watching && !term);
    find('#watch-intro').hidden = !watching || !!term;
    find('.snapshot').hidden = watching || !total;
    panel.hidden = !watching && (!term || categorized);
    if (panel.hidden) {
      items.replaceChildren();
      return 0;
    }
    const heading = find('#watch-title');
    const hint = find('.watch-hint');
    let results;
    if (term) {
      loadIndex();
      results = matches(term, platform);
      if (!watching) results = results.filter(slug => !offerSlugs.has(slug));
      heading.textContent = watching ? 'Resultados da busca' : total ? 'Outros resultados' : 'Jogos fora de promoção';
      hint.textContent = 'Siga um jogo para ver aqui quando ele entrar em promoção.';
      if (results.length || !index) find('#empty').hidden = true;
      if (!results.length) {
        if (indexError) hint.textContent = 'O catálogo está indisponível. Tente recarregar a página.';
        else if (!index) hint.textContent = 'Buscando no catálogo…';
        else panel.hidden = true;
      }
    } else {
      const first = !tracked.size;
      results = (first ? [...known.keys()].slice(0,6) : [...tracked.keys()])
        .filter(slug => onPlatform(platformOf(slug), platform))
        .sort((a,b) => Number(onSale(tracked.get(b))) - Number(onSale(tracked.get(a))));
      heading.textContent = first ? 'Sugestões para seguir' : 'Seus jogos';
      hint.textContent = local ? 'Conferimos os preços ao abrir o site e a cada hora com a página aberta.'
        : 'Os preços refletem a última coleta. Confira o valor atual na loja.';
      if (!results.length) hint.textContent = 'Nenhum jogo seguido nesta plataforma. Tente o filtro Todos.';
      if (results.some(slug => tracked.get(slug)?.unread)) {
        for (const slug of results) if (tracked.has(slug)) tracked.get(slug).unread = false;
        save();
      }
    }
    more.hidden = results.length <= limit;
    const focused = items.contains(document.activeElement) && document.activeElement.closest('article')?.dataset.slug;
    const shown = results.slice(0, limit);
    items.replaceChildren(...shown.map(row));
    if (focused) items.querySelector(`[data-slug="${focused}"] button`)?.focus({preventScroll:true});
    if (location.protocol === 'file:' && shown.some(slug => failed.has(slug))) {
      hint.textContent = 'Para consultar preços, confira se o servidor local está ligado (npm start).';
    }
    // Never request the whole index or start a lookup for every keystroke.
    searchTimer = setTimeout(() => {
      for (const slug of shown) {
        const game = known.get(slug);
        const expired = game?.endsAt && Date.parse(game.endsAt) <= Date.now();
        if (!failed.has(slug) && (!game || expired || Date.now() - game.checkedAt >= 3600000)) schedule(slug);
        if (coverOf(slug) || game?.position != null) continue;
        // A lista pode ter sido refeita enquanto a capa chegava. A linha é procurada de novo.
        loadCover(slug).then(loaded => {
          const image = loaded && items.querySelector(`[data-slug="${slug}"] img`);
          if (image) image.src = loaded;
        });
      }
    }, 300);
    return results.length;
  }

  function applyPrice(slug, data) {
    const previous = tracked.get(slug);
    if (!previous || !Number.isFinite(data?.price) || !Number.isFinite(data.regularPrice)
        || data.checkedAt < previous.checkedAt) return;
    const newSale = onSale(data) && (!onSale(previous) || data.price < previous.price);
    const unread = onSale(data) && (previous.unread || newSale);
    tracked.set(slug, { ...data, cover: data.cover || previous.cover, unread });
    if (newSale) notify(`${data.title} em promoção por ${currency(data.price)}!`);
    save();
    if (!tracked.get(slug).cover) loadCover(slug);
  }

  function schedule(slug) {
    // O servidor deste PC consulta só a Nintendo.
    if (!local || !onNintendo(slug) || waiting.has(slug)) return;
    queue.add(slug);
    drain();
  }

  function drain() {
    while (waiting.size < 3 && queue.size) {
      const slug = queue.values().next().value;
      queue.delete(slug);
      check(slug);
    }
  }

  async function check(slug) {
    waiting.add(slug);
    try {
      const res = await fetch(api + '?jogo=' + encodeURIComponent(slug), {
        signal: AbortSignal.timeout(15000), credentials: 'omit',
      });
      if (!res.ok) throw new Error();
      const price = await res.json();
      if (!Number.isFinite(price.price) || !Number.isFinite(price.regularPrice)
          || !Number.isFinite(price.checkedAt) || (price.endsAt && Date.parse(price.endsAt) <= Date.now())) {
        throw new Error('Preço indisponível');
      }
      const localCover = known.get(slug)?.cover;
      if (localCover && (!price.cover || localCover.startsWith('./'))) price.cover = localCover;
      price.category ??= known.get(slug)?.category;
      known.set(slug, price);
      failed.delete(slug);
      applyPrice(slug, price);
    } catch { failed.add(slug); }
    finally {
      waiting.delete(slug);
      // Update just this row. Other results may have changed while the request ran.
      const current = items.querySelector(`[data-slug="${slug}"]`);
      if (current) {
        const focused = current.contains(document.activeElement);
        const next = row(slug);
        current.replaceWith(next);
        if (focused) next.querySelector('.follow').focus({ preventScroll: true });
        if (location.protocol === 'file:' && failed.has(slug)) {
          find('.watch-hint').textContent = 'Para consultar preços, confira se o servidor local está ligado (npm start).';
        }
      }
      if (tracked.has(slug)) update();
      drain();
    }
  }

  function refresh() {
    for (const slug of tracked.keys()) schedule(slug);
  }
  async function toggle(slug) {
    if (!account) {
      requireLogin(slug, titleOf(slug));
      return;
    }
    if (changing.has(slug)) return;
    const owner = account;
    const removing = tracked.has(slug);
    changing.add(slug);
    const saved = await owner.change('seguindo', slug, !removing);
    changing.delete(slug);
    if (!saved || account?.id !== owner.id) return;
    if (removing) tracked.delete(slug);
    else {
      const base = known.get(slug);
      tracked.set(slug, base ? { ...base, unread: false } : {});
      if (!base?.cover) loadCover(slug);
      schedule(slug);
    }
    save();
    update();
    if (removing) notify('Você deixou de seguir este jogo.');
    else owner.afterFollow();
  }
  items.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const slug = button.closest('article').dataset.slug;
    if (button.matches('.retry-price')) {
      failed.delete(slug);
      schedule(slug);
      update();
    } else if (button.matches('.follow')) toggle(slug);
  });
  more.addEventListener('click', () => { limit += 12; update(); });
  setInterval(refresh, 3600000);
  return { render, query, toggle, setAccount, addGames, /** Se o catálogo inteiro já pode ser procurado. */ searched: () => Boolean(index), has: slug => tracked.has(slug), size: () => tracked.size };
}
