import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface ReaderPosition {
  book: string;
  chapter: number;
}

interface ReaderState {
  position: ReaderPosition;
  /** Verse to scroll to and mark once, after opening a reference from elsewhere. */
  focusVerse: number | null;
  /** When the user last read, to offer "Continue reading" (null before the first read). */
  lastReadAt: string | null;
  goTo: (position: ReaderPosition, focusVerse?: number) => void;
  clearFocus: () => void;
  markRead: () => void;
}

/** Where the reader is. Kept on the device; it holds a reference, never Bible text. */
export const useReaderStore = create<ReaderState>()(
  persist(
    (set) => ({
      position: { book: 'JHN', chapter: 1 },
      focusVerse: null,
      lastReadAt: null,
      goTo: (position, focusVerse) => set({ position, focusVerse: focusVerse ?? null }),
      clearFocus: () => set({ focusVerse: null }),
      markRead: () => set({ lastReadAt: new Date().toISOString() }),
    }),
    {
      name: 'lumen.reader.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ position, lastReadAt }) => ({ position, lastReadAt }),
    },
  ),
);
