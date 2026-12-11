import { Pressable, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { icon as iconTokens, spacing, touchTarget } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  /** Right-aligned value ("BSB", "20 pt"). */
  value?: string;
  /** Without onPress the row is static and shows no chevron. */
  onPress?: () => void;
  tone?: 'default' | 'destructive';
  accessibilityHint?: string;
}

export function ListItem({
  title,
  subtitle,
  icon: Icon,
  value,
  onPress,
  tone = 'default',
  accessibilityHint,
}: ListItemProps) {
  const { colors } = useTheme();
  const color = tone === 'destructive' ? colors.errorText : colors.textPrimary;
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        minHeight: touchTarget,
        paddingVertical: spacing.xs,
      }}
    >
      {Icon ? (
        <Icon
          color={tone === 'destructive' ? colors.error : colors.primary}
          size={iconTokens.size}
          strokeWidth={iconTokens.strokeWidth}
        />
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body" style={{ color }}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="label" tone="secondary">
          {value}
        </Text>
      ) : null}
      {onPress ? (
        <ChevronRight
          color={colors.textSecondary}
          size={iconTokens.sizeSmall}
          strokeWidth={iconTokens.strokeWidth}
        />
      ) : null}
    </View>
  );
  if (!onPress)
    return (
      <View accessible accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}>
        {content}
      </View>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, value].filter(Boolean).join(', ')}
      accessibilityHint={accessibilityHint ?? subtitle}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      {content}
    </Pressable>
  );
}
