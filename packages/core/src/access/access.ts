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

/**
 * The free unlock of a day (D-32): with a free account, one song or one study text per day,
 * chosen by the person. `date` is their own calendar day (YYYY-MM-DD).
 */
export interface DailyUnlock {
  date: string;
  kind: 'song' | 'study';
  id: string;
}

export interface Access {
  premium: boolean;
  source: AccessSource | null;
  /** In the store's free trial. */
  trial?: boolean;
  /** Store subscription: paid until this moment (ISO). */
  expiresAt?: string | null;
  /** Invitation: valid through this day (YYYY-MM-DD); null means no end. */
  endsOn?: string | null;
  /** Recent free unlocks (yesterday onwards, as the server knows them). */
  unlocks?: DailyUnlock[];
}

export const NO_ACCESS: Access = { premium: false, source: null };

const serverAccess = z.object({
  premium: z.boolean(),
  source: z.enum(['admin', 'store', 'invitation']).nullable(),
  trial: z.boolean().optional(),
  expires_at: z.string().nullable().optional(),
  ends_on: z.string().nullable().optional(),
  unlocks: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        kind: z.enum(['song', 'study']),
        id: z.string().min(1).max(120),
      }),
    )
    .optional(),
});

const withUnlocks = (access: Access, unlocks: DailyUnlock[] | undefined): Access =>
  unlocks?.length ? { ...access, unlocks } : access;

/** The server's answer as app data; anything unexpected means no access. */
export function accessFromServer(value: unknown): Access {
  const parsed = serverAccess.safeParse(value);
  if (!parsed.success) return NO_ACCESS;
  const { premium, source, trial, expires_at, ends_on, unlocks } = parsed.data;
  if (!premium || !source) return withUnlocks(NO_ACCESS, unlocks);
  return withUnlocks(
    {
      premium: true,
      source,
      ...(trial ? { trial: true } : {}),
      ...(expires_at !== undefined ? { expiresAt: expires_at } : {}),
      ...(ends_on !== undefined ? { endsOn: ends_on } : {}),
    },
    unlocks,
  );
}

/** A remembered answer still holds now (a subscription or invitation may have ended since). */
export function accessNow(access: Access, now: Date): Access {
  const ended =
    !access.premium ||
    (!!access.expiresAt && Date.parse(access.expiresAt) <= now.getTime()) ||
    (!!access.endsOn && access.endsOn < localDateKey(now));
  return ended ? withUnlocks(NO_ACCESS, access.unlocks) : access;
}

/** The free unlock used on this day, if any. */
export function todaysUnlock(access: Access, today: Date): DailyUnlock | null {
  const key = localDateKey(today);
  return access.unlocks?.find((u) => u.date === key) ?? null;
}

/** Whether a free unlock can still be used today (members of LUMEN Plus never need one). */
export function canUnlockToday(access: Access, today: Date): boolean {
  return !access.premium && !todaysUnlock(access, today);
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
  const unlock = todaysUnlock(access, today);
  if (unlock?.kind === 'study' && unlock.id === item.id) return true;
  if (item.kind === 'devotional') return devotionalForDate(items, today)?.id === item.id;
  return false;
}

/**
 * Whether a song plays: songs the owner marks as a free sample play for everyone, and a song
 * unlocked today plays for the rest of the day.
 */
export function canPlayTrack(
  track: Pick<MusicTrack, 'id' | 'freeSample'>,
  access: Access,
  today: Date,
): boolean {
  if (access.premium || track.freeSample === true) return true;
  const unlock = todaysUnlock(access, today);
  return unlock?.kind === 'song' && unlock.id === track.id;
}
