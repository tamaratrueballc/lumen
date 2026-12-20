import { describe, expect, it } from 'vitest';
import { doneOn, markDone, normaliseActivities, shiftReminder, toggleActivity } from '../src';

describe('my daily moment', () => {
  it('keeps activities in order, once each', () => {
    expect(normaliseActivities(['write', 'read', 'read', 'nope'])).toEqual(['read', 'write']);
    expect(toggleActivity(['pray'], 'read')).toEqual(['read', 'pray']);
    expect(toggleActivity(['read', 'pray'], 'read')).toEqual(['pray']);
  });

  it('counts only today, with no history', () => {
    let day = markDone(null, '2026-12-20', 'pray', true);
    day = markDone(day, '2026-12-20', 'read', true);
    expect(doneOn(day, '2026-12-20', ['read', 'pray', 'write'])).toEqual(['read', 'pray']);
    expect(doneOn(day, '2026-12-20', ['read'])).toEqual(['read']);
    expect(doneOn(day, '2026-12-21', ['read', 'pray'])).toEqual([]);
    expect(markDone(day, '2026-12-21', 'write', true)).toEqual({
      date: '2026-12-21',
      done: ['write'],
    });
    expect(markDone(day, '2026-12-20', 'read', false).done).toEqual(['pray']);
  });

  it('moves the reminder in 15-minute steps round the clock', () => {
    expect(shiftReminder({ hour: 8, minute: 0 }, 1)).toEqual({ hour: 8, minute: 15 });
    expect(shiftReminder({ hour: 0, minute: 0 }, -1)).toEqual({ hour: 23, minute: 45 });
    expect(shiftReminder({ hour: 23, minute: 50 }, 1)).toEqual({ hour: 0, minute: 5 });
  });
});
