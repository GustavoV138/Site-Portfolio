import { Component, inject, signal, OnDestroy, AfterViewInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { I18nService } from '../../../core/services/i18n.service';
import { ThemeService } from '../../../core/services/theme.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './header.component.html',
})
export class HeaderComponent implements AfterViewInit, OnDestroy {
  readonly i18n = inject(I18nService);
  readonly themeService = inject(ThemeService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  readonly activeSection = signal<string | null>('inicio');
  private observer?: IntersectionObserver;
  private routerSub?: Subscription;

  readonly navItems = [
    { fragment: 'inicio', labelKey: 'nav.home' },
    { fragment: 'sobre', labelKey: 'nav.about' },
    { fragment: 'projetos', labelKey: 'nav.projects' },
    { fragment: 'contato', labelKey: 'nav.contact' },
  ];

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.syncScrollSpy(this.router.url);
    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        queueMicrotask(() => this.syncScrollSpy(event.urlAfterRedirects));
      });
  }

  private syncScrollSpy(url: string): void {
    this.observer?.disconnect();
    const path = url.split(/[?#]/)[0] || '/';
    if (path !== '/') {
      this.activeSection.set(null);
      return;
    }

    const fragment = url.split('#')[1];
    this.activeSection.set(fragment || 'inicio');

    this.observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) this.activeSection.set(visible.target.id);
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.25, 0.5] },
    );
    document.querySelectorAll('section[id]').forEach((section) => this.observer?.observe(section));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.routerSub?.unsubscribe();
  }
}
