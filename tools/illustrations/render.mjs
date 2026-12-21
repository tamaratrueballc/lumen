// Renders content/illustrations/*.svg to JPEG for the app (D-43). The SVG files are the source;
// the JPEGs are committed, so this only runs when an illustration changes. It uses the
// Playwright Chromium available in the development environment (not a project dependency).
//   node tools/illustrations/render.mjs
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = join(root, 'content', 'illustrations');
const out = join(root, 'apps', 'mobile', 'assets', 'illustrations');
const SIZE = 720;

const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
for (const file of readdirSync(src)
  .filter((f) => f.endsWith('.svg'))
  .sort()) {
  const svg = readFileSync(join(src, file), 'utf8');
  await page.setContent(
    `<style>html,body{margin:0}svg{width:${SIZE}px;height:${SIZE}px;display:block}</style>${svg}`,
  );
  await page.screenshot({
    path: join(out, file.replace('.svg', '.jpg')),
    type: 'jpeg',
    quality: 82,
  });
  console.log('rendered', file);
}
await browser.close();
