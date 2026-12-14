import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScenarioRunnerService } from './scenario-runner.service';
import { BackendStatusService } from './backend-status.service';
import { DemoSessionService } from './demo-session.service';
import { Project, Scenario } from '../models/project.model';

describe('ScenarioRunnerService', () => {
  let runner: ScenarioRunnerService;
  let httpMock: HttpTestingController;
  let retrySpy: ReturnType<typeof vi.fn>;
  let ensureAwakeSpy: ReturnType<typeof vi.fn>;

  const project: Project = {
    id: 'demo-api',
    name: 'Demo API',
    summary: { pt: 'Resumo', en: 'Summary' },
    problem: { pt: 'Problema', en: 'Problem' },
    tags: [],
    baseUrl: 'https://api.example.test',
    healthPath: '/health',
    auth: {
      type: 'jwt',
      registerPath: '/auth/register',
      loginPath: '/auth/login',
      credentialsTemplate: { email: 'user_{{random}}@example.com', password: 'Secret' },
      tokenPath: 'token',
    },
    highlights: [],
    codeSnippets: [],
    diagrams: [],
    scenarios: [],
  };

  const chainedScenario: Scenario = {
    id: 'chained',
    title: { pt: 'Encadeado', en: 'Chained' },
    description: { pt: 'Fluxo', en: 'Flow' },
    vars: [{ name: 'day', generator: 'futureDate' }],
    steps: [
      {
        id: 'step-1',
        title: { pt: 'Criar', en: 'Create' },
        explain: { pt: 'Cria item', en: 'Creates item' },
        request: { method: 'POST', path: '/items', body: { day: '{{day}}' } },
        auth: 'bearer',
        save: [{ varName: 'itemId', jsonPath: 'id' }],
        expect: { status: [201] },
        fallbackResponse: { status: 201, body: { id: 'fb-1' } },
      },
      {
        id: 'step-2',
        title: { pt: 'Consultar', en: 'Fetch' },
        explain: { pt: 'Busca item', en: 'Fetches item' },
        request: { method: 'GET', path: '/items/{{itemId}}' },
        auth: 'bearer',
        expect: { status: [200] },
        fallbackResponse: { status: 200, body: { id: 'fb-1', ok: true } },
      },
    ],
  };

  beforeEach(() => {
    retrySpy = vi.fn();
    ensureAwakeSpy = vi.fn().mockResolvedValue(true);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: BackendStatusService,
          useValue: {
            ensureAwake: ensureAwakeSpy,
            retry: retrySpy,
          },
        },
      ],
    });

    runner = TestBed.inject(ScenarioRunnerService);
    httpMock = TestBed.inject(HttpTestingController);
    TestBed.inject(DemoSessionService).clear(project.id);
    runner.reset(project, chainedScenario);
  });

  afterEach(() => {
    httpMock.match((req) => req.url.includes('/assets/i18n/')).forEach((req) => req.flush({}));
    httpMock.verify();
  });

  it('executes a chained happy path saving variables between steps', async () => {
    const batch = runner.executeAll(project, chainedScenario);

    await Promise.resolve();
    const regReq = httpMock.expectOne('https://api.example.test/auth/register');
    regReq.flush(JSON.stringify({ token: 'tok-1' }));

    await new Promise((r) => setTimeout(r, 0));
    const step1Req = httpMock.expectOne('https://api.example.test/items');
    expect(step1Req.request.headers.get('Authorization')).toBe('Bearer tok-1');
    step1Req.flush(JSON.stringify({ id: 'item-99' }), { status: 201, statusText: 'Created' });

    await new Promise((r) => setTimeout(r, 380));
    const step2Req = httpMock.expectOne('https://api.example.test/items/item-99');
    expect(step2Req.request.headers.get('Authorization')).toBe('Bearer tok-1');
    step2Req.flush(JSON.stringify({ id: 'item-99' }), { status: 200, statusText: 'OK' });

    await batch;
    expect(runner.stepResults()['step-1'].status).toBe('done');
    expect(runner.stepResults()['step-2'].status).toBe('done');
    expect(runner.vars()['itemId']).toBe('item-99');
  });

  it('renews session once on 401 for bearer steps', async () => {
    const exec = runner.executeStep(project, chainedScenario, chainedScenario.steps[0]);

    await Promise.resolve();
    httpMock
      .expectOne('https://api.example.test/auth/register')
      .flush(JSON.stringify({ token: 'expired-tok' }));

    await new Promise((r) => setTimeout(r, 0));
    httpMock
      .expectOne('https://api.example.test/items')
      .flush('unauthorized', { status: 401, statusText: 'Unauthorized' });

    await new Promise((r) => setTimeout(r, 0));
    httpMock
      .expectOne('https://api.example.test/auth/register')
      .flush(JSON.stringify({ token: 'fresh-tok' }));

    await new Promise((r) => setTimeout(r, 0));
    const retryReq = httpMock.expectOne('https://api.example.test/items');
    expect(retryReq.request.headers.get('Authorization')).toBe('Bearer fresh-tok');
    retryReq.flush(JSON.stringify({ id: 'item-1' }), { status: 201, statusText: 'Created' });

    const result = await exec;
    expect(result.status).toBe('done');
    expect(result.renewedSession).toBe(true);
  });

  it('discards a renewed session that is still unauthorized before the next step', async () => {
    const firstExec = runner.executeStep(project, chainedScenario, chainedScenario.steps[0]);

    await Promise.resolve();
    httpMock
      .expectOne('https://api.example.test/auth/register')
      .flush(JSON.stringify({ token: 'stale-tok' }));

    await new Promise((r) => setTimeout(r, 0));
    httpMock
      .expectOne('https://api.example.test/items')
      .flush('unauthorized', { status: 401, statusText: 'Unauthorized' });

    await new Promise((r) => setTimeout(r, 0));
    httpMock
      .expectOne('https://api.example.test/auth/register')
      .flush(JSON.stringify({ token: 'rejected-tok' }));

    await new Promise((r) => setTimeout(r, 0));
    httpMock
      .expectOne('https://api.example.test/items')
      .flush('unauthorized', { status: 401, statusText: 'Unauthorized' });

    const firstResult = await firstExec;
    expect(firstResult.httpStatus).toBe(401);
    expect(firstResult.renewedSession).toBe(true);

    runner.vars.update((vars) => ({ ...vars, itemId: 'item-1' }));
    const secondExec = runner.executeStep(project, chainedScenario, chainedScenario.steps[1]);
    await new Promise((r) => setTimeout(r, 0));
    httpMock
      .expectOne('https://api.example.test/auth/register')
      .flush(JSON.stringify({ token: 'new-tok' }));

    await new Promise((r) => setTimeout(r, 0));
    const secondRequest = httpMock.expectOne('https://api.example.test/items/item-1');
    expect(secondRequest.request.headers.get('Authorization')).toBe('Bearer new-tok');
    secondRequest.flush(JSON.stringify({ id: 'item-1' }), { status: 200, statusText: 'OK' });

    expect((await secondExec).status).toBe('done');
  });

  it('stops batch and skips remaining steps on unexpected status', async () => {
    const batch = runner.executeAll(project, chainedScenario);

    await Promise.resolve();
    httpMock
      .expectOne('https://api.example.test/auth/register')
      .flush(JSON.stringify({ token: 'tok-1' }));

    await new Promise((r) => setTimeout(r, 0));
    httpMock
      .expectOne('https://api.example.test/items')
      .flush('bad', { status: 500, statusText: 'Server Error' });

    await batch;
    expect(runner.stepResults()['step-1'].status).toBe('unexpected');
    expect(runner.stepResults()['step-2'].status).toBe('skipped');
  });

  it('flags networkFailure and triggers health retry on status 0 network error', async () => {
    const exec = runner.executeStep(project, chainedScenario, chainedScenario.steps[0]);

    await Promise.resolve();
    httpMock
      .expectOne('https://api.example.test/auth/register')
      .flush(JSON.stringify({ token: 'tok-1' }));

    await new Promise((r) => setTimeout(r, 0));
    httpMock.expectOne('https://api.example.test/items').error(new ProgressEvent('error'));

    const result = await exec;
    expect(result.status).toBe('failed');
    expect(runner.networkFailure()).toBe(true);
    expect(retrySpy).toHaveBeenCalledWith(project.id);
  });

  it('executes recorded fallback mode without HTTP calls and chains saved variables', async () => {
    runner.setRecordedMode(project, chainedScenario, true);
    await runner.executeAll(project, chainedScenario);

    httpMock.expectNone('https://api.example.test/items');
    expect(runner.stepResults()['step-1'].recorded).toBe(true);
    expect(runner.stepResults()['step-2'].status).toBe('done');
    expect(runner.vars()['itemId']).toBe('fb-1');
  });
});
