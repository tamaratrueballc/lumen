import { View } from 'react-native';
import { Hourglass, type LucideIcon } from 'lucide-react-native';
import { spacing } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from './Button';
import { Text } from './Text';

export interface EmptyStateProps {
  title: string;
  body?: string;
  icon?: LucideIcon;
  /** Optional, but if present it must do something real. */
  action?: { label: string; onPress: () => void };
  /** Small label above the title, e.g. "Coming soon". */
  eyebrow?: string;
}

export function EmptyState({
  title,
  body,
  icon: Icon = Hourglass,
  action,
  eyebrow,
}: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.xl,
        paddingHorizontal: spacing.md,
      }}
    >
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: colors.surfaceSecondary,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.xs,
        }}
      >
        <Icon color={colors.primary} size={32} strokeWidth={1.75} />
      </View>
      {eyebrow ? (
        <Text variant="label" tone="brand" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
          {eyebrow}
        </Text>
      ) : null}
      <Text variant="heading" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {body ? (
        <Text variant="body" tone="secondary" style={{ textAlign: 'center' }}>
          {body}
        </Text>
      ) : null}
      {action ? (
        <Button
          label={action.label}
          onPress={action.onPress}
          variant="secondary"
          fullWidth={false}
        />
      ) : null}
    </View>
  );
}
