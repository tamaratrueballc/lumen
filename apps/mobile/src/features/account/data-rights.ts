import { useMutation } from '@tanstack/react-query';
import { useNotesStore } from '@/features/bible/notes-store';
import { useJournalStore } from '@/features/journal/journal-store';
import { useJourneyStore } from '@/features/journey/journey-store';
import { useListsStore } from '@/features/lists/lists-store';
import { useAnnotationsStore } from '@/features/bible/annotations-store';
import { supabase } from '@/lib/supabase';
import { lockJournal, openWithKey, useJournalLock } from '@/features/journal/journal-lock';

/**
 * Encrypted journal entries (D-35) come from the server sealed; when this device has the key,
 * the export shows them opened as well, so the person gets their words back.
 */
function openSealedJournal(data: unknown): unknown {
  const key = useJournalLock.getState().key;
  if (!key || typeof data !== 'object' || data === null) return data;
  const journal = (data as { journal?: unknown }).journal;
  if (!Array.isArray(journal)) return data;
  return {
    ...data,
    journal: journal.map((row: Record<string, unknown>) => {
      if (typeof row.sealed !== 'string') return row;
      const opened = openWithKey(key, row.sealed);
      return opened ? { ...row, opened_on_this_device: opened } : row;
    }),
  };
}

/** GDPR export: everything the server stores about the signed-in user, as JSON text. */
export function useExportMyData() {
  return useMutation({
    mutationFn: async () => {
      if (!supabase) throw new Error('No backend');
      const { data, error } = await supabase.schema('private').rpc('export_my_data');
      if (error) throw error;
      return JSON.stringify(openSealedJournal(data), null, 2);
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
      const userId = useJournalLock.getState().userId;
      if (userId) await lockJournal(userId);
      await supabase.auth.signOut({ scope: 'local' });
      // The account's favourites and highlights are gone on the server: remove the copy here too.
      useAnnotationsStore.getState().clearAll();
      useNotesStore.getState().clearAll();
      useJournalStore.getState().clearAll();
      useJourneyStore.getState().clearAll();
      useListsStore.getState().clearAll();
    },
  });
}
