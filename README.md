# Portfólio Backend / Backend Portfolio

## English summary

This is an Angular 21 + SSR portfolio for a Java backend developer. The home page presents the profile,
skills, projects, and contacts. The Playground executes real API scenarios or shows an honest recorded
fallback when a backend is unavailable. No analytics, cookies, or third-party scripts are used.

## Visão geral

O site combina uma home prerenderizada com páginas interativas do Playground. O motor do Playground testa
APIs reais, acompanha cold starts do Render e permite iniciar cenários em modo gravado sem inventar uma
resposta de sucesso. A página principal é estática e o idioma é aplicado após a hidratação.

### Screenshots


## Arquitetura

```text
Browser
  ├─ Angular hydration (PT no HTML estático)
  ├─ I18n runtime PT/EN
  ├─ Tema claro/escuro persistido no browser
  └─ Lazy route /playground/:projectId
         ├─ BackendStatusService (health check após requestIdleCallback)
         ├─ DemoSessionService (sessão JWT temporária)
         └─ ScenarioRunnerService
                 ├─ API ao vivo
                 └─ fallbackResponse gravado, identificado na UI
```

Decisões principais:

- cold start: o health check começa apenas após a hidratação e o estado ocioso da página;
- cenários: cada passo resolve variáveis, salva JSON por jsonPath e valida status esperados;
- fallback: falha de rede pode mudar para um exemplo gravado, com faixa explícita de aviso;
- idioma: HTML prerenderizado em PT; preferência salva ou idioma detectado só altera o estado no browser;
- dados: projetos e perfil ficam em arquivos editáveis, fora dos templates.

## Como executar

```bash
npm ci
npm start
```

Abra `http://localhost:4200`.

```bash
npm run build
npm test -- --watch=false
npm run lint
npm run check:todos
npm run build:production
```

Para o ambiente local ignorar placeholders temporários em um build de teste:

```bash
npm run build:production:ignore-todos
```

## Mock server

Não há mock server obrigatório no repositório atual. Use o modo gravado do Playground quando o backend
real estiver indisponível. Os dados do modo gravado ficam em `fallbackResponse` dentro de cada passo.

## Estrutura

```text
src/app/
  core/services/       I18n, tema, SEO, status e execução
  data/                projects.data.ts, profile.data.ts, skills.data.ts
  features/home/       seções da página inicial
  features/playground/ rota lazy do Playground
  shared/components/   header, footer e status de backend
public/assets/i18n/    textos PT e EN
public/                favicon, OG image, sitemap, robots e headers
scripts/               verificações de qualidade
```

## Adicionar um novo projeto

1. Adicione a entrada no final de `src/app/data/projects.data.ts`.
2. Preencha um objeto completo no formato abaixo.
3. Execute o build; os cards e as rotas prerenderizadas serão derivados automaticamente.

```ts
{
  id: 'novo-projeto',
  name: 'Novo Projeto',
  summary: {
    pt: 'Resumo em português.',
    en: 'English summary.',
  },
  problem: {
    pt: 'Problema resolvido.',
    en: 'Problem solved.',
  },
  tags: ['Java 21', 'Spring Boot'],
  repoUrl: 'https://github.com/usuario/novo-projeto',
  docsUrl: 'https://api.exemplo.com/swagger-ui/index.html',
  baseUrl: 'https://api.exemplo.com',
  healthPath: '/health',
  highlights: [],
  codeSnippets: [],
  diagrams: [],
  scenarios: [],
}
```

O `id` deve conter apenas letras minúsculas, números e hífen. Não altere o motor do Playground para
adicionar um projeto.

## Escrever um cenário

Um cenário contém `vars`, `steps`, `save`, `expect` e `fallbackResponse`.

| Campo | Uso |
| --- | --- |
| `vars[].name` | Nome da variável substituível |
| `vars[].generator` | Geradores suportados: `futureDate`, `futureDateAfter:<var>:<dias>`, `phone`, `email`, `password`, `fullName` |
| `{{var}}` | Interpola uma variável em path, query, header ou body |
| `save[].jsonPath` | Extrai valor da resposta para uma variável |
| `expect.status` | Lista de códigos HTTP considerados esperados |
| `fallbackResponse` | Resposta gravada exibida pelo modo fallback |

Exemplo mínimo:

