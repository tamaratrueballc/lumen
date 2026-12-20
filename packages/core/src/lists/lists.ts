import { z } from 'zod';
import { getBook } from '../bible/books';

/**
 * My lists (My faith): songs and verses in the order the person chose. A verse is kept by
 * reference only, never its text (the words come from the Bible in the app).
 */
export const LIST_NAME_MAX = 60;
export const LIST_ITEMS_MAX = 200;
export const LISTS_MAX = 50;

export const listItemSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('song'), id: z.string().min(1).max(120) }),
  z
    .object({
      kind: z.literal('verse'),
      book: z.string().refine((b) => !!getBook(b), 'unknown book'),
      chapter: z.number().int().min(1).max(150),
      verse: z.number().int().min(1).max(176),
      endVerse: z.number().int().min(1).max(176).optional(),
    })
    .refine((v) => v.endVerse === undefined || v.endVerse >= v.verse, 'endVerse before verse'),
]);
export type ListItem = z.infer<typeof listItemSchema>;
export type VerseListItem = Extract<ListItem, { kind: 'verse' }>;

export const listItemsSchema = z.array(listItemSchema).max(LIST_ITEMS_MAX);

/** Items from the server or storage; anything malformed is dropped rather than shown. */
export function parseListItems(value: unknown): ListItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => listItemSchema.safeParse(v))
    .filter((r) => r.success)
    .map((r) => r.data)
    .slice(0, LIST_ITEMS_MAX);
}

export function cleanListName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, LIST_NAME_MAX);
}

export function sameListItem(a: ListItem, b: ListItem): boolean {
  if (a.kind === 'song' || b.kind === 'song')
    return a.kind === b.kind && (a as { id: string }).id === (b as { id: string }).id;
  return (
    a.book === b.book &&
    a.chapter === b.chapter &&
    a.verse === b.verse &&
    (a.endVerse ?? a.verse) === (b.endVerse ?? b.verse)
  );
}

/** Adds at the end; an item already in the list, or a full list, is left as it is. */
export function addListItem(items: readonly ListItem[], item: ListItem): ListItem[] {
  if (items.length >= LIST_ITEMS_MAX || items.some((i) => sameListItem(i, item))) return [...items];
  return [...items, item];
}

export function removeListItem(items: readonly ListItem[], index: number): ListItem[] {
  return items.filter((_, i) => i !== index);
}

/** Moves one item up (-1) or down (+1); at either end nothing changes. */
export function moveListItem(items: readonly ListItem[], index: number, by: -1 | 1): ListItem[] {
  const to = index + by;
  if (index < 0 || index >= items.length || to < 0 || to >= items.length) return [...items];
  const next = [...items];
  [next[index], next[to]] = [next[to]!, next[index]!];
  return next;
}

/** The songs of a list, in order. */
export function listSongIds(items: readonly ListItem[]): string[] {
  return items.flatMap((i) => (i.kind === 'song' ? [i.id] : []));
}
