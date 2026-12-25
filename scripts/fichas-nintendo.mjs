import { readFile, rename, writeFile } from 'node:fs/promises';
import { getDetails, indexPath, storeScreenshots } from './eshop.mjs';
import { readPriceHistory } from './historico.mjs';
import { publishedOffers } from './promocoes.mjs';

const file = new URL('../src/data/fichas-nintendo.json', import.meta.url);
const highlights = JSON.parse(await readFile(new URL('../src/data/destaques.json', import.meta.url), 'utf8'));
const history = await readPriceHistory();
const catalogue = new Set((await readFile(indexPath, 'utf8')).trim().split('\n'));
const requested = process.argv.slice(2);
const fullCatalogue = requested.length === 1 && requested[0] === '--catalogo';
const slugs = fullCatalogue ? Object.keys(history)
  : [...new Set(requested.length ? requested : highlights.map(game => game.slug))];
if (slugs.some(slug => !/^[a-z0-9-]+-switch(?:-2)?$/.test(slug) || (!catalogue.has(slug) && !history[slug]?.id))) {
  throw new Error('Confira se todas as edições estão no catálogo ou no histórico brasileiro.');
}

const previous = await readFile(file, 'utf8').then(JSON.parse).catch(error => {
  if (error.code === 'ENOENT') return {};
  throw error;
});
const verified = new Set();
if (fullCatalogue) {
  const { records } = await publishedOffers({ includeGallery: true });
  const requestedSlugs = new Set(slugs);
  for (const { urlKey: slug, nsuid, productGallery, productImage } of records) {
    const id = String(nsuid);
    if (!requestedSlugs.has(slug) || history[slug].id !== id || !Array.isArray(productGallery)) continue;
    const cached = previous[slug]?.id === id ? previous[slug] : {};
    previous[slug] = { ...cached, id, screenshots: storeScreenshots(productGallery, id, productImage) };
    // O jogo que um conteúdo extra pede só aparece na página dele.
    if (cached.base || !['dlc', 'upgrade'].includes(history[slug].category)) verified.add(slug);
  }
  console.log(`${verified.size} fichas verificadas no índice de ofertas.`);
}

const direct = slugs.filter(slug => !verified.has(slug));
if (fullCatalogue) console.log(`Conferindo ${direct.length} páginas de produto fora do índice de ofertas.`);
for (let offset = 0; offset < direct.length; offset += 2) {
  await Promise.all(direct.slice(offset, offset + 2).map(async slug => {
    try {
      const details = await getDetails(slug);
      const knownId = history[slug]?.id ?? previous[slug]?.id ?? highlights.find(game => game.slug === slug)?.id;
      if (knownId && details.id !== knownId) throw new Error('Identificador da edição divergiu');
      previous[slug] = details;
      verified.add(slug);
    } catch (error) {
      console.warn(`Ficha não atualizada: ${slug} (${error.message})`);
    }
  }));
}
if (verified.size === 0) throw new Error('Nenhuma ficha confirmada. A base anterior foi mantida.');
const rows = Object.entries(previous).sort(([a], [b]) => a.localeCompare(b))
  .map(([slug, details]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(details)}`);
const temp = new URL(`../src/data/fichas-nintendo.${process.pid}.tmp`, import.meta.url);
await writeFile(temp, `{\n${rows.join(',\n')}\n}\n`);
await rename(temp, file);
console.log(`${verified.size} de ${slugs.length} fichas confirmadas na eShop Brasil.`);
