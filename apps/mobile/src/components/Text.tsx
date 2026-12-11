import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { typography, type TypographyVariant } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';

export type TextTone = 'primary' | 'secondary' | 'brand' | 'error' | 'success' | 'onPrimary';

export interface TextProps extends RNTextProps {
  /** `editorial`, `title`, `display`, `heading` and `quote` use the serif (Newsreader). */
  variant?: TypographyVariant;
  tone?: TextTone;
}

const MAX_FONT_SCALE = 2;

/** All text in the app goes through this component so it respects the system text size. */
export function Text({ variant = 'body', tone = 'primary', style, ...rest }: TextProps) {
  const { colors } = useTheme();
  const color = {
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    brand: colors.primary,
    error: colors.errorText,
    success: colors.successText,
    onPrimary: colors.onPrimary,
  }[tone];
  const isHeading = variant === 'display' || variant === 'title' || variant === 'heading';
  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      accessibilityRole={isHeading ? 'header' : undefined}
      style={[
        typography[variant],
        { color },
        variant === 'eyebrow' ? { textTransform: 'uppercase' } : null,
        style,
      ]}
      {...rest}
    />
  );
}
