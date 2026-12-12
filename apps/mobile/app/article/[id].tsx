import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookOpenText, FileQuestion } from 'lucide-react-native';
import { formatReference } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Banner, Button, EmptyState, Screen, StackHeader, Text } from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import { getEditorialItem } from '@/features/study/content';
import { EditorialBody } from '@/features/study/EditorialBody';
import { useItemSubtitle } from '@/features/study/EditorialList';
import { ReviewSignature } from '@/features/study/ReviewSignature';

/** One explanation, book introduction or devotional, with who wrote and reviewed it. */
export default function ArticleScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const goTo = useReaderStore((s) => s.goTo);
  const subtitle = useItemSubtitle();
  const item = id ? getEditorialItem(id) : undefined;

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
        <Banner
          tone="warning"
          title={t('article.pendingTitle')}
          body={t('article.pendingBody', { reviewer: item.reviewer })}
        />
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

      <EditorialBody blocks={item.blocks} />

      <ReviewSignature item={item} />

      {item.sources.length ? (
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
