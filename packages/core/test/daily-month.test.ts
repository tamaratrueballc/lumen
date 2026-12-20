import { describe, expect, it } from 'vitest';
import {
  parseMonthFile,
  monthBooks,
  verseColumns,
  verseFromColumns,
  type BundledBook,
} from '../src';

const PSA: BundledBook = {
  code: 'PSA',
  chapters: [
    {
      n: 46,
      v: [
        { n: 1, t: 'God is our refuge and strength, an ever-present help in times of trouble.' },
        { n: 2, t: 'Therefore we will not fear.' },
      ],
    },
  ],
};
const lookup = (translation: string, book: string) =>
  translation === 'BSB' && book === 'PSA' ? PSA : null;

const day = (
  d: number,
  quote = 'God is our refuge and strength',
) => `## 2027-02-${String(d).padStart(2, '0')}
verse: Psalm 46:1
title: A present help
passage: Psalm 46:1-3

> ${quote}
> — Psalm 46:1, BSB

When everything shakes, God does not.
`;
const month = (days: string[]) => `# 2027-02\n\n${days.join('\n')}`;
const all = Array.from({ length: 28 }, (_, i) => day(i + 1));

describe('month file', () => {
  it('reads every day of the month', () => {
    const r = parseMonthFile(month(all), lookup);
    expect(r.problems).toEqual([]);
    expect(r.month).toBe('2027-02');
    expect(r.days).toHaveLength(28);
    expect(r.quotations).toBe(28);
    expect(r.days[0]).toMatchObject({
      day: '2027-02-01',
      verse: { book: 'PSA', startChapter: 46, startVerse: 1, endVerse: 1 },
      devotional: { title: 'A present help', passage: 'Psalm 46:1-3' },
    });
    expect(monthBooks(month(all))).toEqual([{ translation: 'BSB', book: 'PSA' }]);
  });

  it('says which day and line is wrong', () => {
    const days = [...all];
    days[11] = day(12, 'God is our refuge and a very present help');
    days[19] = days[19]!.replace('verse: Psalm 46:1', 'verse: Pslam 23:1');
    days.splice(26, 1);
    const r = parseMonthFile(month(days), lookup);
    expect(r.problems.map((p) => [p.day, p.code])).toEqual([
      ['2027-02-12', 'quoteMismatch'],
      ['2027-02-20', 'badVerse'],
      ['2027-02-27', 'missingDay'],
    ]);
    expect(r.problems[0]!.line).toBeGreaterThan(1);
  });

  it('refuses a file without its month, days of another month and repeated days', () => {
    expect(parseMonthFile(all.join('\n'), lookup).problems[0]!.code).toBe('noHeader');
    const r = parseMonthFile(
      month([...all, day(28), all[0]!.replace('2027-02-01', '2027-03-01')]),
      lookup,
    );
    expect(r.problems.map((p) => p.code).sort()).toEqual(['dayOutsideMonth', 'duplicateDay']);
  });

  it('stores a verse as columns and back', () => {
    const ref = parseMonthFile(month(all), lookup).days[0]!.verse!;
    expect(verseFromColumns(verseColumns(ref))).toEqual(ref);
    expect(verseFromColumns(verseColumns(undefined))).toBeNull();
  });
});
