// Card STORE5: the YouTube audit pack and the store texts name the product and the site only through placeholders, so
// the day the owner picks the name and the domain nothing is searched and replaced by hand. The values come from the
// two places that already decide them:
//   {NAME}     store/listing.mjs `PRODUCT` (the store title, the manifest, the popup)
//   {SITE}     site.config.json `origin` (the live address, e.g. https://example.app)
//   {HOST}     the same address without https://
//   {CONTACT}  the privacy policy's contact e-mail (the first mailto: in apps/web/public/privacy.html)
//
//   node scripts/day-of-name.mjs                 print the values and the files that use them
//   node scripts/day-of-name.mjs <file>          print <file> with every placeholder filled (ready to paste)
//   node scripts/day-of-name.mjs --out <dir>     write every pack file, filled, into <dir> (outside the repo is fine)
//   node scripts/day-of-name.mjs --check         CI: the pack files write no name or address by hand, and use no
//                                                unknown placeholder
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { PRODUCT } from '../store/listing.mjs';
import { readSiteConfig } from './site-config.mjs';

const ROOT = join(import.meta.dirname, '..');
const PACK = [
  'docs/internal/youtube-audit/README.md',
  'docs/internal/youtube-audit/self-check.md',
  'docs/internal/youtube-audit/form-answers.md',
  'docs/internal/youtube-audit/quota.md',
  'docs/internal/youtube-audit/screencast.md',
  'docs/internal/web-store.md',
];

const site = readSiteConfig();
const privacy = readFileSync(join(ROOT, 'apps/web/public/privacy.html'), 'utf8');
const contact = /href="mailto:([^"?]+)"/.exec(privacy)?.[1] ?? '';
const VALUES = { NAME: PRODUCT, SITE: site.origin, HOST: new URL(site.origin).host, CONTACT: contact };
const fill = (text) => text.replace(/\{(NAME|SITE|HOST|CONTACT)\}/g, (_, key) => VALUES[key]);

const args = process.argv.slice(2);
if (args.includes('--check')) {
  const problems = [];
  if (!contact) problems.push('apps/web/public/privacy.html has no mailto: contact');
  // A name or an address written by hand: the current or an old product name, the workers.dev address, a picked domain.
  const BY_HAND = [/\bSeatlit\b/, /\bSidelit\b/i, /ScreenWithMe/i, /swm-server\.workers\.dev/, /sidelit\.app/i, new RegExp(`\\b${PRODUCT}\\b`)];
  for (const file of PACK) {
    const lines = readFileSync(join(ROOT, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      for (const m of line.matchAll(/\{([A-Z_]+)\}/g)) if (!(m[1] in VALUES)) problems.push(`${file}:${i + 1} unknown placeholder {${m[1]}}`);
      // File names and code keep their old names on purpose (CLAUDE.md §1: the zip, storage keys, the repo).
      const prose = line.replace(/`[^`]*`/g, '');
      for (const re of BY_HAND) if (re.test(prose)) problems.push(`${file}:${i + 1} writes ${re} by hand: use {NAME} / {SITE} / {HOST} / {CONTACT}`);
    });
  }
  for (const p of problems) console.log(`FAIL ${p}`);
  console.log(problems.length ? `\n✗ ${problems.length} problem(s)` : `✓ day-of-name: ${PACK.length} pack files use only placeholders`);
  process.exit(problems.length ? 1 : 0);
}

const out = args.indexOf('--out');
if (out >= 0) {
  const dir = args[out + 1];
  if (!dir) throw new Error('--out needs a folder');
  mkdirSync(dir, { recursive: true });
  for (const file of PACK) writeFileSync(join(dir, basename(file)), fill(readFileSync(join(ROOT, file), 'utf8')));
  console.log(`✓ ${PACK.length} files filled into ${dir}`);
} else if (args[0]) {
  process.stdout.write(fill(readFileSync(args[0], 'utf8')));
} else {
  for (const [key, value] of Object.entries(VALUES)) console.log(`{${key}} = ${value}`);
  console.log(`\nUsed in:\n${PACK.map((f) => `  ${f}`).join('\n')}`);
}
