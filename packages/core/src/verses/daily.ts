import { z } from 'zod';
import { parseReference, type BibleReference } from '../bible/reference';
import { EDITORIAL_STATUSES, type EditorialStatus } from '../editorial/format';
import { parseFrontMatter } from '../editorial/markdown';

/**
 * Verse of the day (D-36): a list of 366 references chosen by people, one per calendar day,
 * reviewed before it is published (D-25). Only references: the words always come from the
 * Bible translation the reader has chosen, unchanged.
 */
export const DAILY_VERSE_DAYS = 366;
/** Longest passage shown as a verse of the day. */
export const DAILY_VERSE_MAX_VERSES = 4;

export interface DailyVerseBundle {
  formatVersion: 1;
  /** True while the list waits for review: never released. */
  includesPending: boolean;
  aiDrafted?: true;
  references: BibleReference[];
}

const metaSchema = z
  .object({
    list: z.literal('verse-of-the-day'),
    author: z.string().min(2),
    reviewer: z.string().optional(),
    reviewed_at: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    review: z.enum(['approved', 'edited']).default('approved'),
    status: z.enum(EDITORIAL_STATUSES),
    drafted_with: z.enum(['person', 'ai']).default('person'),
  })
  .strict();

export function parseDailyVerses(
  source: string,
):
  | { ok: true; status: EditorialStatus; aiDrafted: boolean; references: BibleReference[] }
  | { ok: false; errors: string[] } {
  const fm = parseFrontMatter(source);
  if (!fm.ok) return { ok: false, errors: [fm.error] };
  const checked = metaSchema.safeParse(fm.meta);
  if (!checked.success)
    return {
      ok: false,
      errors: checked.error.issues.map(
        (i) => `${i.path.join('.') || 'front matter'}: ${i.message}`,
      ),
    };
  const meta = checked.data;
  const errors: string[] = [];
  if (meta.drafted_with === 'ai' && !meta.reviewer)
    errors.push('reviewer: an AI-assisted draft must name the person who will review it');
  if (meta.status === 'published') {
    if (!meta.reviewer) errors.push('reviewer: is required to publish');
    if (!meta.reviewed_at) errors.push('reviewed_at: is required to publish');
    if (meta.reviewer && meta.reviewer.trim() === meta.author.trim())
      errors.push('reviewer: must be a different person from the author');
  }

  const references: BibleReference[] = [];
  const seen = new Map<string, number>();
  fm.body.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const at = `line ${fm.bodyLine + i}`;
    const r = parseReference(line);
    if (!r.ok) {
      errors.push(`${at}: "${line}" is not a valid reference`);
      return;
    }
    const ref = r.reference;
    if (ref.startVerse === undefined || ref.startChapter !== ref.endChapter) {
      errors.push(`${at}: "${line}" must be verses within one chapter`);
      return;
    }
    const count = (ref.endVerse ?? ref.startVerse) - ref.startVerse + 1;
    if (count > DAILY_VERSE_MAX_VERSES)
      errors.push(`${at}: "${line}" is longer than ${DAILY_VERSE_MAX_VERSES} verses`);
    const key = `${ref.book}.${ref.startChapter}.${ref.startVerse}`;
    const other = seen.get(key);
    if (other) errors.push(`${at}: "${line}" is also on line ${other}`);
    else seen.set(key, fm.bodyLine + i);
    references.push(ref);
  });
  if (references.length !== DAILY_VERSE_DAYS)
    errors.push(`the list has ${references.length} references; it needs ${DAILY_VERSE_DAYS}`);
  if (errors.length) return { ok: false, errors };
  return { ok: true, status: meta.status, aiDrafted: meta.drafted_with === 'ai', references };
}

const DAYS_BEFORE_MONTH = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];

/**
 * The line for a calendar day, counted as in a leap year: 29 February is line 60, and
 * 1 March is always line 61, so each date keeps its verse every year.
 */
export const dailyVerseIndex = (date: Date) =>
  DAYS_BEFORE_MONTH[date.getMonth()]! + date.getDate() - 1;

export function dailyVerseFor(bundle: DailyVerseBundle, date: Date): BibleReference | null {
  return bundle.references[dailyVerseIndex(date)] ?? null;
}
