import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Bookmark, Highlighter, X } from 'lucide-react-native';
import { formatReference, parseVerseKey } from '@lumen/core';
import { highlightColors, radii, spacing } from '@lumen/ui-tokens';
import { EmptyState, IconButton, Screen, SegmentedTabs, StackHeader, Text } from '@/components';
import { activeEntries, useAnnotationsStore } from '@/features/bible/annotations-store';
import { useReaderStore } from '@/features/bible/reader-store';
import { useReaderTranslation, verseText } from '@/features/bible/text';
import { useTheme } from '@/theme/ThemeProvider';

type Tab = 'favorites' | 'highlights';

/** Saved verses and highlights. Stored as references; the text comes from the current translation. */
export default function Favorites() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('favorites');
  const favorites = useAnnotationsStore((s) => s.favorites);
  const highlights = useAnnotationsStore((s) => s.highlights);
  const toggleFavorite = useAnnotationsStore((s) => s.toggleFavorite);
  const setHighlight = useAnnotationsStore((s) => s.setHighlight);
  const goTo = useReaderStore((s) => s.goTo);
  const { code } = useReaderTranslation();
  const entries = tab === 'favorites' ? activeEntries(favorites) : activeEntries(highlights);

  return (
    <Screen edges={[]}>
      <StackHeader title={t('favorites.title')} />
      <SegmentedTabs
        accessibilityLabel={t('favorites.title')}
        value={tab}
        onChange={setTab}
        options={[
          { value: 'favorites', label: t('favorites.tabFavorites') },
          { value: 'highlights', label: t('favorites.tabHighlights') },
        ]}
      />
      {entries.length === 0 ? (
        <EmptyState
          icon={tab === 'favorites' ? Bookmark : Highlighter}
          title={t(`favorites.empty.${tab}.title`)}
          body={t(`favorites.empty.${tab}.body`)}
        />
      ) : (
        <View>
          {entries.map(([key, entry]) => {
            const ref = parseVerseKey(key);
            if (!ref) return null;
            const color =
              'color' in entry ? (entry.color as keyof typeof highlightColors.light) : null;
            return (
              <SavedVerse
                key={key}
                reference={formatReference({
                  book: ref.book,
                  startChapter: ref.chapter,
                  startVerse: ref.verse,
                  endChapter: ref.chapter,
                  endVerse: ref.verse,
                })}
                text={verseText(code, ref.book, ref.chapter, ref.verse)}
                translation={code}
                color={color}
                onOpen={() => {
                  goTo({ book: ref.book, chapter: ref.chapter }, ref.verse);
                  router.navigate('/bible');
                }}
                onRemove={() =>
                  tab === 'favorites'
                    ? toggleFavorite(ref.book, ref.chapter, ref.verse)
                    : setHighlight(ref.book, ref.chapter, ref.verse, null)
                }
                removeLabel={t(`favorites.remove.${tab}`)}
              />
            );
          })}
        </View>
      )}
    </Screen>
  );
}

function SavedVerse({
  reference,
  text,
  translation,
  color,
  onOpen,
  onRemove,
  removeLabel,
}: {
  reference: string;
  text: string | null;
  translation: string;
  color: keyof typeof highlightColors.light | null;
  onOpen: () => void;
  onRemove: () => void;
  removeLabel: string;
}) {
  const { t } = useTranslation();
  const { colors, scheme } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${reference}. ${text ?? t('favorites.notInTranslation', { code: translation })}`}
        accessibilityHint={t('favorites.openHint')}
        onPress={onOpen}
        style={({ pressed }) => ({
          flex: 1,
          paddingVertical: spacing.sm,
          gap: spacing.xxs,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          {color ? (
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: radii.pill,
                backgroundColor: highlightColors[scheme][color],
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
          ) : null}
          <Text variant="label" tone="brand">
            {reference}
          </Text>
        </View>
        <Text
          variant="editorial"
          tone={text ? 'primary' : 'secondary'}
          accessibilityLanguage="en"
          numberOfLines={3}
        >
          {text ?? t('favorites.notInTranslation', { code: translation })}
        </Text>
      </Pressable>
      <IconButton icon={X} accessibilityLabel={`${removeLabel}: ${reference}`} onPress={onRemove} />
    </View>
  );
}
