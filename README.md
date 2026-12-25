# Zexy Games

Portal de ofertas da Nintendo eShop Brasil, da loja Xbox Brasil e da Steam, feito em Astro. A vitrine mostra preço em reais, porcentagem de desconto e data de término. Entre com Google para seguir jogos pela vitrine, pela busca ou pela ficha, inclusive a preço cheio. Conecte o Telegram para receber avisos de promoção.

## Onde continuar

A pasta do projeto é `~/Documentos/Github/zexy/zexy-site`. O caminho antigo `~/Documentos/Github/nintention` abre a mesma pasta por um link simbólico. O checkout aponta para `guilhermeassuncao/zexy` no GitHub.

- A prévia local está em `http://127.0.0.1:4738/`. Use Node.js 24 e rode `npm ci`, `npm run build` e `npm start` na pasta do projeto.
- `npm run atualizar` percorre o filtro público **Ofertas** do catálogo brasileiro da Nintendo e revalida os destaques que não aparecem no índice. Antes de salvar, confere a contagem e a unicidade das entradas coletadas. `npm run catalogo` atualiza o índice da busca. `npm test` executa as verificações do catálogo.
- Jogo vendido como erótico não entra no site. Na Steam, quem decide é a classificação da própria loja. A Nintendo não informa a classificação da maior parte do catálogo, então `scripts/adulto.mjs` recusa o jogo pelo nome (palavras como "hentai" e "ecchi"), pelo começo do nome das séries e pelas três editoras que só publicam esse tipo de jogo. A coleta das ofertas e a do índice da busca já aplicam a regra. O índice só tem o endereço do jogo, sem a editora: por isso `npm run capas`, que lê o catálogo inteiro com a editora, grava em `src/data/eshop-adultos.txt` o endereço dos jogos que só ela ou o nome completo entregam, tira esses jogos do índice, e a regra passa a recusá-los também pelo endereço. A lista só cresce; para devolver um jogo à busca, apague a linha dele. Depois de mudar a regra, `node scripts/tirar-adultos.mjs` tira dos dados o que foi coletado antes, e `npm test` acusa se sobrou algum.
- `npm run xbox` lê a lista de jogos da loja Xbox Brasil e grava `xbox.json` (ofertas), `historico-xbox.json` (preços) e `fichas-xbox.json` (capas e capturas) em `src/data/`. O preço publicado é sempre o que qualquer pessoa paga. A mesma lista diz em quais assinaturas o jogo já está incluído (Game Pass, EA Play, Ubisoft+ e GTA+), e isso aparece no cartão, na ficha e no filtro **Assinatura no Xbox**. O desconto só para assinante não vem nessa lista, só na página de cada jogo, preso ao plano. Por isso, a primeira coleta depois de 20 horas percorre o catálogo inteiro e grava os jogos em `members`, dentro de `xbox.json`. As outras coletas só releem os já conhecidos, e uma busca que falha mantém os da anterior. Esses jogos têm ficha com os dois preços e só aparecem na vitrine com uma assinatura escolhida no filtro. Quem ganha cada desconto está em `discountPlans`, em `scripts/xbox.mjs`. A lista é pedida por popularidade, porque na ordem padrão a loja corta o fim dela. Mesmo assim, alguns jogos podem faltar em uma leitura. Por isso, todo jogo que sumiu dela é relido pelo ID: se ainda tem desconto, continua no site, e se não tem, o preço cheio é registrado.
- `npm run steam` faz o mesmo com a Steam, pela API pública dela (`api.steampowered.com`), sem chave. Entram os 3 mil jogos mais procurados que estão em promoção, têm pelo menos 50 análises e não são de conteúdo sexual explícito. Pacotes com vários jogos e mensalidades ficam de fora. O histórico guarda todos os jogos que já entraram, e o site tem página para até 4 mil deles, porque a hospedagem aceita 20 mil arquivos (`src/lib/colecoes.ts`).
- `npm run capas` lê o catálogo inteiro da eShop brasileira e grava em `src/data/capas-nintendo.txt` a capa de cada jogo: uma linha com o endereço do jogo, uma tabulação e o fim do endereço da imagem. É o que faz a busca mostrar com capa os jogos que não têm ficha. A busca da Nintendo entrega mil produtos por consulta e só conta com exatidão os grupos pequenos, por isso `readCatalog`, em `scripts/promocoes.mjs`, reparte o catálogo pelas características e pelo preço até cada parte caber em uma consulta. O filtro de preço não alcança o produto sem preço: depois dele, a parte só está lida quando a contagem dela bate com a de quem tem preço, e uma parte que nada reparte interrompe a leitura. São uns 150 pedidos, em meio minuto a três minutos, conforme a rede. Uma leitura com menos de 95% das capas atuais é descartada.
- `src/lib/lojas.js` reúne o que muda de uma loja para a outra. A loja de um jogo sai do fim do endereço: `-switch`, `-switch-2`, `-xbox` ou `-steam`. `src/lib/comparar.js` liga o mesmo jogo entre as lojas pelo nome, e a ficha mostra o preço em cada uma. Para uma loja nova, crie o leitor dela em `scripts/`, usando `scripts/loja.mjs`, e inclua a loja em `scripts/atualizar-loja.mjs`, `src/lib/lojas.js` e `src/lib/colecoes.ts`.
- Do Xbox e da Steam, dá para seguir os jogos que já passaram por uma promoção desde 22/12/2026, porque são os que têm ficha. A tabela de listas do Supabase só aceita esses jogos depois das migrações `202612220002_xbox.sql` e `202612220003_lojas.sql`.
- **Uma vitrine só:** `src/components/Vitrine.astro`, dentro de `src/layouts/Portal.astro`, monta a lista da página inicial, das páginas de promoção, do guia de até R$ 50 e da lista de A a Z, com os mesmos filtros, abas e cartões. O `#offer-data` leva ao `public/portal.js` o recorte com que a página abre. Dentro dela, esse recorte só pode ficar mais apertado (de 75% para 90%, de R$ 50 para R$ 20). Qualquer outra escolha, assim como a busca, abre a página inicial já filtrada, porque é ela que tem todas as ofertas.
- **O que não traz o jogo:** DLC e pacotes de melhoria levam uma etiqueta roxa na capa, na busca e na ficha, e uma linha no aviso do Telegram. Os textos ficam em `src/lib/tipos.js`, com uma cópia em `public/seguindo.js` conferida por teste. Na Nintendo, quem diz é o código do produto e a marca `isOnlyDlc` do índice, que pega até o passe de temporada vendido como pacote. No Xbox, é o tipo do produto, o nome ("Upgrade" ou "Atualização") e, nos pacotes, o que vem dentro deles (`onlyExtras`, em `fichas-xbox.json`). A ficha de um DLC da Nintendo mostra o jogo necessário com a capa e o preço dele (`JogoNecessario.astro`). O endereço e o nome vêm de `base`, no `fichas-nintendo.json`; sem página no site, o link vai para a loja e a foto não aparece.
- **Minha conta:** `/minha-conta/` mostra os jogos seguidos com capa, preço e desconto, os que estão em promoção primeiro. A lista vem do login (`src/lib/conta.js`) pelo mesmo `window.zexyLists` da vitrine, e os preços, do `ofertas.js` e do `catalogo.js`.
- Os cartões abrem a ficha da edição em `/jogos/<slug>/`. `npm run atualizar` alimenta `src/data/historico.json` com preços confirmados em reais, registra mudanças e mantém fichas que saíram da vitrine. O menor preço se refere ao período observado pelo Zexy. O número de pontos cresce com as próximas coletas. A busca abre a eShop para itens do índice que ainda não têm ficha.
- Todas as fichas usam uma capa oficial, o histórico observado pelo Zexy e os campos técnicos que a Nintendo eShop Brasil fornece para o catálogo inteiro. Capturas oficiais da mesma edição aparecem em um carrossel quando disponíveis. `npm run fichas -- --catalogo` coleta as galerias pelo índice de ofertas e consulta as páginas que faltarem. `npm run fichas` consulta os destaques e `npm run fichas -- <slug>` atualiza uma ficha específica.
- Cada ficha mostra os preços observados com filtros de período. Com um único registro, o gráfico mostra um ponto. Uma nova leitura do mesmo preço em outro dia marca a última confirmação sem criar uma mudança de preço falsa. `npm run atualizar` também consulta os produtos ausentes da vitrine em lotes por ID para registrar o preço cheio ou uma nova oferta. Respostas indisponíveis não substituem o último valor confirmado.
- `npm run curadoria:igdb` importa médias da crítica, notas dos jogadores, estimativas de duração e referências de trailers após configurar `IGDB_CLIENT_ID` e `IGDB_CLIENT_SECRET`. A associação usa o link da edição na loja ou o título exato com o console e a data de lançamento. As fichas exibem os campos disponíveis e o crédito ao IGDB quando o ID da edição coincide. O player do YouTube é carregado ao abrir o trailer.
- As notas, análises e estimativas da curadoria manual continuam guardadas em `src/data/curadoria-jogos.json`.
- A vitrine usa a opção 9 escolhida na galeria local: filtros em uma lateral recolhível no computador e em uma gaveta no celular. Console, desconto mínimo (25%, 50%, 75% ou 90%), gênero, tipo e preço combinam com busca e ordenação. A gaveta só aplica mudanças ao tocar em **Ver ofertas**; fechar ou pressionar Escape cancela a edição. As opções ficam em `src/lib/filtros.js`, e o componente `OfferFilters.astro` as desenha nas duas apresentações.

