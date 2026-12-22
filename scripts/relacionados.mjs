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
  return (platform, genres, id, title) => {
    if (!genres.length) return [];
    const key = JSON.stringify([platform, genres]);
    if (!cache.has(key)) {
      const scores = new Map();
      for (const genre of genres) {
        for (const game of groups.get(platform + ':' + genre) || []) {
          scores.set(game, (scores.get(game) || 0) + 1);
        }
      }
      const ranked = [...scores.keys()].sort((a, b) => scores.get(b) - scores.get(a));
      const unique = new Map();
      for (const game of ranked) {
        if (!unique.has(game.title)) unique.set(game.title, game);
        if (unique.size === 5) break;
      }
      cache.set(key, [...unique.values()]);
    }
    return cache.get(key).filter(game => game.id !== id && game.title !== title).slice(0, 4);
  };
}
