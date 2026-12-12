import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Library } from 'lucide-react-native';
import { EDITORIAL_THEMES, itemsForTheme, type EditorialTheme } from '@lumen/core';
import { EmptyState, Screen, StackHeader } from '@/components';
import { EDITORIAL } from '@/features/study/content';
import { EditorialList } from '@/features/study/EditorialList';

const isTheme = (v: string | undefined): v is EditorialTheme =>
  (EDITORIAL_THEMES as readonly string[]).includes(v ?? '');

/** Everything written on one theme: explanations, introductions and devotionals. */
export default function ThemeScreen() {
  const { t } = useTranslation();
  const { key } = useLocalSearchParams<{ key: string }>();
  const theme = isTheme(key) ? key : null;
  const items = theme ? itemsForTheme(EDITORIAL.items, theme) : [];

  return (
    <Screen edges={[]}>
      <StackHeader title={theme ? t(`study.themes.${theme}`) : t('study.themesTitle')} />
      {items.length ? (
        <EditorialList items={items} />
      ) : (
        <EmptyState
          icon={Library}
          title={t('study.themeEmptyTitle')}
          body={t('study.themeEmptyBody')}
          action={{ label: t('article.backToStudy'), onPress: () => router.navigate('/study') }}
        />
      )}
    </Screen>
  );
}