## Publicação do Zexy Games

1. Selecione o projeto Zexy Games no Supabase e aplique as migrações em `supabase/migrations/` na ordem dos arquivos.
2. Configure o [login com Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) usando a URL de callback exibida pelo Supabase no cliente OAuth do Google. No Supabase, defina `https://zexy.com.br/` como Site URL e permita o retorno para `http://127.0.0.1:4738/` durante os testes.
3. Defina `PUBLIC_SUPABASE_URL` e `PUBLIC_SUPABASE_PUBLISHABLE_KEY` no `.env` local e nas variáveis do repositório em **Settings → Secrets and variables → Actions → Variables**. O Astro usa somente a chave pública. O segredo OAuth do Google fica no Supabase.
4. Rode `npm run build` e `npm start`. Entre com a mesma conta em dois navegadores e verifique a inclusão e a remoção de jogos seguidos.
5. Defina `PUBLIC_ZEXY_RESPONSAVEL` com o nome de quem responde pelos dados do Zexy e `PUBLIC_ZEXY_EMAIL_CONTATO` com o e-mail público de atendimento. Configure as duas variáveis no `.env` para a prévia e em **Actions → Variables** para o build público. Confira `/privacidade/` e o link de contato antes de abrir as contas ao público.
6. Uma mudança no código ou nos dados editados à mão publica o site sozinha quando chega à `main`. Toda PR passa antes pelos testes e pela geração do site. Para publicar à mão, execute o workflow **Zexy Games**. A automação local em `zexy-coleta/` salva os dados confirmados na `main` e solicita a publicação quando há uma atualização.

