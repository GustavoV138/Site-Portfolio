Você é um desenvolvedor front-end sênior. Esta é a ETAPA 2 de 4 do site de portfólio (Angular + SSR) de um desenvolvedor BACKEND. A Etapa 1 já está pronta: estrutura de pastas, i18n em runtime, tema claro/escuro, layout base e o contrato de dados (interfaces TypeScript + projects.data.ts com 2 projetos e seus cenários).

Nesta etapa você implementa o MOTOR DO PLAYGROUND: a parte que permite ao visitante executar, ao vivo, os cenários dos meus projetos contra as APIs reais (hospedadas no Render free tier, que hibernam e levam de 1 a 2 minutos para acordar). NÃO implemente ainda o carrossel da home, hero, sobre, contato nem SEO (Etapas 3 e 4).

## ANTES DE COMEÇAR
Leia o código existente (contrato em core/models, projects.data.ts, serviço de i18n, tema, environments) e reutilize tudo. Não reescreva o que existe. Se precisar alterar o contrato de dados, faça a menor mudança possível e liste no final.

## REGRAS GERAIS
- Todo acesso a rede, window e localStorage somente no browser (isPlatformBrowser / afterNextRender). No servidor (SSR) nenhuma requisição é disparada
- Sem bibliotecas de terceiros novas (nem syntax highlight, nem jsonpath)
- Todo texto visível vem do i18n (PT e EN)
- Nunca persistir tokens: sessão demo apenas em memória. Nunca logar token
- Nunca usar bypassSecurityTrust* nem innerHTML com conteúdo vindo da API; renderizar tudo pelo template do Angular (escape automático)
- provideHttpClient(withFetch())

## TAREFAS

### 1. BackendStatusService (cold start)
- Estado por projeto (signal): idle | waking | online | unavailable; mais elapsedSeconds e lastOkAt
- No bootstrap, somente no browser, dispara em segundo plano e em paralelo um GET {baseUrl}{healthPath} para cada projeto, sem bloquear a página
- Estratégia: cada tentativa com timeout de 15s; erro de rede, timeout ou 5xx contam como "ainda acordando" e a tentativa é repetida com backoff (2s, 3s, 5s, depois 5s fixos) até um orçamento total de 120s; depois disso vira unavailable
- Atenção: durante o boot do Render a resposta pode vir sem headers CORS e aparecer como erro de rede. Trate como retentável, não como falha definitiva
- Expor retry() manual (botão "Tentar novamente")
- ensureAwake(projectId): se lastOkAt tiver mais de 10 min, refazer o health check antes de executar qualquer passo (o servidor pode ter hibernado de novo enquanto o visitante lia). Não fazer keep-alive periódico
- Componente reutilizável <app-backend-status [projectId]> com ícone + texto (não depender só de cor): "Acordando o servidor… 23s" / "Online" / "Indisponível". Usa aria-live="polite"

### 2. Motor de templates (funções puras, 100% testadas)
- resolve({{var}}) em path, query, headers e body (percorrendo strings recursivamente). Variável não resolvida → erro explícito e amigável, nunca enviar "{{x}}" literal
- Generators do contrato, executados UMA vez por execução do cenário: futureDate (yyyy-MM-dd, entre 2 e 90 dias à frente), futureDateAfter:<var>:<dias>, phone (11 dígitos: "81" + "9" + 8 dígitos), email (aleatório, domínio de exemplo), password, fullName (montado a partir de listas fixas de nomes e sobrenomes fictícios)
- extractJsonPath(obj, path) próprio, suportando notação com pontos e índices ("id", "data.items[0].id")

### 3. DemoSessionService (auth JWT por projeto)
- Quando um passo tem auth "bearer", garantir sessão: se não houver token, gerar credenciais pelo credentialsTemplate do projeto, chamar registerPath, extrair o token por tokenPath e guardar em memória (Map por projeto)
- Se a resposta for 401 em um passo bearer: descartar o token, criar nova sessão e repetir o passo UMA vez, registrando no log do passo "sessão renovada"
- Passos com auth "none" nunca enviam Authorization (é assim que o cenário de segurança demonstra o 401)
- Mostrar um chip discreto "Sessão demo ativa" (sem exibir o token)

### 4. ScenarioRunnerService
- Estado por passo (signals): pending | running | done | expected-error | unexpected | failed | skipped
- Controles: "Executar passo" (o próximo), "Executar tudo" (sequencial, com pequena pausa visual entre passos), "Reiniciar" (gera novas variáveis e limpa resultados). Cancelar execuções em andamento ao reiniciar ou sair da rota
- Cada passo: resolve templates → monta URL = baseUrl + path (REJEITAR paths que contenham "://" ou comecem com "//"; só chamar o baseUrl do projeto) → executa com HttpClient (observe: "response", responseType: "text", timeout de 20s), mede o tempo com performance.now() → tenta JSON.parse do body (se falhar, mostra texto cru) → aplica "save" nas variáveis
- Status fora de expect.status → "unexpected" e a execução em lote para, com explicação. Status dentro de expect, mesmo sendo 4xx → "expected-error" (apresentado como acerto: "Esperado: 409")
- Se um "save" não encontrar o valor, parar com mensagem clara
- 429: mostrar "Limite de requisições da demo atingido, tente novamente em alguns segundos" (usar Retry-After se estiver legível)
- Erro de rede/CORS/timeout (status 0): disparar nova checagem de health e oferecer o modo exemplo gravado
- Exibir apenas os headers que o browser conseguir ler (content-type, location, retry-after etc.); não assumir que existem

