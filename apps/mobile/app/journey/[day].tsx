import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  FileQuestion,
  NotebookPen,
} from 'lucide-react-native';
import { canOpenJourneyDay, JOURNEY_DAYS, JOURNEY_FREE_DAYS } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Banner, Button, Card, EmptyState, Screen, StackHeader, Text } from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import { journeyDay, journeyHref } from '@/features/journey/content';
import { useJourneyStore } from '@/features/journey/journey-store';
import { PassageSongs } from '@/features/listen/PassageSongs';
import { useAccess } from '@/features/paywall/access';
import { PlusLock } from '@/features/paywall/PlusLock';
import { EditorialBody } from '@/features/study/EditorialBody';
import { ReviewSignature } from '@/features/study/ReviewSignature';

/** One day of the Psalms journey: the psalm, a short introduction, its songs and a question. */
export default function JourneyDayScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ day: string }>();
  const day = Number(params.day);
  const access = useAccess();
  const goTo = useReaderStore((s) => s.goTo);
  const done = useJourneyStore((s) => !!s.marks[String(day)] && !s.marks[String(day)]?.deleted);
  const setDone = useJourneyStore((s) => s.setDone);

  if (!Number.isInteger(day) || day < 1 || day > JOURNEY_DAYS) {
    return (
      <Screen edges={[]}>
        <StackHeader title={t('journey.title')} />
        <EmptyState
          icon={FileQuestion}
          title={t('journey.notFound')}
          action={{ label: t('journey.allDays'), onPress: () => router.replace('/journey') }}
        />
      </Screen>
    );
  }

  const text = journeyDay(day);
  const open = canOpenJourneyDay(day, access);
  const psalm = t('journey.psalm', { psalm: day });
  const prompt = text?.prompt ?? t('journey.defaultPrompt');
  const readPsalm = () => {
    goTo({ book: 'PSA', chapter: day }, 1);
    router.navigate('/bible');
  };
  const write = () =>
    router.push({
      pathname: '/journal-entry',
      params: { title: text ? `${psalm}: ${text.title}` : psalm, prompt },
    });
  const go = (d: number) => router.replace(journeyHref(d));

  return (
    <Screen edges={[]}>
      <StackHeader title={t('journey.dayShort', { day })} />

      {text?.pending ? (
        <Banner
          tone="warning"
          title={t('article.pendingTitle')}
          body={t('article.pendingBody', { reviewer: text.reviewer })}
        />
      ) : null}

      <View style={{ gap: spacing.xs }}>
        <Text variant="eyebrow" tone="secondary">
          {t('journey.dayOf', { day, psalm: day })}
        </Text>
        <Text variant="title" accessibilityLanguage={text ? 'en' : undefined}>
          {text ? text.title : psalm}
        </Text>
      </View>

      {open ? (
        <>
          <Button
            label={t('journey.readPsalm', { psalm: day })}
            icon={BookOpenText}
            onPress={readPsalm}
          />
          {text ? <EditorialBody blocks={text.blocks} /> : null}

          <Card style={{ gap: spacing.sm }}>
            <Text variant="eyebrow" tone="secondary">
              {t('journey.promptTitle')}
            </Text>
            <Text variant="editorial" accessibilityLanguage={text ? 'en' : undefined}>
              {prompt}
            </Text>
            <Button
              label={t('journey.write')}
              variant="secondary"
              icon={NotebookPen}
              onPress={write}
            />
          </Card>

          <PassageSongs book="PSA" chapter={day} />

          <Button
            label={done ? t('journey.markedDone') : t('journey.markDone')}
            variant={done ? 'secondary' : 'primary'}
            icon={CircleCheck}
            onPress={() => setDone(day, !done)}
          />
          {text ? <ReviewSignature item={text} /> : null}
        </>
      ) : (
        <PlusLock
          title={t('journey.lockedTitle')}
          body={t('journey.lockedBody', { count: JOURNEY_FREE_DAYS })}
        />
      )}

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {day > 1 ? (
          <View style={{ flex: 1 }}>
            <Button
              label={t('journey.previous')}
              variant="ghost"
              icon={ChevronLeft}
              onPress={() => go(day - 1)}
            />
          </View>
        ) : null}
        {day < JOURNEY_DAYS ? (
          <View style={{ flex: 1 }}>
            <Button
              label={t('journey.next')}
              variant="ghost"
              icon={ChevronRight}
              onPress={() => go(day + 1)}
            />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
