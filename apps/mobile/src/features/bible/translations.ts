import { useQuery } from '@tanstack/react-query';
import { availableTranslations } from '@lumen/core';
import { supabase } from '@/lib/supabase';
import { LOCAL_TRANSLATIONS, type TranslationSummary } from './catalog';

async function fetchTranslations(): Promise<TranslationSummary[]> {
  if (!supabase) return [...LOCAL_TRANSLATIONS];
  const { data, error } = await supabase
    .schema('content')
    .from('bible_translations')
    .select('code, name, canon, is_active, excluded_countries, sort_order')
    .order('sort_order');
  if (error) throw error;
  return data.map((row) => ({
    code: row.code,
    name: row.name,
    canon: row.canon === 'ecumenical' ? 'ecumenical' : 'protestant',
    isActive: row.is_active,
    excludedCountries: row.excluded_countries,
  }));
}

/** Published translations (RLS only returns active ones). */
export function useTranslationsQuery() {
  return useQuery({ queryKey: ['bible', 'translations'], queryFn: fetchTranslations });
}

/** Translations the user may choose in their country. */
export function useAvailableTranslations(country: string | null) {
  const query = useTranslationsQuery();
  return { ...query, available: query.data ? availableTranslations(query.data, country) : [] };
}
