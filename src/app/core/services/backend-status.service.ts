import { Injectable, PLATFORM_ID, inject, signal, WritableSignal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Subscription, timeout } from 'rxjs';
import { ProjectsService } from './projects.service';

export type BackendStatus = 'idle' | 'waking' | 'online' | 'unavailable';

export interface BackendState {
  status: BackendStatus;
  elapsedSeconds: number;
  lastOkAt: number | null;
  retryAfterSeconds: number | null;
}

@Injectable({ providedIn: 'root' })
export class BackendStatusService {
  private readonly http = inject(HttpClient);
  private readonly projects = inject(ProjectsService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly states = new Map<string, WritableSignal<BackendState>>();
  private readonly timers = new Map<string, ReturnType<typeof setInterval>>();
  private readonly subscriptions = new Map<string, Subscription>();
  private readonly attemptSubscriptions = new Map<string, Subscription>();

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      queueMicrotask(() => this.bootstrap());
    }
  }

  state(projectId: string) {
    if (!this.states.has(projectId)) {
      this.states.set(
        projectId,
        signal<BackendState>({
          status: 'idle',
          elapsedSeconds: 0,
          lastOkAt: null,
          retryAfterSeconds: null,
        }),
      );
    }
    return this.states.get(projectId)!;
  }

  bootstrap(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    for (const project of this.projects.projects()) this.check(project.id);
  }

  retry(projectId: string): void {
    this.check(projectId);
  }

  async ensureAwake(projectId: string): Promise<boolean> {
    const state = this.state(projectId);
    if (
      state().status === 'online' &&
      state().lastOkAt !== null &&
      Date.now() - (state().lastOkAt as number) <= 10 * 60 * 1000
    ) {
      return true;
    }
    await this.checkAndWait(projectId, 120_000);
    return this.state(projectId)().status === 'online';
  }

  private check(projectId: string): void {
    void this.checkAndWait(projectId, 120_000);
  }

  private checkAndWait(projectId: string, budgetMs: number): Promise<void> {
    const project = this.projects.getProjectById(projectId);
    if (!project || !isPlatformBrowser(this.platformId)) return Promise.resolve();

    this.subscriptions.get(projectId)?.unsubscribe();
    this.attemptSubscriptions.get(projectId)?.unsubscribe();
    this.clearTimer(projectId);

    const startedAt = Date.now();
    const state = this.state(projectId);
    state.set({ status: 'waking', elapsedSeconds: 0, lastOkAt: state().lastOkAt, retryAfterSeconds: null });

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      state.update((value) => ({ ...value, elapsedSeconds: elapsed }));
    }, 1000);
    this.timers.set(projectId, interval);

    return new Promise((resolve) => {
      let attempt = 0;
      const delays = [2000, 3000, 5000];

      const tryOnce = () => {
        if (Date.now() - startedAt >= budgetMs) {
          this.finishUnavailable(projectId);
          resolve();
          return;
        }
        const subscription = this.http
          .get(`${project.baseUrl}${project.healthPath}`, { observe: 'response', responseType: 'text' })
          .pipe(timeout(15_000))
          .subscribe({
            next: () => {
              this.finishOnline(projectId);
              resolve();
            },
            error: () => {
              attempt++;
              const delay = attempt <= delays.length ? delays[attempt - 1] : 5000;
              const remaining = budgetMs - (Date.now() - startedAt);
              if (remaining <= 0) {
                this.finishUnavailable(projectId);
                resolve();
                return;
              }
              const retrySubscription = new Subscription();
              const timer = setTimeout(() => tryOnce(), Math.min(delay, remaining));
              retrySubscription.add(() => clearTimeout(timer));
              this.subscriptions.set(projectId, retrySubscription);
            },
          });
        this.attemptSubscriptions.set(projectId, subscription);
      };
      tryOnce();
    });
  }

  private finishOnline(projectId: string): void {
    this.clearTimer(projectId);
    const state = this.state(projectId);
    state.update((value) => ({
      ...value,
      status: 'online',
      lastOkAt: Date.now(),
    }));
  }

  private finishUnavailable(projectId: string): void {
    this.clearTimer(projectId);
    const state = this.state(projectId);
    state.update((value) => ({ ...value, status: 'unavailable', retryAfterSeconds: null }));
  }

  private clearTimer(projectId: string): void {
    const timer = this.timers.get(projectId);
    if (timer) clearInterval(timer);
    this.timers.delete(projectId);
  }
}
