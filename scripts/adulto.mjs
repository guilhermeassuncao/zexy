// Jogo vendido como erótico não entra no Zexy. Na Steam, quem decide é a classificação da própria loja
// (`steam.mjs`). A Nintendo não informa a classificação da maior parte do catálogo, por isso a regra olha o nome.
// "The Sexy Brutale" é um jogo de mistério.
const words = /-(?:hentai|waifus?|ecchi|oppai|pant(?:y|ies|su)|eroblast|erotic[a-z]*|lewd|nsfw|kinky|sexy(?!-brutale-))-/;

/** Estas editoras só publicam esse tipo de jogo, com nomes que nem sempre dizem isso. */
const publishers = new Set(['17Studio', 'Pakotime', 'Secret.Games']);

// O índice da busca só tem o endereço do jogo, sem a editora. As séries delas saem pelo começo do nome.
const series = /^-(?:(?:anime|sugoi|yabai|kawaii|bad|good|puzzle|photo|hidden|dark-fantasy)-girls|yummy-girl|hidden-pleasure|dirty-little-puzzle|love-elysium|puzzle-x-model-girls|bikini-match-girls)-/;

/** O nome e o endereço ficam na mesma forma, com hífen em volta de cada palavra. */
const plain = text => `-${text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-`;

/** @param {{ title?: string, slug?: string, publisher?: string | null }} product */
export function adultProduct({ title, slug, publisher }) {
  return publishers.has(publisher) || [title, slug].some(text => {
    if (typeof text !== 'string') return false;
    const name = plain(text);
    return words.test(name) || series.test(name);
  });
}
