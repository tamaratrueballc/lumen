import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { spacing } from '@lumen/ui-tokens';
import { Button, Screen, Text } from '@/components';
import { WELCOME_PAGES } from '@/features/onboarding/pages';
import { useTheme } from '@/theme/ThemeProvider';

/** Four welcome screens, one at a time, with Back / Next / Skip. */
export default function Welcome() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const page = WELCOME_PAGES[index]!;
  const Icon = page.icon;
  const isLast = index === WELCOME_PAGES.length - 1;
  const total = WELCOME_PAGES.length;

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('a11y.onboardingProgress', { current: index + 1, total })}
          style={{ flexDirection: 'row', gap: spacing.xs }}
        >
          {WELCOME_PAGES.map((p, i) => (
            <View
              key={p.key}
              style={{
                width: i === index ? 24 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: i <= index ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>
        {!isLast ? (
          <Button
            label={t('common.skip')}
            variant="ghost"
            fullWidth={false}
            onPress={() => router.push('/interests')}
          />
        ) : null}
      </View>

      <View style={{ alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.xxl }}>
        <View
          style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: colors.surfaceSecondary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon color={colors.primary} size={56} strokeWidth={1.75} />
        </View>
        <Text variant="label" tone="secondary">
          {t('onboarding.stepOf', { current: index + 1, total })}
        </Text>
        <Text variant="display" style={{ textAlign: 'center' }}>
          {t(`onboarding.welcome.${page.key}.title`)}
        </Text>
        <Text variant="editorial" tone="secondary" style={{ textAlign: 'center' }}>
          {t(`onboarding.welcome.${page.key}.body`)}
        </Text>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Button
          label={isLast ? t('onboarding.getStarted') : t('common.next')}
          onPress={() => (isLast ? router.push('/interests') : setIndex(index + 1))}
        />
        {index > 0 ? (
          <Button label={t('common.back')} variant="ghost" onPress={() => setIndex(index - 1)} />
        ) : null}
      </View>
    </Screen>
  );
}
