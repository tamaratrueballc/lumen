#!/usr/bin/env node
// Builds a browser preview of the app (react-native-web) into dist/web-preview, shown inside a
// phone frame. The preview is served from a sub-folder (a Claude artifact), so the absolute
// asset paths Expo emits are rewritten to the folder the page is served from, and the router is
// started at "/". Guest mode only: no backend, no native modules (no audio, no store country).
// Run: pnpm --filter @lumen/mobile preview:web
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(app, 'dist', 'web-preview');
rmSync(out, { recursive: true, force: true });
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out], {
  cwd: app,
  stdio: 'inherit',
  env: {
    ...process.env,
    EXPO_OFFLINE: '1',
    CI: '1',
    EXPO_PUBLIC_SUPABASE_URL: '',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: '',
  },
});

// Artifact paths may not start with "_": move the bundle to js/ and assets/__node_modules to
// assets/modules, and point the bundle at the new places.
const jsDir = join(out, '_expo', 'static', 'js', 'web');
const bundles = readdirSync(jsDir).filter((f) => f.endsWith('.js'));
if (bundles.length !== 1) throw new Error(`Expected one web bundle, found ${bundles.length}`);
mkdirSync(join(out, 'js'));
const bundlePath = join(out, 'js', bundles[0]);
renameSync(join(jsDir, bundles[0]), bundlePath);
rmSync(join(out, '_expo'), { recursive: true, force: true });
renameSync(join(out, 'assets', '__node_modules'), join(out, 'assets', 'modules'));
const source = readFileSync(bundlePath, 'utf8');
const patched = source
  .replaceAll('"/assets/__node_modules/', '"/assets/modules/')
  .replaceAll('"/assets/', 'window.__LUMEN_BASE__+"assets/');
const count = (source.match(/"\/assets\//g) ?? []).length;
if (count === 0 || patched.includes('"/_expo/') || patched.includes('__node_modules/'))
  throw new Error('Unexpected asset paths in bundle');
writeFileSync(bundlePath, patched);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LUMEN app preview</title>
<meta name="claude:search" content="A browser preview of the LUMEN mobile app shown inside a phone frame. You can tap through the onboarding, the five tabs (Today, Bible, Study, Listen, My faith), settings for translation, reading size and theme, and the privacy and legal screens. Guest mode only, with no account, audio or server.">
<style>
:root{color-scheme:light dark;--bg:light-dark(#ECE9E0,#0B120F);--ink:light-dark(#252D29,#F2EFE6);--muted:light-dark(#5E665D,#A7B5A7);--frame:light-dark(#252D29,#24352A);--accent:light-dark(#344D40,#9DB59D)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html,body{height:100%;margin:0}
body{background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden}
main{height:100%;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:48px;align-items:center;justify-content:center;max-width:1100px;margin:0 auto;padding:24px}
aside h1{font:600 44px/1.05 Georgia,"Times New Roman",serif;margin:0 0 12px;color:var(--accent)}
aside p{margin:0 0 12px;max-width:42ch}
aside ul{margin:0;padding-left:20px;color:var(--muted);max-width:42ch}
aside small{display:block;margin-top:16px;color:var(--muted)}
.phone{width:390px;height:min(844px,calc(100vh - 48px));border:12px solid var(--frame);border-radius:52px;overflow:hidden;box-shadow:0 30px 80px rgb(0 0 0/.25);background:#F7F4ED;position:relative}
#root{display:flex;height:100%;flex:1}
#loading{position:absolute;inset:0;display:grid;place-items:center;color:#5E665D;font-size:15px}
@media(max-width:860px){main{display:block;padding:0}aside{display:none}.phone{width:100%;height:100vh;border:0;border-radius:0;box-shadow:none}}
</style>
</head>
<body>
<main>
  <aside>
    <h1>LUMEN</h1>
    <p>Preview of the mobile app, Phase 1. Tap and scroll inside the phone as you would on a real one.</p>
    <ul>
      <li>Guest mode: accounts need the server, which this preview does not have.</li>
      <li>The mini player is a design mock-up; there is no audio yet.</li>
      <li>Unfinished screens show “Coming soon”.</li>
      <li>Your choices are saved in this browser only.</li>
    </ul>
    <small>Built with react-native-web from the same code as the iOS and Android app. Some details look slightly different from a real phone.</small>
  </aside>
  <div class="phone"><div id="loading">Loading LUMEN…</div><div id="root"></div></div>
</main>
<script>
{
  window.__LUMEN_BASE__ = new URL('.', document.baseURI).href;
  try { history.replaceState(null, '', '/'); } catch (e) {}
  const s = document.createElement('script');
  s.src = window.__LUMEN_BASE__ + 'js/${bundles[0]}';
  s.onload = () => document.getElementById('loading').remove();
  s.onerror = () => { document.getElementById('loading').textContent = 'The preview could not load.'; };
  document.body.appendChild(s);
}
</script>
</body>
</html>
`;
writeFileSync(join(out, 'index.html'), html);
rmSync(join(out, 'metadata.json'), { force: true });
rmSync(join(out, 'favicon.ico'), { force: true });
console.log(`Web preview ready in ${out} (${count} asset paths rewritten).`);
