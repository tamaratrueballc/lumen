import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@lumen/types';
import { env, isConfigured } from './env';

/** Browser client; the session is kept in this browser's storage. */
export const supabase: SupabaseClient<Database> | null = isConfigured
  ? createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;
