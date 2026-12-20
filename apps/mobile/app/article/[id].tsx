import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookOpenText, FileQuestion } from 'lucide-react-native';
import { canOpenEditorial, formatReference } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Banner, Button, EmptyState, Screen, StackHeader, Text } from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import { useDailyItem } from '@/features/daily/daily-texts';
import { EDITORIAL, getEditorialItem } from '@/features/study/content';
import { EditorialBody } from '@/features/study/EditorialBody';
import { useItemSubtitle } from '@/features/study/EditorialList';
import { ReviewSignature } from '@/features/study/ReviewSignature';
import { useAccess } from '@/features/paywall/access';
import { PlusLock } from '@/features/paywall/PlusLock';
import { DailyUnlockCard } from '@/features/paywall/DailyUnlockCard';

/** One explanation, book introduction or devotional, with who wrote and reviewed it. */
export default function ArticleScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const goTo = useReaderStore((s) => s.goTo);
  const subtitle = useItemSubtitle();
  const access = useAccess();
  const daily = useDailyItem(id);
  const item = (id ? getEditorialItem(id) : undefined) ?? daily;

  if (!item) {
    return (
      <Screen edges={[]}>
        <StackHeader title={t('study.title')} />
        <EmptyState
          icon={FileQuestion}
          title={t('article.notFoundTitle')}
          body={t('article.notFoundBody')}
          action={{ label: t('article.backToStudy'), onPress: () => router.navigate('/study') }}
        />
      </Screen>
    );
  }

  const passage = formatReference(item.passage);
  // An uploaded devotional (D-41) is free on its own day, like the built-in one.
  const open = canOpenEditorial(item, access, new Date(), daily ? [daily] : EDITORIAL.items);
  const readPassage = () => {
    goTo({ book: item.passage.book, chapter: item.passage.startChapter }, item.passage.startVerse);
    router.navigate('/bible');
  };

  return (
    <Screen edges={[]}>
      <StackHeader title={t(`study.kinds.${item.kind}`)} />

      {item.demo ? (
        <Banner tone="warning" title={t('article.demoTitle')} body={t('article.demoBody')} />
      ) : null}
      {item.pending ? (
        <Banner tone="warning" title={t('article.pendingTitle')} body={t('article.pendingBody')} />
      ) : null}

      <View style={{ gap: spacing.xs }}>
        <Text variant="eyebrow" tone="secondary">
          {subtitle(item)}
        </Text>
        <Text variant="title" accessibilityLanguage="en">
          {item.title}
        </Text>
      </View>

      <Button
        label={
          item.kind === 'introduction'
            ? t('article.startBook')
            : t('article.readPassage', { reference: passage })
        }
        variant="secondary"
        icon={BookOpenText}
        onPress={readPassage}
      />

      {open ? (
        <EditorialBody blocks={item.blocks} />
      ) : (
        <>
          <Text variant="body" accessibilityLanguage="en">
            {item.summary}
          </Text>
          <PlusLock
            title={t('plus.lockedArticleTitle')}
            body={t(
              item.kind === 'devotional' ? 'plus.lockedDevotionalBody' : 'plus.lockedArticleBody',
            )}
          />
          <DailyUnlockCard kind="study" id={item.id} />
        </>
      )}

      <ReviewSignature item={item} />

      {open && item.sources.length ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="heading" accessibilityRole="header">
            {t('article.sources')}
          </Text>
          {item.sources.map((s) => (
            <Text key={s} variant="caption" tone="secondary" accessibilityLanguage="en">
              {s}
            </Text>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
