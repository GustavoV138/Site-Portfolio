import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <section class="mx-auto flex min-h-[70vh] max-w-2xl items-center px-4 py-24 text-center">
      <div class="w-full">
        <p class="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">404</p>
        <h1 class="mt-3 text-4xl font-bold">{{ 'notFound.title' | translate }}</h1>
        <p class="mt-4 text-slate-600 dark:text-slate-300">
          {{ 'notFound.description' | translate }}
        </p>
        <a
          routerLink="/"
          class="mt-8 inline-flex rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
        >
          {{ 'notFound.home' | translate }}
        </a>
      </div>
    </section>
  `,
})
export class NotFoundComponent {}
