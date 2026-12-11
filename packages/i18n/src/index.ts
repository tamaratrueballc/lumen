import en from './locales/en.json';
import es from './locales/es.json';

/**
 * English is the base language: every key must exist in `en.json`.
 * Spanish is prepared but empty; missing keys fall back to English at runtime.
 */
export const resources = {
  en: { translation: en },
  es: { translation: es },
} as const;

export const BASE_LOCALE = 'en' as const;
export const SUPPORTED_LOCALES = ['en', 'es'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/** Locales whose translation is complete enough to offer in the UI. */
export const ENABLED_LOCALES: readonly SupportedLocale[] = ['en'];

export type TranslationResource = typeof en;

export function pickLocale(deviceLanguageTags: readonly string[]): SupportedLocale {
  for (const tag of deviceLanguageTags) {
    const language = tag.split('-')[0]?.toLowerCase();
    const match = ENABLED_LOCALES.find((l) => l === language);
    if (match) return match;
  }
  return BASE_LOCALE;
}

export * from './legal';
