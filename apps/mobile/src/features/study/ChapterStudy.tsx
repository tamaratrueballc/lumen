import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { explanationsForChapter, introductionFor } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Card, Text } from '@/components';
import { EDITORIAL } from './content';
import { EditorialList } from './EditorialList';

/** Explanations of this chapter and the book's introduction, under the Bible text. */
export function ChapterStudy({ book, chapter }: { book: string; chapter: number }) {
  const { t } = useTranslation();
  const intro = introductionFor(EDITORIAL.items, book);
  const items = [
    ...(intro ? [intro] : []),
    ...explanationsForChapter(EDITORIAL.items, book, chapter),
  ];
  if (!items.length) return null;
  return (
    <Card style={{ gap: spacing.xs, marginTop: spacing.md }}>
      <Text variant="heading" accessibilityRole="header">
        {t('study.chapterTitle')}
      </Text>
      <View>
        <EditorialList items={items} />
      </View>
    </Card>
  );
}
