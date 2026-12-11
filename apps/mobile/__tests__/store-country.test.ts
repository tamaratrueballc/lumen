import { detectCountry, getStorefrontCountry } from '@/lib/store-country';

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
});
