import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { colors, motion, type ColorScheme, type ColorSchemeName } from '@lumen/ui-tokens';
import { useSettingsStore } from '@/lib/settings-store';

export interface Theme {
  scheme: ColorSchemeName;
  colors: ColorScheme;
  /** Animation durations, already set to 0 when the OS asks to reduce motion. */
  durations: { fast: number; normal: number };
  reduceMotion: boolean;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = useSettingsStore((s) => s.theme);
  const system = useColorScheme();
  const reduceMotion = useReducedMotion();
  const scheme: ColorSchemeName =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<Theme>(
    () => ({
      scheme,
      colors: colors[scheme],
      reduceMotion,
      durations: reduceMotion ? { fast: 0, normal: 0 } : { ...motion },
    }),
    [scheme, reduceMotion],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
}
