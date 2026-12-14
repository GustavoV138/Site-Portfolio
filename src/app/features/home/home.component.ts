import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { ProjectsService } from '../../core/services/projects.service';
import { BackendStatusComponent } from '../../shared/components/backend-status/backend-status.component';
import { I18nService } from '../../core/services/i18n.service';
import { PROFILE_DATA } from '../../data/profile.data';
import { SKILLS_DATA } from '../../data/skills.data';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, TranslatePipe, RouterLink, BackendStatusComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent implements AfterViewInit, OnDestroy {
  readonly projectsService = inject(ProjectsService);
  readonly i18n = inject(I18nService);
  readonly profile = PROFILE_DATA;
  readonly skills = SKILLS_DATA;
  readonly projects = this.projectsService.projects;
  readonly resumeUrl = environment.resumeUrl ?? PROFILE_DATA.resumeUrl;
  readonly activeIndex = signal(0);
  readonly hideCarouselControls = signal(false);
  readonly atStart = signal(true);
  readonly atEnd = signal(false);

  private readonly platformId = inject(PLATFORM_ID);
  private observer?: IntersectionObserver;
  private resizeObserver?: ResizeObserver;
  private cards: HTMLElement[] = [];

  @ViewChild('carousel') carousel?: ElementRef<HTMLElement>;

  get emailUrl(): string {
    const subject = this.i18n.translate('sections.contact.emailSubject');
    return `mailto:${this.profile.email}?subject=${encodeURIComponent(subject)}`;
  }

  get whatsappUrl(): string {
    const message = this.i18n.translate('sections.contact.whatsappMessage');
    return `https://wa.me/${this.profile.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  get githubUrl(): string {
    return this.profile.github;
  }

  get linkedinUrl(): string {
    return this.profile.linkedin;
  }

  carouselItemLabel(index: number): string {
    return this.i18n.translate('a11y.carouselItem', {
      current: index + 1,
      total: this.projects().length,
    });
  }

  scenariosCountLabel(count: number): string {
    return count === 1
      ? this.i18n.translate('sections.projects.scenariosCountSingle')
      : this.i18n.translate('sections.projects.scenariosCountPlural', { count });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.carousel) return;
    this.cards = Array.from(
      this.carousel.nativeElement.querySelectorAll<HTMLElement>('[data-project-card]'),
    );
    this.updateCarouselState();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateCarouselState());
      this.resizeObserver.observe(this.carousel.nativeElement);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this.observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (visible) {
            const index = this.cards.indexOf(visible.target as HTMLElement);
            if (index >= 0) this.activeIndex.set(index);
          }
          this.updateEdges();
        },
        { root: this.carousel.nativeElement, threshold: [0.55, 0.75] },
      );
      this.cards.forEach((card) => this.observer?.observe(card));
    }
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
  }

  private updateCarouselState(): void {
    const carousel = this.carousel?.nativeElement;
    if (!carousel) return;
    this.hideCarouselControls.set(
      window.innerWidth < 768 || carousel.scrollWidth <= carousel.clientWidth + 2,
    );
    this.updateEdges();
  }

  private updateEdges(): void {
    const carousel = this.carousel?.nativeElement;
    if (!carousel) return;
    this.atStart.set(carousel.scrollLeft <= 2);
    this.atEnd.set(carousel.scrollLeft + carousel.clientWidth >= carousel.scrollWidth - 2);
  }

  scrollToCard(index: number): void {
    const card = this.cards[index];
    if (!card || !this.carousel) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.activeIndex.set(index);
    card.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      inline: 'start',
      block: 'nearest',
    });
  }

  previous(): void {
    this.scrollToCard(Math.max(0, this.activeIndex() - 1));
  }

  next(): void {
    this.scrollToCard(Math.min(this.projects().length - 1, this.activeIndex() + 1));
  }

  onCarouselKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.previous();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.next();
    }
  }
}
