import {
  rowFromPassage,
  type BibleReference,
  type SongCueRow,
  type SongPassageRow,
} from '@lumen/core';
import type { Database } from '@lumen/types';
import { supabase } from './supabase';

export type Song = Database['content']['Tables']['songs']['Row'];
export type SongPassage = Database['content']['Tables']['song_passages']['Row'];
export type SongFields = Pick<
  Song,
  'title' | 'artist' | 'lyrics' | 'rights_holder' | 'licence_source'
>;

function db() {
  if (!supabase) throw new Error('not_configured');
  return supabase;
}

export async function isAdmin(): Promise<boolean> {
  const { data, error } = await db().schema('ops').rpc('is_admin');
  return !error && data === true;
}

export async function listSongs(): Promise<Song[]> {
  const { data, error } = await db()
    .schema('content')
    .from('songs')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function passagesOf(songId: string): Promise<SongPassage[]> {
  const { data, error } = await db()
    .schema('content')
    .from('song_passages')
    .select('*')
    .eq('song_id', songId)
    .order('created_at');
  if (error) throw error;
  return data;
}

export async function createSong(fields: SongFields): Promise<Song> {
  const { data, error } = await db()
    .schema('content')
    .from('songs')
    .insert(fields)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateSong(id: string, patch: Partial<Song>): Promise<Song> {
  const { data, error } = await db()
    .schema('content')
    .from('songs')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteSong(id: string): Promise<void> {
  const { error } = await db().schema('content').from('songs').delete().eq('id', id);
  if (error) throw error;
}

export async function addPassage(songId: string, ref: BibleReference): Promise<void> {
  const row: SongPassageRow = rowFromPassage(ref);
  const { error } = await db()
    .schema('content')
    .from('song_passages')
    .insert({ song_id: songId, ...row });
  if (error) throw error;
}

export async function removePassage(id: string): Promise<void> {
  const { error } = await db().schema('content').from('song_passages').delete().eq('id', id);
  if (error) throw error;
}

/** Seconds of audio in a file, read by the browser. */
export function audioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Math.round(audio.duration));
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unreadable_audio'));
    };
    audio.src = url;
  });
}

export class StorageNotReady extends Error {}

/**
 * Uploads a song file straight to R2 with a 15-minute link from the song-audio Edge Function,
 * then records it on the song.
 */
export async function uploadAudio(
  song: Song,
  file: File,
  onProgress: (percent: number) => void,
): Promise<Song> {
  const duration = await audioDuration(file);
  const { data, error } = await db().functions.invoke<{ url: string; key: string }>('song-audio', {
    body: { action: 'upload', songId: song.id, fileName: file.name, bytes: file.size },
  });
  if (error || !data) {
    const status = (error as { context?: Response } | null)?.context?.status;
    if (status === 503) throw new StorageNotReady();
    throw error ?? new Error('upload_link_failed');
  }
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', data.url);
    if (file.type) xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`upload_${xhr.status}`)));
    xhr.onerror = () => reject(new Error('upload_network'));
    xhr.send(file);
  });
  return updateSong(song.id, {
    audio_key: data.key,
    audio_bytes: file.size,
    duration_seconds: duration,
  });
}

export type Invitation = Database['ops']['Tables']['access_grants']['Row'];

export async function listInvitations(): Promise<Invitation[]> {
  const { data, error } = await db()
    .schema('ops')
    .from('access_grants')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function addInvitation(input: {
  email: string;
  note: string | null;
  ends_on: string | null;
}): Promise<void> {
  const { data } = await db().auth.getUser();
  const { error } = await db()
    .schema('ops')
    .from('access_grants')
    .insert({ ...input, granted_by: data.user?.id ?? null });
  if (error) throw error;
}

export async function removeInvitation(id: string): Promise<void> {
  const { error } = await db().schema('ops').from('access_grants').delete().eq('id', id);
  if (error) throw error;
}

export type SongCue = Database['content']['Tables']['song_cues']['Row'];

/** A link to listen to a song in the panel (drafts too, for admins). */
export async function listenUrl(songId: string): Promise<string> {
  const { data, error } = await db().functions.invoke<{ url: string }>('song-audio', {
    body: { action: 'play', songId },
  });
  if (error || !data?.url) throw new Error('unavailable');
  return data.url;
}

export async function cuesOf(songId: string): Promise<SongCue[]> {
  const { data, error } = await db()
    .schema('content')
    .from('song_cues')
    .select('*')
    .eq('song_id', songId)
    .order('line_index');
  if (error) throw error;
  return data;
}

/** Replaces every cue of a song with these. */
export async function saveCues(songId: string, rows: SongCueRow[]): Promise<void> {
  const client = db().schema('content');
  const removed = await client.from('song_cues').delete().eq('song_id', songId);
  if (removed.error) throw removed.error;
  if (!rows.length) return;
  const { error } = await client
    .from('song_cues')
    .insert(rows.map((r) => ({ ...r, song_id: songId })));
  if (error) throw error;
}

/** Review desk (D-39): the latest decision on each file under content/. Admins only. */
export type ContentReview = Database['ops']['Tables']['content_reviews']['Row'];

export async function listReviews(): Promise<ContentReview[]> {
  const { data, error } = await db().schema('ops').from('content_reviews').select('*');
  if (error) throw error;
  return data;
}

export async function saveReview(review: {
  item_path: string;
  content_hash: string;
  decision: 'approved' | 'changes_requested';
  comment: string | null;
}): Promise<ContentReview> {
  const { data, error } = await db()
    .schema('ops')
    .from('content_reviews')
    .upsert(review, { onConflict: 'item_path' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeReview(itemPath: string): Promise<void> {
  const { error } = await db()
    .schema('ops')
    .from('content_reviews')
    .delete()
    .eq('item_path', itemPath);
  if (error) throw error;
}
