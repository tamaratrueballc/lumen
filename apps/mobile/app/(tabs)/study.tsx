import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Library } from 'lucide-react-native';
import { radii, spacing } from '@lumen/ui-tokens';
import { Artwork, ComingSoon, Screen, Text, type ArtworkVariant } from '@/components';

const THEMES: readonly { key: 'peace' | 'trust' | 'forgiveness' | 'rest'; art: ArtworkVariant }[] =
  [
    { key: 'peace', art: 'sage' },
    { key: 'trust', art: 'earth' },
    { key: 'forgiveness', art: 'forest' },
    { key: 'rest', art: 'night' },
  ];

export default function Study() {
  const { t } = useTranslation();
  return (
    <Screen title={t('study.title')}>
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
          <Text variant="heading">{t('study.themesTitle')}</Text>
          <Text variant="caption" tone="secondary">
            {t('common.comingSoon')}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {THEMES.map(({ key, art }) => (
            <Artwork
              key={key}
              variant={art}
              hills={false}
              radius={radii.card}
              style={{ flexBasis: '47%', flexGrow: 1, minHeight: 110 }}
            >
              <View style={{ flex: 1, justifyContent: 'flex-end', padding: spacing.md }}>
                <Text variant="bodyStrong" style={{ color: '#FFFFFF' }}>
                  {t(`study.themes.${key}`)}
                </Text>
              </View>
            </Artwork>
          ))}
        </View>
      </View>
      <ComingSoon
        icon={Library}
        title={t('study.comingSoonTitle')}
        body={t('study.comingSoonBody')}
      />
    </Screen>
  );
}
