import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpParams, HttpResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { Project, Scenario, Step } from '../models/project.model';
import { extractJsonPath, generateScenarioVars, resolveTemplates } from '../utils/playground.utils';
import { DemoSessionService } from './demo-session.service';
import { BackendStatusService } from './backend-status.service';

export type StepRunStatus =
  | 'pending'
  | 'running'
  | 'done'
  | 'expected-error'
  | 'unexpected'
  | 'failed'
  | 'skipped';

export interface StepResult {
  status: StepRunStatus;
  httpStatus: number | null;
  elapsedMs: number | null;
  body: unknown;
  headers: Record<string, string>;
  message: string;
  recorded: boolean;
  renewedSession: boolean;
}

@Injectable({ providedIn: 'root' })
export class ScenarioRunnerService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly sessions = inject(DemoSessionService);
  private readonly backendStatus = inject(BackendStatusService);

  readonly vars = signal<Record<string, unknown>>({});
  readonly stepResults = signal<Record<string, StepResult>>({});
  readonly recordedMode = signal(false);
  readonly networkFailure = signal(false);
  readonly batchRunning = signal(false);
  private cancelRequested = false;

  reset(project: Project, scenario: Scenario): void {
    this.cancelRequested = true;
    this.vars.set(generateScenarioVars(scenario.vars));
    this.stepResults.set(
      Object.fromEntries(
        scenario.steps.map((step) => [
          step.id,
          this.emptyResult('pending'),
        ]),
      ),
    );
    this.recordedMode.set(false);
    this.networkFailure.set(false);
    this.batchRunning.set(false);
    this.cancelRequested = false;
  }

  setRecordedMode(project: Project, scenario: Scenario, enabled: boolean): void {
    this.recordedMode.set(enabled);
    this.networkFailure.set(false);
    if (enabled) this.reset(project, scenario);
  }

  restart(project: Project, scenario: Scenario): void {
    this.cancelRequested = true;
    this.reset(project, scenario);
  }

  cancel(): void {
    this.cancelRequested = true;
  }

  async executeStep(
    project: Project,
    scenario: Scenario,
    step: Step,
    overrides?: { path?: string; body?: unknown },
  ): Promise<StepResult> {
    if (!isPlatformBrowser(this.platformId)) return this.emptyResult('failed');
    this.stepResults.update((values) => ({
      ...values,
      [step.id]: { ...this.emptyResult('running'), ...values[step.id] },
    }));

    if (this.recordedMode()) {
      return this.executeRecorded(project, scenario, step);
    }

    try {
      const awake = await this.backendStatus.ensureAwake(project.id);
      if (!awake) {
        this.networkFailure.set(true);
        const result = this.emptyResult(
          'failed',
          'O servidor não respondeu dentro do tempo de inicialização.',
        );
        this.setStepResult(step.id, result);
        return result;
      }
      const result = await this.executeLive(project, step, false, overrides);
      this.setStepResult(step.id, result);
      if (result.status === 'unexpected') return result;
      return result;
    } catch (error) {
      const result = this.emptyResult(
        'failed',
        error instanceof Error ? error.message : 'Falha ao executar a requisição.',
      );
      this.setStepResult(step.id, result);
      return result;
    }
  }

  async executeLive(
    project: Project,
    step: Step,
    retriedSession: boolean,
    overrides?: { path?: string; body?: unknown },
  ): Promise<StepResult> {
    let currentVars = this.vars();
    let resolvedRequest: unknown;
    try {
      resolvedRequest = resolveTemplates(
        overrides
          ? { ...step.request, path: overrides.path ?? step.request.path, body: overrides.body ?? step.request.body }
          : step.request,
        currentVars,
      );
    } catch (error) {
      return this.emptyResult(
        'failed',
        error instanceof Error ? error.message : 'Erro ao resolver o request.',
      );
    }
    const request = resolvedRequest as typeof step.request;
    if (request.path.includes('://') || request.path.startsWith('//')) {
      return this.emptyResult('failed', 'Path inválido: a requisição deve usar o baseUrl do projeto.');
    }
    const url = `${project.baseUrl}${request.path}`;

    let token: string | null = null;
    try {
      if (step.auth === 'bearer') token = await this.sessions.ensureSession(project);
    } catch (error) {
      return this.emptyResult(
        'failed',
        error instanceof Error ? error.message : 'Não foi possível criar a sessão demo.',
      );
    }

    let params = new HttpParams();
    for (const [name, value] of Object.entries(request.query ?? {})) {
      params = params.set(name, String(value));
    }
    const headers: Record<string, string> = { ...(request.headers ?? {}) };
    if (step.auth === 'bearer' && token) headers['Authorization'] = `Bearer ${token}`;

    const started = performance.now();
    try {
      const response = await firstValueFrom(
        this.http
          .request<string>(request.method, url, {
            body: request.body,
            params,
            headers,
            observe: 'response',
            responseType: 'text' as 'json',
          })
          .pipe(timeout(20_000)),
      );
      return this.buildLiveResult(project, step, response, performance.now() - started, retriedSession);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401 && step.auth === 'bearer' && !retriedSession) {
        this.sessions.clear(project.id);
        await this.sessions.ensureSession(project);
        const retry = await this.executeLive(project, step, true);
        return { ...retry, message: retry.message, renewedSession: true };
      }
      if (error instanceof HttpErrorResponse) {
        const elapsed = performance.now() - started;
        if (error.status === 429) {
          const retryAfter = error.headers.get('retry-after');
          const message = retryAfter
            ? `Limite de requisições da demo atingido, tente novamente em ${retryAfter}s`
            : 'Limite de requisições da demo atingido, tente novamente em alguns segundos';
          return {
            ...this.emptyResult('failed', message),
            httpStatus: 429,
            elapsedMs: elapsed,
            body: this.parseBody(error.error),
            headers: this.readableHeaders(error),
          };
        }
        const status = this.classifyStatus(error.status, step);
        if (error.status === 0) this.networkFailure.set(true);
        return {
          status,
          httpStatus: error.status,
          elapsedMs: elapsed,
          body: this.parseBody(error.error),
          headers: this.readableHeaders(error),
          message: this.statusMessage(status, error.status, step),
          recorded: false,
          renewedSession: false,
        };
      }
      this.networkFailure.set(true);
      return {
        ...this.emptyResult('failed', 'Falha de rede, CORS ou timeout.'),
        elapsedMs: performance.now() - started,
      };
    }
  }

  private buildLiveResult(
    project: Project,
    step: Step,
    response: HttpResponse<string>,
    elapsed: number,
    renewedSession: boolean,
  ): StepResult {
    const body = this.parseBody(response.body);
    const status = this.classifyStatus(response.status, step);
    const result: StepResult = {
      status,
      httpStatus: response.status,
      elapsedMs: elapsed,
      body,
      headers: this.readableHeaders(response),
      message: this.statusMessage(status, response.status, step),
      recorded: false,
      renewedSession,
    };
    if (status === 'done' || status === 'expected-error') {
      const saveError = this.applySaves(step, body);
      if (saveError) {
        return { ...result, status: 'failed', message: saveError };
      }
    }
    return result;
  }

  async executeAll(project: Project, scenario: Scenario): Promise<void> {
    this.cancelRequested = false;
    this.batchRunning.set(true);
    for (const step of scenario.steps) {
      if (this.cancelRequested) break;
      const result = await this.executeStep(project, scenario, step);
      if (result.status === 'unexpected' || result.status === 'failed') break;
      await this.pause(350);
    }
    this.batchRunning.set(false);
  }

  private async executeRecorded(
    project: Project,
    scenario: Scenario,
    step: Step,
  ): Promise<StepResult> {
    const body = resolveTemplates(step.fallbackResponse.body, this.vars()) as unknown;
    const status = this.classifyStatus(step.fallbackResponse.status, step);
    const saveError = this.applySaves(step, body);
    if (saveError) {
      const result = this.emptyResult('failed', saveError);
      result.recorded = true;
      this.setStepResult(step.id, result);
      return result;
    }
    const result: StepResult = {
      status,
      httpStatus: step.fallbackResponse.status,
      elapsedMs: null,
      body,
      headers: {},
      message: this.statusMessage(status, step.fallbackResponse.status, step),
      recorded: true,
      renewedSession: false,
    };
    this.setStepResult(step.id, result);
    return result;
  }

  private applySaves(step: Step, body: unknown): string | null {
    if (!step.save?.length) return null;
    const next = { ...this.vars() };
    for (const save of step.save) {
      const value = extractJsonPath(body, save.jsonPath);
      if (value === undefined || value === null || value === '') {
        return `Não foi possível salvar "${save.varName}": jsonPath "${save.jsonPath}" não encontrou valor.`;
      }
      next[save.varName] = value;
    }
    this.vars.set(next);
    return null;
  }

  private classifyStatus(status: number, step: Step): StepRunStatus {
    if (status === 0) return 'failed';
    if (step.expect?.status.includes(status)) {
      return status >= 400 ? 'expected-error' : 'done';
    }
    return 'unexpected';
  }

  private statusMessage(status: StepRunStatus, httpStatus: number, step: Step): string {
    if (status === 'expected-error') return `Esperado: ${httpStatus}`;
    if (status === 'unexpected') {
      const expected = step.expect?.status.join(' ou ') ?? 'não definido';
      return `Inesperado: recebeu ${httpStatus}; esperado ${expected}.`;
    }
    if (status === 'done') return `Concluído: ${httpStatus}`;
    return '';
  }

  private parseBody(body: unknown): unknown {
    if (typeof body !== 'string') return body;
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }

  private readableHeaders(response: HttpResponse<unknown> | HttpErrorResponse): Record<string, string> {
    const allowed = ['content-type', 'location', 'retry-after', 'content-length'];
    const result: Record<string, string> = {};
    for (const name of allowed) {
      const value = response.headers.get(name);
      if (value) result[name] = value;
    }
    return result;
  }

  private setStepResult(stepId: string, result: StepResult): void {
    this.stepResults.update((values) => ({ ...values, [stepId]: result }));
  }

  private emptyResult(status: StepRunStatus, message = ''): StepResult {
    return {
      status,
      httpStatus: null,
      elapsedMs: null,
      body: null,
      headers: {},
      message,
      recorded: false,
      renewedSession: false,
    };
  }

  private pause(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