O Astro gera os arquivos estáticos para a Cloudflare. O Supabase faz login e guarda as listas. Na versão estática, a consulta de preço ao vivo do servidor local é substituída pelos dados da última coleta e pelo link da eShop nos demais resultados.

### Dados do IGDB na versão pública

O acesso à API é gratuito para projetos não comerciais. Se o Zexy gerar ou pretender gerar receita com publicidade, afiliação ou outro modelo, solicite a parceria comercial gratuita do IGDB para o aplicativo. [Documentação da API](https://api-docs.igdb.com/#getting-started) · [Parceria comercial](https://www.igdb.com/partners)

Quando o uso estiver coberto pelos termos, cadastre `IGDB_CLIENT_ID` e `IGDB_CLIENT_SECRET` como segredos do GitHub Actions e defina `IGDB_PUBLICO_ATIVO=true` nas variáveis. O workflow **Zexy Games** importa os dados durante a preparação das fichas. O arquivo intermediário fica fora do Git e o site estático recebe apenas os campos exibidos nas fichas. A importação roda uma vez por dia e fica guardada no cache do Actions para as outras publicações. Se o IGDB cair, o site sai com os dados da última importação. Um jogo novo ganha notas e trailer na importação do dia seguinte.

## Google, Bing e ChatGPT

- **Título, descrição e cartão de compartilhamento:** `src/components/Seo.astro` recebe os textos de cada página. Os da ficha saem de `src/lib/seo.js`. O preço fica na descrição, com a data final, e nunca no título. A ficha compartilha a capa do jogo, as páginas de uma loja só usam `public/midia/compartilhar-<loja>.jpg` e as demais, `compartilhar-lojas.jpg`. Ao trocar uma dessas imagens, mude o nome do arquivo, porque os aplicativos de conversa guardam a antiga.
- **Preço para os buscadores:** cada ficha leva um `Product` com o preço em oferta e o prazo. Sem oferta, o preço só vai quando é o cheio.
- **Páginas de promoção:** ficam em `/promocoes/` e saem de `src/lib/temas.js`. Cada loja tem a página do console, a de até R$ 20, a de até R$ 50, a de 75% de desconto ou mais e as de gênero. Um gênero ganha página quando o histórico tem 20 jogos dele. A de até R$ 50 do Switch é o guia `/guias/jogos-switch-ate-50-reais/`. Crie uma página nova só quando ela mostrar uma lista que as outras não mostram: o Google trata muitas páginas parecidas como spam.
- **Quanto custa:** a ficha responde essa pergunta em texto (`priceAnswer`, em `src/lib/seo.js`), com o preço, o prazo e o menor valor registrado.
- **Próximas promoções:** `/guias/proximas-promocoes/` usa as datas de `src/lib/agenda.js`, copiadas da agenda oficial da Steam. Confira a agenda quando a lista ficar curta. A Nintendo e o Xbox não têm agenda oficial conhecida.
- **Sitemap:** a data de cada ficha é a da última troca de preço.
- **Ícone:** `src/components/Icones.astro` aponta para `public/favicon.png`. O endereço é fixo de propósito, porque o Google leva dias ou semanas para buscar um ícone novo.
- **IndexNow:** a cada publicação, `scripts/indexnow.mjs` compara o sitemap no ar com o novo, e o `pages.yml` avisa o Bing só das páginas que mudaram. A chave fica em um arquivo público de `public/` e não é segredo. Acima de 10 mil páginas, o aviso vai em lotes. Uma falha nesse aviso não segura a publicação.

## Dados da busca

Cada página traz só os 36 primeiros jogos dela. Ao buscar, filtrar, ordenar ou avançar, a vitrine baixa os arquivos abaixo. O formato fica em `src/lib/busca.js` e a leitura em `public/seguindo.js`.

| Arquivo | Conteúdo |
| --- | --- |
| `ofertas.js` | Nome, preços, prazo, gênero e tipo de todas as ofertas, com as capas da primeira página de cada ordenação |
| `catalogo/<letra>.js` | Os jogos com ficha de uma letra, em promoção ou não, em ordem alfabética e com as capas. Só a lista de A a Z usa |
| `catalogo.js` | Os demais jogos da eShop, para seguir a preço cheio, com o nome, o preço e a capa dos que têm ficha |
| `capas/<n>.js` | Endereço da capa de cada jogo de um bloco de 36 ofertas, baixado quando um jogo do bloco aparece na tela |
| `capas/c<n>.js` | Endereço da capa dos jogos da Nintendo fora da vitrine, em 256 blocos. A busca e a lista de quem a pessoa segue baixam só os blocos dos jogos que mostram |

## Hospedagem na Cloudflare

O site saiu do GitHub Pages porque ele não aceita sites voltados a transações comerciais. O plano gratuito da Cloudflare não cobra por acesso a arquivos estáticos e aceita até 20 mil arquivos por versão.

- **Publicação:** o GitHub Actions gera o site e o envia pelo `wrangler.jsonc`, com os segredos `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` do repositório. A coleta usa o mesmo caminho.
- **Domínio:** continua registrado no Registro.br e usa os servidores de DNS da Cloudflare. O `zexy.com.br` tem um registro `A` só, de fachada: `192.0.2.1`, um endereço reservado que não leva a servidor nenhum, com a nuvem laranja. Quem entrega o site é a rota do `wrangler.jsonc`, que responde na frente dele. Não apague esse registro nem desligue a nuvem laranja: sem eles, o site sai do ar. O `www` é um CNAME para `zexy.com.br` com a nuvem laranja, e a regra "www para zexy.com.br", em **Rules → Redirect Rules**, leva quem chega por ele para o endereço sem `www`, mantendo o caminho.
- **Robôs:** os de busca e de IA ficam liberados no painel. Um bloqueio ali tira o site da busca do ChatGPT, mesmo com o `robots.txt` aberto.
- **Visitas:** o Web Analytics da Cloudflare conta as visitas e as páginas vistas desde 23/12/2026, sem cookies. Ele foi ligado no painel, em **Analytics → Web analytics**, com instalação automática: a Cloudflare põe o medidor (`beacon.min.js`) nas páginas na hora de entregar, e nada disso fica no repositório. A página de privacidade avisa o visitante.
- **GitHub Pages:** desligado em 23/12/2026, no `pages.yml` e nas configurações do repositório. Não existe mais cópia do site lá, e o GitHub responde 404 para o domínio. Os quatro registros `A` que apontavam para os endereços do GitHub saíram do domínio em 24/12/2026.
- **Teto de páginas:** cada jogo com ficha é um arquivo. O `src/lib/teto.js` mantém no máximo 18 mil fichas: acima disso, perdem a página os conteúdos extras sem oferta e depois os jogos sem oferta com o preço parado há mais tempo. Uma oferta ativa sempre tem página.
- **Cache e segurança:** o `public/_headers` liga o HSTS e o `nosniff` e guarda por um ano os arquivos de `public/` pedidos com a versão do conteúdo no endereço. Toda página pede esses arquivos por `versioned()`, de `src/lib/versao.js`. O `public/_redirects` leva `/promocoes/`, `/jogos/`, `/catalogo/` e `/guias/` para uma página que existe.
- **Conferência:** antes de publicar, o `scripts/conferir-site.mjs` confere no site montado os links internos e a versão desses arquivos. Um problema segura a publicação.
- **Vigia:** o `vigia.yml` roda uma vez por dia, em segundos, e falha quando os dados estão há mais de 36 horas sem atualização. O GitHub avisa por e-mail. A coleta continua neste PC.

## Mídia física na Shopee

A ficha mostra as ofertas de `src/data/shopee.json` que estão dentro do prazo. O Zexy Collector grava esse arquivo com os anúncios aprovados no Zexy Engine, e só depois que a autorização da Shopee é registrada lá. Até isso acontecer, o arquivo fica vazio e nada aparece no site. A leitura fica em `src/lib/shopee.js`.

O Engine procura por título, e não por console: para cada jogo do site, ele procura a caixa de Switch, de Switch 2, de Xbox, de PS4 e de PS5. O arquivo traz, para cada ficha, a lista do que foi achado, uma oferta por console. A ficha mostra todas:

- a do console da própria página fica na faixa "Mídia física na Shopee", com o botão;
- as dos outros consoles ficam em cartões embaixo dela, em "Na Shopee, para outros consoles";
- a página da Steam não tem caixa própria, porque em 24/12/2026 o que a Shopee vendia como jogo de PC em mídia física era cópia gravada em DVD. Ela mostra só os cartões dos consoles e avisa que a caixa não roda no PC.

O PlayStation não tem página no site: a caixa de PS4 e a de PS5 aparecem na página que o jogo tiver. A faixa avisa quando o disco pede um console com leitor, que o Xbox Series S e o PS5 Edição Digital não têm. Até 24/12/2026 o arquivo trazia uma oferta só por ficha, sem o console, e a ficha ainda aceita esse formato. Na lista, a oferta sem console ou de um console que o site não conhece fica de fora.

Cada oferta sai da ficha aberta na hora em que vence. Quando a faixa do console da página vence antes dos cartões, eles passam a se chamar "Mídia física na Shopee" e mostram o aviso de link de afiliado, que estava na faixa. O aviso do leitor de disco só cita os consoles que ainda têm cartão.

## Avisos no Telegram

1. Registre o bot no [BotFather](https://t.me/BotFather). Defina `PUBLIC_TELEGRAM_BOT_USERNAME` no `.env` local e como variável do GitHub Actions. Informe o nome sem `@`. Essa variável habilita o controle de conexão na conta.
2. Publique a função `telegram` pelo Supabase CLI com `supabase functions deploy telegram --project-ref <ref-do-projeto>`. A função valida o segredo do webhook antes de ler a atualização enviada pelo bot.
3. Configure o mesmo `TELEGRAM_WEBHOOK_SECRET` no Supabase e no ambiente do comando `npm run avisos -- --vincular-webhook`. Execute esse comando com `PUBLIC_SUPABASE_URL` e `TELEGRAM_BOT_TOKEN` configurados. Os textos do perfil do bot ficam em `botTexts`, no mesmo script, e o envio de avisos os grava no Telegram quando mudam.
4. Configure `PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` e `TELEGRAM_BOT_TOKEN` no ambiente privado do serviço local `zexy-avisos.service`. O timer local roda a cada 30 minutos.
5. Na conta do Zexy, conecte o Telegram e toque em **Iniciar** no bot. Siga uma edição com oferta ativa e execute o serviço local para validar o primeiro aviso. Rode novamente para verificar a deduplicação.

O agendamento verifica apenas os jogos seguidos por contas com Telegram conectado. Os jogos que já têm ficha são consultados em lotes pelo ID, na loja de cada um. Os outros exigem abrir a página de cada um, por até 10 minutos por execução. A reserva por conta, jogo e promoção evita envios repetidos. Um envio sem confirmação do Telegram ganha uma única nova tentativa depois de 10 minutos. Cada conta pode seguir até 300 jogos. O agendamento de avisos é independente da publicação da vitrine.

`npm run avisos -- --exemplo` envia uma promoção sorteada de cada loja para o dono conferir a aparência, sem gravar aviso nenhum. O destino é o `TELEGRAM_CHAT_DONO`, ou a única conversa que segue jogos. Com mais de uma, o exemplo é recusado. No Collector, o arquivo `.enviar-exemplo` pede esse envio.

Quem envia `/stop` ou `/parar` ao bot deixa de receber os avisos, e quem bloqueia o bot é desconectado no envio seguinte. Isso depende da migração `202612230001_telegram_desvincular.sql` e da função `telegram` publicada de novo. Os registros de avisos com mais de 13 meses são apagados a cada execução.

Com `ZEXY_JOGOS_SEGUIDOS` apontando para um arquivo local, o serviço guarda ali os jogos seguidos que nunca estiveram em promoção e deixa de abrir a página de cada um a cada execução. O Collector já define essa variável.

## Projetos guardados

O backup local `backup-moda-2026-12-21` foi movido para a lixeira do computador. Os serviços locais de moda foram pausados.

`../zexy-engine/` contém o motor privado da Shopee. `../zexy-engine/reserva-shopee/` guarda o protótipo de consulta para mídia física. A integração já existe e fica desligada até a autorização da Shopee ser registrada no Engine. Registre só depois de mudar o site para uma hospedagem que aceite uso comercial, porque o código não confere isso.
