import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { BASE_LOCALE, pickLocale, resources, type TranslationResource } from '@lumen/i18n';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: TranslationResource };
  }
}

const instance = createInstance();

export function initI18n(): typeof instance {
  if (!instance.isInitialized) {
    void instance.use(initReactI18next).init({
      resources,
      lng: pickLocale(getLocales().map((l) => l.languageTag)),
      fallbackLng: BASE_LOCALE,
      interpolation: { escapeValue: false },
      returnNull: false,
      initAsync: false,
    });
  }
  return instance;
}
