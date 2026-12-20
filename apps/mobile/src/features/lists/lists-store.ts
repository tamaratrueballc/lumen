import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  addListItem,
  cleanListName,
  LISTS_MAX,
  moveListItem,
  removeListItem,
  sameListItem,
  type ListItem,
} from '@lumen/core';
import { secureRandom } from '@/features/journal/journal-lock';

/** One of my lists (D-37). Kept on the device; synced when signed in (last change wins). */
export interface UserList {
  name: string;
  items: ListItem[];
  createdAt: string;
  updatedAt: string;
  deleted?: true;
}

interface ListsState {
  /** By id (a UUID made on the device, so a retried upload never makes two lists). */
  lists: Record<string, UserList>;
  createList: (name: string) => string | null;
  renameList: (id: string, name: string) => void;
  deleteList: (id: string) => void;
  /** Adds the item, or takes it out if it is already there. */
  toggleItem: (id: string, item: ListItem) => void;
  removeItem: (id: string, index: number) => void;
  moveItem: (id: string, index: number, by: -1 | 1) => void;
  clearAll: () => void;
}

export function newListId(): string {
  const b = secureRandom(16);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const now = () => new Date().toISOString();

export const useListsStore = create<ListsState>()(
  persist(
    (set, get) => {
      const change = (id: string, f: (l: UserList) => Partial<UserList>) =>
        set((s) => {
          const list = s.lists[id];
          if (!list || list.deleted) return s;
          return { lists: { ...s.lists, [id]: { ...list, ...f(list), updatedAt: now() } } };
        });
      return {
        lists: {},
        createList: (name) => {
          const clean = cleanListName(name);
          if (!clean || activeLists(get().lists).length >= LISTS_MAX) return null;
          const id = newListId();
          set((s) => ({
            lists: {
              ...s.lists,
              [id]: { name: clean, items: [], createdAt: now(), updatedAt: now() },
            },
          }));
          return id;
        },
        renameList: (id, name) => {
          const clean = cleanListName(name);
          if (clean) change(id, () => ({ name: clean }));
        },
        deleteList: (id) => change(id, () => ({ deleted: true, items: [] })),
        toggleItem: (id, item) =>
          change(id, (l) => {
            const at = l.items.findIndex((i) => sameListItem(i, item));
            return { items: at >= 0 ? removeListItem(l.items, at) : addListItem(l.items, item) };
          }),
        removeItem: (id, index) => change(id, (l) => ({ items: removeListItem(l.items, index) })),
        moveItem: (id, index, by) =>
          change(id, (l) => ({ items: moveListItem(l.items, index, by) })),
        clearAll: () => set({ lists: {} }),
      };
    },
    { name: 'lumen.lists', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** Lists not deleted, newest first. */
export function activeLists(lists: Record<string, UserList>): [string, UserList][] {
  return Object.entries(lists)
    .filter(([, l]) => !l.deleted)
    .sort(([, a], [, b]) => b.createdAt.localeCompare(a.createdAt));
}
