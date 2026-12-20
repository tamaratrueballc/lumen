import { Pressable, Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  ListPlus,
  NotebookPen,
  PenLine,
  Share2,
  X,
} from 'lucide-react-native';
import {
  explanationsForVerse,
  formatReference,
  HIGHLIGHT_COLORS,
  verseKey,
  type HighlightColor,
} from '@lumen/core';
import { highlightColors, spacing, touchTarget } from '@lumen/ui-tokens';
import { ListItem, Sheet, Text } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';
import { articleHref, EDITORIAL } from '@/features/study/content';
import { useAnnotationsStore } from './annotations-store';
import { useVerseNote } from './notes-store';

export interface VerseActionsSheetProps {
  translation: string;
  book: string;
  chapter: number;
  verse: number | null;
  text: string | null;
  onClose: () => void;
}

/** Highlight, save or share one verse. Saved by reference; the text is never stored. */
export function VerseActionsSheet({
  translation,
  book,
  chapter,
  verse,
  text,
  onClose,
}: VerseActionsSheetProps) {
  const { t } = useTranslation();
  const { colors, scheme } = useTheme();
  const key = verse === null ? '' : verseKey(book, chapter, verse);
  const favorite = useAnnotationsStore((s) => !!s.favorites[key] && !s.favorites[key].deleted);
  const highlight = useAnnotationsStore((s) =>
    s.highlights[key] && !s.highlights[key].deleted ? s.highlights[key].color : null,
  );
  const note = useVerseNote(book, chapter, verse);
  const toggleFavorite = useAnnotationsStore((s) => s.toggleFavorite);
  const setHighlight = useAnnotationsStore((s) => s.setHighlight);
  if (verse === null) return null;
  const explanation = explanationsForVerse(EDITORIAL.items, book, chapter, verse)[0];

  const reference = formatReference({
    book,
    startChapter: chapter,
    startVerse: verse,
    endChapter: chapter,
    endVerse: verse,
  });
  const citation = t('common.pair', { first: reference, second: translation });

  return (
    <Sheet visible onClose={onClose} title={reference}>
      {text ? (
        <Text variant="editorial" accessibilityLanguage="en" numberOfLines={4}>
          {t('today.quotedVerse', { text })}
        </Text>
      ) : null}

      <View style={{ gap: spacing.xs }}>
        <Text variant="label" tone="secondary">
          {t('bible.highlight')}
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('bible.highlight')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
        >
          {HIGHLIGHT_COLORS.map((color: HighlightColor) => {
            const selected = highlight === color;
            return (
              <Pressable
                key={color}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={t(`bible.highlightColors.${color}`)}
                onPress={() => setHighlight(book, chapter, verse, selected ? null : color)}
                style={{
                  width: touchTarget,
                  height: touchTarget,
                  borderRadius: touchTarget / 2,
                  backgroundColor: highlightColors[scheme][color],
                  borderWidth: selected ? 3 : 1,
                  borderColor: selected ? colors.primary : colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {selected ? <Check color={colors.primary} size={20} strokeWidth={2.5} /> : null}
              </Pressable>
            );
          })}
          {highlight ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('bible.removeHighlight')}
              onPress={() => setHighlight(book, chapter, verse, null)}
              style={{
                width: touchTarget,
                height: touchTarget,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X color={colors.textSecondary} size={22} strokeWidth={1.75} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View>
        <ListItem
          icon={favorite ? BookmarkCheck : Bookmark}
          title={favorite ? t('bible.removeFavorite') : t('bible.addFavorite')}
          onPress={() => toggleFavorite(book, chapter, verse)}
        />
        {text ? (
          <ListItem
            icon={Share2}
            title={t('bible.shareVerse')}
            onPress={() =>
              void Share.share({ message: t('today.shareMessage', { text, reference: citation }) })
            }
          />
        ) : null}
        <ListItem
          icon={ListPlus}
          title={t('bible.addToList')}
          onPress={() => {
            onClose();
            router.push({
              pathname: '/add-to-list',
              params: { kind: 'verse', book, chapter: String(chapter), verse: String(verse) },
            });
          }}
        />
        <ListItem
          icon={note ? NotebookPen : PenLine}
          title={note ? t('notes.edit') : t('notes.add')}
          subtitle={note ? note.body.split('\n')[0]!.slice(0, 80) : t('notes.privateHint')}
          onPress={() => {
            onClose();
            router.push({
              pathname: '/note',
              params: { book, chapter: String(chapter), verse: String(verse) },
            });
          }}
        />
        {explanation ? (
          <ListItem
            icon={BookOpen}
            title={t('study.readExplanation')}
            subtitle={explanation.title}
            onPress={() => {
              onClose();
              router.push(articleHref(explanation.id));
            }}
          />
        ) : null}
      </View>
    </Sheet>
  );
}
