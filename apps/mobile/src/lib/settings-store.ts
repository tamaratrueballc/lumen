import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_USER_SETTINGS,
  READING_FONT_SIZE,
  type InterestId,
  type UserSettings,
} from '@lumen/core';

/**
 * Device-local preferences. Non-sensitive only (no notes, no journal text).
 * When signed in, settings are mirrored to private.user_settings.
 */
interface SettingsState extends UserSettings {
  onboardingCompleted: boolean;
  interests: InterestId[];
  /** Set when the country rule replaced the user's translation, so the UI can explain it once. */
  translationNotice: { from: string; to: string } | null;
  setTranslation: (code: string) => void;
  setReadingFontSize: (size: number) => void;
  setTheme: (theme: UserSettings['theme']) => void;
  setInterests: (interests: InterestId[]) => void;
  completeOnboarding: () => void;
  setTranslationNotice: (notice: { from: string; to: string } | null) => void;
  applyRemoteSettings: (settings: Partial<UserSettings>) => void;
}

const clampSize = (size: number) =>
  Math.min(READING_FONT_SIZE.max, Math.max(READING_FONT_SIZE.min, Math.round(size)));

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_USER_SETTINGS,
      onboardingCompleted: false,
      interests: [],
      translationNotice: null,
      setTranslation: (translationCode) => set({ translationCode }),
      setReadingFontSize: (size) => set({ readingFontSize: clampSize(size) }),
      setTheme: (theme) => set({ theme }),
      setInterests: (interests) => set({ interests }),
      completeOnboarding: () => set({ onboardingCompleted: true }),
      setTranslationNotice: (translationNotice) => set({ translationNotice }),
      applyRemoteSettings: (settings) => set(settings),
    }),
    {
      name: 'lumen.settings.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        translationCode,
        readingFontSize,
        theme,
        locale,
        onboardingCompleted,
        interests,
        translationNotice,
      }) => ({
        translationCode,
        readingFontSize,
        theme,
        locale,
        onboardingCompleted,
        interests,
        translationNotice,
      }),
    },
  ),
);

/** True once persisted settings have been read from disk. */
export function useSettingsHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useSettingsStore.persist.onFinishHydration(onChange),
    () => useSettingsStore.persist.hasHydrated(),
  );
}
