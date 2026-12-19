import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookOpen, Library, Sunrise, type LucideIcon } from 'lucide-react-native';
import {
  canOpenEditorial,
  formatReference,
  getBook,
  type EditorialItem,
  type EditorialKind,
} from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import { ListItem } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';
import { useAccess } from '@/features/paywall/access';
import { EDITORIAL, articleHref } from './content';

export const KIND_ICONS: Record<EditorialKind, LucideIcon> = {
  explanation: BookOpen,
  introduction: Library,
  devotional: Sunrise,
};

/** "DEMO · John 3:16–21" for samples, the passage alone otherwise. */
export function useItemSubtitle() {
  const { t } = useTranslation();
  return (item: EditorialItem) => {
    const passage =
      item.kind === 'introduction'
        ? t('study.wholeBook', { book: getBook(item.passage.book)?.name ?? item.passage.book })
        : formatReference(item.passage);
    if (item.demo) return t('common.pair', { first: t('study.demo'), second: passage });
    if (item.pending) return t('common.pair', { first: t('study.draft'), second: passage });
    return passage;
  };
}

/** A list of explanations, introductions or devotionals, each opening its article. */
export function EditorialList({ items }: { items: readonly EditorialItem[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const subtitle = useItemSubtitle();
  const access = useAccess();
  const today = new Date();
  return (
    <View>
      {items.map((item, i) => (
        <View
          key={item.id}
          style={{
            borderTopWidth: i === 0 ? 0 : 1,
            borderTopColor: colors.border,
            paddingVertical: spacing.xxs,
          }}
        >
          <ListItem
            icon={KIND_ICONS[item.kind]}
            title={item.title}
            subtitle={
              canOpenEditorial(item, access, today, EDITORIAL.items)
                ? subtitle(item)
                : t('common.pair', { first: t('plus.badge'), second: subtitle(item) })
            }
            accessibilityHint={t('study.openHint')}
            onPress={() => router.push(articleHref(item.id))}
          />
        </View>
      ))}
    </View>
  );
}
