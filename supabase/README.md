# supabase/

| Path                            | What                                                                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `config.jsonc`                  | Supabase CLI config for the **local** stack (`supabase start`). Exposes schemas `content`, `private`, `ops`. Email auth on with confirmation; Apple and Google present but disabled. |
| `migrations/`                   | Versioned, additive-only SQL. Never edit a migration that has been applied anywhere; add a new one.                                                                                  |
| `seed/`                         | **Demo data only**, marked `DEMO`, refuses to run if `ops.app_configuration.environment = "production"`.                                                                             |
| `tests/`                        | pgTAP tests, including RLS isolation for every table (`001`–`006`).                                                                                                                  |
| `tests/local/supabase_shim.sql` | Minimal stand-in for Supabase's `auth` schema and roles so tests run on plain PostgreSQL. **Never** run against a Supabase project.                                                  |
| `scripts/test-local.sh`         | Creates a throwaway database, applies shim + migrations + seed and runs `pg_prove`.                                                                                                  |
| `scripts/generate-erd.mjs`      | Regenerates the Mermaid ERD in `docs/DATABASE.md` (`pnpm db:erd`).                                                                                                                   |
| `functions/`                    | Edge Functions (none in Phase 1).                                                                                                                                                    |

## Two ways to run the database

**With Docker (recommended, real Supabase stack):**

```bash
pnpm exec supabase start      # API on 54321, Postgres on 54322, Studio on 54323
pnpm exec supabase db reset   # migrations + seed
pnpm exec supabase test db    # runs supabase/tests with pgTAP
```

**Without Docker (how Phase 1 was verified):** PostgreSQL 16+ with pgTAP (`pg_prove`) installed.

```bash
PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD=postgres pnpm db:test
```

Set `LUMEN_SKIP_SEED=1` to skip the demo seed and `LUMEN_TEST_DB` to change the database name
(default `lumen_test`, dropped and recreated each run).
