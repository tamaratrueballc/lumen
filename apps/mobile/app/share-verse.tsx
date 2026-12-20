import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Share, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Image as ImageIcon, MessageSquareText } from 'lucide-react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { spacing } from '@lumen/ui-tokens';
import { Banner, Button, Screen, SegmentedTabs, StackHeader, Text } from '@/components';
import { useDailyVerse } from '@/features/verses/daily-verse';
import {
  FORMAT_RATIO,
  VerseImage,
  type VerseImageFormat,
  type VerseImageStyle,
} from '@/features/verses/VerseImage';

/** Width of the shared picture in pixels; its height follows the format (1350 or 1920). */
export const SHARE_WIDTH = 1080;

/**
 * Share the verse of the day as a picture for a post (4:5) or a reel or story (9:16), in
 * green or cream (D-41). The picture is drawn and saved on the phone; nothing is sent to us.
 */
export default function ShareVerse() {
  const { t, i18n } = useTranslation();
  const now = new Date();
  const verse = useDailyVerse(now);
  const { width: screen, height: screenHeight } = useWindowDimensions();
  const [format, setFormat] = useState<VerseImageFormat>('post');
  const [look, setLook] = useState<VerseImageStyle>('forest');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const shot = useRef<ComponentRef<typeof View>>(null);

  const reference = t('common.pair', { first: verse.reference, second: verse.translation });
  const quote = t('today.quotedVerse', { text: verse.text });
  const date = now.toLocaleDateString(i18n.language, { month: 'long', day: 'numeric' });
  const ratio = FORMAT_RATIO[format];
  const width = Math.round(Math.min(screen - spacing.lg * 2, 420, (screenHeight * 0.55) / ratio));
  const onWeb = Platform.OS === 'web';

  const shareImage = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const uri = await captureRef(shot, {
        format: 'png',
        quality: 1,
        width: SHARE_WIDTH,
        height: Math.round(SHARE_WIDTH * ratio),
      });
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        UTI: 'public.png',
        dialogTitle: t('shareVerse.title'),
      });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const shareText = () =>
    void Share.share({ message: t('today.shareMessage', { text: verse.text, reference }) });

  return (
    <Screen edges={[]}>
      <StackHeader title={t('shareVerse.title')} />
      <SegmentedTabs
        accessibilityLabel={t('shareVerse.format')}
        value={format}
        onChange={(v) => setFormat(v as VerseImageFormat)}
        options={[
          { value: 'post', label: t('shareVerse.post') },
          { value: 'story', label: t('shareVerse.story') },
        ]}
      />
      <SegmentedTabs
        accessibilityLabel={t('shareVerse.colour')}
        value={look}
        onChange={(v) => setLook(v as VerseImageStyle)}
        options={[
          { value: 'forest', label: t('shareVerse.green') },
          { value: 'cream', label: t('shareVerse.cream') },
        ]}
      />
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('shareVerse.previewLabel', { text: verse.text, reference })}
        style={{ alignItems: 'center' }}
      >
        <View
          ref={shot}
          collapsable={false}
          style={{ borderRadius: 12, overflow: 'hidden' }}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <VerseImage
            width={width}
            format={format}
            look={look}
            date={date}
            quote={quote}
            reference={reference}
            brand={t('shareVerse.brand')}
            caption={t('today.verseOfTheDay')}
          />
        </View>
      </View>
      {verse.pending ? (
        <Text variant="caption" tone="secondary">
          {t('shareVerse.pending')}
        </Text>
      ) : null}
      {failed ? <Banner tone="error" title={t('shareVerse.failed')} /> : null}
      <View style={{ gap: spacing.sm }}>
        {onWeb ? (
          <Text variant="caption" tone="secondary">
            {t('shareVerse.onWeb')}
          </Text>
        ) : (
          <Button
            label={t('shareVerse.shareImage')}
            icon={ImageIcon}
            loading={busy}
            disabled={verse.pending}
            onPress={() => void shareImage()}
          />
        )}
        <Button
          label={t('shareVerse.shareText')}
          icon={MessageSquareText}
          variant="secondary"
          disabled={verse.pending}
          onPress={shareText}
        />
      </View>
    </Screen>
  );
}
