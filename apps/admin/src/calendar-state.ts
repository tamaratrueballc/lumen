import { dailyVerseIndex, devotionalForDate, localDateKey } from '@lumen/core';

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

export interface DayPlan {
  date: Date;
  key: string;
  devotional: { state: SlotState; item?: CalendarDevotional };
  verse: { state: SlotState; item?: CalendarVerse };
}

/**
 * What the app will show on a day, with the app’s own rules: a devotional written for that
 * date wins, otherwise the undated ones take turns; the verse is the line for that calendar
 * day. Only published texts count as ready; a text not yet published is “pending”.
 */
export function dayPlan(data: CalendarData, date: Date): DayPlan {
  const key = localDateKey(date);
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
