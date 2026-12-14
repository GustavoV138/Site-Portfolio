import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { SeoService } from './seo.service';
import { I18nService } from './i18n.service';
import { PROFILE_DATA } from '../../data/profile.data';

describe('SeoService', () => {
  it('updates document title, html lang, and JSON-LD when language changes', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([]), SeoService],
    });

    const doc = TestBed.inject(DOCUMENT);
    const i18n = TestBed.inject(I18nService);
    TestBed.inject(SeoService);

    i18n.setLanguage('pt');
    TestBed.flushEffects();
    expect(doc.documentElement.lang).toBe('pt');
    expect(doc.title).toContain(PROFILE_DATA.title.pt);

    i18n.setLanguage('en');
    TestBed.flushEffects();
    expect(doc.documentElement.lang).toBe('en');
    expect(doc.title).toContain(PROFILE_DATA.title.en);

    const jsonLd = doc.getElementById('person-jsonld');
    expect(jsonLd).not.toBeNull();
    expect(jsonLd?.textContent).toContain(PROFILE_DATA.name);
  });
});
