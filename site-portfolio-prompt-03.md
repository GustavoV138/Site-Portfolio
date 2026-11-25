Você é um desenvolvedor front-end sênior. Esta é a ETAPA 3 de 4 do site de portfólio (Angular + SSR) de um desenvolvedor BACKEND. Já existem: a fundação (i18n em runtime, tema claro/escuro, header/rodapé, contrato de dados com 2 projetos) e o motor do Playground (rota /playground/:projectId, BackendStatusService, <app-backend-status>, runner de cenários, modo exemplo gravado).

Nesta etapa você constrói as SEÇÕES DA HOME e o SEO. NÃO mexa no motor do Playground e NÃO faça o polimento final de design/performance (Etapa 4).

## ANTES DE COMEÇAR
Leia o código existente e reutilize tudo (i18n, tema, tokens de design, BackendStatusService, <app-backend-status>, projects.data.ts). Não reescreva o que já existe.

## REGRAS GERAIS
- Todo texto visível vem do i18n (PT e EN)
- NÃO INVENTE informações sobre mim: bio, experiência, formação, números, empresas, prêmios. Onde faltar conteúdo, use placeholders visivelmente marcados no arquivo de tradução (ex.: "TODO: escrever bio") e liste todos no final
- Fontes: stack de fontes do sistema (sem Google Fonts nem CDNs). Sem imagens pesadas; ícones em SVG inline
- Sem bibliotecas novas. Carrossel feito com CSS scroll-snap + um pouco de TypeScript
- Nenhum acesso a window/document/IntersectionObserver fora do browser (SSR seguro)
- Contato apenas por links (mailto, wa.me, GitHub, LinkedIn). Sem formulário e sem envio de dados

## TAREFAS

### 1. Hero (#inicio)
- Nome, título profissional e frase de impacto (do i18n), com botões "Ver projetos" (âncora para #projetos) e "Contato"
- Uma linha de destaque que convide a testar: "Meus projetos rodam ao vivo. Teste-os abaixo." ligada à âncora de projetos
- Sem foto obrigatória (suporte opcional a avatar caso eu adicione o arquivo depois)

### 2. Sobre (#sobre)
- Texto curto de bio (placeholder TODO) e, opcionalmente, link para currículo em PDF (renderizar o link apenas se o arquivo estiver configurado em environment/config)
- Stack agrupada por categoria (Linguagens, Frameworks, Bancos de dados, Infra e DevOps, Ferramentas), definida em um arquivo de dados separado (data/skills.data.ts), editável sem mexer em componentes. Preencha apenas com o que já aparece nos meus projetos: Java 21, Spring Boot, Spring Security, JWT, JPA/Hibernate, PostgreSQL, H2, Flyway, Maven, Docker, OpenAPI/Swagger, Git; marque no final que eu devo revisar e completar a lista

### 3. Projetos (#projetos): vitrine
Carrossel de cards, um por projeto de projects.data.ts:
- Cada card: nome, resumo, tags, <app-backend-status> do projeto, quantidade de cenários ("3 cenários interativos"), links de repositório e docs (abrir em nova aba com rel="noopener noreferrer"), e botão primário "Testar" que navega para /playground/:id
- Desktop: 2 cards visíveis por vez com um pedaço do próximo à mostra (peek), setas anterior/próximo e indicadores. Se todos os cards couberem na largura disponível, ocultar setas e indicadores
- Mobile: lista vertical, sem carrossel
- Acessibilidade do carrossel: container com role="region", aria-roledescription="carousel" e aria-label; cada card com role="group" e aria-label "1 de N"; setas como <button> com aria-label e estado desabilitado nas pontas; navegação por teclado (Tab para os botões, setas ←/→ quando o foco estiver no carrossel); SEM autoplay; respeitar prefers-reduced-motion (sem scroll animado)
- Os indicadores refletem o card visível (IntersectionObserver, somente no browser)
- Adicionar um projeto novo a projects.data.ts deve fazer um novo card aparecer automaticamente

### 4. Contato (#contato)
- Cartões/links para: e-mail (mailto: com assunto pré-preenchido no idioma atual), WhatsApp (https://wa.me/<número> com mensagem inicial pré-preenchida no idioma atual), GitHub e LinkedIn
- Valores vêm de um arquivo de configuração (data/profile.data.ts: nome, título, e-mail, telefone, github, linkedin), com placeholders claros. Nunca exibir o e-mail ou o número em texto cru fora dos links se eu preferir ocultá-los: adicionar flag showRawContact (padrão false)

### 5. Navegação e rolagem
- Âncoras com scroll-margin-top compatível com o header fixo
- Destaque do item ativo no menu conforme a seção visível (IntersectionObserver, somente no browser; sem animação se prefers-reduced-motion)
- Voltar do Playground para a home deve cair em #projetos (routerLink com fragment) e preservar a rolagem (scrollPositionRestoration e anchorScrolling habilitados)
- Rodapé: nome, ano atual e links (GitHub, LinkedIn)

### 6. SEO
- Serviço SeoService (Title/Meta/DOCUMENT) que atualiza, por idioma e por rota: <title>, meta description, <html lang>, canonical, Open Graph (og:title, og:description, og:type, og:url, og:image) e Twitter Card. Rotas do Playground ganham título e descrição com o nome do projeto
- og:image estático em public/assets (placeholder 1200×630, marcado como TODO para eu trocar)
- JSON-LD do tipo Person (name, jobTitle, url, sameAs com GitHub e LinkedIn) injetado de forma SSR-segura; serializar com JSON.stringify e escapar o caractere "<" para impedir quebra do script
- public/robots.txt e public/sitemap.xml (home e as rotas do Playground geradas a partir de projects.data.ts). O domínio base vem de uma constante única em environment (placeholder TODO)
- Prerender (SSG) da home e das rotas /playground/:id (usar getPrerenderParams com os ids de projects.data.ts). Garantir que o HTML prerenderizado já contenha o texto das seções em PT (idioma padrão)
- Favicon simples em SVG (monograma com as iniciais configuradas em profile.data.ts)

### 7. Testes (essenciais)
- Carrossel: setas desabilitadas nas pontas, indicadores sincronizados, ocultação de controles quando tudo cabe
- Card gerado a partir de projects.data.ts com link correto para /playground/:id
- SeoService: título e lang mudam ao trocar o idioma
- Links de contato: mailto e wa.me montados e codificados corretamente (encodeURIComponent)

## PRIORIDADE SE PRECISAR CORTAR
Vitrine (cards + navegação para o Playground) > Hero > Contato > Sobre > SEO básico (title/description/OG) > scroll spy > JSON-LD e sitemap.

## CRITÉRIOS DE PRONTO
- Home completa e navegável, em PT e EN, em claro e escuro
- Clicar em "Testar" leva ao Playground do projeto e o botão de voltar retorna a #projetos
- Nenhum conteúdo inventado: todos os placeholders listados
- Build SSR/prerender sem erros; HTML prerenderizado com conteúdo real da home
- Sem requisições de rede ao servidor (SSR) além dos assets

## ENTREGA
1. Lista dos arquivos criados e alterados, com explicação curta
2. Código completo
3. Lista de TODOs que dependem de mim (bio, links, número, og:image, domínio, currículo)
4. Suposições e mudanças em código existente
Se faltar informação não essencial, assuma, declare no final e não pare para perguntar.