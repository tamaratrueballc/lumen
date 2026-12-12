import { describe, expect, it } from 'vitest';
import { formatDuration, parseLyrics, parseMusicFile } from '../src';

const file = (
  extra = '',
  body = '[Verse 1]\nThe Lord is my shepherd\nI shall not want\n\n[Chorus]\nHe restores my soul',
) => `---
title: My Shepherd
artist: Echoes of the Psalms
passage: Psalm 23
audio: my-shepherd.m4a
duration: 4:05
status: published
rights_holder: Echoes of the Psalms
licence_source: Own recording made with a plan that grants commercial use
licence: unverified
${extra}---
${body}
`;

describe('music files', () => {
  it('reads a track with its lyrics', () => {
    const r = parseMusicFile('my-shepherd', file());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.track.passage).toMatchObject({ book: 'PSA', startChapter: 23 });
    expect(r.track.duration).toBe(245);
    expect(r.track.unverified).toBe(true);
    expect(r.track.lyrics).toEqual([
      { label: 'Verse 1', lines: ['The Lord is my shepherd', 'I shall not want'] },
      { label: 'Chorus', lines: ['He restores my soul'] },
    ]);
  });

  it('needs who verified the licence, and when', () => {
    const r = parseMusicFile(
      'my-shepherd',
      file().replace('licence: unverified', 'licence: verified'),
    );
    expect(r.ok).toBe(false);
    const ok = parseMusicFile(
      'my-shepherd',
      file('licence_verified_by: Paul\nlicence_verified_at: 2026-12-12\n').replace(
        'licence: unverified',
        'licence: verified',
      ),
    );
    expect(ok.ok && ok.track.unverified).toBe(undefined);
  });

  it('reports bad fields and lyrics instead of guessing', () => {
    const r = parseMusicFile('My Song', file('demo: true\n', 'Line\n[Chorus]\nMore'));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.join('\n')).toMatch(/file name/);
    expect(r.errors.join('\n')).toMatch(/DEMO/);
    expect(r.errors.join('\n')).toMatch(/own section/);
    expect(parseMusicFile('x', file().replace('4:05', '4m')).ok).toBe(false);
    expect(parseMusicFile('x', file().replace('Psalm 23', 'Psalm 999')).ok).toBe(false);
  });

  it('formats durations and allows songs without lyrics', () => {
    expect(formatDuration(65.9)).toBe('1:05');
    expect(formatDuration(Number.NaN)).toBe('0:00');
    expect(parseLyrics('').sections).toEqual([]);
  });
});
