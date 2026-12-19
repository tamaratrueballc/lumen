// song-audio: short-lived links to song files in Cloudflare R2 (D-28).
//
//   POST { action: "play", songId }                        → { url, expiresAt }   published songs; subscribers, free
//                                                                                   samples, or today's free unlock (D-30, D-32);
//                                                                                   drafts for admins (to sync the lyrics, D-33)
//   POST { action: "upload", songId, fileName, bytes }     → { url, key }         admins only
//
// The R2 keys live only in this function's secrets (`supabase secrets set`), never in the
// app, the admin panel or the repository. Without them it answers 503 storage_not_configured.
// Who may see a song is decided by the database's own rules (RLS): the function asks
// PostgREST with the caller's token. It never logs user data.
import { z } from 'npm:zod@4';
import { presignUrl } from '../_shared/presign.ts';

const PLAY_SECONDS = 60 * 60;
const UPLOAD_SECONDS = 15 * 60;
const MAX_BYTES = 100 * 1024 * 1024;

const body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('play'), songId: z.uuid() }),
  z.object({
    action: z.literal('upload'),
    songId: z.uuid(),
    fileName: z.string().min(1).max(200),
    bytes: z.number().int().min(1).max(MAX_BYTES),
  }),
]);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

/** "My Song (final).MP3" → "my-song-final.mp3"; null if not an audio file we accept. */
export function objectName(fileName: string): string | null {
  const m = /^(.*)\.(mp3|m4a|aac)$/i.exec(fileName.trim());
  if (!m) return null;
  const base = m[1]!
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${base || 'song'}.${m[2]!.toLowerCase()}`;
}

async function rest(path: string, auth: string, profile: string, init: RequestInit = {}) {
  const url = Deno.env.get('SUPABASE_URL')!;
  const apikey = Deno.env.get('SUPABASE_ANON_KEY')!;
  return fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey,
      Authorization: auth || `Bearer ${apikey}`,
      'Accept-Profile': profile,
      'Content-Profile': profile,
      'Content-Type': 'application/json',
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method_not_allowed' });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply(400, { error: 'invalid_request' });
  const input = parsed.data;

  const account = Deno.env.get('R2_ACCOUNT_ID');
  const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
  const bucket = Deno.env.get('R2_BUCKET');
  if (!account || !accessKeyId || !secretAccessKey || !bucket)
    return reply(503, { error: 'storage_not_configured' });
  const objectUrl = (key: string) => `https://${account}.r2.cloudflarestorage.com/${bucket}/${key}`;
  const auth = req.headers.get('Authorization') ?? '';

  if (input.action === 'play') {
    // RLS: anon and readers see published songs only; admins see drafts too.
    const res = await rest(
      `songs?id=eq.${input.songId}&select=audio_key,free_sample,status`,
      auth,
      'content',
    );
    const rows = res.ok
      ? ((await res.json()) as { audio_key: string | null; free_sample: boolean; status: string }[])
      : [];
    const key = rows[0]?.audio_key;
    if (!key) return reply(404, { error: 'not_found' });
    if (rows[0]!.status !== 'published') {
      // Only admins listen to a draft, in the panel, to sync its lyrics (D-33).
      const admin = await rest('rpc/is_admin', auth, 'ops', { method: 'POST', body: '{}' });
      if (!admin.ok || (await admin.json()) !== true) return reply(404, { error: 'not_found' });
    } else if (!rows[0]!.free_sample) {
      // Free samples, LUMEN Plus (D-30) or the person's free unlock of the day (D-32). The
      // database decides.
      const allowed = await rest('rpc/can_play_song', auth, 'ops', {
        method: 'POST',
        body: JSON.stringify({ p_song_id: input.songId }),
      });
      if (!allowed.ok || (await allowed.json()) !== true)
        return reply(403, { error: 'subscription_required' });
    }
    const url = await presignUrl({
      method: 'GET',
      url: objectUrl(key),
      accessKeyId,
      secretAccessKey,
      region: 'auto',
      expiresSeconds: PLAY_SECONDS,
    });
    return reply(200, { url, expiresAt: new Date(Date.now() + PLAY_SECONDS * 1000).toISOString() });
  }

  // Upload: the caller must be an admin, and the song must exist.
  const admin = await rest('rpc/is_admin', auth, 'ops', { method: 'POST', body: '{}' });
  if (!admin.ok || (await admin.json()) !== true) return reply(403, { error: 'forbidden' });
  const song = await rest(`songs?id=eq.${input.songId}&select=id`, auth, 'content');
  if (!song.ok || ((await song.json()) as unknown[]).length !== 1)
    return reply(404, { error: 'not_found' });
  const name = objectName(input.fileName);
  if (!name) return reply(400, { error: 'unsupported_file' });
  const key = `songs/${input.songId}/${name}`;
  const url = await presignUrl({
    method: 'PUT',
    url: objectUrl(key),
    accessKeyId,
    secretAccessKey,
    region: 'auto',
    expiresSeconds: UPLOAD_SECONDS,
  });
  return reply(200, { url, key });
});
