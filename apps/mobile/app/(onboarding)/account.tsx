import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react-native';
import { radii, spacing } from '@lumen/ui-tokens';
import { Artwork, Banner, Button, Screen, Text } from '@/components';
import { isBackendConfigured } from '@/lib/env';
import { useSettingsStore } from '@/lib/settings-store';
import { useTheme } from '@/theme/ThemeProvider';

export default function AccountChoice() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);
  const finish = (next?: '/auth/sign-up' | '/auth/sign-in') => {
    completeOnboarding();
    router.replace('/today');
    if (next) router.push(next);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Artwork variant="sand" hills={false} radius={radii.card + 4} style={{ height: 160 }} />
      <View style={{ gap: spacing.sm }}>
        <Text variant="display">{t('onboarding.account.title')}</Text>
        <Text variant="body" tone="secondary">
          {t('onboarding.account.body')}
        </Text>
      </View>
      {isBackendConfigured ? (
        <View style={{ gap: spacing.sm }}>
          <Button
            label={t('onboarding.account.createAccount')}
            onPress={() => finish('/auth/sign-up')}
          />
          <Button
            label={t('onboarding.account.signIn')}
            variant="secondary"
            onPress={() => finish('/auth/sign-in')}
          />
        </View>
      ) : (
        <Banner title={t('auth.notConfiguredTitle')} body={t('auth.notConfiguredBody')} />
      )}
      <Button
        label={t('onboarding.account.continueWithoutAccount')}
        variant="ghost"
        onPress={() => finish()}
      />
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
        <ShieldCheck color={colors.primary} size={20} strokeWidth={1.75} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {t('onboarding.account.privacyNote')}
        </Text>
      </View>
    </Screen>
  );
}