### 5. Modo exemplo gravado (fallback)
- Disponível quando o backend está unavailable, ou oferecido após falha de rede no meio de uma execução (nesse caso reiniciar o cenário inteiro no modo gravado; nunca misturar ao vivo e gravado)
- Usa fallbackResponse de cada passo e aplica "save" sobre ele, para o encadeamento continuar funcionando
- Faixa fixa e inconfundível no topo do cenário: "Exemplo gravado: não é uma resposta ao vivo". Selo "gravado" em cada resultado. Tempo de resposta exibido como "—"
- O visitante pode voltar ao modo ao vivo a qualquer momento ("Tentar ao vivo")

### 6. UI da rota /playground/:projectId (carregamento lazy)
Layout: cabeçalho (nome, <app-backend-status>, links de repositório e docs) → problema que resolve → aviso "Os dados de demonstração são temporários e resetam periodicamente" → lista de cenários (cards com título e descrição) → cenário selecionado → seção "Por baixo dos panos".

Cenário selecionado = linha do tempo vertical de passos. Cada passo mostra:
- título e explicação ("o que isto demonstra")
- preview do request: badge do método, URL resolvida, indicação de auth ("Bearer · sessão demo" ou "Sem autenticação"), body em JSON formatado
- botão "Copiar como cURL" (com URL e body resolvidos; no lugar do token use o literal $TOKEN)
- editor opcional e recolhido ("Editar request"): permite editar path e body (textarea com validação de JSON e limite de 10 KB), vale só para aquele passo; sem edição de headers
- resultado: badge de status HTTP (2xx verde, 3xx azul, 4xx âmbar, 5xx vermelho, sempre com texto e ícone além da cor), selo "esperado" ou "inesperado", tempo em ms, headers legíveis e body em JSON com syntax highlight próprio (tokenizador simples renderizado por template) e botão copiar. Corpos acima de 50 KB são truncados com aviso
- se o body for um ProblemDetail (title/detail/status), exibir um resumo amigável acima do JSON cru

Botões de executar desabilitados enquanto o backend não estiver online, com o motivo ao lado e a opção "Ver exemplo gravado" quando estiver unavailable.

"Por baixo dos panos": abas para Decisões técnicas (highlights), Código (codeSnippets com formatação simples; esconder itens cujo conteúdo ainda seja TODO) e Diagramas (SVG de assets, com alt text; esconder os que ainda sejam TODO).

Estados obrigatórios: loading (skeleton), erro, vazio, projeto não encontrado (404 amigável).

### 7. Acessibilidade e movimento
- Tudo operável por teclado, foco visível, foco levado ao resultado depois de executar um passo
- aria-live="polite" para status do backend e resultado dos passos
- Respeitar prefers-reduced-motion
- Visual funcional e limpo usando os tokens de tema da Etapa 1; o polimento final de design é da Etapa 4

### 8. Testes (essenciais)
- Resolvedor de templates, generators e extractJsonPath
- BackendStatusService com timers falsos: acordando → online; estouro do orçamento → unavailable
- ScenarioRunner com HttpTestingController: fluxo feliz encadeado; 401 com renovação de sessão e repetição única; status fora do esperado interrompendo o lote; erro de rede levando à oferta de exemplo gravado

### 9. Opcional (somente se não estourar o escopo)
tools/mock-server.mjs em Node puro, sem dependências, para desenvolvimento: simula cold start (health devolve 503 nos primeiros 20s), registro/login com token, e respostas dos passos do projeto 1. Documentar como apontar o environment de desenvolvimento para ele.

## PRIORIDADE SE PRECISAR CORTAR
Runner + status + fallback > visualização do resultado > UI dos cenários > editor de request > cURL > por baixo dos panos > mock server.

## CRITÉRIOS DE PRONTO
- Com os backends no ar, o cenário A do projeto 1 roda de ponta a ponta (registro automático da sessão, variáveis encadeadas, resultados formatados)
- Com o backend fora do ar, o visitante consegue ver o cenário completo em modo exemplo gravado, sempre identificado como tal
- Os testes passam, o build com SSR roda sem erros e nenhuma requisição acontece no servidor

## ENTREGA
1. Lista dos arquivos criados e alterados, com explicação curta da arquitetura
2. Código completo
3. Mudanças feitas no contrato da Etapa 1 (se houver)
4. O que ficou pendente ou foi assumido
Se faltar informação não essencial, assuma, declare a suposição no final e não pare para perguntar.