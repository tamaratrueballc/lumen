import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@lumen/types';
import { env, isBackendConfigured } from './env';
import { secureSessionStorage } from './secure-storage';

/**
 * Supabase client, or null when the build has no backend configured
 * ("Continue without an account" keeps working either way).
 */
export const supabase: SupabaseClient<Database> | null = isBackendConfigured
  ? createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        // Keychain / Keystore on phones; the browser's own storage in the web preview.
        ...(Platform.OS === 'web' ? {} : { storage: secureSessionStorage }),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

if (supabase) {
  // Only refresh tokens while the app is in the foreground.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
