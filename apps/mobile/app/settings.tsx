import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Globe, MapPin, Minus, Plus } from 'lucide-react-native';
import { READING_FONT_SIZE, THEME_PREFERENCES } from '@lumen/core';
import { reading, spacing } from '@lumen/ui-tokens';
import {
  Card,
  IconButton,
  ListItem,
  Screen,
  SegmentedTabs,
  StackHeader,
  Text,
  VerseText,
} from '@/components';
import { useDetectedCountry } from '@/features/bible/country-rule';
import { SAMPLE_VERSE } from '@/features/bible/sample-verse';
import { TranslationPicker } from '@/features/bible/TranslationPicker';
import { useSettingsStore } from '@/lib/settings-store';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const size = useSettingsStore((s) => s.readingFontSize);
  const setSize = useSettingsStore((s) => s.setReadingFontSize);
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const country = useDetectedCountry();

  return (
    <Screen edges={[]}>
      <StackHeader title={t('settings.title')} />

      <Card>
        <TranslationPicker />
      </Card>

      <Card>
        <Text variant="bodyStrong">{t('settings.readingSize')}</Text>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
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
        <Text variant="caption" tone="secondary">
          {t('settings.readingPreview')}
        </Text>
        <VerseText text={SAMPLE_VERSE.text} fontSize={size} />
      </Card>

      <Card>
        <Text variant="bodyStrong">{t('settings.theme')}</Text>
        <SegmentedTabs
          accessibilityLabel={t('settings.theme')}
          value={theme}
          onChange={setTheme}
          options={THEME_PREFERENCES.map((value) => ({
            value,
            label: t(`settings.themeOptions.${value}`),
          }))}
        />
      </Card>

      <Card style={{ gap: spacing.xxs }}>
        <ListItem
          icon={Globe}
          title={t('settings.language')}
          value={t('settings.languageOptions.en')}
          subtitle={t('settings.languageNote')}
        />
        <ListItem
          icon={MapPin}
          title={t('settings.country')}
          value={country.data?.code ?? t('settings.countryUnknown')}
          subtitle={t(`settings.countrySource.${country.data?.source ?? 'unknown'}`)}
        />
      </Card>
    </Screen>
  );
}
