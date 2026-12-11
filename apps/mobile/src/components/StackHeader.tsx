import { Stack } from 'expo-router';
import { typography } from '@lumen/ui-tokens';
import { useTheme } from '@/theme/ThemeProvider';

/** Native stack header styled with the design tokens. */
export function StackHeader({ title }: { title: string }) {
  const { colors } = useTheme();
  return (
    <Stack.Screen
      options={{
        headerShown: true,
        title,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontFamily: typography.heading.fontFamily, color: colors.textPrimary },
      }}
    />
  );
}
