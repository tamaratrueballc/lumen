import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Music } from 'lucide-react-native';
import { icon as iconTokens, radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

/**
 * Persistent mini player shown above the tab bar. Phase 1: layout mock only — it
 * has no controls yet (no dead play button); audio arrives in Phase 4.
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
        minHeight: touchTarget + spacing.xs,
        marginHorizontal: spacing.xs,
        marginBottom: spacing.xxs,
        paddingHorizontal: spacing.sm,
        borderRadius: radii.card,
        backgroundColor: colors.surfaceSecondary,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: radii.control,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Music
          color={colors.primary}
          size={iconTokens.sizeSmall}
          strokeWidth={iconTokens.strokeWidth}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="label" numberOfLines={1}>
          {t('miniPlayer.nothingPlaying')}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          {t('miniPlayer.comingSoon')}
        </Text>
      </View>
    </View>
  );
}
