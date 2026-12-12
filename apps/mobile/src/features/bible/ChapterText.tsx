import { Fragment, memo, useMemo } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { verseKey, type BundledChapter, type BundledVerse, type HighlightColor } from '@lumen/core';
import { highlightColors, readingTextStyle, spacing } from '@lumen/ui-tokens';
import { Text } from '@/components';
import { useSettingsStore } from '@/lib/settings-store';
import { useTheme } from '@/theme/ThemeProvider';

const SPACE = ' ';
const NOTE_MARK = ' ✎';

/** A run of verses shown together: a prose paragraph, or one line of poetry. */
interface Block {
  heading?: string;
  indent: number;
  verses: BundledVerse[];
}

/**
 * Groups verses as the source lays them out: a new block at each paragraph, heading or
 * poetry line. The words themselves are never changed.
 */
export function toBlocks(chapter: BundledChapter): Block[] {
  const blocks: Block[] = [];
  for (const v of chapter.v) {
    const last = blocks[blocks.length - 1];
    const poetry = (v.q ?? 0) > 0;
    const startNew = !last || !!v.h || v.p === 1 || poetry || last.indent > 0;
    if (startNew) {
      blocks.push({
        ...(v.h ? { heading: v.h } : {}),
        indent: poetry ? v.q! : 0,
        verses: [v],
      });
    } else {
      last.verses.push(v);
    }
  }
  return blocks;
}

export interface ChapterTextProps {
  book: string;
  chapter: BundledChapter;
  highlights: Record<string, { color: HighlightColor; deleted?: true }>;
  /** Verses with a private note (keys from `verseKey`), shown with a small mark. */
  notes?: Record<string, { deleted?: true }>;
  selectedVerse: number | null;
  onSelectVerse: (verse: number) => void;
  /** Reports where each verse's block starts, to scroll to a verse. */
  onVerseLayout?: (verse: number, y: number) => void;
  /** Accessibility language of the text (all bundled translations are English). */
  language?: string;
}

/** The text of one chapter, with verse numbers, headings, highlights and a selected verse. */
export const ChapterText = memo(function ChapterText({
  book,
  chapter,
  highlights,
  notes,
  selectedVerse,
  onSelectVerse,
  onVerseLayout,
  language = 'en',
}: ChapterTextProps) {
  const { t } = useTranslation();
  const { colors, scheme } = useTheme();
  const size = useSettingsStore((s) => s.readingFontSize);
  const textStyle = readingTextStyle(size);
  const blocks = useMemo(() => toBlocks(chapter), [chapter]);
  const marks = highlightColors[scheme];

  return (
    <View style={{ gap: spacing.sm }}>
      {chapter.sup ? (
        <Text variant="eyebrow" tone="secondary" accessibilityLanguage={language}>
          {chapter.sup}
        </Text>
      ) : null}
      {blocks.map((block) => {
        const first = block.verses[0]!;
        const onLayout = onVerseLayout
          ? (e: LayoutChangeEvent) => {
              for (const v of block.verses) onVerseLayout(v.n, e.nativeEvent.layout.y);
            }
          : undefined;
        return (
          <View key={first.n} onLayout={onLayout} style={{ gap: spacing.xs }}>
            {block.heading ? (
              <Text
                variant="bodyStrong"
                accessibilityRole="header"
                accessibilityLanguage={language}
                style={{ marginTop: spacing.sm }}
              >
                {block.heading}
              </Text>
            ) : null}
            <Text
              variant="editorial"
              accessibilityLanguage={language}
              style={[
                textStyle,
                { paddingLeft: block.indent > 1 ? spacing.lg * (block.indent - 1) : 0 },
              ]}
            >
              {block.verses.map((v, i) => {
                const key = verseKey(book, chapter.n, v.n);
                const mark = highlights[key];
                const hasNote = !!notes?.[key] && !notes[key].deleted;
                const selected = selectedVerse === v.n;
                const number = v.e ? `${v.n}–${v.e}` : `${v.n}`;
                return (
                  <Fragment key={v.n}>
                    {i > 0 ? SPACE : null}
                    <Text
                      accessibilityRole="link"
                      accessibilityLabel={
                        hasNote
                          ? t('bible.verseWithNoteA11y', { verse: number, text: v.t })
                          : t('bible.verseA11y', { verse: number, text: v.t })
                      }
                      accessibilityHint={t('bible.verseHint')}
                      onPress={() => onSelectVerse(v.n)}
                      style={[
                        mark && !mark.deleted ? { backgroundColor: marks[mark.color] } : null,
                        selected
                          ? {
                              textDecorationLine: 'underline',
                              textDecorationStyle: 'dotted',
                              textDecorationColor: colors.primary,
                            }
                          : null,
                      ]}
                    >
                      <Text
                        variant="caption"
                        style={{ color: colors.primary, fontSize: Math.round(size * 0.6) }}
                      >
                        {t('bible.verseNumber', { verse: number })}
                      </Text>
                      <VerseWords verse={v} />
                      {hasNote ? (
                        <Text style={{ color: colors.primary }} importantForAccessibility="no">
                          {NOTE_MARK}
                        </Text>
                      ) : null}
                    </Text>
                  </Fragment>
                );
              })}
            </Text>
          </View>
        );
      })}
    </View>
  );
});

/** Verse text with its styled ranges (added words in italics, speaker labels muted). */
function VerseWords({ verse }: { verse: BundledVerse }) {
  const { colors } = useTheme();
  if (!verse.s?.length) return <>{verse.t}</>;
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const [start, end, style] of verse.s) {
    if (start > at) parts.push(verse.t.slice(at, start));
    const words = verse.t.slice(start, end);
    if (style === 'add')
      parts.push(
        <Text key={start} style={{ fontStyle: 'italic' }}>
          {words}
        </Text>,
      );
    else if (style === 'speaker')
      parts.push(
        <Text key={start} style={{ fontStyle: 'italic', color: colors.textSecondary }}>
          {words}
        </Text>,
      );
    else parts.push(words);
    at = end;
  }
  if (at < verse.t.length) parts.push(verse.t.slice(at));
  return <>{parts}</>;
}
