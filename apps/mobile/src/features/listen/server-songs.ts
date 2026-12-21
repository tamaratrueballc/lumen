import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  isIllustration,
  cueFromRow,
  parseLyrics,
  passageFromRow,
  validCues,
  type MusicTrack,
  type SongCueRow,
  type SongPassageRow,
} from '@lumen/core';
import { supabase } from '@/lib/supabase';
import { MUSIC } from './music';

/**
 * Songs uploaded from the admin panel (D-28). Their details come from Supabase and are kept
 * on the device, so the list still shows without a connection; the audio itself is fetched
 * through a short-lived link (see song-files.ts). Nothing about what someone listens to is
 * sent anywhere.
 */

export interface SongRow {
  id: string;
  title: string;
  artist: string;
  lyrics: string;
  audio_key: string | null;
  duration_seconds: number | null;
  /** Plays without LUMEN Plus (D-30). Older cached lists may not have it. */
  free_sample?: boolean;
  song_passages: SongPassageRow[];
  /** Synced lyrics (D-33). Older cached lists may not have them. */
  song_cues?: SongCueRow[];
  /** Cover chosen in the panel (D-43). */
  illustration?: string | null;
}

/** Published rows → tracks. Rows without audio or a passage are left out. */
export function tracksFromRows(rows: readonly SongRow[]): MusicTrack[] {
  const tracks: MusicTrack[] = [];
  for (const row of rows) {
    const passages = row.song_passages.map(passageFromRow);
    const audio = row.audio_key?.split('/').pop();
    if (!audio || !row.duration_seconds || passages.length === 0) continue;
    const lyrics = parseLyrics(row.lyrics).sections;
    const cues = validCues((row.song_cues ?? []).map(cueFromRow), lyrics);
    tracks.push({
      id: row.id,
      title: row.title,
      artist: row.artist,
      passage: passages[0]!,
      ...(passages.length > 1 ? { passages } : {}),
      audio,
      duration: row.duration_seconds,
      lyrics,
      ...(cues.length ? { cues } : {}),
      remote: true,
      ...(row.free_sample ? { freeSample: true as const } : {}),
      ...(isIllustration(row.illustration) ? { illustration: row.illustration } : {}),
    });
  }
  return tracks;
}

async function fetchServerSongs(): Promise<MusicTrack[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .schema('content')
    .from('songs')
    .select(
      'id, title, artist, lyrics, audio_key, duration_seconds, free_sample, illustration, song_passages (book_code, start_chapter, start_verse, end_chapter, end_verse), song_cues (line_index, line_text, starts_at_ms, book_code, chapter, verse)',
    )
    .eq('status', 'published')
    .order('published_at', { ascending: false });
  if (error) throw error;
  return tracksFromRows(data as SongRow[]);
}

interface ServerSongsState {
  tracks: MusicTrack[];
  setTracks: (tracks: MusicTrack[]) => void;
}

/** The last list received, kept on the device for use without a connection. */
export const useServerSongsStore = create<ServerSongsState>()(
  persist(
    (set) => ({
      tracks: [],
      setTracks: (tracks) => set({ tracks }),
    }),
    { name: 'lumen.server-songs', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** Refreshes the list when there is a backend and a connection; returns the query state. */
export function useSyncServerSongs({ fresh = false }: { fresh?: boolean } = {}) {
  const query = useQuery({
    queryKey: ['songs', 'published'],
    queryFn: fetchServerSongs,
    enabled: !!supabase,
    // The player asks again each time it opens, for marks saved in the panel meanwhile.
    ...(fresh ? { refetchOnMount: 'always' as const } : {}),
  });
  const setTracks = useServerSongsStore((s) => s.setTracks);
  useEffect(() => {
    if (query.data) setTracks(query.data);
  }, [query.data, setTracks]);
  return query;
}

/** Songs bundled with the app first, then the ones from the server. */
export function useAllTracks(): MusicTrack[] {
  useSyncServerSongs();
  const server = useServerSongsStore((s) => s.tracks);
  return server.length ? [...MUSIC.tracks, ...server] : MUSIC.tracks;
}
