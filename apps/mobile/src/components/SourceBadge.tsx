import { View } from 'react-native';
import { BadgeCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

export interface SourceBadgeProps {
  /** Short source label, e.g. "BSB". */
  source: string;
  license: 'public_domain' | 'verified';
}

/** Shows where a piece of content comes from and its licence status. */
export function SourceBadge({ source, license }: SourceBadgeProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const licenseLabel =
    license === 'public_domain' ? t('sources.publicDomain') : t('sources.verifiedLicense');
  return (
    <View
      accessible
      accessibilityLabel={t('sources.badgeLabel', { source, license: licenseLabel })}
      style={{
        flexDirection: 'row',
        alignSelf: 'flex-start',
        alignItems: 'center',
        gap: spacing.xxs,
        paddingHorizontal: spacing.xs,
        paddingVertical: spacing.xxs,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <BadgeCheck color={colors.primary} size={16} strokeWidth={1.75} />
      <Text variant="caption" tone="secondary">
        {t('sources.badge', { source, license: licenseLabel })}
      </Text>
    </View>
  );
}
