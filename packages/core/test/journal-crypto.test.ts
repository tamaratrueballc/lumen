import { randomBytes, utf8ToBytes } from '@noble/ciphers/utils.js';
import { describe, expect, it } from 'vitest';
import {
  createJournalKey,
  fromBase64,
  toBase64,
  newRecoveryCode,
  normaliseRecoveryCode,
  openEntry,
  rewrapWithPassphrase,
  sealEntry,
  unlockWithPassphrase,
  unlockWithRecoveryCode,
} from '../src';

const random = (n: number) => randomBytes(n);
const FAST = 2 ** 10; // tests only: the app uses SCRYPT_N

describe('encrypted journal', () => {
  it('seals an entry so only the key opens it', () => {
    const key = random(32);
    const sealed = sealEntry(key, { title: 'Psalm 23', body: 'The Lord is my shepherd.' }, random);
    expect(sealed).toMatch(/^v1\./);
    expect(sealed).not.toContain('shepherd');
    expect(openEntry(key, sealed)).toEqual({ title: 'Psalm 23', body: 'The Lord is my shepherd.' });
    expect(() => openEntry(random(32), sealed)).toThrow();
    const tampered = sealed.slice(0, -4) + (sealed.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    expect(() => openEntry(key, tampered)).toThrow();
  });

  it('uses a fresh nonce each time', () => {
    const key = random(32);
    expect(sealEntry(key, { body: 'same' }, random)).not.toBe(
      sealEntry(key, { body: 'same' }, random),
    );
  });

  it('unlocks with the passphrase or the recovery code, never a wrong one', async () => {
    const { key, recoveryCode, wrapped } = await createJournalKey('correct horse', random, FAST);
    expect(await unlockWithPassphrase(wrapped, 'correct horse')).toEqual(key);
    expect(await unlockWithPassphrase(wrapped, 'wrong horse')).toBeNull();
    expect(
      await unlockWithRecoveryCode(wrapped, recoveryCode.toLowerCase().replace(/-/g, ' ')),
    ).toEqual(key);
    expect(await unlockWithRecoveryCode(wrapped, newRecoveryCode(random))).toBeNull();
    expect(JSON.stringify(wrapped)).not.toContain('correct horse');
  });

  it('changes the passphrase without changing the key', async () => {
    const { key, recoveryCode, wrapped } = await createJournalKey('old phrase', random, FAST);
    const next = await rewrapWithPassphrase(wrapped, key, 'new phrase', random);
    expect(await unlockWithPassphrase(next, 'new phrase')).toEqual(key);
    expect(await unlockWithPassphrase(next, 'old phrase')).toBeNull();
    expect(await unlockWithRecoveryCode(next, recoveryCode)).toEqual(key);
  });

  it('encodes base64 like the standard', () => {
    for (const len of [0, 1, 2, 3, 4, 5, 31, 32]) {
      const bytes = random(len);
      expect(fromBase64(toBase64(bytes))).toEqual(bytes);
    }
    expect(toBase64(utf8ToBytes('Ma'))).toBe('TWE=');
  });

  it('reads recovery codes forgivingly', () => {
    const code = newRecoveryCode(random);
    expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(normaliseRecoveryCode(` ${code.toLowerCase()} `)).toBe(code);
    expect(normaliseRecoveryCode('too short')).toBeNull();
  });
});
