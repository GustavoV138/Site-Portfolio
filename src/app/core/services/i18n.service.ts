import { Injectable, inject, signal, computed, PLATFORM_ID, afterNextRender } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { I18n, SupportedLanguage } from '../models/i18n.model';
import ptTranslations from '../../../../public/assets/i18n/pt.json';
import enTranslations from '../../../../public/assets/i18n/en.json';

@Injectable({
  providedIn: 'root',
})
export class I18nService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly http = inject(HttpClient);

  // Dicionários estáticos iniciais para garantir SSR sem falha de renderização
  private readonly dictionaries: Record<SupportedLanguage, Record<string, unknown>> = {
    pt: ptTranslations as Record<string, unknown>,
    en: enTranslations as Record<string, unknown>,
  };

  readonly currentLang = signal<SupportedLanguage>('pt');
  readonly isEnglish = computed(() => this.currentLang() === 'en');
  readonly isPortuguese = computed(() => this.currentLang() === 'pt');

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      afterNextRender(() => this.initClientLanguage());
    }
  }

  private initClientLanguage(): void {
    try {
      if (typeof window === 'undefined' || typeof localStorage === 'undefined' || !localStorage) {
        return;
      }

      const savedLang = localStorage.getItem('portfolio_lang') as SupportedLanguage | null;
      if (savedLang === 'pt' || savedLang === 'en') {
        this.setLanguage(savedLang);
        return;
      }

      // Detecção automática do idioma do navegador na primeira visita
      const navLang = (navigator.language || navigator.languages?.[0] || 'pt').toLowerCase();
      const detected: SupportedLanguage = navLang.startsWith('en') ? 'en' : 'pt';
      this.setLanguage(detected);
    } catch {
      this.setLanguage('pt');
    }
  }

  setLanguage(lang: SupportedLanguage): void {
    this.currentLang.set(lang);

    if (isPlatformBrowser(this.platformId)) {
      try {
        if (typeof localStorage !== 'undefined' && localStorage) {
          localStorage.setItem('portfolio_lang', lang);
        }
        if (typeof document !== 'undefined' && document.documentElement) {
          document.documentElement.lang = lang;
        }
      } catch {
        // Ignora silenciosamente em caso de restrições de storage/sandbox
      }

      // Atualização opcional em background a partir dos arquivos estáticos para suportar hot-updates
      this.fetchLanguageFile(lang);
    }
  }

  toggleLanguage(): void {
    const nextLang: SupportedLanguage = this.currentLang() === 'pt' ? 'en' : 'pt';
    this.setLanguage(nextLang);
  }

  private fetchLanguageFile(lang: SupportedLanguage): void {
    this.http.get<Record<string, unknown>>(`/assets/i18n/${lang}.json`).subscribe({
      next: (data) => {
        if (data && typeof data === 'object') {
          this.dictionaries[lang] = { ...this.dictionaries[lang], ...data };
        }
      },
      error: () => {
        // Fallback já presente em memória, sem falhas para o usuário
      },
    });
  }

  translate(key: string, params?: Record<string, string | number>): string {
    const lang = this.currentLang();
    const dict = this.dictionaries[lang] || this.dictionaries.pt;
    const value =
      this.getNestedValue(dict, key) || this.getNestedValue(this.dictionaries.pt, key) || key;

    if (typeof value !== 'string') {
      return key;
    }

    if (!params) {
      return value;
    }

    return Object.entries(params).reduce(
      (acc, [k, v]) => acc.replace(new RegExp(`{{${k}}}`, 'g'), String(v)),
      value,
    );
  }

  translateI18n(i18n: I18n | null | undefined): string {
    if (!i18n) return '';
    const lang = this.currentLang();
    return i18n[lang] || i18n.pt || '';
  }

  private getNestedValue(obj: Record<string, unknown>, path: string): string | undefined {
    const keys = path.split('.');
    let current: unknown = obj;

    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = (current as Record<string, unknown>)[key];
      } else {
        return undefined;
      }
    }

    return typeof current === 'string' ? current : undefined;
  }
}
