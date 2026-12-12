import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { getBook, type Testament } from '@lumen/core';
import { radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { ListItem, Screen, SegmentedTabs, StackHeader, Text } from '@/components';
import { useReaderStore } from '@/features/bible/reader-store';
import { getManifest, useReaderTranslation } from '@/features/bible/text';
import { useTheme } from '@/theme/ThemeProvider';

/** Choose a book, then a chapter. Lists only what the current translation contains. */
export default function BibleBooks() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { code } = useReaderTranslation();
  const position = useReaderStore((s) => s.position);
  const goTo = useReaderStore((s) => s.goTo);
  const books = getManifest(code)?.books ?? [];
  const testaments = (['OT', 'NT', 'DC'] as const).filter((tst) =>
    books.some((b) => getBook(b.code)?.testament === tst),
  );
  const [testament, setTestament] = useState<Testament>(getBook(position.book)?.testament ?? 'OT');
  const [open, setOpen] = useState<string | null>(position.book);

  return (
    <Screen edges={[]}>
      <StackHeader title={t('bible.chooseBook')} />
      <SegmentedTabs
        accessibilityLabel={t('bible.testament')}
        value={testaments.includes(testament as never) ? testament : 'OT'}
        onChange={setTestament}
        options={testaments.map((value) => ({ value, label: t(`bible.testaments.${value}`) }))}
      />
      <View>
        {books
          .filter((b) => getBook(b.code)?.testament === testament)
          .map((b) => {
            const name = getBook(b.code)?.name ?? b.code;
            const expanded = open === b.code;
            return (
              <View key={b.code} style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <ListItem
                  title={name}
                  value={t('bible.chapterCount', { count: b.chapters.length })}
                  accessibilityHint={t('bible.showChapters')}
                  onPress={() => setOpen(expanded ? null : b.code)}
                />
                {expanded ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: spacing.xs,
                      paddingBottom: spacing.md,
                    }}
                  >
                    {b.chapters.map((n) => {
                      const current = position.book === b.code && position.chapter === n;
                      return (
                        <Pressable
                          key={n}
                          accessibilityRole="button"
                          accessibilityLabel={t('bible.chapterA11y', { book: name, chapter: n })}
                          accessibilityState={{ selected: current }}
                          onPress={() => {
                            goTo({ book: b.code, chapter: n });
                            router.back();
                          }}
                          style={({ pressed }) => ({
                            width: touchTarget + 4,
                            height: touchTarget + 4,
                            borderRadius: radii.control,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: current ? colors.primary : colors.surface,
                            borderWidth: 1,
                            borderColor: current ? colors.primary : colors.border,
                            opacity: pressed ? 0.7 : 1,
                          })}
                        >
                          <Text variant="bodyStrong" tone={current ? 'onPrimary' : 'primary'}>
                            {t('bible.chapterNumber', { chapter: n })}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}
      </View>
    </Screen>
  );
}
