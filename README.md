# Zexy

Site estático de beleza e perfumaria em [zexy.com.br](https://zexy.com.br/), feito com Astro e publicado no GitHub Pages.

## Desenvolvimento

Use Node.js 24 e npm. Execute `npm ci --ignore-scripts` para instalar as dependências e `npm run dev` para editar com prévia local. Para conferir a versão de produção, execute `npm run build`, `npm test` e `npm start`. A prévia fica em [localhost:4173](http://localhost:4173/).

- As rotas estão em `src/pages/`. O layout compartilhado fica em `src/layouts/` e os componentes em `src/components/`.
- O catálogo e as funções de apresentação ficam em `src/lib/catalog.mjs` e `src/lib/ui.mjs`. O navegador usa `src/lib/app.mjs`.
- A pasta `public/` contém imagens, fontes, ícones, CSS e licenças. O Astro recria `dist/` a cada build.

## Publicar um guia

Copie um arquivo de `src/content/guias/` e use um nome sem acentos, em minúsculas, com hífens. O nome do arquivo define o endereço. Por exemplo, `arabes.md` gera `/guias/arabes/`. Mantenha o cabeçalho YAML e escreva o texto em Markdown. O título já aparece na página. Use `##` para os subtítulos.

- `title` e `category` definem o título e a categoria editorial.
- `section` aceita `guia`, `tutorial` ou `destaque`. A ordem é crescente por `order`.
- `products` recebe os identificadores numéricos dos produtos relacionados.
- `image` recebe o caminho público da capa, como `/img/h0.webp`.

## Deploy

O [workflow Publicar Zexy](.github/workflows/pages.yml) é acionado a cada push na branch `main`. Ele instala as dependências, gera as páginas e verifica links e dados antes de enviar `dist/` ao GitHub Pages. Para repetir uma publicação, use **Actions → Publicar Zexy → Run workflow**.

O repositório usa **Settings → Pages → Source → GitHub Actions** e o domínio personalizado `zexy.com.br`. O fluxo usa o token automático do GitHub. Mantenha o domínio em `astro.config.mjs` sincronizado com o Pages.

## Demonstração

O catálogo usa valores e históricos simulados. Os links levam a buscas nas lojas e não geram comissão. As páginas mantêm `noindex` nesta fase. Antes do lançamento comercial, validar as fichas e permissões de uso das imagens, integrar ofertas reais e revisar a transparência de afiliados.
