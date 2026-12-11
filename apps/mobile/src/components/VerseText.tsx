import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { readingTextStyle, spacing } from '@lumen/ui-tokens';
import { useSettingsStore } from '@/lib/settings-store';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

export interface VerseTextProps {
  text: string;
  /** Verse number, shown as a small superscript-style marker. */
  verse?: number;
  /** Formatted reference shown under the text ("Psalms 119:105"). */
  reference?: string;
  /** Override the user's reading size (e.g. for the settings preview). */
  fontSize?: number;
}

/**
 * Renders Bible text exactly as stored — never reflowed, trimmed or paraphrased.
 * Size follows the user's reading setting (16–32) and the system text size.
 */
export function VerseText({ text, verse, reference, fontSize }: VerseTextProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const userSize = useSettingsStore((s) => s.readingFontSize);
  const style = readingTextStyle(fontSize ?? userSize);
  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="editorial" style={style} accessibilityLanguage="en">
        {verse !== undefined ? (
          <Text variant="caption" style={{ color: colors.primary }}>
            {t('bible.verseNumber', { verse })}
          </Text>
        ) : null}
        {text}
      </Text>
      {reference ? (
        <Text variant="label" tone="secondary">
          {reference}
        </Text>
      ) : null}
    </View>
  );
}
