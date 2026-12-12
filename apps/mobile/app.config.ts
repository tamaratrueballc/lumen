import type { ExpoConfig } from 'expo/config';

/**
 * Public, non-secret configuration only. EXPO_PUBLIC_* values are embedded in the
 * app bundle, so never put a service-role key or any other secret here.
 */
const config: ExpoConfig = {
  name: 'LUMEN',
  slug: 'lumen',
  scheme: 'lumen',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'app.lumen.mobile',
    config: { usesNonExemptEncryption: false },
  },
  android: {
    package: 'app.lumen.mobile',
    adaptiveIcon: {
      backgroundColor: '#F7F4ED',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  // Web is only used for the browser preview (scripts/build-web-preview.mjs): one bundle, no lazy chunks.
  web: { favicon: './assets/favicon.png', output: 'single' },
  plugins: [
    ['expo-router', { asyncRoutes: { web: false, default: 'development' } }],
    'expo-localization',
    'expo-secure-store',
    'expo-web-browser',
    // Playback only: no microphone permission is asked for, on either platform.
    [
      'expo-audio',
      { microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: true },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        backgroundColor: '#F7F4ED',
        dark: { backgroundColor: '#111A16' },
      },
    ],
  ],
  experiments: { typedRoutes: true },
  extra: {
    // Social sign-in is prepared but disabled until the Apple/Google developer accounts exist.
    authProviders: { apple: false, google: false },
  },
};

export default config;
