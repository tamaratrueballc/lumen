import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  localDateKey,
  parseBody,
  parseReference,
  verseFromColumns,
  type BibleReference,
  type EditorialItem,
} from '@lumen/core';
import { supabase } from '@/lib/supabase';

/**
 * Daily texts (D-41): the verse of the day and the devotional uploaded for each date from the
 * admin panel's calendar. Published days around today are kept on the device, so Today works
 * without a connection. A day with nothing uploaded uses the texts built into the app.
 */
export interface DailyTextRow {
  day: string;
  verse_book: string | null;
  verse_chapter: number | null;
  verse_start: number | null;
  verse_end: number | null;
  devotional_title: string | null;
  devotional_passage: string | null;
  devotional_body: string | null;
}

/** Days kept: a week back (for a phone whose date is behind) and five weeks ahead. */
const BACK_DAYS = 7;
const AHEAD_DAYS = 35;

function shift(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

async function fetchDailyTexts(): Promise<DailyTextRow[]> {
  if (!supabase) return [];
  const now = new Date();
  const { data, error } = await supabase
    .schema('content')
    .from('daily_texts')
    .select(
      'day, verse_book, verse_chapter, verse_start, verse_end, devotional_title, devotional_passage, devotional_body',
    )
    .eq('status', 'published')
    .gte('day', localDateKey(shift(now, -BACK_DAYS)))
    .lte('day', localDateKey(shift(now, AHEAD_DAYS)))
    .order('day');
  if (error) throw error;
  return data as DailyTextRow[];
}

interface DailyTextsState {
  rows: DailyTextRow[];
  setRows: (rows: DailyTextRow[]) => void;
}

export const useDailyTextsStore = create<DailyTextsState>()(
  persist(
    (set) => ({
      rows: [],
      setRows: (rows) => set({ rows }),
    }),
    { name: 'lumen.daily-texts', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** Refreshes the days when there is a backend and a connection. */
export function useSyncDailyTexts() {
  const query = useQuery({
    queryKey: ['daily-texts'],
    queryFn: fetchDailyTexts,
    enabled: !!supabase,
  });
  const setRows = useDailyTextsStore((s) => s.setRows);
  useEffect(() => {
    if (query.data) setRows(query.data);
  }, [query.data, setRows]);
  return query;
}

export const dailyItemId = (day: string) => `day-${day}`;

/** The uploaded verse for a date, if any. */
export function dailyVerseRef(rows: readonly DailyTextRow[], date: Date): BibleReference | null {
  const row = rows.find((r) => r.day === localDateKey(date));
  return row ? verseFromColumns(row) : null;
}

/** An uploaded devotional shaped like a built-in one, so the same screens show it. */
export function dailyDevotionalItem(row: DailyTextRow): EditorialItem | undefined {
  if (!row.devotional_title || !row.devotional_passage || !row.devotional_body) return undefined;
  const passage = parseReference(row.devotional_passage);
  if (!passage.ok) return undefined;
  return {
    id: dailyItemId(row.day),
    kind: 'devotional',
    title: row.devotional_title,
    summary: '',
    passage: passage.reference,
    author: '',
    reviewer: '',
    reviewedAt: '',
    review: 'approved',
    sources: [],
    themes: [],
    date: row.day,
    blocks: parseBody(row.devotional_body).blocks,
  };
}

/** The uploaded devotional for a date, if any. */
export function dailyDevotional(rows: readonly DailyTextRow[], date: Date) {
  const row = rows.find((r) => r.day === localDateKey(date));
  return row ? dailyDevotionalItem(row) : undefined;
}

/** An uploaded devotional by its id (`day-YYYY-MM-DD`), from the days kept on the device. */
export function useDailyItem(id: string | undefined): EditorialItem | undefined {
  const rows = useDailyTextsStore((s) => s.rows);
  if (!id?.startsWith('day-')) return undefined;
  const row = rows.find((r) => dailyItemId(r.day) === id);
  return row ? dailyDevotionalItem(row) : undefined;
}
