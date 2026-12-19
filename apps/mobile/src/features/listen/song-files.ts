import { Platform } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import { Directory, File, Paths } from 'expo-file-system';
import type { MusicTrack } from '@lumen/core';
import { supabase } from '@/lib/supabase';

/**
 * Audio of songs uploaded from the admin panel (D-28). The server gives a link that works
 * for one hour; the file is then kept in the app's own private storage, where other apps
 * and music players cannot reach it, so the song plays again without a connection.
 */

/** `locked`: the server says the song needs LUMEN Plus (D-30). */
export type SongSourceError = 'offline' | 'unavailable' | 'locked';

function songsDirectory(): Directory {
  return new Directory(Paths.document, 'songs');
}

/** Where a song's file is kept: one per song and file name (a new upload gets a new file). */
function keptFile(track: MusicTrack): File {
  return new File(songsDirectory(), `${track.id}-${track.audio}`);
}

/** The kept copy, if the song has been played before. */
export function keptSongUri(track: MusicTrack): string | null {
  if (Platform.OS === 'web') return null;
  try {
    const file = keptFile(track);
    return file.exists ? file.uri : null;
  } catch {
    return null;
  }
}

async function signedUrl(track: MusicTrack): Promise<string> {
  if (!supabase) throw new Error('unavailable');
  const { data, error } = await supabase.functions.invoke<{ url: string }>('song-audio', {
    body: { action: 'play', songId: track.id },
  });
  const status = (error as { context?: { status?: number } } | null)?.context?.status;
  if (status === 403) throw new Error('locked');
  if (error || !data?.url) throw new Error('unavailable');
  return data.url;
}

/** Keeps a copy for later; a failure only means it streams again next time. */
async function keep(track: MusicTrack, url: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const dir = songsDirectory();
    if (!dir.exists) dir.create({ intermediates: true });
    const file = keptFile(track);
    if (!file.exists) await File.downloadFileAsync(url, file);
  } catch {
    // Not enough space or the connection dropped: nothing to do.
  }
}

/** A playable address for a server song: the kept copy, or a fresh link (then kept). */
export async function remoteSongSource(
  track: MusicTrack,
): Promise<{ uri: string } | { error: SongSourceError }> {
  const kept = keptSongUri(track);
  if (kept) return { uri: kept };
  if (!onlineManager.isOnline()) return { error: 'offline' };
  try {
    const url = await signedUrl(track);
    void keep(track, url);
    return { uri: url };
  } catch (e) {
    return { error: e instanceof Error && e.message === 'locked' ? 'locked' : 'unavailable' };
  }
}
