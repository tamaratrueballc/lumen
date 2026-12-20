import {
  builtInDailyApplies,
  dailyVerseIndex,
  devotionalForDate,
  formatReference,
  localDateKey,
  parseBody,
  verseColumns,
  verseFromColumns,
  type BibleReference,
} from '@lumen/core';

/** Built from content/ by `pnpm content:build` (tools/editorial/src/calendar.ts). */
export type ContentStatus = 'draft' | 'in_review' | 'published';
export interface CalendarDevotional {
  id: string;
  title: string;
  passage: string;
  date?: string;
  status: ContentStatus;
  paragraphs: string[];
}
export interface CalendarVerse {
  reference: string;
  text: string;
}
export interface CalendarData {
  devotionals: CalendarDevotional[];
  verses: { status: ContentStatus; list: CalendarVerse[] } | null;
}

/** ready: the app shows it that day · pending: written but not published · none: nothing. */
export type SlotState = 'ready' | 'pending' | 'none';

/** A day uploaded from the panel (content.daily_texts), or one previewed before saving. */
export interface DayRow {
  day: string;
  verse: BibleReference | null;
  devotional: { title: string; passage: string; body: string } | null;
  status: 'draft' | 'published';
}

export interface DayPlan {
  date: Date;
  key: string;
  /** The uploaded day, when there is one (it can be edited or deleted). */
  row?: DayRow;
  devotional: { state: SlotState; item?: CalendarDevotional; uploaded?: boolean };
  verse: { state: SlotState; item?: CalendarVerse; ref?: BibleReference; uploaded?: boolean };
}

/** A devotional body as plain paragraphs, to read it in the panel. */
export function bodyParagraphs(body: string): string[] {
  const plain = (runs: { t: string }[]) => runs.map((r) => r.t).join('');
  return parseBody(body).blocks.flatMap((b) =>
    b.type === 'heading'
      ? [b.text]
      : b.type === 'quote'
        ? [`“${plain(b.runs)}”${b.cite ? ` — ${b.cite}` : ''}`]
        : b.type === 'list'
          ? b.items.map((i) => `• ${plain(i)}`)
          : [plain(b.runs)],
  );
}

/**
 * What the app will show on a day, with the app’s own rules: a devotional written for that
 * date wins, otherwise the undated ones take turns; the verse is the line for that calendar
 * day. Only published texts count as ready; a text not yet published is “pending”.
 */
export function dayPlan(data: CalendarData, date: Date, row?: DayRow): DayPlan {
  const key = localDateKey(date);
  const plan = fallbackPlan(data, date, key);
  if (!row) return plan;
  const state: SlotState = row.status === 'published' ? 'ready' : 'pending';
  return {
    ...plan,
    row,
    ...(row.devotional
      ? {
          devotional: {
            state,
            uploaded: true,
            item: {
              id: `day-${key}`,
              title: row.devotional.title,
              passage: row.devotional.passage,
              status: row.status,
              paragraphs: bodyParagraphs(row.devotional.body),
            },
          },
        }
      : {}),
    ...(row.verse
      ? {
          verse: {
            state,
            uploaded: true,
            ref: row.verse,
            item: { reference: formatReference(row.verse), text: '' },
          },
        }
      : {}),
  };
}

/** The app's built-in texts for a day: the 366-verse list and the devotionals in rotation. */
function fallbackPlan(data: CalendarData, date: Date, key: string): DayPlan {
  // D-42: from 2027 only uploaded texts count.
  if (!builtInDailyApplies(date))
    return { date, key, devotional: { state: 'none' }, verse: { state: 'none' } };
  const published = data.devotionals
    .filter((d) => d.status === 'published')
    .map((d) => ({ ...d, kind: 'devotional' as const }));
  const pick = devotionalForDate(published, date);
  const waiting = data.devotionals.find((d) => d.status !== 'published' && d.date === key);
  const devotional: DayPlan['devotional'] =
    pick && pick.date === key
      ? { state: 'ready', item: pick }
      : waiting
        ? { state: 'pending', item: waiting }
        : pick
          ? { state: 'ready', item: pick }
          : { state: 'none' };

  const line = data.verses?.list[dailyVerseIndex(date)];
  const verse: DayPlan['verse'] =
    !data.verses || !line
      ? { state: 'none' }
      : data.verses.status === 'published'
        ? { state: 'ready', item: line }
        : { state: 'pending', item: line };

  return { date, key, devotional, verse };
}

/** The weeks of a month, Monday first; days outside the month are null. */
export function monthGrid(year: number, month: number): (Date | null)[][] {
  const first = new Date(year, month, 1, 12);
  const days = new Date(year, month + 1, 0, 12).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (Date | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d, 12));
  while (cells.length % 7) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export interface MonthStats {
  devotionalReady: number;
  devotionalPending: number;
  verseReady: number;
  /** Days where the devotional or the verse is missing altogether. */
  missing: number;
}

export function monthStats(plans: readonly DayPlan[]): MonthStats {
  const s: MonthStats = { devotionalReady: 0, devotionalPending: 0, verseReady: 0, missing: 0 };
  for (const p of plans) {
    if (p.devotional.state === 'ready') s.devotionalReady++;
    if (p.devotional.state === 'pending') s.devotionalPending++;
    if (p.verse.state === 'ready') s.verseReady++;
    if (p.devotional.state === 'none' || p.verse.state === 'none') s.missing++;
  }
  return s;
}

interface StoredDay {
  day: string;
  verse_book: string | null;
  verse_chapter: number | null;
  verse_start: number | null;
  verse_end: number | null;
  devotional_title: string | null;
  devotional_passage: string | null;
  devotional_body: string | null;
  status: string;
}

/** A database row → a calendar day. */
export function dayFromStored(row: StoredDay): DayRow {
  return {
    day: row.day,
    verse: verseFromColumns(row),
    devotional:
      row.devotional_title && row.devotional_passage && row.devotional_body
        ? {
            title: row.devotional_title,
            passage: row.devotional_passage,
            body: row.devotional_body,
          }
        : null,
    status: row.status === 'published' ? 'published' : 'draft',
  };
}

/** A calendar day → what the database stores. */
export function storedFromDay(day: DayRow): StoredDay & { status: 'draft' | 'published' } {
  return {
    day: day.day,
    ...verseColumns(day.verse ?? undefined),
    devotional_title: day.devotional?.title ?? null,
    devotional_passage: day.devotional?.passage ?? null,
    devotional_body: day.devotional?.body ?? null,
    status: day.status,
  };
}
