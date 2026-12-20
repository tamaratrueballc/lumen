import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Circle, Lock } from 'lucide-react-native';
import {
  canOpenJourneyDay,
  JOURNEY_DAYS,
  JOURNEY_FREE_DAYS,
  journeyDaysDone,
  suggestedJourneyDay,
} from '@lumen/core';
import { icon as iconTokens, radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { Button, Card, Screen, StackHeader, Text } from '@/components';
import { journeyDay, journeyHref } from '@/features/journey/content';
import { useJourneyProgress } from '@/features/journey/journey-store';
import { useAccess } from '@/features/paywall/access';
import { useTheme } from '@/theme/ThemeProvider';

const ALL_DAYS = Array.from({ length: JOURNEY_DAYS }, (_, i) => i + 1);

/** The Psalms journey (D-34): 150 days, one psalm a day, at the reader’s own pace. */
export default function JourneyScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const access = useAccess();
  const progress = useJourneyProgress();
  const done = journeyDaysDone(progress);
  const next = suggestedJourneyDay(progress);

  return (
    <Screen edges={[]}>
      <StackHeader title={t('journey.title')} />
      <Text variant="body" tone="secondary">
        {t('journey.intro')}
      </Text>
      {!access.premium ? (
        <Text variant="caption" tone="secondary">
          {t('journey.freeDays', { count: JOURNEY_FREE_DAYS })}
        </Text>
      ) : null}

      <Card style={{ gap: spacing.sm }}>
        <Text variant="bodyStrong">{t('journey.progress', { done, total: JOURNEY_DAYS })}</Text>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ height: 8, borderRadius: 4, backgroundColor: colors.surfaceSecondary }}
        >
          <View
            style={{
              height: 8,
              borderRadius: 4,
              width: `${Math.round((done / JOURNEY_DAYS) * 100)}%`,
              backgroundColor: colors.primary,
            }}
          />
        </View>
        <Button
          label={done === 0 ? t('journey.start') : t('journey.continue', { day: next })}
          onPress={() => router.push(journeyHref(next))}
        />
      </Card>

      <Text variant="heading" accessibilityRole="header">
        {t('journey.allDays')}
      </Text>
      <View style={{ gap: spacing.xxs }}>
        {ALL_DAYS.map((day) => {
          const finished = !!progress[day];
          const open = canOpenJourneyDay(day, access);
          const Icon = finished ? CircleCheck : open ? Circle : Lock;
          const title = journeyDay(day)?.title;
          const label = t('journey.dayOf', { day, psalm: day });
          const state = finished
            ? t('journey.stateDone')
            : open
              ? t('journey.stateOpen')
              : t('journey.stateLocked');
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={[label, title, state].filter(Boolean).join(', ')}
              onPress={() => router.push(journeyHref(day))}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                minHeight: touchTarget,
                paddingHorizontal: spacing.xs,
                borderRadius: radii.control,
                backgroundColor: day === next ? colors.surfaceSecondary : 'transparent',
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Icon
                size={iconTokens.size}
                strokeWidth={iconTokens.strokeWidth}
                color={finished ? colors.primary : colors.textSecondary}
              />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{label}</Text>
                {title ? (
                  <Text variant="caption" tone="secondary" accessibilityLanguage="en">
                    {title}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
