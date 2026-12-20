// Copies the Bible text the app ships (BSB, WEB) into the panel's public folder, so the
// calendar can check verses and quotations word for word (D-41). Not committed: built each time.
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