```ts
{
  id: 'criacao',
  title: { pt: 'Criar recurso', en: 'Create resource' },
  description: { pt: 'Teste do fluxo principal.', en: 'Main flow test.' },
  vars: [{ name: 'day', generator: 'futureDate' }],
  steps: [{
    id: 'criar',
    title: { pt: 'Criar', en: 'Create' },
    explain: { pt: 'Cria um recurso.', en: 'Creates a resource.' },
    request: { method: 'POST', path: '/recursos', body: { date: '{{day}}' } },
    auth: 'none',
    save: [{ varName: 'resourceId', jsonPath: 'id' }],
    expect: { status: [201] },
    fallbackResponse: { status: 201, body: { id: 'recurso-exemplo' } },
  }],
}
```

## Editar textos e traduções

Edite `public/assets/i18n/pt.json` e `public/assets/i18n/en.json`. Todo texto novo visível deve existir nos
dois arquivos. A tradução usa fallback para PT em caso de chave ausente.

## Perfil e contato

Edite `src/app/data/profile.data.ts`. Campos: nome, iniciais, título, e-mail, telefone, WhatsApp, GitHub,
LinkedIn, currículo e `showRawContact`. Quando `showRawContact` é `false`, e-mail e telefone não aparecem
como texto bruto.

## Deploy

### Cloudflare Pages

Build: `npm run build:production:ignore-todos`

Directório de saída: `dist/site-portfolio/browser`

O arquivo `public/_headers` inclui CSP e cache. Configure um domínio personalizado e substitua os
placeholders em `environment.prod.ts`.

Decisões de CSP (sem `'unsafe-inline'`):

- `script-src 'self' 'sha256-NHAWtKe6UZDxXUcXEYDDoiBYKoEXUK2IlwFY5jCJ5Ro='`: permite apenas os bundles
  da aplicação e o hash SHA-256 do script anti-flash do tema em `src/index.html`. O recurso `withEventReplay()`
  foi desativado em `app.config.ts` para evitar scripts inline por rota gerados pelo Angular.
- `style-src 'self'`: `inlineCritical` foi desativado em `angular.json` e os estilos de componentes
  ficam centralizados em `src/styles.css` (bundle externo), evitando injeção de `<style>` inline.

### Netlify

O arquivo `netlify.toml` já contém comando e diretório de publicação. Rotas prerenderizadas são arquivos
HTML estáticos; endereço desconhecido cai em `404.html`.

### Vercel

Use `vercel.json`, com build command e diretório configurados. O host deve servir `404.html` para rotas
não encontradas e copiar os cabeçalhos equivalentes ao `_headers`.

## Checklist pós-deploy

- abrir `/`, `/playground/clinical-scheduling-api` e `/playground/mini-crm`;
- confirmar título, descrição, canonical e `og:image` no código da página;
- confirmar CSP sem violações no console;
- testar troca de idioma e tema após recarregar;
- testar home → Testar → executar cenário → voltar para `#projetos`;
- acordar e testar backends, depois testar comportamento do fallback;
- verificar 404 em uma rota inexistente;
- revisar HTTPS, domínio, sitemap e robots;
- executar Lighthouse mobile em home e Playground.

## Troubleshooting

- **CORS:** configure o domínio publicado em `CORS_ALLOWED_ORIGINS`, separado por vírgulas, sem barra final.
- **Cold start:** aguarde o status mudar de `waking` para `online`; o retry respeita um orçamento curto.
- **429:** trate `Retry-After` e não repita imediatamente.
- **Status inesperado:** verifique status do Playground, proxy do host e CORS.
- **Cabeçalhos não aparecem:** em Cloudflare Pages, confirme deploy do `_headers`; em Vercel/Netlify,
  copie a configuração equivalente para a plataforma.

## Requisitos dos backends

- endpoint `/health` público, sem autenticação;
- CORS com o domínio exato do site em `CORS_ALLOWED_ORIGINS`, separado por vírgulas e sem barra final;
- método `PATCH` permitido;
- `Access-Control-Expose-Headers: Location, Retry-After`;
- rate limit com resposta `429` e cabeçalho `Retry-After`;
- limite de payload explícito e adequado ao domínio;
- dados temporários com reset agendado;
- respostas em JSON e erros consistentes.
