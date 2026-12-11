import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Shield } from 'lucide-react-native';
import { spacing } from '@lumen/ui-tokens';
import { Banner, Button, Card, Screen, Text } from '@/components';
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
      <View style={{ gap: spacing.sm }}>
        <Text variant="title">{t('onboarding.account.title')}</Text>
        <Text variant="body" tone="secondary">
          {t('onboarding.account.body')}
        </Text>
      </View>
      <Card tone="secondary" style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <Shield color={colors.primary} size={24} strokeWidth={1.75} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {t('onboarding.account.privacyNote')}
        </Text>
      </Card>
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
    </Screen>
  );
}
