/**
 * LUMEN Bible importer.
 *
 *   pnpm bible:import import --translation BSB|WEB|KJV|all [--offline] [--dry-run]
 *   pnpm bible:import verify-text --translation all        # cross-check against eBible.org's own export
 *   pnpm bible:import verify-license --translation BSB --reviewer "Full Name" [--publish]
 *   pnpm bible:import status
 *   pnpm bible:import bundle [--allow-unverified]   # BSB + WEB text shipped inside the app
 *
 * DATABASE_URL defaults to the local Supabase database. Writes to non-local hosts need --allow-remote.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { fetchLicenseEvidence, loadArchive, readUsfmFiles, sha256, SOURCES_DIR } from './archive';
import { crossCheck, readVpl } from './crosscheck';
import {
  connect,
  DEFAULT_DATABASE_URL,
  recordLicenseEvidence,
  status,
  verifyLicense,
  writeImport,
} from './db';
import { buildManifest, loadersSource, writeBundle } from './bundle';
import { computeMappings, planImport } from './import';
import { getSource, SOURCES, type BibleSource } from './sources';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    translation: { type: 'string', default: 'all' },
    offline: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
    reviewer: { type: 'string' },
    publish: { type: 'boolean', default: false },
    'allow-remote': { type: 'boolean', default: false },
    'allow-unverified': { type: 'boolean', default: false },
  },
});

const command = positionals[0] ?? 'help';
const databaseUrl = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL;
const selected = (): BibleSource[] =>
  values.translation === 'all' ? Object.values(SOURCES) : [getSource(values.translation!)];

async function loadPlan(source: BibleSource) {
  const archive = await loadArchive(source, { offline: values.offline });
  const plan = planImport(source, readUsfmFiles(archive));
  return { archive, plan };
}

async function editionOf(archive: Uint8Array): Promise<string> {
  const { unzipSync } = await import('fflate');
  const copr = Object.entries(
    unzipSync(archive, { filter: (f) => f.name.endsWith('copr.htm') }),
  )[0]?.[1];
  const text = copr ? new TextDecoder().decode(copr) : '';
  return /from source files dated ([^<\n]+)/.exec(text)?.[1]?.trim() ?? 'unknown';
}

async function cmdImport() {
  const kjv = (await loadPlan(SOURCES.KJV)).plan;
  const client = values['dry-run'] ? null : await connect(databaseUrl, values['allow-remote']);
  try {
    for (const source of selected()) {
      const { archive, plan } = await loadPlan(source);
      const mappings = computeMappings(plan.books, kjv.books);
      const warnings = plan.issues.filter((i) => i.level === 'warning').length;
      console.log(
        `${source.code}: ${plan.books.length} books, ${plan.verseCount} verses, ${mappings.length} versification differences, ${warnings} warnings`,
      );
      if (!client) continue;
      const edition = await editionOf(archive);
      await writeImport(client, plan, mappings, { sourceSha256: sha256(archive), edition });
      const evidence = values.offline ? null : await fetchLicenseEvidence(source);
      if (evidence) await recordLicenseEvidence(client, source.licenseKey, evidence);
      console.log(
        `  ✓ imported (source sha256 ${sha256(archive).slice(0, 12)}…, edition: ${edition})`,
      );
    }
    if (client) console.table(await status(client));
  } finally {
    await client?.end();
  }
}

async function cmdVerifyText() {
  let failed = false;
  for (const source of selected()) {
    const { plan } = await loadPlan(source);
    const vplPath = join(SOURCES_DIR, source.vplFile);
    if (!existsSync(vplPath)) {
      if (values.offline)
        throw new Error(`Missing ${vplPath}. Download ${source.vplUrl} and save it there.`);
      await mkdir(SOURCES_DIR, { recursive: true });
      const res = await fetch(source.vplUrl);
      if (!res.ok) throw new Error(`Download failed (${res.status}) for ${source.vplUrl}`);
      await writeFile(vplPath, new Uint8Array(await res.arrayBuffer()));
    }
    const result = crossCheck(plan.books, readVpl(new Uint8Array(await readFile(vplPath))));
    console.log(
      `${source.code}: ${result.identical} identical, ${result.different.length} different, ${result.missingFromReference.length} missing from reference`,
    );
    for (const d of result.different)
      console.log(`  ${d.ref}\n    ours:   ${d.ours}\n    eBible: ${d.theirs}`);
    if (result.missingFromReference.length) failed = true;
  }
  if (failed) process.exitCode = 1;
}

async function cmdVerifyLicense() {
  const reviewer = values.reviewer?.trim();
  if (!reviewer)
    throw new Error(
      '--reviewer "Full Name" is required: a person must confirm they read the licence.',
    );
  if (values.translation === 'all')
    throw new Error('Verify one licence at a time (--translation BSB|WEB|KJV).');
  const source = getSource(values.translation!);
  const client = await connect(databaseUrl, values['allow-remote']);
  try {
    await verifyLicense(client, source.licenseKey, source.code, reviewer, values.publish);
    console.log(
      `✓ ${source.licenseKey} verified by ${reviewer}${values.publish ? `; ${source.code} published` : ''}`,
    );
    console.table(await status(client));
  } finally {
    await client.end();
  }
}

async function cmdStatus() {
  const client = await connect(databaseUrl, values['allow-remote']);
  try {
    console.table(await status(client));
  } finally {
    await client.end();
  }
}

const MOBILE = join(import.meta.dirname, '..', '..', '..', 'apps', 'mobile');
const BUNDLE_DIR = join(MOBILE, 'assets', 'bible');
const LOADERS_FILE = join(MOBILE, 'src', 'features', 'bible', 'bundled.ts');

/** Licence state per translation code, read from the database. */
async function licenseStates(): Promise<Map<string, boolean>> {
  const client = await connect(databaseUrl, values['allow-remote']);
  try {
    const rows = (await status(client)) as { code: string; license_status: string }[];
    return new Map(rows.map((r) => [r.code, r.license_status === 'verified']));
  } finally {
    await client.end();
  }
}

async function cmdBundle() {
  const licenses = await licenseStates();
  const manifests = [];
  for (const source of Object.values(SOURCES).filter((s) => s.inApp)) {
    const verified = licenses.get(source.code) ?? false;
    if (!verified && !values['allow-unverified'])
      throw new Error(
        `${source.code}: licence not verified. Run verify-license first, or pass --allow-unverified for a development build.`,
      );
    const { archive, plan } = await loadPlan(source);
    const manifest = buildManifest(plan, {
      edition: await editionOf(archive),
      sourceSha256: sha256(archive),
      licenseVerified: verified,
    });
    const { dir, bytes } = await writeBundle(BUNDLE_DIR, plan, manifest);
    manifests.push(manifest);
    console.log(
      `${source.code}: ${plan.books.length} books, ${plan.verseCount} verses, ${(bytes / 1e6).toFixed(1)} MB → ${dir}${verified ? '' : '  (licence NOT verified: development only)'}`,
    );
  }
  await writeFile(LOADERS_FILE, loadersSource(manifests, '../../../assets/bible'));
  console.log(`✓ ${LOADERS_FILE}`);
}

const commands: Record<string, () => Promise<void>> = {
  bundle: cmdBundle,
  import: cmdImport,
  'verify-text': cmdVerifyText,
  'verify-license': cmdVerifyLicense,
  status: cmdStatus,
};

const run = commands[command];
if (!run) {
  console.log('Usage: import | verify-text | verify-license | status | bundle   (see src/cli.ts)');
  process.exitCode = command === 'help' ? 0 : 1;
} else {
  run().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
