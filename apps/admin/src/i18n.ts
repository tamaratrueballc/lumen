import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { BASE_LOCALE, resources, type TranslationResource } from '@lumen/i18n';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: TranslationResource };
  }
}

/** The panel follows the browser: Spanish if it is in Spanish, English otherwise. */
export function panelLanguage(languages: readonly string[]): 'es' | 'en' {
  return languages.some((l) => l.toLowerCase().startsWith('es')) ? 'es' : BASE_LOCALE;
}

export const i18n = createInstance();
void i18n.use(initReactI18next).init({
  resources,
  lng: panelLanguage(typeof navigator === 'undefined' ? [] : navigator.languages),
  fallbackLng: BASE_LOCALE,
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});
