import { describe, expect, it } from 'vitest';
import {
  addListItem,
  cleanListName,
  LIST_ITEMS_MAX,
  listSongIds,
  moveListItem,
  parseListItems,
  removeListItem,
  type ListItem,
} from '../src';

const song = (id: string): ListItem => ({ kind: 'song', id });
const verse = (verse: number, endVerse?: number): ListItem => ({
  kind: 'verse',
  book: 'PSA',
  chapter: 23,
  verse,
  ...(endVerse ? { endVerse } : {}),
});

describe('my lists', () => {
  it('adds songs and verses once, in order', () => {
    let items = addListItem([], song('a'));
    items = addListItem(items, verse(1));
    items = addListItem(items, song('a'));
    items = addListItem(items, verse(1));
    items = addListItem(items, verse(1, 3));
    expect(items).toEqual([song('a'), verse(1), verse(1, 3)]);
    expect(listSongIds([...items, song('b')])).toEqual(['a', 'b']);
  });

  it('stops at the maximum', () => {
    const full = Array.from({ length: LIST_ITEMS_MAX }, (_, i) => song(`s${i}`));
    expect(addListItem(full, song('x'))).toHaveLength(LIST_ITEMS_MAX);
  });

  it('moves and removes', () => {
    const items = [song('a'), song('b'), song('c')];
    expect(moveListItem(items, 0, 1)).toEqual([song('b'), song('a'), song('c')]);
    expect(moveListItem(items, 0, -1)).toEqual(items);
    expect(moveListItem(items, 2, 1)).toEqual(items);
    expect(removeListItem(items, 1)).toEqual([song('a'), song('c')]);
  });

  it('drops malformed items and keeps names tidy', () => {
    expect(
      parseListItems([
        song('a'),
        { kind: 'verse', book: 'XYZ', chapter: 1, verse: 1 },
        { kind: 'verse', book: 'JHN', chapter: 3, verse: 17, endVerse: 16 },
        { kind: 'other' },
        verse(4),
      ]),
    ).toEqual([song('a'), verse(4)]);
    expect(parseListItems(null)).toEqual([]);
    expect(cleanListName('  Morning   songs  ')).toBe('Morning songs');
  });
});
