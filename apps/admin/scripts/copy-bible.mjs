// Copies the Bible text the app ships (BSB, WEB) into the panel's public folder, so the
// calendar can check verses and quotations word for word (D-41), and the song covers (D-43).
// Not committed: built each time.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const from = join(here, '../../mobile/assets/bible');
const to = join(here, '../public/bible');
for (const t of ['bsb', 'web']) {
  if (!existsSync(join(from, t))) continue;
  mkdirSync(join(to, t), { recursive: true });
  cpSync(join(from, t), join(to, t), { recursive: true });
}
console.log('Bible text → apps/admin/public/bible');

// The watercolour covers a song can use (D-43).
const art = join(here, '../../mobile/assets/illustrations');
if (existsSync(art)) {
  mkdirSync(join(here, '../public/illustrations'), { recursive: true });
  cpSync(art, join(here, '../public/illustrations'), { recursive: true });
  console.log('Illustrations → apps/admin/public/illustrations');
}
