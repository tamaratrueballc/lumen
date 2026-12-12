/** Highlight colours, as stored (private.bible_highlights.color check constraint). */
export const HIGHLIGHT_COLORS = ['gold', 'sage', 'rose', 'sky'] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export function isHighlightColor(value: unknown): value is HighlightColor {
  return typeof value === 'string' && (HIGHLIGHT_COLORS as readonly string[]).includes(value);
}

/** Stable key for a verse, used by the app's local stores. */
export function verseKey(book: string, chapter: number, verse: number): string {
  return `${book}.${chapter}.${verse}`;
}

export function parseVerseKey(
  key: string,
): { book: string; chapter: number; verse: number } | null {
  const m = /^([1-4A-Z]{3})\.(\d{1,3})\.(\d{1,3})$/.exec(key);
  return m ? { book: m[1]!, chapter: Number(m[2]), verse: Number(m[3]) } : null;
}
