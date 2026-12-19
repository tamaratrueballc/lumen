import { getBook } from '../bible/books';
import { parseReference } from '../bible/reference';
import type { LyricSection } from './track';

/**
 * Synced lyrics (D-33): when each lyric line starts and, optionally, the verse it sings.
 * The owner marks them in the admin panel while listening; the app highlights the line being
 * sung and offers to open its verse in the reader.
 */
export interface VerseRef {
  book: string;
  chapter: number;
  verse: number;
}

export interface LyricCue {
  /** Seconds from the start of the song. */
  at: number;
  /** Position among all lyric lines, counting from 0 across sections. */
  line: number;
  /** The line as it was when marked. */
  text: string;
  verse?: VerseRef;
}

/** Row of `content.song_cues` as the app and the panel read and write it. */
export interface SongCueRow {
  line_index: number;
  line_text: string;
  starts_at_ms: number;
  book_code: string | null;
  chapter: number | null;
  verse: number | null;
}

export function cueFromRow(row: SongCueRow): LyricCue {
  const cue: LyricCue = { at: row.starts_at_ms / 1000, line: row.line_index, text: row.line_text };
  if (row.book_code && row.chapter && row.verse)
    cue.verse = { book: row.book_code, chapter: row.chapter, verse: row.verse };
  return cue;
}

export function rowFromCue(cue: LyricCue): SongCueRow {
  return {
    line_index: cue.line,
    line_text: cue.text,
    starts_at_ms: Math.round(cue.at * 1000),
    book_code: cue.verse?.book ?? null,
    chapter: cue.verse?.chapter ?? null,
    verse: cue.verse?.verse ?? null,
  };
}

/** Every lyric line in order, across sections. */
export function lyricLines(sections: readonly LyricSection[]): string[] {
  return sections.flatMap((s) => s.lines);
}

/**
 * The cues that still fit the lyrics (same line, same text), in time order. If the lyrics
 * were edited after marking, lines that changed are simply not synced.
 */
export function validCues(
  cues: readonly LyricCue[],
  sections: readonly LyricSection[],
): LyricCue[] {
  const lines = lyricLines(sections);
  return cues
    .filter((c) => lines[c.line] === c.text && Number.isFinite(c.at) && c.at >= 0)
    .sort((a, b) => a.at - b.at);
}

/** The cue being sung at a moment: the last one that has started. */
export function cueAt(cues: readonly LyricCue[], seconds: number): LyricCue | null {
  let current: LyricCue | null = null;
  for (const cue of cues) {
    if (cue.at <= seconds) current = cue;
    else break;
  }
  return current;
}

/**
 * The verse a line sings, as the owner types it: "Psalm 23:4", or "23:4" and "4" within the
 * song's own book and chapter. Empty means no verse; null means it cannot be read.
 */
export function parseCueVerse(
  input: string,
  context: { book: string; chapter: number },
): VerseRef | 'none' | null {
  const text = input.trim();
  if (!text) return 'none';
  let candidate = text;
  if (/^\d+$/.test(text)) candidate = `${context.chapter}:${text}`;
  if (/^\d+\s*[:.]\s*\d+$/.test(candidate))
    candidate = `${getBook(context.book)?.name ?? context.book} ${candidate}`;
  const parsed = parseReference(candidate);
  if (!parsed.ok) return null;
  const r = parsed.reference;
  if (r.startVerse === undefined || r.endVerse !== r.startVerse || r.endChapter !== r.startChapter)
    return null;
  return { book: r.book, chapter: r.startChapter, verse: r.startVerse };
}
