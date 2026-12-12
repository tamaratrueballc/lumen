import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Minus, Plus } from 'lucide-react-native';
import { READING_FONT_SIZE } from '@lumen/core';
import { reading } from '@lumen/ui-tokens';
import { IconButton, Text, VerseText } from '@/components';
import { useSettingsStore } from '@/lib/settings-store';
import { SAMPLE_VERSE } from './sample-verse';

/** − / size / + for Bible text, with a live preview. Used in Settings and the reader. */
export function ReadingSizeControl({ preview = true }: { preview?: boolean }) {
  const { t } = useTranslation();
  const size = useSettingsStore((s) => s.readingFontSize);
  const setSize = useSettingsStore((s) => s.setReadingFontSize);
  return (
    <>
      <Text variant="bodyStrong">{t('settings.readingSize')}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton
          icon={Minus}
          accessibilityLabel={t('settings.decreaseSize')}
          disabled={size <= READING_FONT_SIZE.min}
          onPress={() => setSize(size - reading.step)}
        />
        <Text variant="bodyStrong" accessibilityLiveRegion="polite">
          {t('settings.readingSizeValue', { size })}
        </Text>
        <IconButton
          icon={Plus}
          accessibilityLabel={t('settings.increaseSize')}
          disabled={size >= READING_FONT_SIZE.max}
          onPress={() => setSize(size + reading.step)}
        />
      </View>
      {preview ? (
        <>
          <Text variant="caption" tone="secondary">
            {t('settings.readingPreview')}
          </Text>
          <VerseText text={SAMPLE_VERSE.text} fontSize={size} />
        </>
      ) : null}
    </>
  );
}
