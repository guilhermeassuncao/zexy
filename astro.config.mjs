import { defineConfig } from 'astro/config';
import { priceApi } from './scripts/eshop.mjs';

export default defineConfig({
  site: 'https://zexy.com.br',
  devToolbar: { enabled: false },
  vite: {
    plugins: [{
      name: 'zexy-precos',
      configureServer(server) {
        server.middlewares.use(priceApi());
      },
    }],
  },
});
