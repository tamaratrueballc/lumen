import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { localDateKey } from '@lumen/core';

/** Same limits as the server (private.journal_entries). */
export const JOURNAL_TITLE_MAX = 120;
export const JOURNAL_BODY_MAX = 20_000;

/**
 * A private journal entry. Only its author sees it: it stays on the device and goes to their
 * own account only when they are signed in. Never used for analytics or anything else.
 */
export interface JournalEntry {
  title?: string;
  body: string;
  /** The day it belongs to, YYYY-MM-DD (local). */
  entryDate: string;
  createdAt: string;
  updatedAt: string;
  deleted?: true;
}

interface JournalState {
  entries: Record<string, JournalEntry>;
  /** Creates (id null) or updates an entry; returns its id. Empty text deletes it. */
  saveEntry: (id: string | null, title: string, body: string) => string | null;
  deleteEntry: (id: string) => void;
  clearAll: () => void;
}

const now = () => new Date().toISOString();

/** Device-made id, so a retried upload never stores the same entry twice. */
export function newEntryId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useJournalStore = create<JournalState>()(
  persist(
    (set, get) => ({
      entries: {},
      saveEntry: (id, title, body) => {
        const text = body.trim().slice(0, JOURNAL_BODY_MAX);
        const heading = title.trim().slice(0, JOURNAL_TITLE_MAX);
        if (!text) {
          if (id) get().deleteEntry(id);
          return null;
        }
        const key = id ?? newEntryId();
        set((s) => {
          const previous = s.entries[key];
          return {
            entries: {
              ...s.entries,
              [key]: {
                ...(heading ? { title: heading } : {}),
                body: text,
                entryDate: previous?.entryDate ?? localDateKey(new Date()),
                createdAt: previous?.createdAt ?? now(),
                updatedAt: now(),
              },
            },
          };
        });
        return key;
      },
      deleteEntry: (id) =>
        set((s) => {
          const previous = s.entries[id];
          if (!previous || previous.deleted) return s;
          return {
            entries: { ...s.entries, [id]: { ...previous, updatedAt: now(), deleted: true } },
          };
        }),
      clearAll: () => set({ entries: {} }),
    }),
    {
      name: 'lumen.journal.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ entries }) => ({ entries }),
    },
  ),
);

/** Live entries, newest day first, then newest written first. */
export function journalList(entries: Record<string, JournalEntry>): [string, JournalEntry][] {
  return Object.entries(entries)
    .filter(([, e]) => !e.deleted)
    .sort(([, a], [, b]) =>
      a.entryDate === b.entryDate
        ? b.createdAt.localeCompare(a.createdAt)
        : b.entryDate.localeCompare(a.entryDate),
    );
}
