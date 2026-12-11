export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

/** Rounded, soft shapes (approved visual direction, 11/12/2026). */
export const radii = { control: 12, card: 16, sheet: 24, pill: 999 } as const;

/** Minimum touch target (dp/pt). */
export const touchTarget = 48;

/** Animation durations in ms. Use 0 when the OS asks to reduce motion. */
export const motion = { fast: 150, normal: 250 } as const;

export const icon = { strokeWidth: 1.75, size: 24, sizeSmall: 20 } as const;

/**
 * Font family names as registered with expo-font. Newsreader (serif) for titles
 * and verses, Inter (sans) for the interface. Both SIL Open Font License 1.1.
 */
export const fontFamilies = {
  serif: 'Newsreader_400Regular',
  serifItalic: 'Newsreader_400Regular_Italic',
  serifMedium: 'Newsreader_500Medium',
  serifSemiBold: 'Newsreader_600SemiBold',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
} as const;

export interface TextStyleToken {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
}

/** Base sizes; the app scales them with the system text size (allowFontScaling). */
export const typography = {
  display: { fontFamily: fontFamilies.serifMedium, fontSize: 34, lineHeight: 42 },
  title: { fontFamily: fontFamilies.serifMedium, fontSize: 28, lineHeight: 36 },
  heading: { fontFamily: fontFamilies.serifSemiBold, fontSize: 22, lineHeight: 30 },
  body: { fontFamily: fontFamilies.sans, fontSize: 17, lineHeight: 26 },
  bodyStrong: { fontFamily: fontFamilies.sansSemiBold, fontSize: 17, lineHeight: 26 },
  label: { fontFamily: fontFamilies.sansMedium, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fontFamilies.sans, fontSize: 14, lineHeight: 20 },
  /** Small upper-case label above a title ("VERSE OF THE DAY"). */
  eyebrow: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 1,
  },
  editorial: { fontFamily: fontFamilies.serif, fontSize: 19, lineHeight: 30 },
  quote: { fontFamily: fontFamilies.serifItalic, fontSize: 19, lineHeight: 30 },
} as const satisfies Record<string, TextStyleToken>;

export type TypographyVariant = keyof typeof typography;

/** Bible reading size: default 20, adjustable 16–32. Line height scales at 1.6×. */
export const reading = {
  min: 16,
  max: 32,
  default: 20,
  step: 2,
  lineHeightRatio: 1.6,
  fontFamily: fontFamilies.serif,
} as const;

export function readingTextStyle(fontSize: number): TextStyleToken {
  const size = Math.min(reading.max, Math.max(reading.min, Math.round(fontSize)));
  return {
    fontFamily: reading.fontFamily,
    fontSize: size,
    lineHeight: Math.round(size * reading.lineHeightRatio),
  };
}
