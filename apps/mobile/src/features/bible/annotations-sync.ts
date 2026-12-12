import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isHighlightColor, parseVerseKey, verseKey } from '@lumen/core';
import { supabase } from '@/lib/supabase';
import { useAnnotationsStore, type FavoriteEntry, type HighlightEntry } from './annotations-store';

interface RemoteRow {
  book_code: string;
  chapter: number;
  verse: number | null;
  updated_at: string;
  color?: string;
}

/** Server rows → local entries. Chapter bookmarks (verse null) are not used by the app yet. */
export function rowsToEntries(favoriteRows: RemoteRow[], highlightRows: RemoteRow[]) {
  const favorites: Record<string, FavoriteEntry> = {};
  for (const r of favoriteRows)
    if (r.verse !== null)
      favorites[verseKey(r.book_code, r.chapter, r.verse)] = { updatedAt: r.updated_at };
  const highlights: Record<string, HighlightEntry> = {};
  for (const r of highlightRows)
    if (r.verse !== null && isHighlightColor(r.color))
      highlights[verseKey(r.book_code, r.chapter, r.verse)] = {
        color: r.color,
        updatedAt: r.updated_at,
      };
  return { favorites, highlights };
}

/**
 * Local entries that are not on the server and are older than the last sync were
 * removed on another device: they must be removed here too, not uploaded again.
 */
export function removedElsewhere<T extends { updatedAt: string; deleted?: true }>(
  local: Record<string, T>,
  remote: Record<string, unknown>,
  lastSyncAt: string | null,
): string[] {
  if (!lastSyncAt) return [];
  return Object.entries(local)
    .filter(([k, v]) => !v.deleted && !(k in remote) && v.updatedAt <= lastSyncAt)
    .map(([k]) => k);
}

const lastSyncKey = (userId: string) => `lumen.annotations.lastSync.${userId}`;

export async function syncOnce(userId: string): Promise<void> {
  if (!supabase) return;
  const db = supabase.schema('private');
  const [fav, hl] = await Promise.all([
    db.from('bible_bookmarks').select('book_code, chapter, verse, updated_at'),
    db.from('bible_highlights').select('book_code, chapter, verse, color, updated_at'),
  ]);
  if (fav.error || hl.error) return; // offline or server error: try again next time
  const remote = rowsToEntries(fav.data, hl.data);
  const store = useAnnotationsStore.getState();
  const since = await AsyncStorage.getItem(lastSyncKey(userId));

  // 1. Pull: apply changes and removals made on other devices.
  const goneFav = removedElsewhere(store.favorites, remote.favorites, since);
  const goneHl = removedElsewhere(store.highlights, remote.highlights, since);
  store.mergeRemote(remote);
  if (goneFav.length || goneHl.length) {
    useAnnotationsStore.setState((s) => {
      const favorites = { ...s.favorites };
      const highlights = { ...s.highlights };
      for (const k of goneFav) delete favorites[k];
      for (const k of goneHl) delete highlights[k];
      return { favorites, highlights };
    });
  }

  // 2. Push: local changes the server does not have yet.
  const { favorites, highlights } = useAnnotationsStore.getState();
  const doneFavTombstones: string[] = [];
  for (const [key, entry] of Object.entries(favorites)) {
    const ref = parseVerseKey(key);
    if (!ref) continue;
    const match = { user_id: userId, book_code: ref.book, chapter: ref.chapter, verse: ref.verse };
    if (entry.deleted) {
      const { error } = await db.from('bible_bookmarks').delete().match(match);
      if (!error) doneFavTombstones.push(key);
    } else if (!(key in remote.favorites)) {
      // Unique per verse; a duplicate (23505) means another device saved it first.
      await db.from('bible_bookmarks').insert(match);
    }
  }
  const doneHlTombstones: string[] = [];
  for (const [key, entry] of Object.entries(highlights)) {
    const ref = parseVerseKey(key);
    if (!ref) continue;
    const match = { user_id: userId, book_code: ref.book, chapter: ref.chapter, verse: ref.verse };
    if (entry.deleted) {
      const { error } = await db.from('bible_highlights').delete().match(match);
      if (!error) doneHlTombstones.push(key);
    } else if (remote.highlights[key]?.color !== entry.color) {
      await db
        .from('bible_highlights')
        .upsert(
          { ...match, color: entry.color },
          { onConflict: 'user_id,book_code,chapter,verse' },
        );
    }
  }
  store.dropTombstones('favorites', doneFavTombstones);
  store.dropTombstones('highlights', doneHlTombstones);
  await AsyncStorage.setItem(lastSyncKey(userId), new Date().toISOString());
}

/**
 * Keeps favourites and highlights in step with the account while signed in: a full
 * sync on sign-in, then a short while after each change. Works offline first: nothing
 * is lost if the server cannot be reached; it is sent next time.
 */
export function useAnnotationsSync(userId: string | null): void {
  useEffect(() => {
    if (!supabase || !userId) return;
    let running = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      if (running) return;
      running = true;
      void syncOnce(userId).finally(() => {
        running = false;
      });
    };
    run();
    const unsubscribe = useAnnotationsStore.subscribe((s, prev) => {
      if (s.favorites === prev.favorites && s.highlights === prev.highlights) return;
      clearTimeout(timer);
      timer = setTimeout(run, 1500);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);
}
