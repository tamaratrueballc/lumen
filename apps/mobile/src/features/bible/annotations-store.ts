import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { verseKey, type HighlightColor } from '@lumen/core';

/**
 * Favourites and highlights, saved by reference (book, chapter, verse) — never the text,
 * so they work with any translation. Deletions are kept as tombstones until synced.
 */
export interface FavoriteEntry {
  updatedAt: string;
  deleted?: true;
}
export interface HighlightEntry {
  color: HighlightColor;
  updatedAt: string;
  deleted?: true;
}

interface AnnotationsState {
  favorites: Record<string, FavoriteEntry>;
  highlights: Record<string, HighlightEntry>;
  toggleFavorite: (book: string, chapter: number, verse: number) => void;
  setHighlight: (
    book: string,
    chapter: number,
    verse: number,
    color: HighlightColor | null,
  ) => void;
  /** Replaces entries with newer copies from the server (last change wins). */
  mergeRemote: (remote: {
    favorites: Record<string, FavoriteEntry>;
    highlights: Record<string, HighlightEntry>;
  }) => void;
  /** Forgets tombstones the server has applied. */
  dropTombstones: (kind: 'favorites' | 'highlights', keys: string[]) => void;
  clearAll: () => void;
}

const now = () => new Date().toISOString();

function newer<T extends { updatedAt: string }>(a: T | undefined, b: T): boolean {
  return !a || b.updatedAt > a.updatedAt;
}

export const useAnnotationsStore = create<AnnotationsState>()(
  persist(
    (set) => ({
      favorites: {},
      highlights: {},
      toggleFavorite: (book, chapter, verse) =>
        set((s) => {
          const key = verseKey(book, chapter, verse);
          const isOn = s.favorites[key] && !s.favorites[key].deleted;
          return {
            favorites: {
              ...s.favorites,
              [key]: isOn ? { updatedAt: now(), deleted: true } : { updatedAt: now() },
            },
          };
        }),
      setHighlight: (book, chapter, verse, color) =>
        set((s) => {
          const key = verseKey(book, chapter, verse);
          const previous = s.highlights[key];
          if (!color && (!previous || previous.deleted)) return s;
          return {
            highlights: {
              ...s.highlights,
              [key]: color
                ? { color, updatedAt: now() }
                : { color: previous!.color, updatedAt: now(), deleted: true },
            },
          };
        }),
      mergeRemote: (remote) =>
        set((s) => {
          const favorites = { ...s.favorites };
          for (const [k, v] of Object.entries(remote.favorites))
            if (newer(favorites[k], v)) favorites[k] = v;
          const highlights = { ...s.highlights };
          for (const [k, v] of Object.entries(remote.highlights))
            if (newer(highlights[k], v)) highlights[k] = v;
          return { favorites, highlights };
        }),
      dropTombstones: (kind, keys) =>
        set((s) => {
          const next = { ...s[kind] };
          for (const k of keys) if (next[k]?.deleted) delete next[k];
          return { [kind]: next } as Pick<AnnotationsState, typeof kind>;
        }),
      clearAll: () => set({ favorites: {}, highlights: {} }),
    }),
    {
      name: 'lumen.annotations.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ favorites, highlights }) => ({ favorites, highlights }),
    },
  ),
);

/** Live favourites/highlights only (tombstones removed), newest first. */
export function activeEntries<T extends { updatedAt: string; deleted?: true }>(
  map: Record<string, T>,
): [string, T][] {
  return Object.entries(map)
    .filter(([, v]) => !v.deleted)
    .sort((a, b) => (a[1].updatedAt < b[1].updatedAt ? 1 : -1));
}
