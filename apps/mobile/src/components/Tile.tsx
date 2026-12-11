import { Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { icon as iconTokens, radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

export interface TileProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  /** Without `onPress` the tile is information only (never a dead button). */
  onPress?: () => void;
}

/** Half-width card with an icon, a title and one line under it. */
export function Tile({ icon: Icon, title, subtitle, onPress }: TileProps) {
  const { colors } = useTheme();
  const content = (
    <View style={{ gap: spacing.sm }}>
      <Icon color={colors.primary} size={iconTokens.size} strokeWidth={iconTokens.strokeWidth} />
      <View>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" tone="secondary">
          {subtitle}
        </Text>
      </View>
    </View>
  );
  const frame = {
    flex: 1,
    minHeight: touchTarget * 2,
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  } as const;
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={`${title}. ${subtitle}`} style={frame}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [frame, { opacity: pressed ? 0.85 : 1 }]}
    >
      {content}
    </Pressable>
  );
}
