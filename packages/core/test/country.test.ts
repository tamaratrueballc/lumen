import { describe, expect, it } from 'vitest';
import {
  availableTranslations,
  isTranslationAvailable,
  normalizeCountryCode,
  pickCountry,
  resolveTranslationForCountry,
  type TranslationAvailability,
} from '../src';

const TRANSLATIONS: TranslationAvailability[] = [
  { code: 'BSB', isActive: true, excludedCountries: [] },
  { code: 'WEB', isActive: true, excludedCountries: [] },
  { code: 'KJV', isActive: true, excludedCountries: ['GB'] },
  { code: 'OLD', isActive: false, excludedCountries: [] },
];
const kjv = TRANSLATIONS[2]!;

describe('normalizeCountryCode', () => {
  it.each([
    ['GBR', 'GB'],
    ['gbr', 'GB'],
    ['GB', 'GB'],
    ['es', 'ES'],
    ['ESP', 'ES'],
    ['USA', 'US'],
    [' us ', 'US'],
    ['XX', null],
    ['XXX', null],
    ['', null],
    [null, null],
    [undefined, null],
    ['UK', null],
  ])('%j → %j', (input, expected) => {
    expect(normalizeCountryCode(input)).toBe(expected);
  });
});

describe('pickCountry', () => {
  it('prefers the store storefront', () => {
    expect(pickCountry('GBR', 'ES')).toEqual({ code: 'GB', source: 'storefront' });
  });
  it('falls back to the device region', () => {
    expect(pickCountry(null, 'ES')).toEqual({ code: 'ES', source: 'device_region' });
    expect(pickCountry('???', 'es')).toEqual({ code: 'ES', source: 'device_region' });
  });
  it('reports unknown when neither is usable', () => {
    expect(pickCountry(undefined, null)).toEqual({ code: null, source: 'unknown' });
  });
});

describe('isTranslationAvailable', () => {
  it('hides KJV for GB accounts only', () => {
    expect(isTranslationAvailable(kjv, 'GB')).toBe(false);
    expect(isTranslationAvailable(kjv, 'GBR')).toBe(false);
    expect(isTranslationAvailable(kjv, 'US')).toBe(true);
    expect(isTranslationAvailable(kjv, 'ES')).toBe(true);
  });
  it('is conservative when the country is unknown', () => {
    expect(isTranslationAvailable(kjv, null)).toBe(false);
    expect(isTranslationAvailable(TRANSLATIONS[0]!, null)).toBe(true);
  });
  it('never shows inactive translations', () => {
    expect(isTranslationAvailable(TRANSLATIONS[3]!, 'US')).toBe(false);
  });
  it('filters a list', () => {
    expect(availableTranslations(TRANSLATIONS, 'GB').map((t) => t.code)).toEqual(['BSB', 'WEB']);
    expect(availableTranslations(TRANSLATIONS, 'US').map((t) => t.code)).toEqual([
      'BSB',
      'WEB',
      'KJV',
    ]);
  });
});

describe('resolveTranslationForCountry', () => {
  it('keeps an allowed choice', () => {
    expect(resolveTranslationForCountry('KJV', TRANSLATIONS, 'US')).toEqual({
      code: 'KJV',
      changed: false,
    });
  });
  it('switches a KJV user to BSB when their account becomes GB', () => {
    expect(resolveTranslationForCountry('KJV', TRANSLATIONS, 'GB')).toEqual({
      code: 'BSB',
      changed: true,
      reason: 'excluded_in_country',
    });
  });
  it('defaults to BSB with no saved choice', () => {
    expect(resolveTranslationForCountry(null, TRANSLATIONS, 'GB')).toEqual({
      code: 'BSB',
      changed: false,
    });
  });
  it('handles unknown and inactive translations', () => {
    expect(resolveTranslationForCountry('NOPE', TRANSLATIONS, 'US').reason).toBe(
      'unknown_translation',
    );
    expect(resolveTranslationForCountry('OLD', TRANSLATIONS, 'US').reason).toBe('inactive');
  });
  it('throws if the fallback itself is unavailable', () => {
    expect(() => resolveTranslationForCountry('WEB', TRANSLATIONS, 'GB', 'KJV')).toThrow();
  });
});
