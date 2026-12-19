import { describe, expect, it } from 'vitest';
import {
  NO_ACCESS,
  accessFromServer,
  accessNow,
  canOpenEditorial,
  canPlayTrack,
  canUnlockToday,
  PLANS,
  formatPlanPrice,
  todaysUnlock,
  devotionalForDate,
  type EditorialItem,
} from '../src';

const item = (over: Partial<EditorialItem>): EditorialItem => ({
  id: 'x',
  kind: 'explanation',
  title: 'T',
  summary: 'S',
  passage: { book: 'JHN', startChapter: 3, endChapter: 3 },
  author: 'A',
  reviewer: 'R',
  reviewedAt: '2026-12-01',
  review: 'approved',
  sources: [],
  themes: [],
  blocks: [],
  ...over,
});

describe('access from the server', () => {
  it('reads each source', () => {
    expect(accessFromServer({ premium: true, source: 'admin' })).toEqual({
      premium: true,
      source: 'admin',
    });
    expect(
      accessFromServer({
        premium: true,
        source: 'store',
        store: 'test',
        trial: true,
        expires_at: '2026-12-26T10:00:00Z',
      }),
    ).toEqual({ premium: true, source: 'store', trial: true, expiresAt: '2026-12-26T10:00:00Z' });
    expect(accessFromServer({ premium: true, source: 'invitation', ends_on: null })).toEqual({
      premium: true,
      source: 'invitation',
      endsOn: null,
    });
  });

  it('treats anything unexpected as no access', () => {
    expect(accessFromServer(null)).toEqual(NO_ACCESS);
    expect(accessFromServer({ premium: 'yes', source: 'admin' })).toEqual(NO_ACCESS);
    expect(accessFromServer({ premium: true, source: 'friend' })).toEqual(NO_ACCESS);
    expect(accessFromServer({ premium: false, source: null })).toEqual(NO_ACCESS);
  });

  it('lets a remembered answer run out', () => {
    const now = new Date(2026, 11, 20, 12);
    const store = { premium: true, source: 'store' as const, expiresAt: '2026-12-20T10:00:00Z' };
    expect(accessNow(store, now)).toEqual(NO_ACCESS);
    expect(accessNow({ ...store, expiresAt: '2027-01-20T10:00:00Z' }, now)).toEqual({
      ...store,
      expiresAt: '2027-01-20T10:00:00Z',
    });
    const invite = { premium: true, source: 'invitation' as const, endsOn: '2026-12-20' };
    expect(accessNow(invite, now).premium).toBe(true);
    expect(accessNow({ ...invite, endsOn: '2026-12-19' }, now)).toEqual(NO_ACCESS);
    expect(accessNow({ ...invite, endsOn: null }, now).premium).toBe(true);
  });
});

describe('what opens without a subscription', () => {
  const today = new Date(2026, 11, 20);
  const dev1 = item({ id: 'd1', kind: 'devotional' });
  const dev2 = item({ id: 'd2', kind: 'devotional' });
  const intro = item({ id: 'i', kind: 'introduction' });
  const explanation = item({ id: 'e' });
  const all = [dev1, dev2, intro, explanation];
  const ofToday = devotionalForDate(all, today)!;
  const other = ofToday.id === 'd1' ? dev2 : dev1;

  it('opens book introductions and the devotional of the day', () => {
    expect(canOpenEditorial(intro, NO_ACCESS, today, all)).toBe(true);
    expect(canOpenEditorial(ofToday, NO_ACCESS, today, all)).toBe(true);
  });

  it('keeps explanations and other devotionals for subscribers', () => {
    expect(canOpenEditorial(explanation, NO_ACCESS, today, all)).toBe(false);
    expect(canOpenEditorial(other, NO_ACCESS, today, all)).toBe(false);
    const plus = { premium: true, source: 'invitation' as const };
    expect(canOpenEditorial(explanation, plus, today, all)).toBe(true);
    expect(canOpenEditorial(other, plus, today, all)).toBe(true);
  });

  it('plays free samples for everyone and other songs for subscribers', () => {
    expect(canPlayTrack({ id: 's', freeSample: true }, NO_ACCESS, today)).toBe(true);
    expect(canPlayTrack({ id: 's' }, NO_ACCESS, today)).toBe(false);
    expect(canPlayTrack({ id: 's' }, { premium: true, source: 'admin' }, today)).toBe(true);
  });

  it('opens the one song or study text unlocked today, and only today', () => {
    const song = {
      ...NO_ACCESS,
      unlocks: [{ date: '2026-12-20', kind: 'song' as const, id: 's' }],
    };
    expect(canPlayTrack({ id: 's' }, song, today)).toBe(true);
    expect(canPlayTrack({ id: 't' }, song, today)).toBe(false);
    expect(canPlayTrack({ id: 's' }, song, new Date(2026, 11, 21))).toBe(false);
    expect(canUnlockToday(song, today)).toBe(false);
    expect(canUnlockToday(song, new Date(2026, 11, 21))).toBe(true);
    expect(canUnlockToday({ premium: true, source: 'admin' }, today)).toBe(false);
    const study = {
      ...NO_ACCESS,
      unlocks: [{ date: '2026-12-20', kind: 'study' as const, id: 'e' }],
    };
    expect(canOpenEditorial(explanation, study, today, all)).toBe(true);
    expect(canOpenEditorial(other, study, today, all)).toBe(false);
    expect(todaysUnlock(study, today)?.id).toBe('e');
  });

  it('keeps unlocks from the server, also without LUMEN Plus', () => {
    const unlocks = [{ date: '2026-12-20', kind: 'study', id: 'e' }];
    expect(accessFromServer({ premium: false, source: null, unlocks })).toEqual({
      ...NO_ACCESS,
      unlocks,
    });
    expect(accessFromServer({ premium: false, source: null, unlocks: [] })).toEqual(NO_ACCESS);
    expect(
      accessFromServer({
        premium: false,
        source: null,
        unlocks: [{ date: 'x', kind: 'song', id: 's' }],
      }),
    ).toEqual(NO_ACCESS);
  });
});

describe('plans', () => {
  it('offers the yearly plan a third cheaper than paying monthly', () => {
    const yearly = PLANS.find((p) => p.id === 'yearly')!;
    expect(yearly.price).toBe(3999);
    expect(yearly.savingPercent).toBe(33);
    expect(yearly.perMonth).toBe(333);
    expect(PLANS.find((p) => p.id === 'monthly')!.price).toBe(499);
    expect(formatPlanPrice(3999, 'en')).toBe('€39.99');
    expect(formatPlanPrice(3999, 'es').replace(/\s/g, ' ')).toBe('39,99 €');
  });
});
