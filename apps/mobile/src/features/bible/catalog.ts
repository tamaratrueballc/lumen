import type { TranslationAvailability } from '@lumen/core';

export interface TranslationSummary extends TranslationAvailability {
  name: string;
  canon: 'protestant' | 'ecumenical';
}

/**
 * Built-in copy of the translation register (mirrors the migration
 * 20261211100350_bible_translations_data.sql). Used when the build has no backend,
 * so the country rule still applies offline. The database is the source of truth.
 */
export const LOCAL_TRANSLATIONS: readonly TranslationSummary[] = [
  {
    code: 'BSB',
    name: 'Berean Standard Bible',
    canon: 'protestant',
    isActive: true,
    excludedCountries: [],
  },
  {
    code: 'WEB',
    name: 'World English Bible',
    canon: 'ecumenical',
    isActive: true,
    excludedCountries: [],
  },
  {
    code: 'KJV',
    name: 'King James Version',
    canon: 'protestant',
    isActive: true,
    excludedCountries: ['GB'],
  },
];
