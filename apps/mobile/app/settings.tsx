import { useTranslation } from 'react-i18next';
import { Globe, MapPin } from 'lucide-react-native';
import { THEME_PREFERENCES } from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { Card, ListItem, Screen, SegmentedTabs, StackHeader, Text } from '@/components';
import { useDetectedCountry } from '@/features/bible/country-rule';
import { ReadingSizeControl } from '@/features/bible/ReadingSizeControl';
import { TranslationPicker } from '@/features/bible/TranslationPicker';
import { useSettingsStore } from '@/lib/settings-store';

export default function SettingsScreen() {
  const { t } = useTranslation();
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
        <ReadingSizeControl />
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
