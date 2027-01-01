// Makes the app's pictures from the site's drawings: the avatars (apps/web/public/avatars), the same people without their
// round ground (they sit in the seats of the first page), and the mascot's poses the app uses. `npm run pictures -- <path to a Chromium>`; run it again when a drawing changes or an avatar is added.
// Pictures instead of drawings, because fifty faces drawn line by line would make a list stutter.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const chromium = process.argv[2];
if (!chromium) { console.error('usage: npm run pictures -- <path to a Chromium>'); process.exit(2); }
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
/** The biggest face is 140 points on a tablet (two pixels each), the biggest mascot 128 on a phone (three each). */
const SIZE = 384;
const POSES = ['happy', 'waiting', 'sorry'];
/** The mascot dressed for each of the website's looks. */
const LOOKS = readdirSync(at('../../../docs/internal/design/mascot-3/costumes')).filter((name) => name.endsWith('.svg')).map((name) => name.slice(0, -4)).sort();
const avatars = readdirSync(at('../../web/public/avatars')).filter((name) => name.endsWith('.svg')).map((name) => name.slice(0, -4)).sort();
/** The person alone: without the coloured ground, what is drawn on it (a moon, stars: the rest of its line) and the ring; square below, so a seat can hide where they end. */
const alone = (svg) => {
  const person = svg.replace(/<rect width="64" height="64" fill="url\(#[a-z-]*bg\)"\/>[^\n]*/, '').replace(/<circle cx="32" cy="32" r="31.4"[^>]*\/>/, '').replace('<circle cx="32" cy="32" r="32"/></clipPath>', '<rect width="64" height="64"/></clipPath>');
  if (person === svg || !person.includes('<rect width="64" height="64"/></clipPath>')) throw new Error('an avatar without the usual ground');
  return person;
};
const jobs = [
  ...avatars.map((name) => ({ from: at(`../../web/public/avatars/${name}.svg`), to: `avatars/${name}.webp` })),
  ...avatars.map((name) => ({ from: at(`../../web/public/avatars/${name}.svg`), to: `figures/${name}.webp`, alone })),
  ...POSES.map((name) => ({ from: at(`../../../docs/internal/design/mascot-3/svg/stub-${name}.svg`), to: `stub/${name}.webp` })),
  ...LOOKS.map((name) => ({ from: at(`../../../docs/internal/design/mascot-3/costumes/${name}.svg`), to: `stub/looks/${name}.webp` })),
];

// One page draws them all and writes each as text into its own body, which `--dump-dom` prints.
const page = `<body><script type="module">
const out = {};
for (const [to, svg] of ${JSON.stringify(jobs.map((j) => [j.to, (j.alone ?? String)(readFileSync(j.from, 'utf8'))])).replaceAll('</', '<\\/')}) {
  const image = new Image(${SIZE}, ${SIZE});
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="${SIZE}" height="${SIZE}" ').replace(/(<svg width="\\d+" height="\\d+" [^>]*?) width="\\d+" height="\\d+"/, '$1'));
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: ${SIZE}, height: ${SIZE} });
  canvas.getContext('2d').drawImage(image, 0, 0, ${SIZE}, ${SIZE});
  out[to] = canvas.toDataURL('image/webp', 0.9).split(',')[1];
}
document.body.textContent = JSON.stringify(out);
</script>`;
const dir = mkdtempSync(join(tmpdir(), 'pictures-'));
writeFileSync(join(dir, 'page.html'), page);
const dom = execFileSync(chromium, ['--headless', '--virtual-time-budget=20000', '--dump-dom', pathToFileURL(join(dir, 'page.html')).href], { encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] });
rmSync(dir, { recursive: true });
const made = JSON.parse(/\{.*\}/s.exec(dom)[0]);
let bytes = 0;
for (const { to } of jobs) {
  const file = at(`../assets/${to}`);
  mkdirSync(join(file, '..'), { recursive: true });
  const data = Buffer.from(made[to], 'base64');
  bytes += data.length;
  writeFileSync(file, data);
}
writeFileSync(at('../src/ui/pictures.ts'), `// Made by scripts/pictures.mjs. Do not edit by hand.
import type { Avatar } from '@swm/shared/protocol';
import type { ThemeId } from '@swm/shared/themes';

export const avatars: Record<Avatar, number> = {
${avatars.map((name) => `  ${name}: require('../../assets/avatars/${name}.webp'),`).join('\n')}
};

/** The same people without their round ground, for a seat. */
export const figures: Record<Avatar, number> = {
${avatars.map((name) => `  ${name}: require('../../assets/figures/${name}.webp'),`).join('\n')}
};

export const stub = {
${POSES.map((name) => `  ${name}: require('../../assets/stub/${name}.webp'),`).join('\n')}
};

/** Dressed for a look of the website. */
export const dressed: Record<ThemeId, number> = {
${LOOKS.map((name) => `  ${name}: require('../../assets/stub/looks/${name}.webp'),`).join('\n')}
};
`);
console.log(`✓ ${jobs.length} pictures, ${(bytes / 1000).toFixed(0)} kB`);
