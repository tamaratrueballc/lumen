import { Pressable, type PressableProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { icon as iconTokens, radii, touchTarget } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  icon: LucideIcon;
  /** Required: icon-only buttons need a spoken label. */
  accessibilityLabel: string;
  onPress: NonNullable<PressableProps['onPress']>;
  tone?: 'default' | 'brand' | 'onDark' | 'onPrimary';
}

export function IconButton({ icon: Icon, tone = 'default', disabled, ...rest }: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={4}
      style={({ pressed }) => ({
        width: touchTarget,
        height: touchTarget,
        borderRadius: radii.pill,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
      })}
      {...rest}
    >
      <Icon
        color={
          tone === 'brand'
            ? colors.primary
            : tone === 'onDark'
              ? '#FFFFFF'
              : tone === 'onPrimary'
                ? colors.onPrimary
                : colors.textPrimary
        }
        size={iconTokens.size}
        strokeWidth={iconTokens.strokeWidth}
      />
    </Pressable>
  );
}
