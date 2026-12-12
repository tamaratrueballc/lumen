import { describe, expect, it } from 'vitest';
import { colors, contrastRatio, highlightColors, readingTextStyle, type ColorScheme } from '../src';

const AA_TEXT = 4.5;
const AA_NON_TEXT = 3;
const surfaces = ['background', 'surface', 'surfaceSecondary'] as const;
const textRoles = ['textPrimary', 'textSecondary', 'successText', 'errorText'] as const;

describe.each(Object.entries(colors) as [string, ColorScheme][])('%s scheme', (_name, scheme) => {
  it.each(textRoles.flatMap((role) => surfaces.map((s) => [role, s] as const)))(
    '%s on %s meets WCAG AA for text',
    (role, surface) => {
      expect(contrastRatio(scheme[role], scheme[surface])).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it('onPrimary on primary meets AA for text (buttons)', () => {
    expect(contrastRatio(scheme.onPrimary, scheme.primary)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('primary is usable as link/text colour on surfaces', () => {
    for (const s of surfaces)
      expect(contrastRatio(scheme.primary, scheme[s])).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('success and error fills meet 3:1 for non-text UI', () => {
    for (const role of ['success', 'error'] as const) {
      expect(contrastRatio(scheme[role], scheme.surface)).toBeGreaterThanOrEqual(AA_NON_TEXT);
    }
  });
});

describe('light accent', () => {
  it('fails as text on light backgrounds, so it must never be used for text', () => {
    expect(contrastRatio(colors.light.accent, colors.light.background)).toBeLessThan(AA_TEXT);
  });
});

describe('readingTextStyle', () => {
  it('clamps to 16–32', () => {
    expect(readingTextStyle(10).fontSize).toBe(16);
    expect(readingTextStyle(40).fontSize).toBe(32);
    expect(readingTextStyle(20)).toMatchObject({ fontSize: 20, lineHeight: 32 });
  });
});

describe('verse highlight colours', () => {
  it.each(['light', 'dark'] as const)('keep reading text at AA in %s mode', (name) => {
    for (const bg of Object.values(highlightColors[name]))
      expect(contrastRatio(colors[name].textPrimary, bg)).toBeGreaterThanOrEqual(AA_TEXT);
  });
});
