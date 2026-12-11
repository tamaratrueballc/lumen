import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { INTEREST_IDS, type InterestId } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Button, Chip, Screen, Text } from '@/components';
import { useSettingsStore } from '@/lib/settings-store';

/** Optional and skippable. Stored on the device only (data minimisation). */
export default function Interests() {
  const { t } = useTranslation();
  const interests = useSettingsStore((s) => s.interests);
  const setInterests = useSettingsStore((s) => s.setInterests);
  const toggle = (id: InterestId) =>
    setInterests(interests.includes(id) ? interests.filter((i) => i !== id) : [...interests, id]);

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ gap: spacing.sm }}>
        <Text variant="title">{t('onboarding.interests.title')}</Text>
        <Text variant="body" tone="secondary">
          {t('onboarding.interests.body')}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        {INTEREST_IDS.map((id) => (
          <Chip
            key={id}
            label={t(`onboarding.interests.options.${id}`)}
            selected={interests.includes(id)}
            onPress={() => toggle(id)}
          />
        ))}
      </View>
      <View style={{ gap: spacing.sm }}>
        <Button label={t('common.continue')} onPress={() => router.push('/account')} />
        <Button
          label={t('common.skip')}
          variant="ghost"
          onPress={() => {
            setInterests([]);
            router.push('/account');
          }}
        />
      </View>
    </Screen>
  );
}
