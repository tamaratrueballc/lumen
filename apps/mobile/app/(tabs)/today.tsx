import { useTranslation } from 'react-i18next';
import { formatReference } from '@lumen/core';
import { Card, ComingSoon, Screen, SourceBadge, Text, VerseText } from '@/components';
import { SAMPLE_VERSE } from '@/features/bible/sample-verse';
import { TranslationNotice } from '@/features/bible/TranslationNotice';

export default function Today() {
  const { t } = useTranslation();
  const reference = formatReference({
    book: SAMPLE_VERSE.book,
    startChapter: SAMPLE_VERSE.chapter,
    startVerse: SAMPLE_VERSE.verse,
    endChapter: SAMPLE_VERSE.chapter,
    endVerse: SAMPLE_VERSE.verse,
  });
  return (
    <Screen title={t('today.title')}>
      <TranslationNotice />
      <Card>
        <Text variant="label" tone="secondary">
          {t('today.verseOfTheDay')}
        </Text>
        <VerseText text={SAMPLE_VERSE.text} reference={reference} />
        <SourceBadge source={SAMPLE_VERSE.translation} license="public_domain" />
      </Card>
      <ComingSoon title={t('today.comingSoonTitle')} body={t('today.comingSoonBody')} />
    </Screen>
  );
}
