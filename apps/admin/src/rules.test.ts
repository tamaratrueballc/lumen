import { describe, expect, it } from 'vitest';
import { panelLanguage } from './i18n';
import {
  formatCueTime,
  invitationProblem,
  lyricsProblem,
  missingForPublish,
  normaliseEmail,
  today,
} from './rules';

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

  it('checks invitations before saving them', () => {
    const now = new Date(2026, 11, 19, 10);
    expect(normaliseEmail('  Friend@Example.COM ')).toBe('friend@example.com');
    expect(invitationProblem('friend@example.com', '', now)).toBeNull();
    expect(invitationProblem('Friend@Example.com', '2027-06-30', now)).toBeNull();
    expect(invitationProblem('friend@example.com', '2026-12-19', now)).toBeNull();
    expect(invitationProblem('not-an-email', '', now)).toBe('email');
    expect(invitationProblem('friend@example.com', '30/06/2027', now)).toBe('date');
    expect(invitationProblem('friend@example.com', '2027-02-30', now)).toBe('date');
    expect(invitationProblem('friend@example.com', '2026-12-18', now)).toBe('past');
  });
});

describe('formatCueTime', () => {
  it('shows minutes, seconds and tenths', () => {
    expect(formatCueTime(0)).toBe('0:00.0');
    expect(formatCueTime(65.34)).toBe('1:05.3');
    expect(formatCueTime(59.97)).toBe('1:00.0');
  });
});
