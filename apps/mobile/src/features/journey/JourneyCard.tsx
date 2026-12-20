import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { JOURNEY_DAYS, journeyDaysDone, suggestedJourneyDay } from '@lumen/core';
import { radii, spacing } from '@lumen/ui-tokens';
import { Artwork, Card, Text } from '@/components';
import { journeyDay, journeyHref } from './content';
import { useJourneyProgress } from './journey-store';

/** The way into the Psalms journey (D-34), on Today and in Study: the day to read next. */
export function JourneyCard() {
  const { t } = useTranslation();
  const progress = useJourneyProgress();
  const done = journeyDaysDone(progress);
  const next = suggestedJourneyDay(progress);
  const title = journeyDay(next)?.title;
  const finished = done === JOURNEY_DAYS;
  const eyebrow = t('journey.eyebrow');
  const heading = finished
    ? t('journey.finishedTitle')
    : t('journey.dayOf', { day: next, psalm: next });
  const detail =
    done === 0 ? t('journey.startHint') : t('journey.progress', { done, total: JOURNEY_DAYS });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.pair', { first: eyebrow, second: heading })}
      accessibilityHint={t('journey.cardHint')}
      onPress={() => router.push(finished ? '/journey' : journeyHref(next))}
    >
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Artwork variant="night" hills radius={radii.control} style={{ width: 64, height: 64 }} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="eyebrow" tone="secondary">
            {eyebrow}
          </Text>
          <Text variant="bodyStrong">{heading}</Text>
          {title && !finished ? (
            <Text variant="body" accessibilityLanguage="en" numberOfLines={2}>
              {title}
            </Text>
          ) : null}
          <Text variant="caption" tone="secondary">
            {detail}
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}
