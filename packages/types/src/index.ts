/**
 * Database types generated from the Supabase schema (src/database.ts — do not edit by hand).
 * Regenerate after every migration: `pnpm --filter @lumen/types generate` (with `supabase start`)
 * or `DATABASE_URL=… pnpm --filter @lumen/types generate:url`.
 */
export type { Database, Json } from './database';
import type { Database } from './database';

type Schemas = Database;
export type Tables<
  S extends keyof Schemas,
  T extends keyof Schemas[S]['Tables'],
> = Schemas[S]['Tables'][T] extends {
  Row: infer R;
}
  ? R
  : never;

export type BibleTranslationRow = Tables<'content', 'bible_translations'>;
export type UserSettingsRow = Tables<'private', 'user_settings'>;
