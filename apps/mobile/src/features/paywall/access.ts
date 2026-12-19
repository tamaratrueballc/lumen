import { useEffect } from 'react';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  NO_ACCESS,
  accessFromServer,
  accessNow,
  canPlayTrack,
  localDateKey,
  type Access,
  type DailyUnlock,
  type MusicTrack,
} from '@lumen/core';
import { supabase } from '@/lib/supabase';
import { playTrack } from '@/features/listen/player';

/**
 * LUMEN Plus (D-30): who may use songs, explanations and the devotional archive. The server
 * decides (`ops.my_access()`: store subscription, invitation or admin). The last answer is
 * kept on the device, so access holds without a connection until it would have ended.
 * The Bible, notes, highlights and the journal never depend on this.
 */

interface AccessState {
  /** Whose answer this is; null when nobody is signed in. */
  userId: string | null;
  access: Access;
  set: (userId: string | null, access: Access) => void;
}

export const useAccessStore = create<AccessState>()(
  persist(
    (set) => ({
      userId: null,
      access: NO_ACCESS,
      set: (userId, access) => set({ userId, access }),
    }),
    { name: 'lumen.access', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

async function fetchAccess(): Promise<Access> {
  if (!supabase) return NO_ACCESS;
  const { data, error } = await supabase.schema('ops').rpc('my_access');
  if (error) throw error;
  return accessFromServer(data);
}

/**
 * Asks the server again whenever the signed-in person changes or the app comes back online.
 * `userId` is undefined while the session is still loading: the kept answer stays as it is
 * (so access holds when the app starts offline). Signing out, or another person signing in,
 * drops the kept answer at once.
 */
export function useAccessSync(userId: string | null | undefined) {
  const query = useQuery({
    queryKey: ['access', userId ?? null],
    queryFn: fetchAccess,
    enabled: !!supabase && !!userId,
  });
  const save = useAccessStore((s) => s.set);
  const keptFor = useAccessStore((s) => s.userId);
  useEffect(() => {
    if (userId === undefined) return;
    if (!userId) {
      if (keptFor !== null) save(null, NO_ACCESS);
    } else if (query.data) save(userId, query.data);
    else if (keptFor !== userId) save(userId, NO_ACCESS);
  }, [userId, keptFor, query.data, save]);
  return query;
}

/** The access that holds right now. */
export function useAccess(): Access {
  const access = useAccessStore((s) => s.access);
  return accessNow(access, new Date());
}

export const SUBSCRIBE_HREF = '/subscribe' as const;

/** Whether a song plays with the current access. */
export function useCanPlay(): (track: MusicTrack) => boolean {
  const access = useAccess();
  return (track) => canPlayTrack(track, access, new Date());
}

/** Starts a song and opens the player, or opens LUMEN Plus when the song is not included. */
export function useOpenSong(): (track: MusicTrack) => void {
  const canPlay = useCanPlay();
  return (track) => {
    if (!canPlay(track)) {
      router.push(`${SUBSCRIBE_HREF}?song=${encodeURIComponent(track.id)}`);
      return;
    }
    void playTrack(track);
    router.push('/player');
  };
}

/**
 * Uses today's free unlock (D-32) on a song or study text. Needs a (free) account; the server
 * keeps the first choice of the day, and the answer says which one that is.
 */
export function useUnlockToday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (item: { kind: DailyUnlock['kind']; id: string }): Promise<DailyUnlock> => {
      if (!supabase) throw new Error('unavailable');
      const { data, error } = await supabase.schema('private').rpc('unlock_today', {
        p_date: localDateKey(new Date()),
        p_kind: item.kind,
        p_item_id: item.id,
      });
      if (error) throw error;
      return data as unknown as DailyUnlock;
    },
    onSuccess: (unlock) => {
      const { userId, access, set } = useAccessStore.getState();
      const others = (access.unlocks ?? []).filter((u) => u.date !== unlock.date);
      set(userId, { ...access, unlocks: [...others, unlock] });
      void queryClient.invalidateQueries({ queryKey: ['access'] });
    },
  });
}
