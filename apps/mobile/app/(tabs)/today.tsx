import { Share, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookText, Headphones, Share2 } from 'lucide-react-native';
import { formatReference } from '@lumen/core';
import { radii, spacing } from '@lumen/ui-tokens';
import { Artwork, Card, IconButton, Screen, Text, Tile } from '@/components';
import { SAMPLE_VERSE, SAMPLE_VERSE_REFERENCE } from '@/features/bible/sample-verse';
import { useReaderStore } from '@/features/bible/reader-store';
import { TranslationNotice } from '@/features/bible/TranslationNotice';

const ON_ART = '#FFFFFF';
const ON_ART_MUTED = 'rgba(255, 255, 255, 0.88)';

function greetingKey(hour: number) {
  if (hour < 12) return 'today.greetingMorning';
  if (hour < 18) return 'today.greetingAfternoon';
  return 'today.greetingEvening';
}

export default function Today() {
  const { t, i18n } = useTranslation();
  const position = useReaderStore((s) => s.position);
  const hasRead = useReaderStore((s) => s.lastReadAt !== null);
  const readingAt = formatReference({
    book: position.book,
    startChapter: position.chapter,
    endChapter: position.chapter,
  });
  const now = new Date();
  const date = now.toLocaleDateString(i18n.language, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const verseLine = t('common.pair', {
    first: SAMPLE_VERSE_REFERENCE,
    second: SAMPLE_VERSE.translation,
  });
  const quoted = t('today.quotedVerse', { text: SAMPLE_VERSE.text });

  return (
    <Screen>
      <View style={{ gap: spacing.xxs }}>
        <Text variant="eyebrow" tone="secondary">
          {date}
        </Text>
        <Text variant="title">{t(greetingKey(now.getHours()))}</Text>
      </View>

      <TranslationNotice />

      <Artwork variant="forest" radius={radii.card + 4} style={{ minHeight: 260 }}>
        <View style={{ flex: 1, padding: spacing.lg, gap: spacing.lg }}>
          <Text variant="eyebrow" style={{ color: ON_ART_MUTED }}>
            {t('today.verseOfTheDay')}
          </Text>
          <View style={{ flex: 1, justifyContent: 'flex-end' }}>
            <Text
              variant="editorial"
              accessibilityLanguage="en"
              style={{ color: ON_ART, fontSize: 24, lineHeight: 34 }}
            >
              {quoted}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text variant="label" style={{ color: ON_ART_MUTED, flex: 1 }}>
              {verseLine}
            </Text>
            <IconButton
              icon={Share2}
              tone="onDark"
              accessibilityLabel={t('today.shareVerse')}
              onPress={() =>
                void Share.share({
                  message: t('today.shareMessage', {
                    text: SAMPLE_VERSE.text,
                    reference: verseLine,
                  }),
                })
              }
            />
          </View>
        </View>
      </Artwork>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Artwork
          variant="sand"
          hills={false}
          radius={radii.control}
          style={{ width: 64, height: 64 }}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="eyebrow" tone="secondary">
            {t('common.pair', {
              first: t('today.devotionalEyebrow'),
              second: t('common.comingSoon'),
            })}
          </Text>
          <Text variant="bodyStrong">{t('today.devotionalTitle')}</Text>
          <Text variant="caption" tone="secondary">
            {t('today.comingSoonBody')}
          </Text>
        </View>
      </Card>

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
            subtitle={t('common.comingSoon')}
            onPress={() => router.push('/listen')}
          />
        </View>
      </View>
    </Screen>
  );
}
