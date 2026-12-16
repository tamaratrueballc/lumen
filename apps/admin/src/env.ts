/** Public values only (they are compiled into the page). The panel's power comes from the admin's sign-in. */
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
} as const;

export const isConfigured = env.supabaseUrl.length > 0 && env.supabaseAnonKey.length > 0;
