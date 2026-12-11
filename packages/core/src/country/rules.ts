import { ALPHA3_TO_ALPHA2 } from './iso3166';

/** Where the country code came from, in order of trust. */
export type CountrySource = 'storefront' | 'device_region' | 'unknown';

export interface DetectedCountry {
  /** ISO 3166-1 alpha-2, upper case, or null when it could not be determined. */
  code: string | null;
  source: CountrySource;
}

/**
 * Normalises a country code from any store or device API to ISO 3166-1 alpha-2.
 * App Store storefronts use alpha-3 ("GBR"); Google Play and device locales use alpha-2 ("GB").
 * Returns null for anything unrecognised.
 */
export function normalizeCountryCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(value)) {
    return Object.values(ALPHA3_TO_ALPHA2).includes(value) ? value : null;
  }
  if (/^[A-Z]{3}$/.test(value)) return ALPHA3_TO_ALPHA2[value] ?? null;
  return null;
}

/**
 * Picks the country used for licensing rules. The store storefront (the country of
 * the user's App Store / Google Play account) wins; the device region is only a
 * fallback for builds where no storefront is available (simulators, Expo Go).
 */
export function pickCountry(
  storefront: string | null | undefined,
  deviceRegion: string | null | undefined,
): DetectedCountry {
  const fromStore = normalizeCountryCode(storefront);
  if (fromStore) return { code: fromStore, source: 'storefront' };
  const fromDevice = normalizeCountryCode(deviceRegion);
  if (fromDevice) return { code: fromDevice, source: 'device_region' };
  return { code: null, source: 'unknown' };
}

export interface TranslationAvailability {
  code: string;
  isActive: boolean;
  /** ISO alpha-2 codes where the translation must not be shown (KJV: `GB`). */
  excludedCountries: readonly string[];
}

/**
 * When the country is unknown we cannot prove a translation is allowed, so any
 * translation with a country restriction is hidden (conservative default).
 */
export function isTranslationAvailable(
  translation: TranslationAvailability,
  country: string | null,
): boolean {
  if (!translation.isActive) return false;
  if (translation.excludedCountries.length === 0) return true;
  if (country === null) return false;
  const normalized = normalizeCountryCode(country);
  if (normalized === null) return false;
  return !translation.excludedCountries.map((c) => c.toUpperCase()).includes(normalized);
}

export function availableTranslations<T extends TranslationAvailability>(
  translations: readonly T[],
  country: string | null,
): T[] {
  return translations.filter((t) => isTranslationAvailable(t, country));
}

export type TranslationSwitchReason = 'excluded_in_country' | 'inactive' | 'unknown_translation';

export interface ResolvedTranslation {
  code: string;
  /** True when the user's saved choice had to be replaced. */
  changed: boolean;
  reason?: TranslationSwitchReason;
}

export const DEFAULT_TRANSLATION_CODE = 'BSB';

/**
 * Applies the country rule to the user's saved translation. If a user with KJV
 * now has a GB account, they are moved to the default (BSB) and the caller should
 * persist the change and tell the user why.
 */
export function resolveTranslationForCountry(
  preferredCode: string | null | undefined,
  translations: readonly TranslationAvailability[],
  country: string | null,
  fallbackCode: string = DEFAULT_TRANSLATION_CODE,
): ResolvedTranslation {
  const fallback = translations.find((t) => t.code === fallbackCode);
  if (!fallback || !isTranslationAvailable(fallback, country)) {
    throw new Error(`Fallback translation ${fallbackCode} is not available`);
  }
  if (!preferredCode) return { code: fallbackCode, changed: false };

  const preferred = translations.find((t) => t.code === preferredCode);
  if (!preferred) return { code: fallbackCode, changed: true, reason: 'unknown_translation' };
  if (!preferred.isActive) return { code: fallbackCode, changed: true, reason: 'inactive' };
  if (!isTranslationAvailable(preferred, country)) {
    return { code: fallbackCode, changed: true, reason: 'excluded_in_country' };
  }
  return { code: preferred.code, changed: false };
}
