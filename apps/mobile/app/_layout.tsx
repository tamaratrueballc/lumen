import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader/400Regular_Italic';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader/600SemiBold';
import { useEnforceTranslationCountryRule } from '@/features/bible/country-rule';
import { useSession } from '@/features/account/auth';
import { useSettingsSync } from '@/features/account/settings-sync';
import { useAnnotationsSync } from '@/features/bible/annotations-sync';
import { useNotesSync } from '@/features/bible/notes-sync';
import { useJournalSync } from '@/features/journal/journal-sync';
import { useJourneySync } from '@/features/journey/journey-sync';
import { useListsSync } from '@/features/lists/lists-sync';
import { useAccessSync } from '@/features/paywall/access';
import { initI18n } from '@/lib/i18n';
import { queryClient } from '@/lib/query-client';
import { useSettingsHydrated } from '@/lib/settings-store';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();
const i18n = initI18n();

function AppShell() {
  const { scheme, colors } = useTheme();
  const hydrated = useSettingsHydrated();
  const { session, loading: sessionLoading } = useSession();
  useSettingsSync(session?.user.id ?? null);
  useAnnotationsSync(session?.user.id ?? null);
  useNotesSync(session?.user.id ?? null);
  useJournalSync(session?.user.id ?? null);
  useJourneySync(session?.user.id ?? null);
  useListsSync(session?.user.id ?? null);
  useAccessSync(sessionLoading ? undefined : (session?.user.id ?? null));
  useEnforceTranslationCountryRule(hydrated);
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    Newsreader_600SemiBold,
  });
  const hydrated = useSettingsHydrated();
  // If fonts fail to load the app still works with system fonts.
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <I18nextProvider i18n={i18n}>
          <QueryClientProvider client={queryClient}>
            <ThemeProvider>
              <AppShell />
            </ThemeProvider>
          </QueryClientProvider>
        </I18nextProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
