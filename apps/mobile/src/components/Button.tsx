import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { icon as iconTokens, radii, spacing, touchTarget } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  onPress: NonNullable<PressableProps['onPress']>;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
}

/** Every button must do something: `onPress` is required. */
export function Button({
  label,
  variant = 'primary',
  icon: Icon,
  loading = false,
  disabled,
  fullWidth = true,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  const palette = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    secondary: { bg: colors.surface, fg: colors.primary, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
    destructive: { bg: colors.surface, fg: colors.errorText, border: colors.error },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => ({
        minHeight: touchTarget,
        alignSelf: fullWidth ? 'stretch' : 'flex-start',
        borderRadius: radii.control,
        borderWidth: 1,
        borderColor: palette.border,
        backgroundColor: palette.bg,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        justifyContent: 'center',
        opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
      })}
      {...rest}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.xs,
        }}
      >
        {loading ? (
          <ActivityIndicator color={palette.fg} />
        ) : Icon ? (
          <Icon
            color={palette.fg}
            size={iconTokens.sizeSmall}
            strokeWidth={iconTokens.strokeWidth}
          />
        ) : null}
        <Text variant="bodyStrong" style={{ color: palette.fg, textAlign: 'center' }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
