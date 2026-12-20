import { z } from 'zod';
import type { Access } from '../access/access';
import type { EditorialBlock } from '../editorial/format';
import { EDITORIAL_STATUSES, type EditorialStatus } from '../editorial/format';
import { parseBody, parseFrontMatter } from '../editorial/markdown';

/**
 * The Psalms journey (D-34): 150 days, one psalm a day. Day N is Psalm N. Each day has a short
 * introduction and a question for the journal, written as Markdown in `content/journeys/psalms/`
 * and reviewed by a person before it is published, like the rest of Study (D-25). Progress is
 * the reader's own and never leaves their device or account.
 */
export const JOURNEY_DAYS = 150;
/** The first days are free for everyone; the rest come with LUMEN Plus. */
export const JOURNEY_FREE_DAYS = 7;

export interface JourneyDay {
  /** 1–150; also the psalm. */
  day: number;
  title: string;
  /** The question offered for the journal. */
  prompt: string;
  author: string;
  reviewer: string;
  reviewedAt: string;
  review: 'approved' | 'edited';
  aiDrafted?: true;
  /** Still waiting for review: shown in development builds only. */
  pending?: true;
  blocks: EditorialBlock[];
}

export interface JourneyBundle {
  formatVersion: 1;
  /** True when drafts waiting for review are included: never released. */
  includesPending: boolean;
  days: JourneyDay[];
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date written YYYY-MM-DD');

const metaSchema = z
  .object({
    journey: z.literal('psalms'),
    day: z.coerce.number().int().min(1).max(JOURNEY_DAYS),
    title: z.string().min(3).max(80),
    prompt: z.string().min(10).max(200),
    author: z.string().min(2),
    reviewer: z.string().optional(),
    reviewed_at: isoDate.optional(),
    review: z.enum(['approved', 'edited']).default('approved'),
    status: z.enum(EDITORIAL_STATUSES),
    drafted_with: z.enum(['person', 'ai']).default('person'),
  })
  .strict();

/** The file name every day must have: `psalm-023.md`. */
export const journeyFileName = (day: number) => `psalm-${String(day).padStart(3, '0')}`;

export function parseJourneyFile(
  id: string,
  source: string,
): { ok: true; day: JourneyDay; status: EditorialStatus } | { ok: false; errors: string[] } {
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
  if (id !== journeyFileName(meta.day))
    errors.push(`day ${meta.day} must be in a file named ${journeyFileName(meta.day)}.md`);
  if (meta.drafted_with === 'ai' && !meta.reviewer)
    errors.push('reviewer: an AI-assisted draft must name the person who will review it');
  if (meta.status === 'published') {
    if (!meta.reviewer) errors.push('reviewer: is required to publish');
    if (!meta.reviewed_at) errors.push('reviewed_at: is required to publish');
    if (meta.reviewer && meta.reviewer.trim() === meta.author.trim())
      errors.push('reviewer: must be a different person from the author');
  }
  const body = parseBody(fm.body, fm.bodyLine);
  errors.push(...body.errors);
  if (body.blocks.some((b) => b.type === 'quote'))
    errors.push('quotations are not used in the journey: the reader opens the psalm itself');
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    status: meta.status,
    day: {
      day: meta.day,
      title: meta.title,
      prompt: meta.prompt,
      author: meta.author,
      reviewer: meta.reviewer ?? '',
      reviewedAt: meta.reviewed_at ?? '',
      review: meta.review,
      ...(meta.drafted_with === 'ai' ? { aiDrafted: true as const } : {}),
      ...(meta.status === 'in_review' ? { pending: true as const } : {}),
      blocks: body.blocks,
    },
  };
}

/** Days finished, as `{ [day]: YYYY-MM-DD }`. */
export type JourneyProgress = Readonly<Record<number, string>>;

/** The day to suggest: the first one not finished yet (150 when all are done). */
export function suggestedJourneyDay(progress: JourneyProgress): number {
  for (let d = 1; d <= JOURNEY_DAYS; d++) if (!progress[d]) return d;
  return JOURNEY_DAYS;
}

export const journeyDaysDone = (progress: JourneyProgress) =>
  Object.keys(progress).filter((d) => {
    const n = Number(d);
    return Number.isInteger(n) && n >= 1 && n <= JOURNEY_DAYS;
  }).length;

export const canOpenJourneyDay = (day: number, access: Pick<Access, 'premium'>) =>
  day <= JOURNEY_FREE_DAYS || access.premium;
