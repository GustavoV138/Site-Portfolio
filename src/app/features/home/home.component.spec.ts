import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { HomeComponent } from './home.component';
import { PROJECTS_DATA } from '../../data/projects.data';
import { PROFILE_DATA } from '../../data/profile.data';
import { I18nService } from '../../core/services/i18n.service';

describe('HomeComponent', () => {
  it('renders project cards from projects.data.ts with links to /playground/:id', async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const cards = compiled.querySelectorAll('[data-project-card]');
    expect(cards.length).toBe(PROJECTS_DATA.length);
    for (const project of PROJECTS_DATA) {
      const link = compiled.querySelector(`a[href="/playground/${project.id}"]`);
      expect(link).not.toBeNull();
    }
  });

  it('builds properly encoded mailto and wa.me contact URLs', async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    const i18n = TestBed.inject(I18nService);

    i18n.setLanguage('pt');
    expect(component.emailUrl).toBe(
      `mailto:${PROFILE_DATA.email}?subject=${encodeURIComponent('Contato pelo portfólio')}`,
    );
    expect(component.whatsappUrl).toBe(
      `https://wa.me/${PROFILE_DATA.whatsappNumber}?text=${encodeURIComponent('Olá! Vi seu portfólio e gostaria de conversar.')}`,
    );

    i18n.setLanguage('en');
    expect(component.emailUrl).toBe(
      `mailto:${PROFILE_DATA.email}?subject=${encodeURIComponent('Contact from portfolio')}`,
    );
  });

  it('controls carousel arrows, indicators, and hides controls when all cards fit', async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const carouselEl = component.carousel!.nativeElement;
    // Simula desktop onde tudo cabe
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    Object.defineProperty(carouselEl, 'clientWidth', { value: 1000, configurable: true });
    Object.defineProperty(carouselEl, 'scrollWidth', { value: 1000, configurable: true });
    (component as unknown as { updateCarouselState: () => void }).updateCarouselState();
    expect(component.hideCarouselControls()).toBe(true);

    // Simula desktop onde há overflow e precisa de controles
    Object.defineProperty(carouselEl, 'scrollWidth', { value: 1600, configurable: true });
    Object.defineProperty(carouselEl, 'scrollLeft', { value: 0, configurable: true });
    (component as unknown as { updateCarouselState: () => void }).updateCarouselState();
    fixture.detectChanges();

    expect(component.hideCarouselControls()).toBe(false);
    expect(component.atStart()).toBe(true);
    expect(component.atEnd()).toBe(false);

    const cards = Array.from(carouselEl.querySelectorAll<HTMLElement>('[data-project-card]'));
    cards.forEach((card) => {
      card.scrollIntoView = vi.fn();
    });
    window.matchMedia = vi
      .fn()
      .mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;

    component.next();
    expect(component.activeIndex()).toBe(1);
    component.previous();
    expect(component.activeIndex()).toBe(0);
  });
});
