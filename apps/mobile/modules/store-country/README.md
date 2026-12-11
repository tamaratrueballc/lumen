# store-country (local Expo module)

Reads the country of the user's **store account**, which decides whether KJV may be offered
(hidden for `GB`). Registered as the native module `LumenStoreCountry`; used by
`src/lib/store-country.ts`.

| Platform | API                                                                | Returns         |
| -------- | ------------------------------------------------------------------ | --------------- |
| iOS      | StoreKit 2 `Storefront.current?.countryCode`                       | alpha-3 (`GBR`) |
| Android  | Play Billing `BillingClient.getBillingConfigAsync` (billing 9.2.1) | alpha-2 (`GB`)  |

`@lumen/core` normalises both. Nothing is bought or shown to the user; no data leaves the
device. In Expo Go the module does not exist, so the app falls back to the device region.

**Status: written but not yet compiled.** Phase 1 ran without Xcode or the Android SDK.
Check it with a development build (`npx expo run:ios`, `npx expo run:android`) and on a
device with a store account before release.
