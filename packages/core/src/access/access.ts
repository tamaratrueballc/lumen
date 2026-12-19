import { z } from 'zod';
import type { EditorialItem } from '../editorial/format';
import { devotionalForDate, localDateKey } from '../editorial/select';
import type { MusicTrack } from '../music/track';

/**
 * Who may use the paid part of LUMEN (D-30). Reading the Bible, search, highlights, notes and
 * the journal are free for everyone and never ask for this. Songs, explanations and the
 * devotional archive need access, which comes from a store subscription, an invitation from
 * the owner, or being an admin. The server decides (`ops.my_access()`); the app keeps the last
 * answer so it also works offline.
 */
export type AccessSource = 'admin' | 'store' | 'invitation';

export interface Access {
  premium: boolean;
  source: AccessSource | null;
  /** In the store's free trial. */
  trial?: boolean;
  /** Store subscription: paid until this moment (ISO). */
  expiresAt?: string | null;
  /** Invitation: valid through this day (YYYY-MM-DD); null means no end. */
  endsOn?: string | null;
}

export const NO_ACCESS: Access = { premium: false, source: null };

const serverAccess = z.object({
  premium: z.boolean(),
  source: z.enum(['admin', 'store', 'invitation']).nullable(),
  trial: z.boolean().optional(),
  expires_at: z.string().nullable().optional(),
  ends_on: z.string().nullable().optional(),
});

/** The server's answer as app data; anything unexpected means no access. */
export function accessFromServer(value: unknown): Access {
  const parsed = serverAccess.safeParse(value);
  if (!parsed.success || !parsed.data.premium || !parsed.data.source) return NO_ACCESS;
  const { source, trial, expires_at, ends_on } = parsed.data;
  return {
    premium: true,
    source,
    ...(trial ? { trial: true } : {}),
    ...(expires_at !== undefined ? { expiresAt: expires_at } : {}),
    ...(ends_on !== undefined ? { endsOn: ends_on } : {}),
  };
}

/** A remembered answer still holds now (a subscription or invitation may have ended since). */
export function accessNow(access: Access, now: Date): Access {
  if (!access.premium) return NO_ACCESS;
  if (access.expiresAt && Date.parse(access.expiresAt) <= now.getTime()) return NO_ACCESS;
  if (access.endsOn && access.endsOn < localDateKey(now)) return NO_ACCESS;
  return access;
}

/**
 * Whether an explanation, introduction or devotional opens: book introductions and the
 * devotional of the day are free for everyone, as a sample.
 */
export function canOpenEditorial(
  item: EditorialItem,
  access: Access,
  today: Date,
  items: readonly EditorialItem[],
): boolean {
  if (access.premium || item.kind === 'introduction') return true;
  if (item.kind === 'devotional') return devotionalForDate(items, today)?.id === item.id;
  return false;
}

/** Whether a song plays: songs the owner marks as a free sample play for everyone. */
export function canPlayTrack(track: Pick<MusicTrack, 'freeSample'>, access: Access): boolean {
  return access.premium || track.freeSample === true;
}
