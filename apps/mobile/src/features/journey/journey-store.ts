import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { localDateKey, type JourneyProgress } from '@lumen/core';

/** A finished day of the Psalms journey (D-34). Kept on the device; synced when signed in. */
export interface JourneyMark {
  /** The day it was finished, YYYY-MM-DD (local). */
  completedOn: string;
  updatedAt: string;
  deleted?: true;
}

interface JourneyState {
  /** By day number, as text ("23"). */
  marks: Record<string, JourneyMark>;
  setDone: (day: number, done: boolean) => void;
  clearAll: () => void;
}

export const useJourneyStore = create<JourneyState>()(
  persist(
    (set) => ({
      marks: {},
      setDone: (day, done) =>
        set((s) => {
          const key = String(day);
          const now = new Date().toISOString();
          const previous = s.marks[key];
          if (done)
            return {
              marks: {
                ...s.marks,
                [key]: { completedOn: localDateKey(new Date()), updatedAt: now },
              },
            };
          if (!previous || previous.deleted) return s;
          return { marks: { ...s.marks, [key]: { ...previous, updatedAt: now, deleted: true } } };
        }),
      clearAll: () => set({ marks: {} }),
    }),
    { name: 'lumen.journey', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** Finished days, as core expects them. */
export function progressOf(marks: Record<string, JourneyMark>): JourneyProgress {
  return Object.fromEntries(
    Object.entries(marks)
      .filter(([, m]) => !m.deleted)
      .map(([d, m]) => [Number(d), m.completedOn]),
  );
}

export function useJourneyProgress(): JourneyProgress {
  const marks = useJourneyStore((s) => s.marks);
  return progressOf(marks);
}
