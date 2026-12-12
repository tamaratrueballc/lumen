import { useState, type Ref } from 'react';
import { TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { radii, spacing, touchTarget, typography } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'ref'> {
  ref?: Ref<TextInputInstance>;
  label: string;
  hint?: string;
  error?: string | null;
}

export function TextField({ ref, label, hint, error, onFocus, onBlur, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.error : focused ? colors.primary : colors.border;
  return (
    <View style={{ gap: spacing.xxs }}>
      <Text variant="label">{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        allowFontScaling
        maxFontSizeMultiplier={2}
        placeholderTextColor={colors.textSecondary}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={{
          ...typography.body,
          color: colors.textPrimary,
          minHeight: touchTarget,
          borderWidth: focused || error ? 2 : 1,
          borderColor,
          borderRadius: radii.control,
          paddingHorizontal: spacing.sm,
          backgroundColor: colors.surface,
          ...(rest.multiline
            ? { minHeight: 180, paddingVertical: spacing.sm, textAlignVertical: 'top' as const }
            : null),
        }}
        {...rest}
      />
      {error ? (
        <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="secondary">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
