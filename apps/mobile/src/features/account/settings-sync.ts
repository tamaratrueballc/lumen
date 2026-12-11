import { useEffect, useRef } from 'react';
import { userSettingsSchema } from '@lumen/core';
import { supabase } from '@/lib/supabase';
import { useSettingsStore } from '@/lib/settings-store';

/**
 * Mirrors device settings to private.user_settings while signed in.
 * On sign-in the server copy wins (it is what the user chose on their other devices);
 * afterwards local changes are pushed, debounced.
 */
export function useSettingsSync(userId: string | null): void {
  const pulled = useRef<string | null>(null);

  useEffect(() => {
    if (!supabase || !userId || pulled.current === userId) return;
    pulled.current = userId;
    void supabase
      .schema('private')
      .from('user_settings')
      .select('translation_code, reading_font_size, theme, locale')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        const parsed = userSettingsSchema.safeParse({
          translationCode: data.translation_code,
          readingFontSize: data.reading_font_size,
          theme: data.theme,
          locale: data.locale,
        });
        if (parsed.success) useSettingsStore.getState().applyRemoteSettings(parsed.data);
      });
  }, [userId]);

  useEffect(() => {
    if (!supabase || !userId) return;
    const client = supabase;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = useSettingsStore.subscribe((state, prev) => {
      if (
        state.translationCode === prev.translationCode &&
        state.readingFontSize === prev.readingFontSize &&
        state.theme === prev.theme &&
        state.locale === prev.locale
      ) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        void client
          .schema('private')
          .from('user_settings')
          .update({
            translation_code: state.translationCode,
            reading_font_size: state.readingFontSize,
            theme: state.theme,
            locale: state.locale,
          })
          .eq('user_id', userId);
      }, 800);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);
}
