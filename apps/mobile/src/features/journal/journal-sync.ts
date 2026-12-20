import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { removedElsewhere } from '@/features/bible/annotations-sync';
import { useJournalStore, type JournalEntry } from './journal-store';
import { openWithKey, refreshJournalLock, sealWithKey, useJournalLock } from './journal-lock';

interface JournalRow {
  client_id: string;
  title: string | null;
  body: string | null;
  sealed?: string | null;
  entry_date: string;
  created_at: string;
  updated_at: string;
}

/**
 * Server rows → entries. A sealed row (D-35) is opened with the journal key; without the key,
 * or if it does not open, it is left out (it stays safe on the server).
 */
export function journalRowsToEntries(
  rows: JournalRow[],
  key: Uint8Array | null = null,
): Record<string, JournalEntry> {
  const entries: Record<string, JournalEntry> = {};
  for (const r of rows) {
    const plain = r.sealed
      ? key
        ? openWithKey(key, r.sealed)
        : null
      : r.body
        ? { title: r.title ?? undefined, body: r.body }
        : null;
    if (!plain) continue;
    entries[r.client_id] = {
      ...(plain.title ? { title: plain.title } : {}),
      body: plain.body,
      entryDate: r.entry_date,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
  return entries;
}

const lastSyncKey = (userId: string) => `lumen.journal.lastSync.${userId}`;

/** Two-way sync with private.journal_entries (row-level security: own rows only). */
export async function syncJournalOnce(userId: string): Promise<void> {
  if (!supabase) return;
  // First: is this journal encrypted (D-35)? Until that is known, or while it is locked on this
  // device, nothing is uploaded, so no entry ever reaches the server unsealed by mistake.
  if (!(await refreshJournalLock(userId))) return;
  const lock = useJournalLock.getState();
  if (lock.status !== 'off' && lock.status !== 'unlocked') return;
  const key = lock.status === 'unlocked' ? lock.key : null;
  const db = supabase.schema('private');
  const { data, error } = await db
    .from('journal_entries')
    .select('client_id, title, body, sealed, entry_date, created_at, updated_at');
  if (error) return; // offline or server error: try again later
  const remote = journalRowsToEntries(data, key);
  // Entries still stored readable on the server are sealed again once encryption is on.
  const plainOnServer = new Set(data.filter((r) => !r.sealed).map((r) => r.client_id));
  const unreadable = new Set(
    data.filter((r) => r.sealed && !remote[r.client_id]).map((r) => r.client_id),
  );
  const since = await AsyncStorage.getItem(lastSyncKey(userId));

  const known = { ...remote, ...Object.fromEntries([...unreadable].map((k) => [k, true])) };
  const gone = removedElsewhere(useJournalStore.getState().entries, known, since);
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
    const reseal = !!key && plainOnServer.has(id);
    if (unreadable.has(id)) continue; // sealed with another key: never overwrite it
    if (server && server.updatedAt >= entry.updatedAt && !reseal) continue;
    const content = key
      ? {
          title: null,
          body: null,
          sealed: sealWithKey(key, {
            ...(entry.title ? { title: entry.title } : {}),
            body: entry.body,
          }),
        }
      : { title: entry.title ?? null, body: entry.body, sealed: null };
    await db
      .from('journal_entries')
      .upsert(
        { user_id: userId, client_id: id, entry_date: entry.entryDate, ...content },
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
    // Unlocking (or turning encryption on) on this device syncs at once (D-35).
    const unsubscribeLock = useJournalLock.subscribe((s, prev) => {
      if (s.status === 'unlocked' && prev.status !== 'unlocked') void run();
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
      unsubscribeLock();
    };
  }, [userId]);
}
