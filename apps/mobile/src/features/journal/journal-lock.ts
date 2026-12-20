import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { getRandomBytes } from 'expo-crypto';
import { create } from 'zustand';
import {
  fromBase64,
  openEntry,
  sealEntry,
  toBase64,
  type SealedEntry,
  type WrappedJournalKey,
} from '@lumen/core';
import { supabase } from '@/lib/supabase';

/**
 * The encrypted journal on this device (D-35).
 *
 * - `off`: the person has not turned encryption on; the journal syncs as before.
 * - `locked`: it is on, but this device does not have the key yet (new phone, web visit):
 *   nothing syncs until they unlock with their passphrase or recovery code.
 * - `unlocked`: the key is here; entries go to the server sealed and come back opened.
 *
 * On a phone the key is kept in the Keychain / Keystore so the passphrase is asked once per
 * device. On the web it is kept only in memory and asked again on each visit.
 * Never persisted elsewhere, never logged, never sent anywhere.
 */
export type JournalLockStatus = 'unknown' | 'off' | 'locked' | 'unlocked';

interface LockState {
  userId: string | null;
  status: JournalLockStatus;
  wrapped: WrappedJournalKey | null;
  key: Uint8Array | null;
}

export const useJournalLock = create<LockState>()(() => ({
  userId: null,
  status: 'unknown',
  wrapped: null,
  key: null,
}));

/** The platform's secure random source (works on iOS, Android and the web). */
export const secureRandom = (n: number) => getRandomBytes(n);

const keyName = (userId: string) => `lumen.journalKey.${userId}`;
const keepsKey = Platform.OS !== 'web';

async function storedKey(userId: string): Promise<Uint8Array | null> {
  if (!keepsKey) return null;
  try {
    const value = await SecureStore.getItemAsync(keyName(userId));
    return value ? fromBase64(value) : null;
  } catch {
    return null;
  }
}

async function storeKey(userId: string, key: Uint8Array | null): Promise<void> {
  if (!keepsKey) return;
  try {
    if (key) await SecureStore.setItemAsync(keyName(userId), toBase64(key));
    else await SecureStore.deleteItemAsync(keyName(userId));
  } catch {
    // Without the Keychain the key simply stays in memory for this session.
  }
}

interface KeyRow {
  version: number;
  kdf_n: number;
  pass_salt: string;
  pass_wrapped: string;
  recovery_salt: string;
  recovery_wrapped: string;
}

const fromRow = (r: KeyRow): WrappedJournalKey => ({
  version: r.version,
  kdfN: r.kdf_n,
  passSalt: r.pass_salt,
  passWrapped: r.pass_wrapped,
  recoverySalt: r.recovery_salt,
  recoveryWrapped: r.recovery_wrapped,
});

const toRow = (w: WrappedJournalKey) => ({
  version: w.version,
  kdf_n: w.kdfN,
  pass_salt: w.passSalt,
  pass_wrapped: w.passWrapped,
  recovery_salt: w.recoverySalt,
  recovery_wrapped: w.recoveryWrapped,
});

/**
 * Finds out whether this person's journal is encrypted, before any sync. Returns false when it
 * cannot tell (offline): then nothing may be uploaded yet.
 */
export async function refreshJournalLock(userId: string): Promise<boolean> {
  if (!supabase) return false;
  const state = useJournalLock.getState();
  if (state.userId !== userId)
    useJournalLock.setState({ userId, status: 'unknown', wrapped: null, key: null });
  const { data, error } = await supabase
    .schema('private')
    .from('journal_keys')
    .select('version, kdf_n, pass_salt, pass_wrapped, recovery_salt, recovery_wrapped')
    .maybeSingle();
  if (error) return false;
  if (!data) {
    useJournalLock.setState({ status: 'off', wrapped: null, key: null });
    return true;
  }
  const wrapped = fromRow(data);
  const key = useJournalLock.getState().key ?? (await storedKey(userId));
  useJournalLock.setState({ wrapped, key, status: key ? 'unlocked' : 'locked' });
  return true;
}

/** Turns encryption on with a key made on this device (after the recovery code is noted). */
export async function saveNewJournalKey(
  userId: string,
  key: Uint8Array,
  wrapped: WrappedJournalKey,
): Promise<'ok' | 'exists' | 'failed'> {
  if (!supabase) return 'failed';
  const { error } = await supabase
    .schema('private')
    .from('journal_keys')
    .insert({ user_id: userId, ...toRow(wrapped) });
  if (error) return error.code === '23505' ? 'exists' : 'failed';
  await storeKey(userId, key);
  useJournalLock.setState({ userId, status: 'unlocked', wrapped, key });
  return 'ok';
}

/** Stores a new passphrase wrapping for the same key (change, or after recovery). */
export async function saveRewrapped(
  userId: string,
  key: Uint8Array,
  wrapped: WrappedJournalKey,
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .schema('private')
    .from('journal_keys')
    .update({ pass_salt: wrapped.passSalt, pass_wrapped: wrapped.passWrapped })
    .eq('user_id', userId);
  if (error) return false;
  await storeKey(userId, key);
  useJournalLock.setState({ userId, status: 'unlocked', wrapped, key });
  return true;
}

/** Keeps the key on this device after a correct passphrase or recovery code. */
export async function unlockJournal(userId: string, key: Uint8Array): Promise<void> {
  await storeKey(userId, key);
  useJournalLock.setState({ userId, status: 'unlocked', key });
}

/** Forgets the key on this device; the journal stays encrypted on the server. */
export async function lockJournal(userId: string): Promise<void> {
  await storeKey(userId, null);
  useJournalLock.setState((s) => ({ ...s, status: s.wrapped ? 'locked' : 'off', key: null }));
}

export const sealWithKey = (key: Uint8Array, entry: SealedEntry) =>
  sealEntry(key, entry, secureRandom);

/** Opens a sealed entry; null if this key cannot (it was sealed with another one). */
export function openWithKey(key: Uint8Array, sealed: string): SealedEntry | null {
  try {
    return openEntry(key, sealed);
  } catch {
    return null;
  }
}
