import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import enDict from '../i18n/en.json';
import arDict from '../i18n/ar.json';

export type AppLang = 'ar' | 'en';
export type TextDir = 'rtl' | 'ltr';

const LANG_STORAGE_KEY = 'midan.lang.v1';

interface NestedDictionary {
  readonly [key: string]: string | NestedDictionary;
}

const DICTIONARIES: Record<AppLang, NestedDictionary> = {
  en: enDict as NestedDictionary,
  ar: arDict as NestedDictionary,
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);
  readonly lang = signal<AppLang>(this.readInitialLang());
  readonly dir = computed<TextDir>(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));
  readonly isRtl = computed<boolean>(() => this.lang() === 'ar');

  constructor() {
    this.applyToDocument(this.lang());
  }

  setLanguage(next: AppLang): void {
    this.lang.set(next);
    this.applyToDocument(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Storage may be unavailable in restricted contexts
    }
  }

  toggleLanguage(): void {
    this.setLanguage(this.lang() === 'ar' ? 'en' : 'ar');
  }

  t(key: string, params?: Record<string, string | number>): string {
    const dict = DICTIONARIES[this.lang()];
    const raw = this.lookup(dict, key) ?? this.lookup(DICTIONARIES.en, key) ?? key;
    if (!params) {
      return raw;
    }
    let output = raw;
    for (const [paramKey, value] of Object.entries(params)) {
      output = output.replaceAll(`{{${paramKey}}}`, String(value));
    }
    return output;
  }

  categoryLabel(category: string): string {
    const normalized = category.trim().toLowerCase();
    const key = `categories.${normalized}`;
    const dict = DICTIONARIES[this.lang()];
    const translated = this.lookup(dict, key);
    if (translated) {
      return translated;
    }
    // Dynamically added backend categories render cleanly capitalized until translated
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }

  private lookup(dict: NestedDictionary, dottedKey: string): string | null {
    const parts = dottedKey.split('.');
    let current: string | NestedDictionary | undefined = dict;
    for (const part of parts) {
      if (typeof current !== 'object' || current === null || !(part in current)) {
        return null;
      }
      current = current[part];
    }
    return typeof current === 'string' ? current : null;
  }

  private readInitialLang(): AppLang {
    try {
      const stored = localStorage.getItem(LANG_STORAGE_KEY);
      if (stored === 'en' || stored === 'ar') {
        return stored;
      }
    } catch {
      // Fallback to default Arabic
    }
    return 'ar';
  }

  private applyToDocument(lang: AppLang): void {
    const html = this.document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  }
}
