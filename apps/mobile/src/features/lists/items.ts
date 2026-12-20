import { formatReference, type ListItem, type VerseListItem } from '@lumen/core';
import { verseText } from '@/features/bible/text';

export function verseReference(item: VerseListItem): string {
  return formatReference({
    book: item.book,
    startChapter: item.chapter,
    startVerse: item.verse,
    endChapter: item.chapter,
    endVerse: item.endVerse ?? item.verse,
  });
}

/** The verse's words in this translation, unchanged; null if it does not have them. */
export function verseItemText(code: string, item: VerseListItem): string | null {
  const parts: string[] = [];
  for (let v = item.verse; v <= (item.endVerse ?? item.verse); v++) {
    const text = verseText(code, item.book, item.chapter, v);
    if (text && parts[parts.length - 1] !== text) parts.push(text);
  }
  return parts.length ? parts.join(' ') : null;
}

export function countItems(items: readonly ListItem[]) {
  const songs = items.filter((i) => i.kind === 'song').length;
  return { songs, verses: items.length - songs };
}
