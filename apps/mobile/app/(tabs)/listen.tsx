import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing } from '@lumen/ui-tokens';
import { Artwork, Screen, Text } from '@/components';

export default function Listen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('listen.title')}>
      <Artwork variant="night" hills={false} radius={radii.card + 4} style={{ minHeight: 220 }}>
        <View
          style={{ flex: 1, justifyContent: 'flex-end', padding: spacing.lg, gap: spacing.xxs }}
        >
          <Text variant="eyebrow" style={{ color: 'rgba(255, 255, 255, 0.88)' }}>
            {t('common.comingSoon')}
          </Text>
          <Text variant="title" style={{ color: '#FFFFFF' }}>
            {t('listen.comingSoonTitle')}
          </Text>
          <Text variant="body" style={{ color: 'rgba(255, 255, 255, 0.88)' }}>
            {t('listen.comingSoonBody')}
          </Text>
        </View>
      </Artwork>
    </Screen>
  );
}
