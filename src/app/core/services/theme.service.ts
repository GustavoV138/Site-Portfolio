import { Injectable, inject, signal, computed, PLATFORM_ID, afterNextRender } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type ThemeMode = 'light' | 'dark';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly STORAGE_KEY = 'portfolio_theme';

  readonly theme = signal<ThemeMode>('dark');
  readonly isDark = computed(() => this.theme() === 'dark');

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      afterNextRender(() => this.initTheme());
    }
  }

  private initTheme(): void {
    try {
      if (typeof window === 'undefined') {
        return;
      }

      const hasLocalStorage = typeof localStorage !== 'undefined' && !!localStorage;
      const storedTheme = hasLocalStorage
        ? (localStorage.getItem(this.STORAGE_KEY) as ThemeMode | null)
        : null;

      if (storedTheme === 'light' || storedTheme === 'dark') {
        this.applyTheme(storedTheme, false);
        return;
      }

      // Respeita prefers-color-scheme caso não haja preferência salva
      const prefersDark =
        typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
          : true;
      const initialTheme: ThemeMode = prefersDark ? 'dark' : 'light';
      this.applyTheme(initialTheme, false);

      // Ouvinte para alterações de preferência do sistema operacional
      if (typeof window.matchMedia === 'function') {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
          const hasManualChoice = hasLocalStorage ? localStorage.getItem(this.STORAGE_KEY) : null;
          if (!hasManualChoice) {
            this.applyTheme(e.matches ? 'dark' : 'light', false);
          }
        });
      }
    } catch {
      this.applyTheme('dark', false);
    }
  }

  toggleTheme(): void {
    const nextTheme: ThemeMode = this.theme() === 'dark' ? 'light' : 'dark';
    this.setTheme(nextTheme);
  }

  setTheme(newTheme: ThemeMode): void {
    this.applyTheme(newTheme, true);
  }

  private applyTheme(theme: ThemeMode, persist: boolean): void {
    this.theme.set(theme);

    if (isPlatformBrowser(this.platformId) && typeof document !== 'undefined') {
      const root = document.documentElement;
      if (root) {
        if (theme === 'dark') {
          root.classList.add('dark');
          root.style.colorScheme = 'dark';
        } else {
          root.classList.remove('dark');
          root.style.colorScheme = 'light';
        }
      }

      if (persist && typeof localStorage !== 'undefined' && localStorage) {
        try {
          localStorage.setItem(this.STORAGE_KEY, theme);
        } catch {
          // Ignora silenciosamente
        }
      }
    }
  }
}
