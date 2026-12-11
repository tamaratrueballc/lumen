import { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Check, ChevronLeft } from 'lucide-react-native';
import { radii, spacing } from '@lumen/ui-tokens';
import { Artwork, Button, IconButton, Text } from '@/components';
import { SAMPLE_VERSE, SAMPLE_VERSE_REFERENCE } from '@/features/bible/sample-verse';
import { WELCOME_PAGES } from '@/features/onboarding/pages';
import { isBackendConfigured } from '@/lib/env';
import { useSettingsStore } from '@/lib/settings-store';
import { useTheme } from '@/theme/ThemeProvider';

/** Four welcome screens, one at a time: artwork on top, words below, Continue / Skip. */
export default function Welcome() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);
  const [index, setIndex] = useState(0);
  const page = WELCOME_PAGES[index]!;
  const isLast = index === WELCOME_PAGES.length - 1;
  const total = WELCOME_PAGES.length;
  const artHeight = Math.max(300, Math.round(height * 0.5));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Artwork
          variant={page.artwork}
          hills={page.illustration === 'none'}
          fadeTo={colors.background}
          style={{ height: artHeight, paddingTop: insets.top + spacing.xs }}
        >
          <View style={{ height: 48, paddingHorizontal: spacing.xs }}>
            {index > 0 ? (
              <IconButton
                icon={ChevronLeft}
                tone={page.artwork === 'forest' ? 'onDark' : 'default'}
                accessibilityLabel={t('common.back')}
                onPress={() => setIndex(index - 1)}
              />
            ) : null}
          </View>
          <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: spacing.xl }}>
            <Illustration kind={page.illustration} />
          </View>
        </Artwork>

        <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}>
          <Text variant="eyebrow" tone="brand">
            {t('common.appName')}
          </Text>
          <Text variant="display">{t(`onboarding.welcome.${page.key}.title`)}</Text>
          <Text variant="body" tone="secondary">
            {t(`onboarding.welcome.${page.key}.body`)}
          </Text>
        </View>
      </ScrollView>

      <View
        style={{
          gap: spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingBottom: insets.bottom + spacing.md,
          paddingTop: spacing.xs,
        }}
      >
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('a11y.onboardingProgress', { current: index + 1, total })}
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            gap: spacing.xs,
            paddingBottom: spacing.xs,
          }}
        >
          {WELCOME_PAGES.map((p, i) => (
            <View
              key={p.key}
              style={{
                width: i === index ? 24 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: i === index ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>
        <Button
          label={isLast ? t('onboarding.getStarted') : t('common.continue')}
          onPress={() => (isLast ? router.push('/interests') : setIndex(index + 1))}
        />
        {!isLast ? (
          <Button
            label={t('common.skip')}
            variant="ghost"
            onPress={() => router.push('/interests')}
          />
        ) : isBackendConfigured ? (
          <Button
            label={t('onboarding.alreadyHaveAccount')}
            variant="ghost"
            onPress={() => {
              completeOnboarding();
              router.replace('/today');
              router.push('/auth/sign-in');
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

/** Decorative pictures for the welcome screens. Hidden from screen readers. */
function Illustration({ kind }: { kind: (typeof WELCOME_PAGES)[number]['illustration'] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (kind === 'none') return null;

  if (kind === 'waveform') {
    const bars = [6, 14, 22, 18, 10, 16, 24, 20, 8, 18, 26, 22, 12, 16, 20, 10, 18, 24, 14, 8];
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}
      >
        {bars.map((h, i) => (
          <View
            key={i}
            style={{ width: 4, height: h * 3, borderRadius: 2, backgroundColor: colors.accent }}
          />
        ))}
      </View>
    );
  }

  const card = {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.card + 4,
    padding: spacing.lg,
    gap: spacing.sm,
    shadowColor: '#3A2F1A',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  } as const;
  // Fixed light colours: the card is a picture of a page, the same in light and dark mode.
  const ink = '#252D29';
  const muted = '#5E665D';

  if (kind === 'verseCard') {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[card, { transform: [{ rotate: '-2deg' }] }]}
      >
        <Text variant="eyebrow" style={{ color: muted }}>
          {SAMPLE_VERSE_REFERENCE}
        </Text>
        <Text variant="editorial" style={{ color: ink, fontSize: 21, lineHeight: 30 }}>
          {SAMPLE_VERSE.text}
        </Text>
        <View style={{ height: 1, backgroundColor: '#E1E3D9', marginVertical: spacing.xxs }} />
        <View style={{ gap: 6 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: '#ECE9E0', width: '95%' }} />
          <View style={{ height: 8, borderRadius: 4, backgroundColor: '#ECE9E0', width: '80%' }} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          <Pill label={t('onboarding.illustration.sourcesShown')} tone="sage" check />
          <Pill label={t('onboarding.illustration.reviewedByPeople')} tone="sand" />
        </View>
      </View>
    );
  }

  const items = [
    { key: 'routineVerse', done: true },
    { key: 'routinePsalm', done: true },
    { key: 'routineMusic', done: false },
    { key: 'routineReflection', done: false },
  ] as const;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={card}>
      <Text variant="eyebrow" style={{ color: muted }}>
        {t('onboarding.illustration.routineTitle')}
      </Text>
      {items.map(({ key, done }) => (
        <View
          key={key}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.xxs,
          }}
        >
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: done ? '#344D40' : 'transparent',
              borderWidth: done ? 0 : 2,
              borderColor: '#9DB09D',
            }}
          >
            {done ? <Check color="#FFFFFF" size={14} strokeWidth={3} /> : null}
          </View>
          <Text variant="body" style={{ color: ink }}>
            {t(`onboarding.illustration.${key}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Pill({ label, tone, check }: { label: string; tone: 'sage' | 'sand'; check?: boolean }) {
  const bg = tone === 'sage' ? '#E3E9E1' : '#F2E8D3';
  const fg = tone === 'sage' ? '#344D40' : '#6B5530';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
        borderRadius: radii.pill,
        backgroundColor: bg,
      }}
    >
      {check ? <Check color={fg} size={14} strokeWidth={2.5} /> : null}
      <Text variant="caption" style={{ color: fg, fontFamily: 'Inter_500Medium' }}>
        {label}
      </Text>
    </View>
  );
}
