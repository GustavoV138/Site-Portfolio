Você é um desenvolvedor front-end sênior. Esta é a ETAPA 4 (final) do site de portfólio (Angular + SSR) de um desenvolvedor BACKEND. Já existem: fundação (i18n em runtime, tema, contrato de dados), motor do Playground (rota /playground/:projectId, status de cold start, runner de cenários, modo exemplo gravado) e as seções da home (hero, sobre, vitrine com carrossel, contato, SEO básico).

Nesta etapa você faz o POLIMENTO FINAL, a SEGURANÇA, o README e a configuração de DEPLOY. Não adicione funcionalidades novas. Corrija, meça e documente.

## ANTES DE COMEÇAR
Leia o projeto inteiro, rode build, testes e lint, e resuma em poucas linhas o estado atual. Se algo estiver quebrado, corrija primeiro.

## REGRAS GERAIS
- Sem bibliotecas novas em runtime. Ferramentas de medição só como devDependencies (não entram no bundle)
- NÃO invente números: toda métrica reportada deve vir de uma execução real. Se não conseguir executar algo (ex.: Lighthouse), diga isso e deixe o comando documentado
- Sem analytics, sem cookies e sem scripts de terceiros. O site não deve precisar de banner de consentimento
- Faça mudanças pequenas e verificáveis; não refatore o que já funciona

## TAREFAS

### 1. Hidratação e idioma
- Zero erros ou warnings de hidratação no console (provideClientHydration; withEventReplay se aplicável)
- O HTML prerenderizado sai sempre em PT. O idioma detectado ou salvo só deve ser aplicado DEPOIS da hidratação, evitando mismatch. Faça o mesmo para o tema, evitando flash visível e CLS
- Ao trocar o idioma, atualizar <html lang>, título e meta (SeoService)

### 2. Performance (meta: Lighthouse mobile ≥ 90 em Performance, e 100 em Acessibilidade, Best Practices e SEO sempre que possível)
- Rodar Lighthouse (mobile) na home e em /playground/:id, com os backends acordados, e depois com eles dormindo; reportar os dois resultados, explicando que erros de rede do cold start aparecem no console e podem reduzir Best Practices
- Corrigir os achados: CLS (reservar espaço para o status do backend, skeletons e carrossel), LCP, JS não usado, render-blocking, fontes (somente fontes do sistema)
- Garantir lazy loading das rotas do Playground, tree-shaking e budgets de bundle em angular.json (falhar o build se estourar)
- O health check inicial de cold start não pode competir com o carregamento: disparar só após a hidratação e a página ficar ociosa (requestIdleCallback com fallback para setTimeout)

### 3. Acessibilidade (WCAG 2.2 AA)
- Contraste AA nos dois temas (texto, ícones, bordas de foco, badges de status HTTP)
- Navegação completa por teclado, ordem de foco lógica, foco visível, skip link funcional, alvos de toque de pelo menos 24px
- Hierarquia de headings correta em cada página; landmarks; aria-live sem excesso de anúncios (o contador de segundos do cold start NÃO deve ser anunciado a cada segundo: anunciar apenas mudanças de estado)
- Verificar o Playground com leitor de tela em mente: ordem de leitura do passo, resultado e status
- Respeitar prefers-reduced-motion e prefers-color-scheme
- Rodar uma verificação automatizada (axe-core como devDependency, via teste ou script) e corrigir os achados

### 4. Polimento visual (sem redesenhar)
- Consolidar os design tokens (cores, espaçamento, tipografia, raios, sombras); eliminar valores soltos
- Revisar em 320, 375, 768, 1280 e 1920 px, nos dois temas: sem rolagem horizontal na página (blocos de JSON e código rolam dentro do próprio container), sem textos cortados, sem sobreposição
- Estados vazio/erro/loading consistentes; página 404 amigável com link para a home; erros inesperados de rota tratados
- Micro-interações sutis (hover, foco, transições curtas de 150-200 ms)
- Estilos de impressão enxutos para a home (opcional, só se for barato)

### 5. Segurança e cabeçalhos
- Gerar o arquivo de cabeçalhos do host escolhido (_headers para Cloudflare Pages/Netlify; vercel.json para Vercel) com:
  - Content-Security-Policy o mais restrita possível que funcione: default-src 'self'; connect-src 'self' + as origens dos backends (derivadas do environment de produção); img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'
  - X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin, Permissions-Policy desabilitando câmera, microfone, geolocalização etc.
  - Cache-Control: assets com hash como immutable de 1 ano; HTML sem cache longo
