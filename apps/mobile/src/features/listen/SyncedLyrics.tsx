import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BookOpenText } from 'lucide-react-native';
import { cueAt, formatReference, type MusicTrack, type VerseRef } from '@lumen/core';
import { radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { Button, Card, Text } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * The words of a song (D-33). With synced lyrics, the line being sung is highlighted, a
 * marked line jumps to its moment, and the verse being sung can be opened in the reader.
 */
export function SyncedLyrics({
  track,
  position,
  onSeek,
  onOpenVerse,
}: {
  track: MusicTrack;
  position: number;
  onSeek: (seconds: number) => void;
  onOpenVerse: (verse: VerseRef) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const cues = track.cues ?? [];
  const current = cueAt(cues, position);
  const cueByLine = new Map(cues.map((c) => [c.line, c]));
  let index = -1;

  const verseLabel = (v: VerseRef) =>
    formatReference({
      book: v.book,
      startChapter: v.chapter,
      startVerse: v.verse,
      endChapter: v.chapter,
      endVerse: v.verse,
    });

  return (
    <Card style={{ gap: spacing.sm }}>
      <Text variant="heading" accessibilityRole="header">
        {t('player.lyrics')}
      </Text>

      {current?.verse ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="eyebrow" tone="brand">
            {t('player.nowSinging', { reference: verseLabel(current.verse) })}
          </Text>
          <Button
            label={t('player.readVerse', { reference: verseLabel(current.verse) })}
            variant="secondary"
            icon={BookOpenText}
            onPress={() => onOpenVerse(current.verse!)}
          />
        </View>
      ) : cues.length ? (
        <Text variant="caption" tone="secondary">
          {t('player.syncedHint')}
        </Text>
      ) : null}

      {track.lyrics.length === 0 ? (
        <Text variant="body" tone="secondary">
          {t('player.noLyrics')}
        </Text>
      ) : (
        track.lyrics.map((section, i) => (
          <View key={i} style={{ gap: 2 }}>
            {section.label ? (
              <Text variant="label" tone="secondary">
                {section.label}
              </Text>
            ) : null}
            {section.lines.map((line, j) => {
              index += 1;
              const cue = cueByLine.get(index);
              const singing = !!cue && cue === current;
              const text = (
                <Text
                  variant={singing ? 'bodyStrong' : 'editorial'}
                  tone={singing ? 'brand' : 'primary'}
                  accessibilityLanguage="en"
                >
                  {line}
                </Text>
              );
              if (!cue) return <View key={j}>{text}</View>;
              return (
                <Pressable
                  key={j}
                  accessibilityRole="button"
                  accessibilityLabel={line}
                  accessibilityHint={t('player.jumpToLineHint')}
                  accessibilityState={{ selected: singing }}
                  onPress={() => onSeek(cue.at)}
                  style={({ pressed }) => ({
                    minHeight: touchTarget,
                    justifyContent: 'center',
                    paddingHorizontal: spacing.xs,
                    marginHorizontal: -spacing.xs,
                    borderRadius: radii.control,
                    backgroundColor: singing ? colors.surfaceSecondary : 'transparent',
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  {text}
                </Pressable>
              );
            })}
          </View>
        ))
      )}
    </Card>
  );
}
