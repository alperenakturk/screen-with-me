// Draws the app's icons (stub-icon.mjs): `npm run icons -- <path to a Chromium>`. Run it again whenever Stub's face changes.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { squeezePng } from '../../../scripts/png-squeeze.mjs';
import { background, foreground, icon, mono, opening } from './stub-icon.mjs';

const chromium = process.argv[2];
if (!chromium) { console.error('usage: npm run icons -- <path to a Chromium>'); process.exit(2); }
const dir = mkdtempSync(join(tmpdir(), 'icons-'));
for (const [name, svg] of Object.entries({ 'icon.png': icon(), 'icon-foreground.png': foreground(), 'icon-background.png': background(), 'icon-mono.png': mono(), 'splash.png': opening() })) {
  const page = join(dir, `${name}.html`);
  writeFileSync(page, `<body style="margin:0;background:transparent"><div style="width:1024px;height:1024px">${svg}</div>`);
  execFileSync(chromium, ['--headless', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1024,1024', '--default-background-color=00000000', `--screenshot=${join(dir, name)}`, pathToFileURL(page).href], { stdio: 'ignore' });
  writeFileSync(fileURLToPath(new URL(`../assets/${name}`, import.meta.url)), squeezePng(readFileSync(join(dir, name))));
  console.log(`✓ assets/${name}`);
}
rmSync(dir, { recursive: true });
