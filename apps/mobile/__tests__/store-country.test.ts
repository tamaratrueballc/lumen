import { detectCountry, getStorefrontCountry, STOREFRONT_TIMEOUT_MS } from '@/lib/store-country';

// jest.mock is hoisted above the import by babel-jest.
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'en-GB', regionCode: 'GB' }],
}));

describe('store country detection', () => {
  it('has no storefront in Expo Go / tests (native module absent)', async () => {
    await expect(getStorefrontCountry()).resolves.toBeNull();
  });

  it('falls back to the device region and says so', async () => {
    await expect(detectCountry()).resolves.toEqual({ code: 'GB', source: 'device_region' });
  });

  it('returns what the native module reports', async () => {
    const module = { getStorefrontCountryAsync: () => Promise.resolve('GBR') };
    await expect(getStorefrontCountry(module)).resolves.toBe('GBR');
  });

  it('treats a native error as unknown', async () => {
    const module = { getStorefrontCountryAsync: () => Promise.reject(new Error('no store')) };
    await expect(getStorefrontCountry(module)).resolves.toBeNull();
  });

  it('gives up after the timeout when the store never answers', async () => {
    jest.useFakeTimers();
    const module = { getStorefrontCountryAsync: () => new Promise<string | null>(() => {}) };
    const result = getStorefrontCountry(module);
    jest.advanceTimersByTime(STOREFRONT_TIMEOUT_MS);
    await expect(result).resolves.toBeNull();
    jest.useRealTimers();
  });
});
