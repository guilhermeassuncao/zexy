import { defineConfig } from 'astro/config';
import { priceApi } from './scripts/eshop.mjs';

export default defineConfig({
  site: 'https://zexy.com.br',
  devToolbar: { enabled: false },
  // O nome padrão, _astro, saiu em 25/12/2026: até esse dia o navegador guardava por um ano até o "não encontrado" de um
  // arquivo dessa pasta. Com outro nome, quem ficou com um deles volta a ver o site certo. O _redirects leva o
  // endereço antigo dos estilos, scripts e fontes ao novo; as imagens mudaram de nome junto com a pasta.
  build: { assets: '_site' },
  vite: {
    plugins: [{
      name: 'zexy-precos',
      configureServer(server) {
        server.middlewares.use(priceApi());
      },
    }],
  },
});
