import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookText, Headphones, Share2 } from 'lucide-react-native';
import {
  builtInDailyApplies,
  devotionalForDate,
  formatReference,
  illustrationFor,
  localDateKey,
  type EditorialItem,
} from '@lumen/core';
import { radii, spacing } from '@lumen/ui-tokens';
import { Card, IconButton, Screen, Text, Tile, Watercolor } from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import { TranslationNotice } from '@/features/bible/TranslationNotice';
import { articleHref, EDITORIAL } from '@/features/study/content';
import { JourneyCard } from '@/features/journey/JourneyCard';
import {
  dailyDevotional,
  useDailyTextsStore,
  useSyncDailyTexts,
} from '@/features/daily/daily-texts';
import { useDailyVerse } from '@/features/verses/daily-verse';

const ON_ART = '#FFFFFF';
const ON_ART_MUTED = 'rgba(255, 255, 255, 0.88)';

function greetingKey(hour: number) {
  if (hour < 12) return 'today.greetingMorning';
  if (hour < 18) return 'today.greetingAfternoon';
  return 'today.greetingEvening';
}

/** Today's devotional, or a quiet note when none has been published yet. */
function DevotionalCard({ devotional }: { devotional: EditorialItem | undefined }) {
  const { t } = useTranslation();
  const tag = devotional?.demo ? t('study.demo') : devotional?.pending ? t('study.draft') : null;
  const eyebrow = tag
    ? t('common.pair', { first: t('today.devotionalEyebrow'), second: tag })
    : t('today.devotionalEyebrow');
  const card = (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <Watercolor
        name={devotional ? illustrationFor(devotional.id) : 'tree'}
        radius={radii.control}
        style={{ width: 64, height: 64 }}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="eyebrow" tone="secondary">
          {eyebrow}
        </Text>
        <Text variant="bodyStrong" accessibilityLanguage={devotional ? 'en' : undefined}>
          {devotional ? devotional.title : t('today.noDevotionalTitle')}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={3}>
          {devotional ? formatReference(devotional.passage) : t('today.noDevotionalBody')}
        </Text>
      </View>
    </Card>
  );
  if (!devotional) return card;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.pair', { first: eyebrow, second: devotional.title })}
      accessibilityHint={t('today.devotionalHint')}
      onPress={() => router.push(articleHref(devotional.id))}
    >
      {card}
    </Pressable>
  );
}

export default function Today() {
  const { t, i18n } = useTranslation();
  const position = useReaderStore((s) => s.position);
  const hasRead = useReaderStore((s) => s.lastReadAt !== null);
  const goTo = useReaderStore((s) => s.goTo);
  const readingAt = formatReference({
    book: position.book,
    startChapter: position.chapter,
    endChapter: position.chapter,
  });
  useSyncDailyTexts();
  const dailyRows = useDailyTextsStore((s) => s.rows);
  const now = new Date();
  const devotional =
    dailyDevotional(dailyRows, now) ??
    (builtInDailyApplies(now) ? devotionalForDate(EDITORIAL.items, now) : undefined);
  const date = now.toLocaleDateString(i18n.language, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const verse = useDailyVerse(now);
  const verseLine = t('common.pair', { first: verse.reference, second: verse.translation });
  const quoted = t('today.quotedVerse', { text: verse.text });
  const verseEyebrow = verse.pending
    ? t('common.pair', { first: t('today.verseOfTheDay'), second: t('study.draft') })
    : t('today.verseOfTheDay');
  const openVerse = () => {
    goTo({ book: verse.book, chapter: verse.chapter }, verse.verse);
    router.navigate('/bible');
  };

  return (
    <Screen>
      <View style={{ gap: spacing.xxs }}>
        <Text variant="eyebrow" tone="secondary">
          {date}
        </Text>
        <Text variant="title">{t(greetingKey(now.getHours()))}</Text>
      </View>

      <TranslationNotice />

      <Watercolor
        name={illustrationFor(localDateKey(now))}
        scrim="dark"
        radius={radii.card + 4}
        style={{ minHeight: 260 }}
      >
        <View style={{ flex: 1, padding: spacing.lg, gap: spacing.lg }}>
          <Text variant="eyebrow" style={{ color: ON_ART_MUTED }}>
            {verseEyebrow}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.pair', { first: quoted, second: verseLine })}
            accessibilityHint={t('today.verseHint')}
            onPress={openVerse}
            style={{ flex: 1, justifyContent: 'flex-end', minHeight: 48 }}
          >
            <Text
              variant="editorial"
              accessibilityLanguage="en"
              style={{ color: ON_ART, fontSize: 24, lineHeight: 34 }}
            >
              {quoted}
            </Text>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text variant="label" style={{ color: ON_ART_MUTED, flex: 1 }}>
              {verseLine}
            </Text>
            <IconButton
              icon={Share2}
              tone="onDark"
              accessibilityLabel={t('today.shareVerse')}
              accessibilityHint={t('today.shareVerseHint')}
              onPress={() => router.push('/share-verse')}
            />
          </View>
        </View>
      </Watercolor>

      <DevotionalCard devotional={devotional} />
      <JourneyCard />

      <View style={{ gap: spacing.sm }}>
        <Text variant="heading">{t('today.exploreTitle')}</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Tile
            icon={BookText}
            title={hasRead ? t('today.continueReading') : t('today.readTitle')}
            subtitle={hasRead ? readingAt : t('today.startWith', { reference: readingAt })}
            onPress={() => router.push('/bible')}
          />
          <Tile
            icon={Headphones}
            title={t('today.listenTitle')}
            subtitle={t('today.listenSubtitle')}
            onPress={() => router.push('/listen')}
          />
        </View>
      </View>
    </Screen>
  );
}
