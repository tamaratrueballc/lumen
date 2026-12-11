import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ShieldCheck } from 'lucide-react-native';
import { INTEREST_IDS, type InterestId } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Button, Card, Chip, IconButton, Screen, Text } from '@/components';
import { useSettingsStore } from '@/lib/settings-store';
import { useTheme } from '@/theme/ThemeProvider';

/** Optional and skippable. Stored on the device only (data minimisation). */
export default function Interests() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const interests = useSettingsStore((s) => s.interests);
  const setInterests = useSettingsStore((s) => s.setInterests);
  const toggle = (id: InterestId) =>
    setInterests(interests.includes(id) ? interests.filter((i) => i !== id) : [...interests, id]);

  return (
    <Screen edges={['top', 'bottom']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginHorizontal: -spacing.sm,
          marginTop: -spacing.sm,
        }}
      >
        <IconButton
          icon={ChevronLeft}
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
        />
        <Button
          label={t('common.skip')}
          variant="ghost"
          fullWidth={false}
          onPress={() => {
            setInterests([]);
            router.push('/account');
          }}
        />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text variant="display">{t('onboarding.interests.title')}</Text>
        <Text variant="body" tone="secondary">
          {t('onboarding.interests.body')}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-start', gap: spacing.sm }}>
        {INTEREST_IDS.map((id) => (
          <Chip
            key={id}
            label={t(`onboarding.interests.options.${id}`)}
            selected={interests.includes(id)}
            onPress={() => toggle(id)}
          />
        ))}
      </View>
      <Card tone="secondary" style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 0 }}>
        <ShieldCheck color={colors.primary} size={24} strokeWidth={1.75} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {t('onboarding.interests.privacyNote')}
        </Text>
      </Card>
      <Button label={t('common.continue')} onPress={() => router.push('/account')} />
    </Screen>
  );
}
