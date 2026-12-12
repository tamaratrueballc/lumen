import type { MusicBundle, MusicTrack } from '@lumen/core';
import bundle from '../../../assets/content/music.json';
import { AUDIO_FILES } from './audio-files';

/**
 * Psalm songs built from `content/music/` by `pnpm content:build`. The audio is inside
 * the app, so it plays offline. Store builds carry only recordings whose licence a person
 * has verified (D-27).
 */
export const MUSIC = bundle as unknown as MusicBundle;

const BY_ID = new Map(MUSIC.tracks.map((t) => [t.id, t]));

export function getTrack(id: string | null | undefined): MusicTrack | undefined {
  return id ? BY_ID.get(id) : undefined;
}

/** Songs that sing this psalm (or part of it). */
export function tracksForPsalm(chapter: number, tracks = MUSIC.tracks): MusicTrack[] {
  return tracks.filter(
    (t) =>
      t.passage.book === 'PSA' &&
      t.passage.startChapter <= chapter &&
      t.passage.endChapter >= chapter,
  );
}

/** The bundled file for a track (a Metro asset id). */
export function audioSource(track: MusicTrack): number | undefined {
  return AUDIO_FILES[track.audio];
}
