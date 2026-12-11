import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { getLocales } from 'expo-localization';
import { pickCountry, type DetectedCountry } from '@lumen/core';

interface StoreCountryModule {
  getStorefrontCountryAsync(): Promise<string | null>;
}

/**
 * Reads the country of the user's App Store / Google Play account through a native
 * module registered as `LumenStoreCountry`. That module is NOT written yet (Phase 1
 * cannot build or test native code here): until it exists, and always in Expo Go,
 * this returns null and we fall back to the device region. See docs/DECISIONS.md
 * (D-11) for the planned iOS (StoreKit Storefront) / Android (Play Billing) code.
 */
const nativeModule =
  Platform.OS === 'web'
    ? null
    : requireOptionalNativeModule<StoreCountryModule>('LumenStoreCountry');

export async function getStorefrontCountry(): Promise<string | null> {
  if (!nativeModule) return null;
  try {
    return await nativeModule.getStorefrontCountryAsync();
  } catch {
    return null;
  }
}

export function getDeviceRegion(): string | null {
  return getLocales()[0]?.regionCode ?? null;
}

export async function detectCountry(): Promise<DetectedCountry> {
  return pickCountry(await getStorefrontCountry(), getDeviceRegion());
}
