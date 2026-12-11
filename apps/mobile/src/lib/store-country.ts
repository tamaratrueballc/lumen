import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { getLocales } from 'expo-localization';
import { pickCountry, type DetectedCountry } from '@lumen/core';

export interface StoreCountryModule {
  getStorefrontCountryAsync(): Promise<string | null>;
}

/**
 * Reads the country of the user's App Store / Google Play account through the local
 * native module in `modules/store-country` (registered as `LumenStoreCountry`).
 * In Expo Go the module is absent, so this returns null and we fall back to the
 * device region (see docs/DECISIONS.md D-11).
 */
const nativeModule =
  Platform.OS === 'web'
    ? null
    : requireOptionalNativeModule<StoreCountryModule>('LumenStoreCountry');

/** The store can be slow or unreachable (no Play Store, offline): never block the app on it. */
export const STOREFRONT_TIMEOUT_MS = 4000;

export async function getStorefrontCountry(
  module: StoreCountryModule | null = nativeModule,
): Promise<string | null> {
  if (!module) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), STOREFRONT_TIMEOUT_MS);
  });
  try {
    return await Promise.race([module.getStorefrontCountryAsync(), timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function getDeviceRegion(): string | null {
  return getLocales()[0]?.regionCode ?? null;
}

export async function detectCountry(): Promise<DetectedCountry> {
  return pickCountry(await getStorefrontCountry(), getDeviceRegion());
}