- Testar a CSP no navegador. Se o CSS crítico inline ou o estado de hidratação exigirem relaxamentos, prefira desativar a otimização que os exige (e medir o impacto) a usar 'unsafe-inline' em script-src. Documente cada exceção e o motivo
- Confirmar que nenhum token, segredo ou URL de localhost vai para o bundle de produção
- Confirmar que target="_blank" sempre tem rel="noopener noreferrer"
- npm audit: reportar achados de dependências de produção

### 6. Configuração de produção e trava de qualidade
- environment.prod.ts com as URLs reais dos backends e o domínio do site (placeholders claros se eu ainda não os informei), com fileReplacements corretos
- Script `npm run check:todos` que varre i18n, data/*.ts e public/ procurando "TODO" e placeholders conhecidos; imprime a lista e sai com erro se encontrar algum. Encadear no build de produção (deve ser possível ignorar com uma flag explícita, para builds de teste)

### 7. Deploy (hospedagem estática)
- Como a home e as rotas /playground/:id são prerenderizadas, configurar a saída estática (verifique na documentação do Angular da versão instalada, ex.: outputMode "static" no builder application) e confirmar que o diretório de saída contém todos os HTML esperados
- Fallback para rotas desconhecidas: página 404 estática
- Arquivos de configuração para a plataforma recomendada (Cloudflare Pages) e instruções curtas para Netlify e Vercel
- Workflow do GitHub Actions: install (npm ci), lint, testes, check:todos, build de produção. Deploy automático fica a cargo da plataforma conectada ao repositório
- Checklist de pós-deploy no README (ver tarefa 8)

### 8. README do site (em português, com seção curta em inglês no topo)
Seções: visão geral e por que o Playground existe; screenshots (placeholders); arquitetura (diagrama simples em texto/ASCII ou SVG) com as decisões (cold start, cenários com variáveis, fallback honesto, idioma em runtime); como rodar localmente; como rodar com o mock server (se existir); estrutura de pastas; COMO ADICIONAR UM NOVO PROJETO (passo a passo com exemplo completo de projects.data.ts); COMO ESCREVER UM CENÁRIO (tabela de generators, sintaxe {{var}}, save/jsonPath, expect, fallbackResponse); como editar textos e traduções; como configurar perfil e contato; deploy; checklist pós-deploy; troubleshooting (CORS, cold start longo, 429, status inesperado, headers não aparecem).
Incluir a seção "Requisitos dos backends": /health sem autenticação, CORS_ALLOWED_ORIGINS com o domínio do site (separado por vírgula, sem barra final), PATCH liberado no CORS, Access-Control-Expose-Headers: Location, Retry-After, rate limit com 429 e Retry-After, limite de payload, dados temporários com reset agendado.

### 9. QA final (executar de verdade e reportar)
- Build de produção sem erros; testes e lint passando; check:todos
- Home e rota do Playground: HTML prerenderizado contém o conteúdo real
- Console sem erros nem warnings (com backends acordados)
- Fluxo completo: home → Testar → executar um cenário inteiro → voltar para #projetos
- Troca de idioma e de tema persistindo após recarregar
- Cenário de fallback: backend inexistente → exemplo gravado com a faixa de aviso
- Tabela final de Lighthouse e axe (valores reais)

### 10. Opcional (só se sobrar escopo)
Teste end-to-end de fumaça com Playwright (devDependency) contra o mock server: home carrega, cenário A roda, fallback aparece.

## PRIORIDADE SE PRECISAR CORTAR
Hidratação e acessibilidade > deploy e README > segurança/CSP > performance medida > trava de TODOs > polimento visual > E2E.

## CRITÉRIOS DE PRONTO
- Build de produção estático gerado e verificado
- Nenhum erro de hidratação; Lighthouse e axe medidos de verdade, com resultados reais reportados
- README completo o bastante para eu adicionar um projeto e um cenário sem ajuda
- Lista final de pendências que dependem de mim (URLs de produção, domínio, bio, og:image, currículo)

## ENTREGA
1. Lista dos arquivos criados e alterados
2. Resultados das medições e do QA (reais, com data e condições)
3. Decisões de segurança e exceções à CSP justificadas
4. Pendências e suposições
Se faltar informação não essencial, assuma, declare no final e não pare para perguntar.