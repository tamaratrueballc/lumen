# Edge Functions

Rules for every function here: no AI providers, no secrets in the repo (use
`supabase secrets set` or the dashboard), validate input with zod, and never log user text.

## `song-audio` (Phase 4, D-28)

Short-lived links to song files in Cloudflare R2:

- `play` — anyone, published songs only (the database's RLS decides): a GET link valid 1 hour.
- `upload` — admins only (`ops.is_admin()`): a PUT link valid 15 minutes, for the admin panel.

Secrets it needs (set them in Supabase → Edge Functions → Secrets, never here):
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`. The R2 token only
needs **Object Read & Write** on that one bucket. Until they exist the function answers
`503 storage_not_configured`.

The bucket needs a CORS rule so the admin panel can upload from the browser and the web
preview can play: allowed origins = the panel's address (and the preview's), methods `GET, PUT`,
headers `content-type`.

`_shared/presign.ts` signs the links (AWS Signature V4, Web Crypto only); it is tested in
`tools/editorial/test/presign.test.ts` against AWS's published example.

Subscription check (Phase 5, D-30): `play` answers 403 `subscription_required` unless the
song is a free sample, the caller has LUMEN Plus (store subscription, invitation or admin) or
unlocked that song today (D-32); `ops.can_play_song()` decides.

Drafts (D-33): `play` also answers for a song that is not published yet, but only to admins
(`ops.is_admin()`), so the panel can play it while marking the synced lyrics. Everyone else
gets 404, as before.
