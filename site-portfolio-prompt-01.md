Você é um desenvolvedor front-end sênior. Vamos construir, em 4 etapas, um site de portfólio para um desenvolvedor BACKEND. Esta é a ETAPA 1: fundação do projeto e contrato de dados. NÃO implemente ainda o motor do Playground, o carrossel nem o visual final das seções; isso virá nas próximas etapas.

## CONTEXTO GERAL (vale para todas as etapas)

O site tem uma funcionalidade central: um "Playground" onde visitantes testam meus projetos de backend ao vivo, chamando as APIs reais hospedadas no Render (free tier, que hibernam por inatividade). Objetivo do site: [emprego / freelas / ambos]. Um recrutador deve entender e testar um projeto em cerca de 30 segundos, sem ler documentação.

Decisões já tomadas:

- Angular (versão estável mais recente), standalone components, TypeScript strict, signals onde fizer sentido
- SSR/prerender habilitado
- Estilização: [Tailwind CSS / SCSS]
- HttpClient + RxJS
- Sem bibliotecas de terceiros pesadas
- O front chama os backends diretamente (sem gateway)
- Únicas integrações externas: link mailto (Gmail) e link wa.me (WhatsApp)
- Português (padrão) e inglês; modo claro e escuro
- Os backends usam banco em memória com seed e resetam sozinhos

## TAREFAS DA ETAPA 1

1. Criar o projeto Angular com SSR, strict mode, ESLint e Prettier.

2. Estrutura de pastas por feature, por exemplo:
   core/ (services, models, config), shared/ (componentes reutilizáveis), features/home, features/playground, data/ (projetos), assets/i18n, assets/diagrams.
   Explique em poucas linhas as decisões.

3. Internacionalização em runtime (sem build por idioma):
   - Serviço próprio e leve baseado em signals, com pt.json e en.json
   - Detecta o idioma do navegador na primeira visita e persiste a escolha
   - Seguro para SSR (checar plataforma antes de usar localStorage/window)
   - Pipe ou função de tradução simples para os templates
   - Todo texto do site, inclusive dos projetos, vem dos arquivos de tradução ou do objeto I18n do projeto

4. Tema claro/escuro:
   - CSS variables, respeita prefers-color-scheme, toggle com escolha persistida
   - Sem "flash" de tema errado no carregamento

5. Layout base:
   - Header fixo com navegação por âncoras (Início, Sobre, Projetos, Contato), seletor de idioma e toggle de tema
   - Rodapé simples
   - Seções vazias como placeholders, com os ids das âncoras
   - Acessibilidade desde já: foco visível, skip link, landmarks semânticos, aria-labels

6. Arquivos de environment com as URLs base dos backends (nunca hardcoded nos componentes).

7. CONTRATO DE DADOS DOS PROJETOS (parte principal desta etapa). Defina as interfaces TypeScript abaixo e um arquivo data/projects.data.ts com o Projeto 1 preenchido. O contrato deve ser GENÉRICO: servir para qualquer API REST, não só para o projeto 1.

   I18n = { pt: string; en: string }

   Project:
   - id, name
   - summary: I18n (2-3 linhas)
   - problem: I18n (problema que resolve)
   - tags: string[]
   - repoUrl, docsUrl (opcional)
   - baseUrl (vem do environment)
   - healthPath (ex: "/health")
   - auth (opcional): { type: "jwt", registerPath, loginPath, credentialsTemplate, tokenPath }
     Significado: o Playground cria uma sessão demo sozinho (registra um usuário aleatório, guarda o token apenas em memória) e injeta o header Authorization nos passos que pedirem auth. Se receber 401, refaz a sessão e repete a chamada uma vez.
   - highlights: I18n[] (decisões técnicas, 3-6 itens)
   - codeSnippets: { title, language, code }[]
   - diagrams: { title, assetPath }[] (SVG estático; NÃO usar Mermaid em runtime)
   - scenarios: Scenario[]

   Scenario:
   - id, title: I18n, description: I18n
   - vars: { name, generator }[] (valores gerados UMA vez por execução do cenário)
     Generators: futureDate (data aleatória entre 2 e 90 dias à frente, formato yyyy-MM-dd), futureDateAfter:<varName>:<dias>, phone (11 dígitos, DDD 81, começando em 9), email, password, fullName (nome fictício montado a partir de listas fixas de nomes e sobrenomes)
   - steps: Step[]

   Step:
   - id, title: I18n, explain: I18n (o que este passo demonstra)
   - request: { method, path, query?, headers?, body? } — path e body aceitam templates {{var}}
   - auth: "none" | "bearer"
   - save?: { varName, jsonPath }[] (captura valores da resposta para os próximos passos)
   - expect?: { status: number[] } (para destacar visualmente "esperado" vs "inesperado")
   - fallbackResponse: { status, body } (resposta gravada, usada quando o backend estiver indisponível)

   Apenas defina os tipos e os dados agora. A execução, a resolução de templates e o fallback visual serão implementados na ETAPA 2, mas os tipos já devem refletir isso.

