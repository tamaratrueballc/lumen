import type { BibleReference } from '../bible/reference';
import type { EditorialItem, EditorialTheme } from './format';

/** Position of a verse for comparisons; a missing verse means the whole chapter. */
const at = (chapter: number, verse: number) => chapter * 10_000 + verse;

function range(ref: BibleReference): [number, number] {
  return [at(ref.startChapter, ref.startVerse ?? 0), at(ref.endChapter, ref.endVerse ?? 9_999)];
}

/** True when the passage includes any of the given chapter (or of the given verse). */
export function passageTouches(
  passage: BibleReference,
  book: string,
  chapter: number,
  verse?: number,
): boolean {
  if (passage.book !== book) return false;
  const [from, to] = range(passage);
  if (verse === undefined) return from <= at(chapter, 9_999) && to >= at(chapter, 0);
  return from <= at(chapter, verse) && to >= at(chapter, verse);
}

const byPassage = (a: EditorialItem, b: EditorialItem) =>
  range(a.passage)[0] - range(b.passage)[0] || a.title.localeCompare(b.title);

/** Explanations that cover any part of a chapter, in passage order. */
export function explanationsForChapter(
  items: readonly EditorialItem[],
  book: string,
  chapter: number,
): EditorialItem[] {
  return items
    .filter((i) => i.kind === 'explanation' && passageTouches(i.passage, book, chapter))
    .sort(byPassage);
}

/** Explanations that include a verse; the narrowest passage first. */
export function explanationsForVerse(
  items: readonly EditorialItem[],
  book: string,
  chapter: number,
  verse: number,
): EditorialItem[] {
  const span = (i: EditorialItem) => range(i.passage)[1] - range(i.passage)[0];
  return items
    .filter((i) => i.kind === 'explanation' && passageTouches(i.passage, book, chapter, verse))
    .sort((a, b) => span(a) - span(b));
}

export function introductionFor(
  items: readonly EditorialItem[],
  book: string,
): EditorialItem | undefined {
  return items.find((i) => i.kind === 'introduction' && i.passage.book === book);
}

export function itemsForTheme(
  items: readonly EditorialItem[],
  theme: EditorialTheme,
): EditorialItem[] {
  return items.filter((i) => i.themes.includes(theme));
}

/** Local calendar date as YYYY-MM-DD. */
export function localDateKey(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/**
 * The devotional for a day: the one written for that date if there is one; otherwise the
 * undated devotionals take turns, one per day, so everyone sees the same one on the same day.
 */
export function devotionalForDate<T extends Pick<EditorialItem, 'id' | 'kind' | 'date'>>(
  items: readonly T[],
  date: Date,
): T | undefined {
  const key = localDateKey(date);
  const devotionals = items.filter((i) => i.kind === 'devotional');
  const exact = devotionals.find((i) => i.date === key);
  if (exact) return exact;
  const rotating = devotionals.filter((i) => !i.date).sort((a, b) => a.id.localeCompare(b.id));
  if (!rotating.length) return undefined;
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  return rotating[day % rotating.length];
}
