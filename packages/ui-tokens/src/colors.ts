/**
 * LUMEN colour palette. Values marked "brief" come from the approved Phase 0 brief;
 * values marked "derived" were added in Phase 1 to meet WCAG AA and are pending approval
 * (see docs/DESIGN_SYSTEM.md).
 */
export interface ColorScheme {
  background: string;
  surface: string;
  surfaceSecondary: string;
  primary: string;
  /** Text/icon colour on top of `primary`. */
  onPrimary: string;
  primaryLight: string;
  /** Fill, borders and icons only — never text on a light background. */
  accent: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  /** Fill/icon colour. Use `successText` for text. */
  success: string;
  successText: string;
  /** Fill/icon colour. Use `errorText` for text. */
  error: string;
  errorText: string;
  /** Overlay behind sheets and dialogs. */
  scrim: string;
}

export const light: ColorScheme = {
  background: '#F7F4ED', // brief
  surface: '#FFFFFF', // brief
  surfaceSecondary: '#ECE9E0', // brief
  primary: '#344D40', // brief
  onPrimary: '#FFFFFF', // derived (9.2:1)
  primaryLight: '#809780', // brief — decorative only (2.9:1 on background)
  accent: '#C5A978', // brief
  textPrimary: '#252D29', // brief
  textSecondary: '#5E665D', // brief (≥4.89:1 on every light surface)
  border: '#E1E3D9', // brief
  success: '#648B6B', // brief
  successText: '#466B4C', // derived
  error: '#C66A63', // brief
  errorText: '#9E4B44', // derived
  scrim: 'rgba(17, 26, 22, 0.45)', // derived
};

export const dark: ColorScheme = {
  background: '#111A16', // brief
  surface: '#1B2821', // brief
  surfaceSecondary: '#24352A', // brief
  primary: '#9DB59D', // derived (brief gives no dark primary)
  onPrimary: '#111A16', // derived
  primaryLight: '#5F7A66', // derived — decorative only
  accent: '#D4C19A', // brief
  textPrimary: '#F2EFE6', // brief
  textSecondary: '#A7B5A7', // brief
  border: '#2F4236', // derived
  success: '#8FB596', // derived
  successText: '#8FB596', // derived
  error: '#E8958E', // derived
  errorText: '#E8958E', // derived
  scrim: 'rgba(0, 0, 0, 0.6)', // derived
};

export const colors = { light, dark } as const;
export type ColorSchemeName = keyof typeof colors;

/**
 * Verse highlight backgrounds (keys match private.bible_highlights.color). Text stays
 * textPrimary on top; tests check AA contrast in both schemes.
 */
export const highlightColors = {
  light: { gold: '#F3E4BF', sage: '#DCE7D8', rose: '#EEDDEA', sky: '#DCE6F0' },
  dark: { gold: '#4D4226', sage: '#2E4636', rose: '#47333F', sky: '#2D3D4B' },
} as const;
