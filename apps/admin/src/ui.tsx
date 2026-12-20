import type { ReactNode } from 'react';
import { Pressable, Text as RNText, TextInput, View, type TextStyle } from 'react-native';
import { light as c, radii, spacing } from '@lumen/ui-tokens';

/** Small building blocks for the panel (web, light theme, 17 px text). */

export function Text({
  children,
  tone = 'primary',
  size = 17,
  bold,
  style,
}: {
  children: ReactNode;
  tone?: 'primary' | 'secondary' | 'error' | 'success' | 'onPrimary';
  size?: number;
  bold?: boolean;
  style?: TextStyle;
}) {
  const color = {
    primary: c.textPrimary,
    secondary: c.textSecondary,
    error: c.errorText,
    success: c.successText,
    onPrimary: c.onPrimary,
  }[tone];
  return (
    <RNText
      style={[
        { color, fontSize: size, lineHeight: size * 1.4, fontWeight: bold ? '600' : '400' },
        style,
      ]}
    >
      {children}
    </RNText>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  const bg = variant === 'primary' ? c.primary : variant === 'danger' ? c.errorText : c.surface;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: spacing.md,
        borderRadius: radii.control,
        backgroundColor: bg,
        borderWidth: variant === 'secondary' ? 1 : 0,
        borderColor: c.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      <Text tone={variant === 'secondary' ? 'primary' : 'onPrimary'} bold>
        {label}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChange,
  hint,
  multiline,
  secure,
  type,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  multiline?: boolean;
  secure?: boolean;
  type?: 'email' | 'number';
}) {
  return (
    <View style={{ gap: spacing.xxs, flexGrow: 1 }}>
      <Text bold size={15}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        multiline={multiline}
        secureTextEntry={secure}
        inputMode={type === 'email' ? 'email' : type === 'number' ? 'numeric' : 'text'}
        autoCapitalize={type === 'email' ? 'none' : 'sentences'}
        style={{
          minHeight: multiline ? 260 : 48,
          padding: spacing.sm,
          borderRadius: radii.control,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          color: c.textPrimary,
          fontSize: 17,
          textAlignVertical: multiline ? 'top' : 'center',
        }}
      />
      {hint ? (
        <Text tone="secondary" size={14}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View
      style={{
        gap: spacing.sm,
        padding: spacing.lg,
        borderRadius: radii.card,
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
      }}
    >
      {title ? (
        <Text size={21} bold>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <View style={{ minHeight: '100%', backgroundColor: c.background, alignItems: 'center' }}>
      <View
        style={{ width: '100%', maxWidth: wide ? 1180 : 760, padding: spacing.lg, gap: spacing.md }}
      >
        {children}
      </View>
    </View>
  );
}

export const colors = c;

export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', minHeight: 48 }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          marginTop: 2,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: c.primary,
          backgroundColor: checked ? c.primary : c.surface,
        }}
      />
      <View style={{ flex: 1 }}>
        <Text>{label}</Text>
      </View>
    </Pressable>
  );
}
