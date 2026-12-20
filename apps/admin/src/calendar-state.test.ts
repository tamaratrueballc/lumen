import { describe, expect, it } from 'vitest';
import { dayPlan, monthGrid, monthStats, type CalendarData } from './calendar-state';

const dev = (id: string, status: 'published' | 'in_review', date?: string) => ({
  id,
  title: id,
  passage: 'Psalm 23',
  status,
  paragraphs: [],
  ...(date ? { date } : {}),
});
const verses = Array.from({ length: 366 }, (_, i) => ({ reference: `R${i + 1}`, text: 'w' }));

describe('calendar', () => {
  it('lays out a month Monday first', () => {
    const weeks = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(weeks[0]![0]).toBeNull();
    expect(weeks[0]![1]!.getDate()).toBe(1);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it('uses the app’s rules: a dated devotional wins, the rest take turns', () => {
    const data: CalendarData = {
      devotionals: [
        dev('a', 'published'),
        dev('b', 'published'),
        dev('x', 'published', '2026-12-25'),
      ],
      verses: { status: 'published', list: verses },
    };
    const xmas = dayPlan(data, new Date(2026, 11, 25, 12));
    expect(xmas.devotional).toMatchObject({ state: 'ready', item: { id: 'x' } });
    expect(xmas.verse).toMatchObject({ state: 'ready', item: { reference: 'R360' } });
    const a = dayPlan(data, new Date(2026, 11, 20, 12)).devotional.item!.id;
    const b = dayPlan(data, new Date(2026, 11, 21, 12)).devotional.item!.id;
    expect(new Set([a, b])).toEqual(new Set(['a', 'b']));
    expect(dayPlan(data, new Date(2027, 0, 1, 12)).verse.item!.reference).toBe('R1');
  });

  it('marks unpublished texts as pending and missing ones as none', () => {
    const data: CalendarData = {
      devotionals: [dev('w', 'in_review', '2026-12-24')],
      verses: { status: 'in_review', list: verses },
    };
    const eve = dayPlan(data, new Date(2026, 11, 24, 12));
    expect(eve.devotional.state).toBe('pending');
    expect(eve.verse.state).toBe('pending');
    const other = dayPlan(data, new Date(2026, 11, 23, 12));
    expect(other.devotional.state).toBe('none');
    expect(monthStats([eve, other])).toEqual({
      devotionalReady: 0,
      devotionalPending: 1,
      verseReady: 0,
      missing: 1,
    });
    expect(dayPlan({ devotionals: [], verses: null }, new Date()).verse.state).toBe('none');
  });
});
