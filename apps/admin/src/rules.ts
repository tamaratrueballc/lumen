import { parseLyrics } from '@lumen/core';

/** Pure rules of the panel, mirrored by the database's own checks (content.songs). */

export type Missing = 'audio' | 'passage' | 'licence';

export interface SongDraft {
  audio_key: string | null;
  duration_seconds: number | null;
  licence: 'unverified' | 'verified';
}

/** What a song still needs before it can be published. */
export function missingForPublish(song: SongDraft, passageCount: number): Missing[] {
  const missing: Missing[] = [];
  if (!song.audio_key || !song.duration_seconds) missing.push('audio');
  if (passageCount === 0) missing.push('passage');
  if (song.licence !== 'verified') missing.push('licence');
  return missing;
}

/** The first lyrics problem, if any (the app reads lyrics with the same parser). */
export function lyricsProblem(lyrics: string): string | null {
  return parseLyrics(lyrics).errors[0] ?? null;
}

/** Today as YYYY-MM-DD in the admin's time zone. */
export function today(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export const DEFAULT_ARTIST = 'Echoes of the Psalms';
export const DEFAULT_LICENCE_SOURCE =
  'Made with SUNO Premier, with the subscription active when the song was created';

/** Invitation emails are stored as the person types them to sign in, in lower case. */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export type InvitationProblem = 'email' | 'date' | 'past';

/** What is wrong with an invitation before it is saved (the database checks the same). */
export function invitationProblem(
  email: string,
  endsOn: string,
  now = new Date(),
): InvitationProblem | null {
  const e = normaliseEmail(email);
  if (e.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return 'email';
  if (!endsOn.trim()) return null;
  const d = endsOn.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(`${d}T12:00:00Z`))) return 'date';
  if (new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) !== d) return 'date';
  if (d < today(now)) return 'past';
  return null;
}

/** "1:05.3" for a moment in a song. */
export function formatCueTime(seconds: number): string {
  const tenths = Math.round(seconds * 10);
  const m = Math.floor(tenths / 600);
  const s = (tenths % 600) / 10;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
