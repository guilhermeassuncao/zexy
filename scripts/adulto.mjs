import { readFileSync } from 'node:fs';

// Jogo vendido como erótico não entra no Zexy. Na Steam, quem decide é a classificação da própria loja
// (`steam.mjs`). A Nintendo não informa a classificação da maior parte do catálogo, por isso a regra olha o nome.
// "The Sexy Brutale" é um jogo de mistério.
const words = /-(?:hentai|waifus?|ecchi|oppai|pant(?:y|ies|su)|eroblast|erotic[a-z]*|lewd|nsfw|kinky|nekopara|sexy(?!-brutale-))-/;

// Jogos e séries conferidos um a um: ou a Steam os classifica como conteúdo sexual, ou a capa vende isso. A editora deles
// tem também jogo comum, e o nome não traz nenhuma das palavras acima. Vale em qualquer lugar do nome.
const checked = /-(?:beauties-unveiled|sakura-succubus|succubus-(?:hearts|with-guns)|queen-?s-blade|kirakira-stars-idol-project|take-me-to-the-dungeon|seduce-me-the-complete-story|railbreak-dx|pretty-girls-(?:panic|klondike|battle|escape|breakers|rivers|tile-match|speed|pinball|four-kings|2048)|hot-sento-girls|beautiful-office-lady|beautiful-women-around-the-world|heart-pounding-(?:office|uniform|illustration)|(?:cosplay|dreamy|hot-spring|aqua-park)-beauties|beauties-thrilling-shots|high-school-girl-montage|tempting-life-with-my-neighbor|caught-you-looking|street-corner-heartbeat-snaps|secret-photo-memory)-/;
/** Aqui o nome inteiro é o do jogo: outro jogo pode ter a mesma palavra. */
const exact = /^-(?:house-party|succubus)(?:-(?:steam|xbox|switch|switch-2))?-$/;

/** Estas editoras só publicam esse tipo de jogo, com nomes que nem sempre dizem isso. */
const publishers = new Set(['17Studio', 'Pakotime', 'Secret.Games', 'Gamuzumi', 'Somequest', 'qureate']);

// O índice da busca só tem o endereço do jogo, sem a editora. As séries delas saem pelo começo do nome,
// e o restante pela lista abaixo.
const series = /^-(?:(?:anime|sugoi|yabai|kawaii|bad|good|puzzle|photo|hidden|dark-fantasy)-girls|yummy-girl|hidden-pleasure|dirty-little-puzzle|love-elysium|puzzle-x-model-girls|bikini-match-girls)-/;

/** O nome e o endereço ficam na mesma forma, com hífen em volta de cada palavra. */
const plain = text => `-${text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-`;

/**
 * Os jogos que só a editora ou o nome completo entregam, pelo endereço. `npm run capas` regrava a lista com o
 * catálogo inteiro da loja, e é por ela que a regra chega a quem só tem o endereço, como o índice da busca.
 */
export const adultListPath = new URL('../src/data/eshop-adultos.txt', import.meta.url);
const lines = text => text.split('\n').filter(Boolean);
let listed;
try {
  listed = new Set(lines(readFileSync(adultListPath, 'utf8')));
} catch {
  listed = new Set();
}

/** A regra sem a lista: só o que o próprio produto diz. */
export function adultByDetails({ title, slug, publisher }) {
  return publishers.has(publisher) || [title, slug].some(text => {
    if (typeof text !== 'string') return false;
    const name = plain(text);
    return words.test(name) || series.test(name) || checked.test(name) || exact.test(name);
  });
}

/** @param {{ title?: string, slug?: string, publisher?: string | null }} product */
export function adultProduct(product) {
  return listed.has(product.slug) || adultByDetails(product);
}

/**
 * Do catálogo lido na loja, o endereço dos jogos que o endereço sozinho não entrega.
 * @param {{ urlKey?: string, title?: string, softwarePublisher?: string | null }[]} records
 */
export function adultList(records) {
  return records.filter(({ urlKey: slug, title, softwarePublisher: publisher }) => typeof slug === 'string'
    && /^[a-z0-9-]+-switch(-2)?$/.test(slug) && adultByDetails({ title, slug, publisher }) && !adultByDetails({ slug }))
    .map(record => record.urlKey).sort();
}
