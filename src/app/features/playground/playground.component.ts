import { Component, OnDestroy, PLATFORM_ID, inject, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ProjectsService } from '../../core/services/projects.service';
import { BackendStatusService } from '../../core/services/backend-status.service';
import { ScenarioRunnerService, StepResult } from '../../core/services/scenario-runner.service';
import { DemoSessionService } from '../../core/services/demo-session.service';
import { Project, Scenario, Step } from '../../core/models/project.model';
import {
  JsonToken,
  JsonTokenType,
  resolveTemplates,
  tokenizeJson,
} from '../../core/utils/playground.utils';
import { I18nService } from '../../core/services/i18n.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { BackendStatusComponent } from '../../shared/components/backend-status/backend-status.component';

@Component({
  selector: 'app-playground',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslatePipe, BackendStatusComponent],
  templateUrl: './playground.component.html',
})
export class PlaygroundComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly projects = inject(ProjectsService);
  readonly status = inject(BackendStatusService);
  readonly runner = inject(ScenarioRunnerService);
  readonly sessions = inject(DemoSessionService);
  readonly i18n = inject(I18nService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly routeSub: Subscription;

  readonly project = signal<Project | null>(null);
  readonly selectedScenario = signal<Scenario | null>(null);
  readonly loading = signal(true);
  readonly activeTab = signal<'highlights' | 'code' | 'diagrams'>('highlights');
  readonly editOpen = signal<Record<string, boolean>>({});
  readonly editPath = signal<Record<string, string>>({});
  readonly editBody = signal<Record<string, string>>({});
  readonly editErrors = signal<Record<string, string>>({});
  readonly copied = signal<string | null>(null);

  constructor() {
    this.routeSub = this.route.paramMap.subscribe((params) => {
      this.runner.cancel();
      const id = params.get('projectId');
      const found = id ? this.projects.getProjectById(id) : undefined;
      this.project.set(found ?? null);
      this.loading.set(false);
      if (found) {
        const scenario = found.scenarios[0] ?? null;
        this.selectScenario(scenario);
        if (isPlatformBrowser(this.platformId)) {
          queueMicrotask(() => this.status.checkIfNeeded(found.id));
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.runner.cancel();
    this.routeSub.unsubscribe();
  }

  selectScenario(scenario: Scenario | null): void {
    this.clearEdits();
    this.selectedScenario.set(scenario);
    if (this.project() && scenario) this.runner.reset(this.project()!, scenario);
  }

  result(step: Step): StepResult {
    return this.runner.stepResults()[step.id] ?? this.runnerEmpty();
  }

  executeStep(step: Step): void {
    const project = this.project();
    const scenario = this.selectedScenario();
    if (!project || !scenario) return;
    let overrides: { path?: string; body?: unknown } | undefined;
    if (this.editOpen()[step.id]) {
      this.validateEdit(step, 'path');
      if (this.editErrors()[step.id]) return;
      this.validateEdit(step, 'body');
      if (this.editErrors()[step.id]) return;
      let body: unknown = undefined;
      const bodyText = this.editBody()[step.id];
      if (bodyText !== undefined) {
        body = bodyText.trim() ? JSON.parse(bodyText) : undefined;
      }
      overrides = { path: this.editPath()[step.id], body };
    }
    void this.runner.executeStep(project, scenario, step, overrides).then(() => {
      if (isPlatformBrowser(this.platformId)) {
        queueMicrotask(() => document.getElementById(`result-${step.id}`)?.focus());
      }
    });
  }

  executeAll(): void {
    const project = this.project();
    const scenario = this.selectedScenario();
    if (project && scenario) void this.runner.executeAll(project, scenario);
  }

  restart(): void {
    const project = this.project();
    const scenario = this.selectedScenario();
    this.clearEdits();
    if (project && scenario) this.runner.restart(project, scenario);
  }

  useRecorded(): void {
    const project = this.project();
    const scenario = this.selectedScenario();
    this.clearEdits();
    if (project && scenario) this.runner.setRecordedMode(project, scenario, true);
  }

  useLive(): void {
    const project = this.project();
    const scenario = this.selectedScenario();
    this.clearEdits();
    if (project && scenario) {
      this.runner.setRecordedMode(project, scenario, false);
      this.status.retry(project.id);
    }
  }

  previewUrl(step: Step): string {
    const project = this.project();
    if (!project) return '';
    try {
      const vars = this.runner.vars();
      const path =
        this.editPath()[step.id] ?? (resolveTemplates(step.request.path, vars) as string);
      if (path.includes('://') || path.startsWith('//')) {
        return this.i18n.translate('playground.invalidPath');
      }
      const queryEntries = Object.entries(step.request.query ?? {});
      if (!queryEntries.length) return `${project.baseUrl}${path}`;
      const params = new URLSearchParams();
      for (const [key, rawValue] of queryEntries) {
        const resolved = resolveTemplates(String(rawValue), vars);
        params.set(key, String(resolved));
      }
      const sep = path.includes('?') ? '&' : '?';
      return `${project.baseUrl}${path}${sep}${params.toString()}`;
    } catch {
      return this.i18n.translate('playground.unresolvedVar');
    }
  }

  previewBody(step: Step): unknown {
    if (this.editBody()[step.id] !== undefined) {
      try {
        return JSON.parse(this.editBody()[step.id]);
      } catch {
        return this.editBody()[step.id];
      }
    }
    try {
      return resolveTemplates(step.request.body, this.runner.vars());
    } catch {
      return step.request.body;
    }
  }

  toggleEdit(step: Step): void {
    const open = !this.editOpen()[step.id];
    this.editOpen.update((value) => ({ ...value, [step.id]: open }));
    if (open) {
      if (this.editPath()[step.id] === undefined) {
        try {
          const path = resolveTemplates(step.request.path, this.runner.vars()) as string;
          this.editPath.update((value) => ({ ...value, [step.id]: path }));
        } catch {
          this.editPath.update((value) => ({ ...value, [step.id]: step.request.path }));
        }
      }
      if (this.editBody()[step.id] === undefined) {
        const body = this.previewBody(step);
        this.editBody.update((value) => ({
          ...value,
          [step.id]: body === undefined ? '' : JSON.stringify(body, null, 2),
        }));
      }
    }
  }

  setEditPath(stepId: string, value: string): void {
    this.editPath.update((values) => ({ ...values, [stepId]: value }));
  }

  setEditBody(stepId: string, value: string): void {
    this.editBody.update((values) => ({ ...values, [stepId]: value }));
  }

  validateEdit(step: Step, type: 'path' | 'body'): void {
    if (type === 'body') {
      const text = this.editBody()[step.id] ?? '';
      if (text.length > 10_240) {
        this.editErrors.update((value) => ({
          ...value,
          [step.id]: this.i18n.translate('playground.editLimitExceeded'),
        }));
        return;
      }
      try {
        if (text.trim()) JSON.parse(text);
        this.editErrors.update((value) => ({ ...value, [step.id]: '' }));
      } catch {
        this.editErrors.update((value) => ({
          ...value,
          [step.id]: this.i18n.translate('playground.invalidJson'),
        }));
      }
    } else {
      const path = this.editPath()[step.id] ?? '';
      this.editErrors.update((value) => ({
        ...value,
        [step.id]:
          path.includes('://') || path.startsWith('//')
            ? this.i18n.translate('playground.invalidPath')
            : '',
      }));
    }
  }

  async copyText(text: string, key: string): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) return;
    await navigator.clipboard.writeText(text);
    this.copied.set(key);
    setTimeout(() => this.copied.set(null), 1500);
  }

  copyCurl(step: Step): void {
    const method = step.request.method;
    const url = this.previewUrl(step);
    const body = this.previewBody(step);
    let command = `curl -X ${method} '${url}'`;
    if (step.auth === 'bearer') command += ` -H 'Authorization: Bearer $TOKEN'`;
    if (body !== undefined && body !== null) {
      command += ` -H 'Content-Type: application/json' -d '${JSON.stringify(body).replace(/'/g, `'\\''`)}'`;
    }
    void this.copyText(command, `curl-${step.id}`);
  }

  copyResult(step: Step): void {
    void this.copyText(JSON.stringify(this.result(step).body, null, 2), `result-${step.id}`);
  }

  formatBody(body: unknown): string {
    if (typeof body === 'string') return body;
    try {
      return JSON.stringify(body, null, 2);
    } catch {
      return String(body);
    }
  }

  truncatedBody(step: Step): boolean {
    return this.formatBody(this.result(step).body).length > 50_000;
  }

  displayBody(step: Step): string {
    const text = this.formatBody(this.result(step).body);
    return text.length > 50_000 ? text.slice(0, 50_000) : text;
  }

  jsonTokens(step: Step): JsonToken[] {
    return tokenizeJson(this.displayBody(step));
  }

  tokenClass(type: JsonTokenType): string {
    switch (type) {
      case 'key':
        return 'text-sky-300';
      case 'string':
        return 'text-emerald-300';
      case 'number':
        return 'text-amber-300';
      case 'boolean':
        return 'text-violet-300';
      case 'null':
        return 'text-rose-300';
      case 'punctuation':
        return 'text-slate-400';
      default:
        return '';
    }
  }

  problemDetail(body: unknown): { title: string; detail: string; status: number } | null {
    if (!body || typeof body !== 'object') return null;
    const value = body as Record<string, unknown>;
    if (!('title' in value) || !('detail' in value) || !('status' in value)) return null;
    return {
      title: String(value['title']),
      detail: String(value['detail']),
      status: Number(value['status']),
    };
  }

  statusBadge(status: StepResult['status']): string {
    if (status === 'expected-error') return 'playground.result.expected';
    if (status === 'unexpected') return 'playground.result.unexpected';
    if (status === 'done') return 'playground.result.done';
    if (status === 'running') return 'playground.result.running';
    if (status === 'failed') return 'playground.result.failed';
    if (status === 'skipped') return 'playground.result.skipped';
    return 'playground.result.pending';
  }

  httpClass(status: number | null): string {
    if (status === null) return 'border-slate-300 dark:border-slate-700';
    if (status >= 200 && status < 300) {
      return 'border-emerald-600 text-emerald-800 dark:border-emerald-500 dark:text-emerald-300';
    }
    if (status >= 300 && status < 400) {
      return 'border-blue-600 text-blue-800 dark:border-blue-500 dark:text-blue-300';
    }
    if (status >= 400 && status < 500) {
      return 'border-amber-600 text-amber-800 dark:border-amber-500 dark:text-amber-300';
    }
    return 'border-red-600 text-red-800 dark:border-red-500 dark:text-red-300';
  }

  httpIcon(status: number | null): string {
    if (status === null) return '•';
    if (status >= 200 && status < 300) return '✓';
    if (status >= 300 && status < 400) return '→';
    if (status >= 400 && status < 500) return '!';
    return '×';
  }

  isProjectCodeTodo(snippet: Project['codeSnippets'][number]): boolean {
    return Boolean(snippet.todo) || snippet.code.includes('TODO');
  }

  isDiagramTodo(diagram: Project['diagrams'][number]): boolean {
    return Boolean(diagram.todo) || diagram.assetPath.toLowerCase().includes('todo');
  }

  visibleCodeSnippets(project: Project): Project['codeSnippets'] {
    return project.codeSnippets.filter((snippet) => !this.isProjectCodeTodo(snippet));
  }

  visibleDiagrams(project: Project): Project['diagrams'] {
    return project.diagrams.filter((diagram) => !this.isDiagramTodo(diagram));
  }

  onTabKeydown(event: KeyboardEvent): void {
    const order: ('highlights' | 'code' | 'diagrams')[] = ['highlights', 'code', 'diagrams'];
    const currentIndex = order.indexOf(this.activeTab());
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.activeTab.set(order[(currentIndex + 1) % order.length]);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.activeTab.set(order[(currentIndex - 1 + order.length) % order.length]);
    }
  }

  private clearEdits(): void {
    this.editOpen.set({});
    this.editPath.set({});
    this.editBody.set({});
    this.editErrors.set({});
  }

  private runnerEmpty(): StepResult {
    return {
      status: 'pending',
      httpStatus: null,
      elapsedMs: null,
      body: null,
      headers: {},
      message: '',
      recorded: false,
      renewedSession: false,
    };
  }
}
