# audio (Phase 4)

Prepared module boundary for audio playback. Planned design (approved in Phase 0):

- Files on Cloudflare R2 behind a CDN, streamed as HLS.
- Short-lived signed URLs issued by a Supabase Edge Function (never public bucket URLs).
- One persistent player whose state drives `components/MiniPlayer` above the tab bar.

Phase 1 ships only the `MiniPlayer` layout (no controls, no network calls).
