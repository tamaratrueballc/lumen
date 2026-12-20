import type { BundledBook } from '../bible/bundle-format';
import { parseReference, type BibleReference } from '../bible/reference';
import { parseBody } from '../editorial/markdown';
import { localDateKey } from '../editorial/select';
import {
  checkQuotations,
  citedBooks,
  type BookLookup,
  type QuoteProblem,
} from '../editorial/quotes';
import type { EditorialBlock } from '../editorial/format';
import { DAILY_VERSE_MAX_VERSES } from '../verses/daily';

/**
 * Daily texts (D-41): the verse of the day and the devotional for each date, uploaded a month
 * at a time from the admin panel. One Markdown file per month:
 *
 *   # 2027-02
 *
 *   ## 2027-02-01
 *   verse: Psalm 46:1
 *   title: A very present help
 *   passage: Psalm 46:1-3
 *
 *   > God is our refuge and strength…
 *   > — Psalm 46:1, BSB
 *
 *   The devotional, in one or more paragraphs.
 */

export interface DailyDevotional {
  title: string;
  /** As written ("Psalm 46:1-3"); always a valid reference. */
  passage: string;
  /** The text, in the content Markdown subset. */
  body: string;
}

export interface DailyText {
  /** YYYY-MM-DD */
  day: string;
  verse?: BibleReference;
  devotional?: DailyDevotional;
}

export type MonthProblem = { line?: number; day?: string } & (
  | { code: 'noHeader' }
  | { code: 'dayOutsideMonth' }
  | { code: 'duplicateDay' }
  | { code: 'missingDay' }
  | { code: 'textBeforeFirstDay' }
  | { code: 'unknownField'; field: string }
  | { code: 'missingVerse' }
  | { code: 'badVerse'; value: string }
  | { code: 'verseTooLong'; value: string }
  | { code: 'verseNotInBible'; value: string }
  | { code: 'missingTitle' }
  | { code: 'badTitle' }
  | { code: 'missingPassage' }
  | { code: 'badPassage'; value: string }
  | { code: 'missingBody' }
  | { code: 'body'; detail: string }
  | QuoteProblem
);

const pad = (n: number) => String(n).padStart(2, '0');
export const daysInMonth = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

/** A verse of the day: verses of one chapter, at most four. */
export function parseDailyVerse(
  value: string,
): { ok: true; reference: BibleReference } | { ok: false; code: 'badVerse' | 'verseTooLong' } {
  const r = parseReference(value);
  if (
    !r.ok ||
    r.reference.startVerse === undefined ||
    r.reference.startChapter !== r.reference.endChapter
  )
    return { ok: false, code: 'badVerse' };
  const ref = r.reference;
  const count = (ref.endVerse ?? ref.startVerse!) - ref.startVerse! + 1;
  if (count > DAILY_VERSE_MAX_VERSES) return { ok: false, code: 'verseTooLong' };
  return { ok: true, reference: { ...ref, endVerse: ref.endVerse ?? ref.startVerse! } };
}

/** True when every verse of the reference is in the book. */
export function verseExists(ref: BibleReference, book: BundledBook | null): boolean {
  const chapter = book?.chapters.find((c) => c.n === ref.startChapter);
  if (!chapter) return false;
  for (let v = ref.startVerse!; v <= (ref.endVerse ?? ref.startVerse!); v++)
    if (!chapter.v.some((x) => v >= x.n && v <= (x.e ?? x.n))) return false;
  return true;
}

/** Checks one day's devotional; the problems carry no line numbers. */
export function checkDevotional(
  d: { title?: string; passage?: string; body?: string },
  lookup?: BookLookup,
): { problems: MonthProblem[]; blocks: EditorialBlock[] } {
  const problems: MonthProblem[] = [];
  const title = d.title?.trim() ?? '';
  if (!title) problems.push({ code: 'missingTitle' });
  else if (title.length < 2 || title.length > 120) problems.push({ code: 'badTitle' });
  const passage = d.passage?.trim() ?? '';
  if (!passage) problems.push({ code: 'missingPassage' });
  else if (!parseReference(passage).ok) problems.push({ code: 'badPassage', value: passage });
  const body = d.body?.trim() ?? '';
  if (!body) {
    problems.push({ code: 'missingBody' });
    return { problems, blocks: [] };
  }
  const parsed = parseBody(body);
  for (const e of parsed.errors) problems.push({ code: 'body', detail: e });
  if (lookup) problems.push(...checkQuotations(parsed.blocks, lookup));
  return { problems, blocks: parsed.blocks };
}

export interface ParsedMonth {
  /** YYYY-MM, from the header. */
  month: string;
  days: DailyText[];
  problems: MonthProblem[];
  /** Quotations checked word for word. */
  quotations: number;
}

