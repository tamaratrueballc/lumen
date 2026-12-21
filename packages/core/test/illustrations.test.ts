import { describe, expect, it } from 'vitest';
import { ILLUSTRATIONS, illustrationFor, isIllustration, songIllustration } from '../src';

const psalm = (n: number) => ({ book: 'PSA', startChapter: n, endChapter: n });

describe('song illustrations (D-43)', () => {
  it('uses the chosen one, then the psalm’s, then a stable one from the id', () => {
    expect(songIllustration({ id: 'a', illustration: 'harp', passage: psalm(23) })).toBe('harp');
    expect(songIllustration({ id: 'a', passage: psalm(23) })).toBe('shepherd');
    expect(songIllustration({ id: 'a', passage: psalm(119) })).toBe('lamp');
    const pick = songIllustration({ id: 'song-77', passage: psalm(77) });
    expect(ILLUSTRATIONS).toContain(pick);
    expect(illustrationFor('song-77')).toBe(pick);
  });

  it('knows its names', () => {
    expect(isIllustration('stars')).toBe(true);
    expect(isIllustration('sun')).toBe(false);
  });
});
