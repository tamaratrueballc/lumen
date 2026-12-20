import { z } from 'zod';

/**
 * My daily moment (D-38): a few small things to do each day, at one's own pace. Only today's
 * ticks are kept: no history, no streaks, nothing to lose.
 */
export const MOMENT_ACTIVITIES = ['read', 'listen', 'pray', 'write'] as const;
export type MomentActivity = (typeof MOMENT_ACTIVITIES)[number];

export const reminderTimeSchema = z.object({
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
});
export type ReminderTime = z.infer<typeof reminderTimeSchema>;

export const DEFAULT_REMINDER: ReminderTime = { hour: 8, minute: 0 };
/** How far the − and + buttons move the reminder. */
export const REMINDER_STEP_MINUTES = 15;

/** The chosen activities, always in the app's order and without repeats. */
export function normaliseActivities(list: readonly string[]): MomentActivity[] {
  return MOMENT_ACTIVITIES.filter((a) => list.includes(a));
}

export function toggleActivity(
  list: readonly MomentActivity[],
  activity: MomentActivity,
): MomentActivity[] {
  return list.includes(activity)
    ? list.filter((a) => a !== activity)
    : normaliseActivities([...list, activity]);
}

/** Ticks for one day; on another day it counts as nothing done. */
export interface MomentDay {
  date: string;
  done: MomentActivity[];
}

export function doneOn(day: MomentDay | null, dateKey: string, chosen: readonly MomentActivity[]) {
  if (!day || day.date !== dateKey) return [];
  return chosen.filter((a) => day.done.includes(a));
}

export function markDone(
  day: MomentDay | null,
  dateKey: string,
  activity: MomentActivity,
  done: boolean,
): MomentDay {
  const today = day && day.date === dateKey ? day.done : [];
  const next = done ? [...today, activity] : today.filter((a) => a !== activity);
  return { date: dateKey, done: normaliseActivities(next) };
}

/** Moves the reminder by whole steps, wrapping round midnight. */
export function shiftReminder(time: ReminderTime, steps: number): ReminderTime {
  const day = 24 * 60;
  const total =
    (((time.hour * 60 + time.minute + steps * REMINDER_STEP_MINUTES) % day) + day) % day;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}
