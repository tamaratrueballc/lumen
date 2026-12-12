import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseVerseKey, verseKey } from '@lumen/core';
import { supabase } from '@/lib/supabase';
import { removedElsewhere } from './annotations-sync';
import { useNotesStore, type NoteEntry } from './notes-store';

interface NoteRow {
  id: string;
  book_code: string;
  chapter: number;
  start_verse: number;
  body: string;
  created_at: string;
  updated_at: string;
}

/** Server rows → local notes, newest per verse. */
export function noteRowsToEntries(rows: NoteRow[]): Record<string, NoteEntry> {
  const out: Record<string, NoteEntry> = {};
  for (const r of rows) {
    const key = verseKey(r.book_code, r.chapter, r.start_verse);
    const existing = out[key];
    if (existing && existing.updatedAt >= r.updated_at) continue;
    out[key] = { body: r.body, createdAt: r.created_at, updatedAt: r.updated_at, remoteId: r.id };
  }
  return out;
}

const lastSyncKey = (userId: string) => `lumen.notes.lastSync.${userId}`;

/** Two-way sync with private.bible_notes (row-level security: the user's own rows only). */
export async function syncNotesOnce(userId: string): Promise<void> {
  if (!supabase) return;
  const db = supabase.schema('private');
  const { data, error } = await db
    .from('bible_notes')
    .select('id, book_code, chapter, start_verse, body, created_at, updated_at');
  if (error) return; // offline or server error: try again later
  const remote = noteRowsToEntries(data);
  const since = await AsyncStorage.getItem(lastSyncKey(userId));

  // 1. Pull: newer copies from other devices, and notes deleted elsewhere.
  const gone = removedElsewhere(useNotesStore.getState().notes, remote, since);
  useNotesStore.setState((s) => {
    const notes = { ...s.notes };
    for (const k of gone) delete notes[k];
    for (const [k, v] of Object.entries(remote)) {
      const local = notes[k];
      if (!local) notes[k] = v;
      else if (v.updatedAt > local.updatedAt) notes[k] = v;
      else if (!local.remoteId) notes[k] = { ...local, remoteId: v.remoteId! };
    }
    return { notes };
  });

  // 2. Push: local changes the server does not have yet.
  for (const [key, note] of Object.entries(useNotesStore.getState().notes)) {
    const ref = parseVerseKey(key);
    if (!ref) continue;
    const server = remote[key];
    if (note.deleted) {
      if (note.remoteId) {
        const del = await db.from('bible_notes').delete().eq('id', note.remoteId);
        if (del.error) continue;
      }
      useNotesStore.setState((s) => {
        const notes = { ...s.notes };
        if (notes[key]?.deleted) delete notes[key];
        return { notes };
      });
      continue;
    }
    if (server && server.updatedAt >= note.updatedAt) continue;
    const row = {
      user_id: userId,
      book_code: ref.book,
      chapter: ref.chapter,
      start_verse: ref.verse,
      end_verse: ref.verse,
      body: note.body,
      updated_at: note.updatedAt,
    };
    if (note.remoteId) {
      await db.from('bible_notes').update(row).eq('id', note.remoteId);
    } else {
      const ins = await db.from('bible_notes').insert(row).select('id').single();
      if (!ins.error && ins.data)
        useNotesStore.setState((s) => {
          const current = s.notes[key];
          return current
            ? { notes: { ...s.notes, [key]: { ...current, remoteId: ins.data.id } } }
            : s;
        });
    }
  }
  await AsyncStorage.setItem(lastSyncKey(userId), new Date().toISOString());
}

/** Syncs on sign-in, then 1.5 s after each change. Signed out: notes stay on the device. */
export function useNotesSync(userId: string | null): void {
  useEffect(() => {
    if (!supabase || !userId) return;
    let running = false;
    let again = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // One sync at a time, so a new note is never inserted twice.
    const run = async () => {
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        await syncNotesOnce(userId);
      } finally {
        running = false;
        if (again) {
          again = false;
          void run();
        }
      }
    };
    void run();
    const unsubscribe = useNotesStore.subscribe((s, prev) => {
      if (s.notes === prev.notes) return;
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 1500);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);
}
