import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleanListName, parseListItems, type ListItem } from '@lumen/core';
import { supabase } from '@/lib/supabase';
import { removedElsewhere } from '@/features/bible/annotations-sync';
import { useListsStore, type UserList } from './lists-store';

const lastSyncKey = (userId: string) => `lumen.lists.lastSync.${userId}`;

/** Two-way sync with private.user_lists (row-level security: own rows only). */
export async function syncListsOnce(userId: string): Promise<void> {
  if (!supabase) return;
  const db = supabase.schema('private');
  const { data, error } = await db
    .from('user_lists')
    .select('id, name, items, created_at, updated_at');
  if (error) return; // offline or server error: try again later
  const remote: Record<string, UserList> = Object.fromEntries(
    data.map((r) => [
      r.id,
      {
        name: cleanListName(r.name) || '…',
        items: parseListItems(r.items),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      },
    ]),
  );
  const since = await AsyncStorage.getItem(lastSyncKey(userId));
  const gone = removedElsewhere(useListsStore.getState().lists, remote, since);
  useListsStore.setState((s) => {
    const lists = { ...s.lists };
    for (const k of gone) delete lists[k];
    for (const [k, v] of Object.entries(remote))
      if (!lists[k] || v.updatedAt > lists[k].updatedAt) lists[k] = v;
    return { lists };
  });

  for (const [id, list] of Object.entries(useListsStore.getState().lists)) {
    if (list.deleted) {
      const del = await db.from('user_lists').delete().eq('id', id);
      if (!del.error)
        useListsStore.setState((s) => {
          const lists = { ...s.lists };
          if (lists[id]?.deleted) delete lists[id];
          return { lists };
        });
      continue;
    }
    const server = remote[id];
    if (server && server.updatedAt >= list.updatedAt) continue;
    const { data: saved, error: saveError } = await db
      .from('user_lists')
      .upsert(
        { id, user_id: userId, name: list.name, items: list.items as ListItem[] as never },
        { onConflict: 'id' },
      )
      .select('updated_at')
      .single();
    // The server's time, so this change is not sent again next time.
    if (!saveError && saved)
      useListsStore.setState((s) => {
        const now = s.lists[id];
        if (!now || now.updatedAt !== list.updatedAt) return s;
        return { lists: { ...s.lists, [id]: { ...now, updatedAt: saved.updated_at } } };
      });
  }
  await AsyncStorage.setItem(lastSyncKey(userId), new Date().toISOString());
}

/** Syncs on sign-in, then 1.5 s after each change, one sync at a time. */
export function useListsSync(userId: string | null): void {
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
        await syncListsOnce(userId);
      } finally {
        running = false;
        if (again) {
          again = false;
          void run();
        }
      }
    };
    void run();
    const unsubscribe = useListsStore.subscribe((s, prev) => {
      if (s.lists === prev.lists) return;
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 1500);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);
}