## PROJETO 1 (dados reais para preencher projects.data.ts)

Nome: Sistema de Agendamento Clínico
Resumo: API RESTful para gestão de clínicas e consultórios: autenticação JWT stateless, agendamento com prevenção de conflitos de horário, cadastro inteligente de pacientes e módulo financeiro.
Problema que resolve: clínicas perdem tempo e dinheiro com agenda conflitante, cadastros duplicados de pacientes e pagamentos desconectados das consultas.
Tags: Java 21, Spring Boot, Spring Security, JWT, JPA/Hibernate, PostgreSQL, Flyway, OpenAPI
repoUrl: [url do repositório]
docsUrl: {baseUrl}/swagger-ui/index.html
healthPath: /health
Auth JWT: register em POST /auth/register com { name, email, password } (retorna { token, name }); login em POST /auth/login; token em "token". O token dura 12h e as rotas, exceto /auth/*, exigem Authorization: Bearer.

Highlights (traduzir para PT/EN):

- Autenticação stateless com Spring Security e JWT (HMAC-256, 12h de validade)
- Reaproveitamento automático de pacientes (mesmo telefone + nome + data de nascimento) para evitar duplicidade
- Prevenção de conflito de agenda: janela mínima de 1 hora entre consultas, retorna 409
- Erros padronizados no formato RFC 7807 (ProblemDetail) via @RestControllerAdvice
- IDs NanoID de 21 caracteres no lugar de inteiros sequenciais
- Organização package-by-feature (appointment, patient, payment, auth, user)

codeSnippets e diagrams: deixe placeholders marcados com TODO (vou fornecer o trecho do AppointmentService que valida conflito e o diagrama ERD em SVG).

Cenários (todos com fallbackResponse realista, baseado nos exemplos de resposta da API: consulta com situation "ACTIVE", datas no formato "14:30 - 20/11/2026", erros em RFC 7807):

A) "Do agendamento ao pagamento" (fluxo completo)
vars: day = futureDate

1.  POST /appointment (auth bearer) body: title "Consulta Odontológica Inicial", description "Avaliação geral e limpeza", startAppointment "{{day}}T14:30:00", patientName "Fernanda Lima", patientPhoneNumber "81999991122", patientBirthday "1994-03-22". Salvar: appointmentId = id. Esperado: 201
2.  POST /payment?appointmentId={{appointmentId}} body { value: 250.00, paymentType: "PIX", isDone: false }. Salvar paymentId. Esperado: 201
3.  PATCH /payment/{{paymentId}}/confirm. Esperado: 2xx
4.  PATCH /appointment/complete/{{appointmentId}} (situação passa para COMPLETED e preenche o horário de término). Esperado: 2xx
5.  GET /appointment/{{appointmentId}}/payments (mostra o pagamento quitado). Esperado: 200

B) "Prevenção de conflito de horário"
vars: day = futureDate

1.  POST /appointment às {{day}}T10:00:00, paciente A. Esperado: 201
2.  POST /appointment às {{day}}T10:30:00, paciente B (telefone diferente). Esperado: 409 (AppointmentStartTimeNotAvailableException, formato ProblemDetail)

C) "Reaproveitamento de paciente (sem duplicar)"
vars: day1 = futureDate, day2 = futureDateAfter:day1:1, phone = phone

1.  POST /appointment em {{day1}}T09:00:00 para "Fernanda Lima", {{phone}}, nascimento 1994-03-22. Esperado: 201
2.  POST /appointment em {{day2}}T15:00:00 com exatamente os mesmos dados do paciente. Esperado: 201
3.  GET /patient/{{phone}}. Esperado: 200 com UM único paciente

D) "Segurança e erros padronizados"

1.  GET /appointment/ACTIVE com auth "none". Esperado: 401 ou 403 [confirmar o status real da minha API]
2.  POST /appointment com title vazio e startAppointment inválido. Esperado: 400 (com campos inválidos detalhados)
3.  GET /patient/00000000000. Esperado: 404 (PatientPhoneNumberNotFoundException)

## PROJETO 2 (dados reais para preencher projects.data.ts)

id: mini-crm
Nome: Mini CRM API
Resumo: API REST para gerenciamento de clientes e seus contatos, com relacionamento um-para-muitos e persistência em memória.
Problema que resolve: centralizar clientes e seus múltiplos canais de contato (telefone, e-mail etc.) de forma simples e consultável.
Tags: Java 21, Spring Boot, Spring Data JPA, H2, Maven, REST
repoUrl: [url do repositório]
docsUrl: {baseUrl}/swagger-ui/index.html
healthPath: /health
Auth: nenhuma (omitir o campo auth). Todos os passos usam auth "none".

Highlights (traduzir para PT/EN):
- Modelagem um-para-muitos com JPA (Cliente → Contatos)
- Banco H2 em memória: zero configuração, ideal para demonstração
- Arquitetura em camadas (controller, repository, model)
- Validação com Bean Validation e erros no formato RFC 7807

Formato das respostas: assuma { id, nome, email } para cliente e { id, tipo, valor } para contato, e marque os fallbacks com TODO [confirmar formato real da API].

Cenários:

A) "Cliente e seus contatos"
   vars: name = fullName, email = email
   1. POST /clientes body { nome: "{{name}}", email: "{{email}}" }. Salvar: clienteId = id. Esperado: 200 ou 201
   2. POST /clientes/{{clienteId}}/contatos body { tipo: "Telefone", valor: "+55 (11) 99999-9999" }. Esperado: 200 ou 201
   3. POST /clientes/{{clienteId}}/contatos body { tipo: "E-mail", valor: "{{email}}" }. Esperado: 200 ou 201
   4. GET /clientes/{{clienteId}}/contatos (mostra os dois contatos). Esperado: 200
   5. GET /clientes (o cliente criado aparece na lista). Esperado: 200

B) "Validação e erros padronizados"
   1. POST /clientes body { nome: "", email: "isso-nao-e-email" }. Esperado: 400 com campos inválidos
   2. GET /clientes/999999/contatos. Esperado: 404
   (Cenário válido somente depois de aplicar as melhorias do prompt de backend; senão, remover.)

## CRITÉRIOS DE PRONTO DA ETAPA 1

- `ng serve` e o build com SSR rodam sem erros nem warnings relevantes
- Header com troca de idioma e tema funcionando e persistindo, sem erro no SSR
- projects.data.ts compila em strict mode, tipado com as interfaces, com o Projeto 1 completo (PT e EN)
- Nenhuma URL de backend hardcoded fora dos environments
- Se faltar alguma informação, assuma o padrão indicado, declare a suposição no final e NÃO pare para perguntar

## ENTREGA

1. Estrutura de pastas final com explicação curta
2. Código completo dos arquivos criados
3. Lista de TODOs que dependem de mim
4. Resumo das suposições feitas
