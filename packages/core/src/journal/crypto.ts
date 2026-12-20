import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { bytesToUtf8, utf8ToBytes } from '@noble/ciphers/utils.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';

/**
 * End-to-end encrypted journal (D-35). Everything here runs on the person's device; the server
 * only ever stores the results, which it cannot read.
 *
 * - A random 32-byte journal key encrypts each entry (XChaCha20-Poly1305, a fresh 24-byte nonce
 *   per entry).
 * - That key is stored twice on the server, each time wrapped (encrypted) with a key derived by
 *   scrypt: once from the person's passphrase and once from their recovery code. Without one
 *   of the two, nobody (LUMEN included) can read the journal.
 *
 * Randomness comes from the caller (`Random`), so the app can use the platform's secure source.
 */
export type Random = (bytes: number) => Uint8Array;

export const JOURNAL_KEY_VERSION = 1;
/** scrypt cost. 2^15 takes about a second on a recent phone, once per unlock. */
export const SCRYPT_N = 2 ** 15;
const SCRYPT = { r: 8, p: 1, dkLen: 32 } as const;
export const PASSPHRASE_MIN = 8;

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Standard base64 (no DOM or Node APIs, so it runs the same everywhere). */
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]!;
    out += i + 1 < bytes.length ? B64[(n >> 6) & 63]! : '=';
    out += i + 2 < bytes.length ? B64[n & 63]! : '=';
  }
  return out;
}

export function fromBase64(text: string): Uint8Array {
  const clean = text.replace(/=+$/, '');
  if (/[^A-Za-z0-9+/]/.test(clean) || clean.length % 4 === 1) throw new Error('bad_base64');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let j = 0;
  for (const c of clean) {
    value = (value << 6) | B64.indexOf(c);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[j++] = (value >> bits) & 255;
    }
  }
  return out;
}

/** Encrypts bytes: `v1.` + base64(nonce ‖ ciphertext ‖ tag). */
export function seal(key: Uint8Array, plain: Uint8Array, random: Random): string {
  const nonce = random(24);
  const box = xchacha20poly1305(key, nonce).encrypt(plain);
  const out = new Uint8Array(nonce.length + box.length);
  out.set(nonce);
  out.set(box, nonce.length);
  return `v1.${toBase64(out)}`;
}

/** The reverse of `seal`; throws if the key is wrong or the text was changed. */
export function open(key: Uint8Array, sealed: string): Uint8Array {
  if (!sealed.startsWith('v1.')) throw new Error('unknown_format');
  const raw = fromBase64(sealed.slice(3));
  if (raw.length < 24 + 16) throw new Error('too_short');
  return xchacha20poly1305(key, raw.subarray(0, 24)).decrypt(raw.subarray(24));
}

export interface SealedEntry {
  title?: string;
  body: string;
}

export const sealEntry = (key: Uint8Array, entry: SealedEntry, random: Random) =>
  seal(key, utf8ToBytes(JSON.stringify(entry)), random);

export function openEntry(key: Uint8Array, sealed: string): SealedEntry {
  const value = JSON.parse(bytesToUtf8(open(key, sealed))) as unknown;
  if (
    typeof value !== 'object' ||
    value === null ||
    typeof (value as SealedEntry).body !== 'string' ||
    ('title' in value && typeof (value as SealedEntry).title !== 'string')
  )
    throw new Error('bad_entry');
  const { title, body } = value as SealedEntry;
  return title ? { title, body } : { body };
}

/** Crockford base32 without I, L, O, U: easy to copy by hand. */
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A recovery code: 32 characters (160 random bits) in eight groups of four. */
export function newRecoveryCode(random: Random): string {
  const bytes = random(32);
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b & 31]!);
  return chars.join('').match(/.{4}/g)!.join('-');
}

/** Normalises what the person typed: case, spaces, dashes and look-alike letters. */
export function normaliseRecoveryCode(input: string): string | null {
  const clean = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (clean.length !== 32 || [...clean].some((c) => !CODE_ALPHABET.includes(c))) return null;
  return clean.match(/.{4}/g)!.join('-');
}

/** What the server keeps: the journal key wrapped twice, plus the salts. Unreadable alone. */
export interface WrappedJournalKey {
  version: number;
  kdfN: number;
  passSalt: string;
  passWrapped: string;
  recoverySalt: string;
  recoveryWrapped: string;
}

async function derive(secret: string, salt: Uint8Array, n: number): Promise<Uint8Array> {
  return scryptAsync(utf8ToBytes(secret.normalize('NFKC')), salt, { N: n, ...SCRYPT });
}

/** Wraps the journal key with a passphrase (or a recovery code). */
async function wrap(key: Uint8Array, secret: string, n: number, random: Random) {
  const salt = random(16);
  return { salt: toBase64(salt), wrapped: seal(await derive(secret, salt, n), key, random) };
}

/** Turning encryption on: a new journal key, wrapped with the passphrase and a new recovery code. */
export async function createJournalKey(
  passphrase: string,
  random: Random,
  n = SCRYPT_N,
): Promise<{ key: Uint8Array; recoveryCode: string; wrapped: WrappedJournalKey }> {
  const key = random(32);
  const recoveryCode = newRecoveryCode(random);
  const pass = await wrap(key, passphrase, n, random);
  const recovery = await wrap(key, recoveryCode, n, random);
  return {
    key,
    recoveryCode,
    wrapped: {
      version: JOURNAL_KEY_VERSION,
      kdfN: n,
      passSalt: pass.salt,
      passWrapped: pass.wrapped,
      recoverySalt: recovery.salt,
      recoveryWrapped: recovery.wrapped,
    },
  };
}

/** Unlocks with the passphrase; null if it is wrong. */
export async function unlockWithPassphrase(
  wrapped: WrappedJournalKey,
  passphrase: string,
): Promise<Uint8Array | null> {
  try {
    const kek = await derive(passphrase, fromBase64(wrapped.passSalt), wrapped.kdfN);
    return open(kek, wrapped.passWrapped);
  } catch {
    return null;
  }
}

/** Unlocks with the recovery code; null if it is wrong. */
export async function unlockWithRecoveryCode(
  wrapped: WrappedJournalKey,
  code: string,
): Promise<Uint8Array | null> {
  const normal = normaliseRecoveryCode(code);
  if (!normal) return null;
  try {
    const kek = await derive(normal, fromBase64(wrapped.recoverySalt), wrapped.kdfN);
    return open(kek, wrapped.recoveryWrapped);
  } catch {
    return null;
  }
}

/** A new passphrase for the same journal key (after recovery, or to change it). */
export async function rewrapWithPassphrase(
  wrapped: WrappedJournalKey,
  key: Uint8Array,
  passphrase: string,
  random: Random,
): Promise<WrappedJournalKey> {
  const pass = await wrap(key, passphrase, wrapped.kdfN, random);
  return { ...wrapped, passSalt: pass.salt, passWrapped: pass.wrapped };
}
