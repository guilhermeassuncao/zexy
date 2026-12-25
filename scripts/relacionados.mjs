const shown = 4;
// Um a mais do que aparece, porque o próprio jogo sai da lista dele.
const enough = shown + 1;

/** Sempre o mesmo número para o mesmo jogo, para a ficha não mudar de um build para o outro. */
function positionOf(id, length) {
  let hash = 2166136261;
  for (const char of String(id)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return ((hash ^ (hash >>> 15)) >>> 0) % length;
}

// Index once for the static build. Within each genre, retain storefront order.
export function relatedGames(games) {
  const groups = new Map();
  for (const game of games) {
    if (game.category !== 'game' || !game.cover) continue;
    for (const genre of game.genres) {
      const key = game.platform + ':' + genre;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(game);
    }
  }
  const cache = new Map();
  /** `allowed` diz se um jogo pode aparecer na ficha do outro. */
  return (platform, genres, id, title, allowed = () => true) => {
    if (!genres.length) return [];
    const key = JSON.stringify([platform, genres]);
    if (!cache.has(key)) {
      const scores = new Map();
      for (const genre of genres) {
        for (const game of groups.get(platform + ':' + genre) || []) {
          scores.set(game, (scores.get(game) || 0) + 1);
        }
      }
      const unique = new Map();
      for (const game of [...scores.keys()].sort((a, b) => scores.get(b) - scores.get(a))) {
        if (!unique.has(game.title)) unique.set(game.title, game);
      }
      // Entram todos os que combinam tanto quanto os primeiros. Além deles, a sugestão perderia o gênero em comum.
      const all = [...unique.values()];
      const least = scores.get(all[Math.min(all.length, enough) - 1]);
      cache.set(key, all.filter(game => scores.get(game) >= least));
    }
    const ranked = cache.get(key).filter(allowed);
    const chosen = [];
    const add = game => {
      if (game.id !== id && game.title !== title && !chosen.includes(game)) chosen.push(game);
    };
    for (let i = 0; i < ranked.length && !chosen.length; i++) add(ranked[i]);
    // O resto começa em um ponto diferente para cada jogo. Sem isso, todas as fichas do gênero apontariam para os mesmos.
    const start = positionOf(id, ranked.length || 1);
    for (let i = 0; i < ranked.length && chosen.length < shown; i++) add(ranked[(start + i) % ranked.length]);
    return chosen;
  };
}
