import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { removedElsewhere } from '@/features/bible/annotations-sync';
import { useJournalStore, type JournalEntry } from './journal-store';

interface JournalRow {
  client_id: string;
  title: string | null;
  body: string;
  entry_date: string;
  created_at: string;
  updated_at: string;
}

export function journalRowsToEntries(rows: JournalRow[]): Record<string, JournalEntry> {
  return Object.fromEntries(
    rows.map((r) => [
      r.client_id,
      {
        ...(r.title ? { title: r.title } : {}),
        body: r.body,
        entryDate: r.entry_date,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      },
    ]),
  );
}

const lastSyncKey = (userId: string) => `lumen.journal.lastSync.${userId}`;

/** Two-way sync with private.journal_entries (row-level security: own rows only). */
export async function syncJournalOnce(userId: string): Promise<void> {
  if (!supabase) return;
  const db = supabase.schema('private');
  const { data, error } = await db
    .from('journal_entries')
    .select('client_id, title, body, entry_date, created_at, updated_at');
  if (error) return; // offline or server error: try again later
  const remote = journalRowsToEntries(data);
  const since = await AsyncStorage.getItem(lastSyncKey(userId));

  const gone = removedElsewhere(useJournalStore.getState().entries, remote, since);
  useJournalStore.setState((s) => {
    const entries = { ...s.entries };
    for (const k of gone) delete entries[k];
    for (const [k, v] of Object.entries(remote))
      if (!entries[k] || v.updatedAt > entries[k].updatedAt) entries[k] = v;
    return { entries };
  });

  for (const [id, entry] of Object.entries(useJournalStore.getState().entries)) {
    if (entry.deleted) {
      const del = await db
        .from('journal_entries')
        .delete()
        .eq('user_id', userId)
        .eq('client_id', id);
      if (!del.error)
        useJournalStore.setState((s) => {
          const entries = { ...s.entries };
          if (entries[id]?.deleted) delete entries[id];
          return { entries };
        });
      continue;
    }
    const server = remote[id];
    if (server && server.updatedAt >= entry.updatedAt) continue;
    await db.from('journal_entries').upsert(
      {
        user_id: userId,
        client_id: id,
        title: entry.title ?? null,
        body: entry.body,
        entry_date: entry.entryDate,
      },
      { onConflict: 'user_id,client_id' },
    );
  }
  await AsyncStorage.setItem(lastSyncKey(userId), new Date().toISOString());
}

/** Syncs on sign-in, then 1.5 s after each change, one sync at a time. */
export function useJournalSync(userId: string | null): void {
  useEffect(() => {
    if (!supabase || !userId) return;
    let running = false;
    let again = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = async () => {
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        await syncJournalOnce(userId);
      } finally {
        running = false;
        if (again) {
          again = false;
          void run();
        }
      }
    };
    void run();
    const unsubscribe = useJournalStore.subscribe((s, prev) => {
      if (s.entries === prev.entries) return;
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 1500);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);
}
