import { describe, expect, it } from 'vitest';
import { checkBookAvailability, PROTESTANT_CANON } from '../src';

const BSB = new Set(PROTESTANT_CANON);
const WEB = new Set([...PROTESTANT_CANON, 'TOB', 'SIR']);

describe('checkBookAvailability', () => {
  it('has 66 books in the Protestant canon', () => {
    expect(PROTESTANT_CANON).toHaveLength(66);
  });
  it('allows books in the active translation', () => {
    expect(checkBookAvailability({ book: 'JHN' }, BSB)).toEqual({ available: true });
  });
  it('explains deuterocanonical books missing from the active translation', () => {
    expect(
      checkBookAvailability(
        { book: 'TOB' },
        BSB,
        new Map([
          ['WEB', WEB],
          ['BSB', BSB],
        ]),
      ),
    ).toEqual({
      available: false,
      reason: 'not_in_translation',
      alternatives: ['WEB'],
    });
  });
  it('rejects unknown books', () => {
    expect(checkBookAvailability({ book: 'XYZ' }, BSB).available).toBe(false);
  });
});
