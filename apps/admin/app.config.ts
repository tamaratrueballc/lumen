import type { ExpoConfig } from 'expo/config';

/** The owner's admin panel (D-28). Web only; it is not part of the app people install. */
const config: ExpoConfig = {
  name: 'LUMEN Admin',
  slug: 'lumen-admin',
  version: '0.1.0',
  platforms: ['web'],
  web: { output: 'single', favicon: '../mobile/assets/favicon.png' },
};

export default config;
