/**
 * Public runtime configuration. Only EXPO_PUBLIC_* variables are available in the
 * bundle; they are public by design. The app works without them (no backend).
 */
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
} as const;

export const isBackendConfigured = env.supabaseUrl.length > 0 && env.supabaseAnonKey.length > 0;
