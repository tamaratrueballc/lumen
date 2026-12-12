import type { BundleManifest } from './bundle-format';

export interface ChapterPosition {
  book: string;
  chapter: number;
}

type Books = BundleManifest['books'];

function flatten(books: Books): ChapterPosition[] {
  return books.flatMap((b) => b.chapters.map((chapter) => ({ book: b.code, chapter })));
}

const cache = new WeakMap<Books, ChapterPosition[]>();
function positions(books: Books): ChapterPosition[] {
  let list = cache.get(books);
  if (!list) {
    list = flatten(books);
    cache.set(books, list);
  }
  return list;
}

function indexOf(books: Books, at: ChapterPosition): number {
  return positions(books).findIndex((p) => p.book === at.book && p.chapter === at.chapter);
}

/** The chapter after `at` in this translation (crossing into the next book), or null at the end. */
export function nextChapter(books: Books, at: ChapterPosition): ChapterPosition | null {
  const i = indexOf(books, at);
  return i < 0 ? null : (positions(books)[i + 1] ?? null);
}

/** The chapter before `at` in this translation, or null at the start. */
export function previousChapter(books: Books, at: ChapterPosition): ChapterPosition | null {
  const i = indexOf(books, at);
  return i <= 0 ? null : (positions(books)[i - 1] ?? null);
}

/** True when the translation has this book and chapter. */
export function hasChapter(books: Books, at: ChapterPosition): boolean {
  return indexOf(books, at) >= 0;
}

/** The first chapter of a book in this translation (KJV "Rest of Esther" starts at 10). */
export function firstChapterOf(books: Books, book: string): number | null {
  return books.find((b) => b.code === book)?.chapters[0] ?? null;
}
