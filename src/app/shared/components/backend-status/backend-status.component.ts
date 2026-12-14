import { Component, input, inject } from '@angular/core';
import { BackendStatusService } from '../../../core/services/backend-status.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-backend-status',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    @let stateValue = status.state(projectId())();
    <div class="inline-flex min-h-6 min-w-36 items-center justify-end gap-2 text-sm tabular-nums">
      <span class="sr-only" aria-live="polite" aria-atomic="true">
        @if (stateValue.status === 'waking') {
          {{ 'playground.status.wakingA11y' | translate }}
        } @else if (stateValue.status === 'online') {
          {{ 'playground.status.online' | translate }}
        } @else if (stateValue.status === 'unavailable') {
          {{ 'playground.status.unavailable' | translate }}
        } @else {
          {{ 'playground.status.checking' | translate }}
        }
      </span>
      @if (stateValue.status === 'waking') {
        <span aria-hidden="true">◌</span>
        <span aria-hidden="true">{{
          'playground.status.waking' | translate: { seconds: stateValue.elapsedSeconds }
        }}</span>
      } @else if (stateValue.status === 'online') {
        <span aria-hidden="true" class="text-emerald-700 dark:text-emerald-400">●</span>
        <span>{{ 'playground.status.online' | translate }}</span>
      } @else if (stateValue.status === 'unavailable') {
        <span aria-hidden="true" class="text-red-700 dark:text-red-400">×</span>
        <span>{{ 'playground.status.unavailable' | translate }}</span>
        <button
          type="button"
          (click)="status.retry(projectId())"
          class="ml-1 min-h-6 px-1 text-xs font-semibold underline"
        >
          {{ 'playground.retry' | translate }}
        </button>
      } @else {
        <span aria-hidden="true">○</span>
        <span>{{ 'playground.status.checking' | translate }}</span>
      }
    </div>
  `,
})
export class BackendStatusComponent {
  readonly status = inject(BackendStatusService);
  readonly projectId = input.required<string>();
}
