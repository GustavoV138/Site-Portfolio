import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { effect, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PROFILE_DATA } from '../../data/profile.data';
import { PROJECTS_DATA } from '../../data/projects.data';
import { I18nService } from './i18n.service';

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(I18nService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private currentUrl = '/';

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl = event.urlAfterRedirects.split(/[?#]/)[0] || '/';
        this.update();
      });

    effect(() => {
      this.i18n.currentLang();
      this.update();
    });

    if (isPlatformBrowser(this.platformId)) {
      this.currentUrl = this.document.location.pathname || '/';
      this.update();
    }
  }

  private update(): void {
    const lang = this.i18n.currentLang();
    const projectMatch = /^\/playground\/([^/]+)/.exec(this.currentUrl);
    const project = projectMatch
      ? PROJECTS_DATA.find((item) => item.id === projectMatch[1])
      : undefined;
    const isHome = this.currentUrl === '/';
    const isNotFound = !isHome && !project;

    const title = project
      ? `${project.name} | Playground`
      : isNotFound
        ? `${this.i18n.translate('notFound.title')} | ${PROFILE_DATA.name}`
        : lang === 'pt'
          ? `${PROFILE_DATA.name} | ${PROFILE_DATA.title.pt}`
          : `${PROFILE_DATA.name} | ${PROFILE_DATA.title.en}`;

    const description = project
      ? this.i18n.translateI18n(project.summary)
      : isNotFound
        ? this.i18n.translate('notFound.description')
        : lang === 'pt'
          ? 'Portfólio de desenvolvimento backend Java com projetos e playgrounds interativos.'
          : 'Java backend development portfolio with projects and interactive playgrounds.';

    const canonicalPath = isNotFound ? '/' : this.currentUrl;
    const canonical = `${environment.siteUrl.replace(/\/$/, '')}${canonicalPath}`;
    const image = `${environment.siteUrl.replace(/\/$/, '')}${environment.ogImagePath}`;

    this.document.title = title;
    this.document.documentElement.lang = lang;
    this.setMeta('name', 'description', description);
    this.setMeta('name', 'robots', isNotFound ? 'noindex, nofollow' : 'index, follow');
    this.setCanonical(canonical);
    this.setMeta('property', 'og:title', title);
    this.setMeta('property', 'og:description', description);
    this.setMeta('property', 'og:type', 'website');
    this.setMeta('property', 'og:url', canonical);
    this.setMeta('property', 'og:image', image);
    this.setMeta('name', 'twitter:card', 'summary_large_image');
    this.setMeta('name', 'twitter:title', title);
    this.setMeta('name', 'twitter:description', description);
    this.setMeta('name', 'twitter:image', image);
    this.updateJsonLd();
  }

  private setMeta(attribute: 'name' | 'property', key: string, content: string): void {
    let element = this.document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
    if (!element) {
      element = this.document.createElement('meta');
      element.setAttribute(attribute, key);
      this.document.head.appendChild(element);
    }
    element.setAttribute('content', content);
  }

  private setCanonical(url: string): void {
    let element = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!element) {
      element = this.document.createElement('link');
      element.setAttribute('rel', 'canonical');
      this.document.head.appendChild(element);
    }
    element.setAttribute('href', url);
  }

  private updateJsonLd(): void {
    const data = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: PROFILE_DATA.name,
      jobTitle: this.i18n.translate('profile.jobTitle'),
      url: environment.siteUrl,
      sameAs: [PROFILE_DATA.github, PROFILE_DATA.linkedin].filter(
        (url) => url && !url.includes('TODO'),
      ),
    };
    let element = this.document.getElementById('person-jsonld');
    if (!element) {
      element = this.document.createElement('script');
      element.id = 'person-jsonld';
      element.setAttribute('type', 'application/ld+json');
      this.document.head.appendChild(element);
    }
    element.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  }
}
