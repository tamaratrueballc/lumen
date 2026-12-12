import { View } from 'react-native';
import type { EditorialBlock, InlineRun } from '@lumen/core';
import { readingTextStyle, spacing } from '@lumen/ui-tokens';
import { Text } from '@/components';
import { useSettingsStore } from '@/lib/settings-store';
import { useTheme } from '@/theme/ThemeProvider';

const BULLET = '•';

function Runs({ runs }: { runs: InlineRun[] }) {
  return runs.map((r, i) => (
    <Text
      key={i}
      style={{
        fontWeight: r.b ? '600' : undefined,
        fontStyle: r.i ? 'italic' : undefined,
      }}
    >
      {r.t}
    </Text>
  ));
}

/** The text of an explanation or devotional, at the reader's chosen size. */
export function EditorialBody({ blocks }: { blocks: readonly EditorialBlock[] }) {
  const { colors } = useTheme();
  const size = useSettingsStore((s) => s.readingFontSize);
  const text = readingTextStyle(size);

  return (
    <View style={{ gap: spacing.md }}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'heading':
            return (
              <Text
                key={i}
                variant="heading"
                accessibilityRole="header"
                accessibilityLanguage="en"
                style={{ marginTop: spacing.sm }}
              >
                {block.text}
              </Text>
            );
          case 'paragraph':
            return (
              <Text key={i} variant="editorial" accessibilityLanguage="en" style={text}>
                <Runs runs={block.runs} />
              </Text>
            );
          case 'quote':
            return (
              <View
                key={i}
                style={{
                  borderLeftWidth: 3,
                  borderLeftColor: colors.primary,
                  paddingLeft: spacing.md,
                  gap: spacing.xxs,
                }}
              >
                <Text
                  variant="editorial"
                  accessibilityLanguage="en"
                  style={[text, { fontStyle: 'italic' }]}
                >
                  <Runs runs={block.runs} />
                </Text>
                {block.cite ? (
                  <Text variant="label" tone="secondary">
                    {block.cite}
                  </Text>
                ) : null}
              </View>
            );
          case 'list':
            return (
              <View key={i} style={{ gap: spacing.xs }}>
                {block.items.map((runs, j) => (
                  <View key={j} style={{ flexDirection: 'row', gap: spacing.sm }}>
                    <Text variant="editorial" style={text} importantForAccessibility="no">
                      {BULLET}
                    </Text>
                    <Text
                      variant="editorial"
                      accessibilityLanguage="en"
                      style={[text, { flex: 1 }]}
                    >
                      <Runs runs={runs} />
                    </Text>
                  </View>
                ))}
              </View>
            );
        }
      })}
    </View>
  );
}
