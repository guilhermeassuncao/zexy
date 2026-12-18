# Zexy

Site de perfumaria e beleza hospedado no GitHub Pages em [zexy.com.br](https://zexy.com.br/).

## Desenvolvimento

Use Node.js 24 e Python 3. Execute `npm ci`, `npm run build`, `npm test` e `npm start`. Abra [localhost:4173](http://localhost:4173/).

O gerador `build.mjs` monta as páginas. A pasta `dist/` contém também os arquivos-fonte da interface, os dados, as fontes e as imagens. Preserve essa pasta. Os módulos `catalog.mjs` e `ui.mjs` definem os produtos e componentes. As interações ficam em `app.mjs` e o visual em `style.css`.

O workflow do GitHub Actions valida e publica apenas a pasta `dist/` ao atualizar `main`. O domínio é configurado no GitHub Pages. Os links internos usam caminhos relativos à raiz do domínio.

## Demonstração

O catálogo usa valores e históricos simulados. Os links levam a buscas nas lojas e não geram comissão. As páginas mantêm `noindex` nesta fase. Antes do lançamento comercial, validar as fichas e permissões de uso das imagens, integrar ofertas reais e revisar a transparência de afiliados.
