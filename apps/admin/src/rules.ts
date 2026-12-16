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
