import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Check } from 'lucide-react-native';
import { Banner, Button, ErrorState, ListItem, Sheet, SkeletonGroup, Text } from '@/components';
import { useIsOffline } from '@/lib/network';
import { useSettingsStore } from '@/lib/settings-store';
import { useDetectedCountry } from './country-rule';
import { isOnDevice } from './text';
import { useAvailableTranslations } from './translations';

/** Current translation row + sheet to change it. Respects the country rule. */
export function TranslationPicker() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = useSettingsStore((s) => s.translationCode);
  const label = (code: string) =>
    t(`translations.${code}` as 'translations.BSB', { defaultValue: code }) as string;
  return (
    <>
      <ListItem
        icon={BookOpen}
        title={t('settings.translation')}
        subtitle={label(current)}
        value={current}
        onPress={() => setOpen(true)}
        accessibilityHint={t('bible.changeTranslation')}
      />
      <TranslationSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

/**
 * Sheet listing the translations allowed in the user's country. A translation whose
 * text is not on this device yet (KJV) is shown but cannot be chosen.
 */
export function TranslationSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const offline = useIsOffline();
  const current = useSettingsStore((s) => s.translationCode);
  const setTranslation = useSettingsStore((s) => s.setTranslation);
  const country = useDetectedCountry();
  const { available, isPending, isError, refetch, data } = useAvailableTranslations(
    country.data?.code ?? null,
  );
  const label = (code: string) =>
    t(`translations.${code}` as 'translations.BSB', { defaultValue: code }) as string;

  return (
    <Sheet visible={visible} onClose={onClose} title={t('settings.translation')}>
      {isPending || country.isPending ? (
        <SkeletonGroup label={t('a11y.loadingContent')} />
      ) : isError ? (
        <ErrorState offline={offline} onRetry={() => void refetch()} />
      ) : data && data.length === 0 ? (
        <Banner title={t('states.emptyTitle')} />
      ) : (
        available.map((translation) => {
          const selected = translation.code === current;
          if (!isOnDevice(translation.code))
            return (
              <ListItem
                key={translation.code}
                title={label(translation.code)}
                subtitle={t('bible.notOnDevice')}
                value={translation.code}
              />
            );
          return (
            <ListItem
              key={translation.code}
              icon={selected ? Check : undefined}
              title={label(translation.code)}
              subtitle={selected ? t('common.selected') : undefined}
              value={translation.code}
              onPress={() => {
                setTranslation(translation.code);
                onClose();
              }}
            />
          );
        })
      )}
      <Text variant="caption" tone="secondary">
        {t('settings.translationSourceNote')}
      </Text>
      <Button label={t('common.done')} variant="secondary" onPress={onClose} />
    </Sheet>
  );
}
