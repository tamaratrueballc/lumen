import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { removedElsewhere } from '@/features/bible/annotations-sync';
import { useJourneyStore, type JourneyMark } from './journey-store';

const lastSyncKey = (userId: string) => `lumen.journey.lastSync.${userId}`;

/** Two-way sync with private.journey_progress (row-level security: own rows only). */
export async function syncJourneyOnce(userId: string): Promise<void> {
  if (!supabase) return;
  const db = supabase.schema('private');
  const { data, error } = await db
    .from('journey_progress')
    .select('day, completed_on, updated_at')
    .eq('journey', 'psalms');
  if (error) return; // offline or server error: try again later
  const remote: Record<string, JourneyMark> = Object.fromEntries(
    data.map((r) => [String(r.day), { completedOn: r.completed_on, updatedAt: r.updated_at }]),
  );
  const since = await AsyncStorage.getItem(lastSyncKey(userId));
  const gone = removedElsewhere(useJourneyStore.getState().marks, remote, since);
  useJourneyStore.setState((s) => {
    const marks = { ...s.marks };
    for (const k of gone) delete marks[k];
    for (const [k, v] of Object.entries(remote))
      if (!marks[k] || v.updatedAt > marks[k].updatedAt) marks[k] = v;
    return { marks };
  });

  for (const [day, mark] of Object.entries(useJourneyStore.getState().marks)) {
    if (mark.deleted) {
      const del = await db
        .from('journey_progress')
        .delete()
        .eq('user_id', userId)
        .eq('journey', 'psalms')
        .eq('day', Number(day));
      if (!del.error)
        useJourneyStore.setState((s) => {
          const marks = { ...s.marks };
          if (marks[day]?.deleted) delete marks[day];
          return { marks };
        });
      continue;
    }
    const server = remote[day];
    if (server && server.updatedAt >= mark.updatedAt) continue;
    await db
      .from('journey_progress')
      .upsert(
        { user_id: userId, journey: 'psalms', day: Number(day), completed_on: mark.completedOn },
        { onConflict: 'user_id,journey,day' },
      );
  }
  await AsyncStorage.setItem(lastSyncKey(userId), new Date().toISOString());
}

/** Syncs on sign-in, then 1.5 s after each change, one sync at a time. */
export function useJourneySync(userId: string | null): void {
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
        await syncJourneyOnce(userId);
      } finally {
        running = false;
        if (again) {
          again = false;
          void run();
        }
      }
    };
    void run();
    const unsubscribe = useJourneyStore.subscribe((s, prev) => {
      if (s.marks === prev.marks) return;
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 1500);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);
}
