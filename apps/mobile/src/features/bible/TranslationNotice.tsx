import { useTranslation } from 'react-i18next';
import { Banner } from '@/components';
import { useSettingsStore } from '@/lib/settings-store';

/** Explains, once, that the country rule changed the user's translation. */
export function TranslationNotice() {
  const { t } = useTranslation();
  const notice = useSettingsStore((s) => s.translationNotice);
  const dismiss = useSettingsStore((s) => s.setTranslationNotice);
  if (!notice) return null;
  const name = (code: string) =>
    t(`translations.${code}` as 'translations.BSB', { defaultValue: code }) as string;
  return (
    <Banner
      tone="warning"
      title={t('settings.translationChangedTitle')}
      body={t('settings.translationChangedBody', { from: name(notice.from), to: name(notice.to) })}
      action={{ label: t('common.close'), onPress: () => dismiss(null) }}
    />
  );
}
