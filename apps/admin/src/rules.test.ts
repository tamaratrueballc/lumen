import { describe, expect, it } from 'vitest';
import { panelLanguage } from './i18n';
import { lyricsProblem, missingForPublish, today } from './rules';

describe('admin rules', () => {
  it('lists what a song needs before publishing', () => {
    expect(
      missingForPublish({ audio_key: null, duration_seconds: null, licence: 'unverified' }, 0),
    ).toEqual(['audio', 'passage', 'licence']);
    expect(
      missingForPublish(
        { audio_key: 'songs/x/a.mp3', duration_seconds: 300, licence: 'verified' },
        1,
      ),
    ).toEqual([]);
  });

  it('checks lyrics with the app parser', () => {
    expect(lyricsProblem('[Verse]\nThe Lord is my shepherd')).toBeNull();
    expect(lyricsProblem('Line\n[Chorus]\nMore')).toMatch(/own section/);
  });

  it('writes today as a date and picks the panel language', () => {
    expect(today(new Date(2026, 11, 16, 23, 30))).toBe('2026-12-16');
    expect(panelLanguage(['es-ES', 'en'])).toBe('es');
    expect(panelLanguage(['en-GB'])).toBe('en');
  });
});
