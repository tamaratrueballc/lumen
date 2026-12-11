import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { resolveTranslationForCountry } from '@lumen/core';
import { detectCountry } from '@/lib/store-country';
import { useSettingsStore } from '@/lib/settings-store';
import { useTranslationsQuery } from './translations';

export function useDetectedCountry() {
  return useQuery({
    queryKey: ['store-country'],
    queryFn: detectCountry,
    staleTime: 60 * 60 * 1000,
  });
}

/**
 * Applies the country rule on launch and whenever the store country changes:
 * a KJV user whose account becomes GB is moved to BSB, and told why once.
 */
export function useEnforceTranslationCountryRule(enabled: boolean): void {
  const country = useDetectedCountry();
  const translations = useTranslationsQuery();
  const current = useSettingsStore((s) => s.translationCode);
  const setTranslation = useSettingsStore((s) => s.setTranslation);
  const setNotice = useSettingsStore((s) => s.setTranslationNotice);

  useEffect(() => {
    if (!enabled || !country.data || !translations.data || translations.data.length === 0) return;
    if (!translations.data.some((t) => t.code === 'BSB')) return; // fallback not published yet
    const result = resolveTranslationForCountry(current, translations.data, country.data.code);
    if (result.changed && result.code !== current) {
      setTranslation(result.code);
      if (result.reason === 'excluded_in_country') setNotice({ from: current, to: result.code });
    }
  }, [enabled, country.data, translations.data, current, setTranslation, setNotice]);
}
