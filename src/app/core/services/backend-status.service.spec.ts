import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackendStatusService } from './backend-status.service';
import { ProjectsService } from './projects.service';
import { Project } from '../models/project.model';

describe('BackendStatusService', () => {
  let service: BackendStatusService;
  let httpMock: HttpTestingController;

  const mockProject: Project = {
    id: 'test-api',
    name: 'Test API',
    summary: { pt: 'Resumo', en: 'Summary' },
    problem: { pt: 'Problema', en: 'Problem' },
    tags: [],
    baseUrl: 'https://api.example.test',
    healthPath: '/health',
    highlights: [],
    codeSnippets: [],
    diagrams: [],
    scenarios: [],
  };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ProjectsService,
          useValue: {
            projects: () => [mockProject],
            getProjectById: (id: string) => (id === mockProject.id ? mockProject : undefined),
          },
        },
        BackendStatusService,
      ],
    });
    service = TestBed.inject(BackendStatusService);
    httpMock = TestBed.inject(HttpTestingController);
    // Cancela o agendamento automático do construtor no teste unitário isolado
    vi.clearAllTimers();
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  it('transitions from waking to online after retry backoff', async () => {
    const promise = service.ensureAwake(mockProject.id);
    expect(service.state(mockProject.id)().status).toBe('waking');

    const req1 = httpMock.expectOne('https://api.example.test/health');
    req1.flush('booting', { status: 503, statusText: 'Service Unavailable' });

    await vi.advanceTimersByTimeAsync(2000);
    expect(service.state(mockProject.id)().elapsedSeconds).toBe(2);

    const req2 = httpMock.expectOne('https://api.example.test/health');
    req2.flush('ok', { status: 200, statusText: 'OK' });

    const awake = await promise;
    expect(awake).toBe(true);
    expect(service.state(mockProject.id)().status).toBe('online');
    expect(service.state(mockProject.id)().lastOkAt).not.toBeNull();
  });

  it('transitions to unavailable after exhausting the 120s budget', async () => {
    const promise = service.ensureAwake(mockProject.id);
    expect(service.state(mockProject.id)().status).toBe('waking');

    for (let step = 0; step < 30; step++) {
      const pending = httpMock.match('https://api.example.test/health');
      for (const req of pending) {
        req.flush('booting', { status: 503, statusText: 'Service Unavailable' });
      }
      if (service.state(mockProject.id)().status === 'unavailable') break;
      await vi.advanceTimersByTimeAsync(5000);
    }

    const awake = await promise;
    expect(awake).toBe(false);
    expect(service.state(mockProject.id)().status).toBe('unavailable');
  });

  it('reuses online status within 10 minutes and re-checks after 10 minutes', async () => {
    const first = service.ensureAwake(mockProject.id);
    httpMock.expectOne('https://api.example.test/health').flush('ok');
    expect(await first).toBe(true);

    // Dentro de 10 minutos não faz nova requisição
    expect(await service.ensureAwake(mockProject.id)).toBe(true);
    httpMock.expectNone('https://api.example.test/health');

    // Após 10 minutos revalida o health
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000 + 1);
    const recheck = service.ensureAwake(mockProject.id);
    httpMock.expectOne('https://api.example.test/health').flush('ok');
    expect(await recheck).toBe(true);
  });
});
