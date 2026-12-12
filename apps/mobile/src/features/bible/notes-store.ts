import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { verseKey } from '@lumen/core';

/** Longest note, the same limit as the server (private.bible_notes.body). */
export const NOTE_MAX_LENGTH = 10_000;

/**
 * A private note on one verse, kept by reference (book, chapter, verse). Only the owner sees
 * it: it stays on the device, and goes to their account only when they are signed in.
 * Its text is never sent to analytics or anywhere else.
 */
export interface NoteEntry {
  body: string;
  createdAt: string;
  updatedAt: string;
  /** Row id on the server, once synced. */
  remoteId?: string;
  deleted?: true;
}

interface NotesState {
  notes: Record<string, NoteEntry>;
  /** Saves a note; an empty text deletes it. */
  saveNote: (book: string, chapter: number, verse: number, body: string) => void;
  deleteNote: (book: string, chapter: number, verse: number) => void;
  clearAll: () => void;
}

const now = () => new Date().toISOString();

export const useNotesStore = create<NotesState>()(
  persist(
    (set, get) => ({
      notes: {},
      saveNote: (book, chapter, verse, body) =>
        set((s) => {
          const key = verseKey(book, chapter, verse);
          const text = body.trim().slice(0, NOTE_MAX_LENGTH);
          const previous = s.notes[key];
          if (!text) {
            if (!previous || previous.deleted) return s;
            return {
              notes: { ...s.notes, [key]: { ...previous, updatedAt: now(), deleted: true } },
            };
          }
          const live = previous && !previous.deleted ? previous : undefined;
          return {
            notes: {
              ...s.notes,
              [key]: {
                body: text,
                createdAt: live?.createdAt ?? now(),
                updatedAt: now(),
                ...(previous?.remoteId ? { remoteId: previous.remoteId } : {}),
              },
            },
          };
        }),
      deleteNote: (book, chapter, verse) => get().saveNote(book, chapter, verse, ''),
      clearAll: () => set({ notes: {} }),
    }),
    {
      name: 'lumen.notes.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ notes }) => ({ notes }),
    },
  ),
);

/** The live note on a verse, if any. */
export function useVerseNote(book: string, chapter: number, verse: number | null) {
  return useNotesStore((s) => {
    if (verse === null) return undefined;
    const n = s.notes[verseKey(book, chapter, verse)];
    return n && !n.deleted ? n : undefined;
  });
}
