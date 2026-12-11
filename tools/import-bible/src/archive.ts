import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import type { BibleSource } from './sources';

export const SOURCES_DIR = new URL('../sources/', import.meta.url).pathname;

export const sha256 = (data: Uint8Array | string) =>
  createHash('sha256').update(data).digest('hex');

async function download(url: string): Promise<Uint8Array> {
  const response = await fetch(url, { headers: { 'user-agent': 'lumen-import-bible/1.0' } });
  if (!response.ok) throw new Error(`Download failed (${response.status}) for ${url}`);
  return new Uint8Array(await response.arrayBuffer());
}

/** Returns the archive bytes, downloading them into tools/import-bible/sources/ if missing. */
export async function loadArchive(
  source: BibleSource,
  { offline = false } = {},
): Promise<Uint8Array> {
  const path = join(SOURCES_DIR, source.archiveFile);
  if (existsSync(path)) return new Uint8Array(await readFile(path));
  if (offline) {
    throw new Error(
      `Missing ${path}. Download ${source.archiveUrl} and save it there (do not unzip or rename it).`,
    );
  }
  await mkdir(SOURCES_DIR, { recursive: true });
  const bytes = await download(source.archiveUrl);
  await writeFile(path, bytes);
  return bytes;
}

/** Downloads the licence page so its hash can be stored as evidence. */
export async function fetchLicenseEvidence(
  source: BibleSource,
): Promise<{ sha256: string; retrievedAt: Date } | null> {
  try {
    const bytes = await download(source.licenseUrl);
    await mkdir(SOURCES_DIR, { recursive: true });
    await writeFile(join(SOURCES_DIR, `${source.code.toLowerCase()}-license.html`), bytes);
    return { sha256: sha256(bytes), retrievedAt: new Date() };
  } catch {
    return null;
  }
}

/** USFM files in the archive, keyed by book code from each file's \id line. */
export function readUsfmFiles(archive: Uint8Array): Map<string, string> {
  const files = unzipSync(archive, { filter: (f) => f.name.toLowerCase().endsWith('.usfm') });
  const out = new Map<string, string>();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const bytes of Object.values(files)) {
    const text = decoder.decode(bytes).replace(/^\uFEFF/, '');
    const id = /\\id\s+([0-9A-Z]{3})/.exec(text)?.[1];
    if (id) out.set(id, text);
  }
  return out;
}