/** The books a month file needs to be checked: its verses (BSB) and its quotations. */
export function monthBooks(source: string): { translation: string; book: string }[] {
  const out = new Map<string, { translation: string; book: string }>();
  for (const line of source.split('\n')) {
    const v = /^verse:\s*(.+)$/.exec(line.trim());
    const r = v ? parseReference(v[1]!) : null;
    if (r?.ok) out.set(`BSB/${r.reference.book}`, { translation: 'BSB', book: r.reference.book });
  }
  for (const b of citedBooks(parseBody(source.replace(/^#.*$/gm, '')).blocks))
    out.set(`${b.translation}/${b.book}`, b);
  return [...out.values()];
}

/**
 * Reads a month file. Every day of the month needs a verse and a devotional; verses must
 * exist in the BSB and quotations cited "…, BSB" must match it word for word.
 */
export function parseMonthFile(source: string, lookup: BookLookup): ParsedMonth {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const problems: MonthProblem[] = [];
  const headerAt = lines.findIndex((l) => l.trim() !== '');
  const header = headerAt >= 0 ? /^#\s+(\d{4})-(\d{2})\s*$/.exec(lines[headerAt]!.trim()) : null;
  if (!header || Number(header[2]) < 1 || Number(header[2]) > 12)
    return {
      month: '',
      days: [],
      problems: [{ code: 'noHeader', line: headerAt + 1 }],
      quotations: 0,
    };
  const year = Number(header[1]);
  const month = Number(header[2]);
  const key = `${header[1]}-${header[2]}`;

  const sections: { day: string; line: number; lines: string[] }[] = [];
  for (let i = headerAt + 1; i < lines.length; i++) {
    const m = /^##\s+(\d{4}-\d{2}-\d{2})\s*$/.exec(lines[i]!.trim());
    if (m) sections.push({ day: m[1]!, line: i + 1, lines: [] });
    else if (sections.length) sections[sections.length - 1]!.lines.push(lines[i]!);
    else if (lines[i]!.trim()) problems.push({ code: 'textBeforeFirstDay', line: i + 1 });
  }

  const days: DailyText[] = [];
  const seen = new Set<string>();
  let quotations = 0;
  for (const s of sections) {
    const at = { line: s.line, day: s.day };
    const [y, mo, d] = s.day.split('-').map(Number) as [number, number, number];
    if (y !== year || mo !== month || d < 1 || d > daysInMonth(year, month)) {
      problems.push({ code: 'dayOutsideMonth', ...at });
      continue;
    }
    if (seen.has(s.day)) {
      problems.push({ code: 'duplicateDay', ...at });
      continue;
    }
    seen.add(s.day);
    const fields: Record<string, string> = {};
    let i = 0;
    while (i < s.lines.length && s.lines[i]!.trim() === '') i++;
    for (; i < s.lines.length; i++) {
      const f = /^([a-z_]+):\s*(.*)$/.exec(s.lines[i]!.trim());
      if (!f) break;
      if (['verse', 'title', 'passage'].includes(f[1]!)) fields[f[1]!] = f[2]!.trim();
      else problems.push({ code: 'unknownField', field: f[1]!, line: s.line + i + 1, day: s.day });
    }
    const body = s.lines.slice(i).join('\n');
    const bodyLine = s.line + i + 1;

    let verse: BibleReference | undefined;
    if (!fields.verse) problems.push({ code: 'missingVerse', ...at });
    else {
      const v = parseDailyVerse(fields.verse);
      if (!v.ok) problems.push({ code: v.code, value: fields.verse, ...at });
      else if (!verseExists(v.reference, lookup('BSB', v.reference.book)))
        problems.push({ code: 'verseNotInBible', value: fields.verse, ...at });
      else verse = v.reference;
    }
    const checked = checkDevotional({ title: fields.title, passage: fields.passage, body }, lookup);
    quotations += checked.blocks.filter((b) => b.type === 'quote' && b.cite).length;
    for (const p of checked.problems) {
      if (p.code === 'body') {
        const m = /^line (\d+): (.*)$/.exec(p.detail);
        problems.push(
          m
            ? { code: 'body', detail: m[2]!, line: bodyLine + Number(m[1]) - 1, day: s.day }
            : { ...p, ...at },
        );
      } else problems.push({ ...p, ...at });
    }
    days.push({
      day: s.day,
      ...(verse ? { verse } : {}),
      ...(checked.problems.length === 0
        ? { devotional: { title: fields.title!, passage: fields.passage!, body: body.trim() } }
        : {}),
    });
  }
  for (let d = 1; d <= daysInMonth(year, month); d++) {
    const day = `${key}-${pad(d)}`;
    if (!seen.has(day)) problems.push({ code: 'missingDay', day });
  }
  problems.sort(
    (a, b) => (a.day ?? '').localeCompare(b.day ?? '') || (a.line ?? 0) - (b.line ?? 0),
  );
  return { month: key, days, problems, quotations };
}

/** A verse reference as stored in the database (content.daily_texts). */
export function verseColumns(ref: BibleReference | undefined) {
  return {
    verse_book: ref?.book ?? null,
    verse_chapter: ref?.startChapter ?? null,
    verse_start: ref?.startVerse ?? null,
    verse_end: ref ? (ref.endVerse ?? ref.startVerse ?? null) : null,
  };
}

/** A stored verse back to a reference (null when the row has none). */
export function verseFromColumns(row: {
  verse_book: string | null;
  verse_chapter: number | null;
  verse_start: number | null;
  verse_end: number | null;
}): BibleReference | null {
  if (!row.verse_book || !row.verse_chapter || !row.verse_start) return null;
  return {
    book: row.verse_book,
    startChapter: row.verse_chapter,
    startVerse: row.verse_start,
    endChapter: row.verse_chapter,
    endVerse: row.verse_end ?? row.verse_start,
  };
}

/**
 * The texts built into the app (the 366-verse list and the rotating devotionals) fill the days
 * up to this date. From the next day on, only texts uploaded from the calendar count: a day
 * with nothing uploaded has no devotional, and the verse falls back to Psalm 119:105 (D-42).
 */
export const BUILT_IN_DAILY_UNTIL = '2026-12-31';

/** True when the built-in texts still apply on this local date. */
export function builtInDailyApplies(date: Date): boolean {
  return localDateKey(date) <= BUILT_IN_DAILY_UNTIL;
}
