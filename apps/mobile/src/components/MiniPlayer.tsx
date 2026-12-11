import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Artwork } from './Artwork';
import { Text } from './Text';

/**
 * Persistent mini player shown above the tab bar. Phase 1: layout only — it has no
 * controls yet (no dead play button); audio arrives in Phase 4.
 */
export function MiniPlayer() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${t('miniPlayer.label')}: ${t('miniPlayer.nothingPlaying')}. ${t('miniPlayer.comingSoon')}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        minHeight: touchTarget + spacing.md,
        marginHorizontal: spacing.xs,
        marginBottom: spacing.xs,
        padding: spacing.xs,
        borderRadius: radii.card,
        backgroundColor: colors.primary,
      }}
    >
      <Artwork
        variant="sand"
        hills={false}
        radius={radii.control - 2}
        style={{ width: 44, height: 44 }}
      />
      <View style={{ flex: 1 }}>
        <Text variant="label" tone="onPrimary" numberOfLines={1}>
          {t('miniPlayer.nothingPlaying')}
        </Text>
        <Text variant="caption" tone="onPrimary" numberOfLines={1} style={{ opacity: 0.85 }}>
          {t('miniPlayer.comingSoon')}
        </Text>
      </View>
    </View>
  );
}
