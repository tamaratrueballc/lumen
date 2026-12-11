# Edge Functions — none yet

Phase 1 needs no Edge Functions: reads go through PostgREST with RLS, and account export and
deletion are database functions (`private.export_my_data`, `private.delete_my_account`).

Planned (later phases, not built): signed audio URLs for Cloudflare R2 (Phase 4) and store
receipt / RevenueCat webhooks (subscription phase). Rules for any function added here:
no AI providers, no secrets in the repo (use `supabase secrets set`), validate input with zod,
and never log user text.
