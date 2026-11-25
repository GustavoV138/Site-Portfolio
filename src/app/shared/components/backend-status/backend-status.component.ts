import { Component, input, inject } from '@angular/core';
import { BackendStatusService } from '../../../core/services/backend-status.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-backend-status',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    @let stateValue = status.state(projectId())();
    <div class="flex items-center gap-2" aria-live="polite">
      @if (stateValue.status === 'waking') {
        <span aria-hidden="true">◌</span>
        <span>{{ 'playground.status.waking' | translate: { seconds: stateValue.elapsedSeconds } }}</span>
      } @else if (stateValue.status === 'online') {
        <span aria-hidden="true">●</span>
        <span>{{ 'playground.status.online' | translate }}</span>
      } @else if (stateValue.status === 'unavailable') {
        <span aria-hidden="true">×</span>
        <span>{{ 'playground.status.unavailable' | translate }}</span>
        <button type="button" (click)="status.retry(projectId())" class="ml-2 underline">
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
