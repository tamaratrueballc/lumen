import { useMutation } from '@tanstack/react-query';
import { useNotesStore } from '@/features/bible/notes-store';
import { useJournalStore } from '@/features/journal/journal-store';
import { useJourneyStore } from '@/features/journey/journey-store';
import { useAnnotationsStore } from '@/features/bible/annotations-store';
import { supabase } from '@/lib/supabase';

/** GDPR export: everything the server stores about the signed-in user, as JSON text. */
export function useExportMyData() {
  return useMutation({
    mutationFn: async () => {
      if (!supabase) throw new Error('No backend');
      const { data, error } = await supabase.schema('private').rpc('export_my_data');
      if (error) throw error;
      return JSON.stringify(data, null, 2);
    },
  });
}

/** GDPR erasure: deletes the account and all its data on the server, then signs out locally. */
export function useDeleteMyAccount() {
  return useMutation({
    mutationFn: async () => {
      if (!supabase) throw new Error('No backend');
      const { error } = await supabase.schema('private').rpc('delete_my_account');
      if (error) throw error;
      await supabase.auth.signOut({ scope: 'local' });
      // The account's favourites and highlights are gone on the server: remove the copy here too.
      useAnnotationsStore.getState().clearAll();
      useNotesStore.getState().clearAll();
      useJournalStore.getState().clearAll();
      useJourneyStore.getState().clearAll();
    },
  });
}
