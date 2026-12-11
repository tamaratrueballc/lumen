import { z } from 'zod';

export const SUPPORTED_LOCALES = ['en', 'es'] as const;
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;

/** Bible reading text size, in points. Matches the design system (16–32, default 20). */
export const READING_FONT_SIZE = { min: 16, max: 32, default: 20 } as const;

export const userSettingsSchema = z.object({
  translationCode: z.string().regex(/^[A-Z0-9]{2,8}$/),
  readingFontSize: z.number().int().min(READING_FONT_SIZE.min).max(READING_FONT_SIZE.max),
  theme: z.enum(THEME_PREFERENCES),
  locale: z.enum(SUPPORTED_LOCALES),
});

export type UserSettings = z.infer<typeof userSettingsSchema>;

export const DEFAULT_USER_SETTINGS: UserSettings = {
  translationCode: 'BSB',
  readingFontSize: READING_FONT_SIZE.default,
  theme: 'system',
  locale: 'en',
};

export const INTEREST_IDS = [
  'reading_plan',
  'understanding',
  'devotionals',
  'worship_music',
  'prayer',
] as const;
export type InterestId = (typeof INTEREST_IDS)[number];

export const emailSchema = z.email().max(254);
export const passwordSchema = z.string().min(10).max(128);

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
export const signUpSchema = z.object({ email: emailSchema, password: passwordSchema });
