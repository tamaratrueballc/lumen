# audio

Playback lives in `src/features/listen` (D-27, D-28): one `expo-audio` player, songs bundled
with the app and songs uploaded from the admin panel (audio in Cloudflare R2 through
short-lived links from the `song-audio` Edge Function, then kept in the app's private storage).
