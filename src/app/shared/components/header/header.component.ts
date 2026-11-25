import { Component, inject, signal, OnDestroy, AfterViewInit, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { isPlatformBrowser } from '@angular/common';
import { I18nService } from '../../../core/services/i18n.service';
import { ThemeService } from '../../../core/services/theme.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './header.component.html',
})
export class HeaderComponent implements AfterViewInit, OnDestroy {
  readonly i18n = inject(I18nService);
  readonly themeService = inject(ThemeService);
  private readonly platformId = inject(PLATFORM_ID);
  readonly activeSection = signal('inicio');
  private observer?: IntersectionObserver;

  readonly navItems = [
    { href: '#inicio', labelKey: 'nav.home' },
    { href: '#sobre', labelKey: 'nav.about' },
    { href: '#projetos', labelKey: 'nav.projects' },
    { href: '#contato', labelKey: 'nav.contact' },
  ];

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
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
  }
}
