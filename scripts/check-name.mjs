// The product is called Moviemigo since card NAME6 (owner, 18 Dec 2026); before that Seatlit (card NAME4, 23 Nov 2026),
// Sidelit (card 6c, 0.9.95, 3 Nov 2026) and ScreenWithMe. Fails when a file people see (site, extension, store pages, READMEs) still says an old name.
// Kept on purpose and not checked (nothing a user saved may break): the live address, the repo name, storage keys,
// message `source` strings, `swm` prefixes, the stored font id `sidelit` (`data-font`, `font.sidelit`), the logo spec's
// file name, the extension zip / folder name (an unpacked extension's id comes from its folder) and the publisher
// e-mail; the READMEs' one "formerly" line; the dated rename lines in privacy / terms; docs/internal (history), except the store texts (`web-store.md`,
// `store-checklist.md`: what we paste into the stores).
import { execFileSync } from 'node:child_process';

const OLD = /screen ?with ?me|sidelit|seatlit/i;
const KEEP = [
  /swm-server\.workers\.dev/i,
  /screenwithme-site/i,
  /screenwithme-extension/i,
  // The store zip keeps the old folder-style name (store/screenwithme-<version>.zip).
  /screenwithme-(<version>|\$\{version\}|\d)/i,
  /screenwithme\.app@/i,
  /github\.com\/alperenakturk\/screen-with-me/i,
  /"name": "screen-with-me"/,
  /screen-with-me\.example\.workers\.dev/,
  /^_(Formerly|Eski adıyla) Sidelit( ve| and) ScreenWithMe\._$/,
  // The dated "Changes" lines of privacy.html / terms.html that record the rename.
  /from Sidelit to Seatlit|Sidelit'ten Seatlit'e|from Seatlit to Moviemigo|Seatlit'ten Moviemigo'ya/,
  // The font setting's stored id (a saved choice must keep working) and its text key.
  /font\.sidelit/,
  /data-font='sidelit'/,
  /'sidelit'/,
  /^\s*sidelit:/,
  /logo-sidelit\.md/,
];
const files = execFileSync('git', ['ls-files', 'apps', 'packages', 'store', 'README.md', 'README.tr.md', 'SECURITY.md', '.github', 'changelog/next', 'docs/internal/web-store.md', 'docs/internal/store-checklist.md'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => /\.(ts|mjs|cjs|js|html|css|json|jsonc|webmanifest|md|txt|svg|yml)$/.test(f));
// One search over everything first: a program per file took over a minute on Windows. No match at all is git grep's exit code 1.
let found = [];
try {
  found = execFileSync('git', ['grep', '--cached', '-l', '-i', '-E', OLD.source, '--', 'apps', 'packages', 'store', '*.md', '.github', 'changelog/next', 'docs/internal'], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\n');
} catch (e) {
  if (e.status !== 1) throw e;
}
const hits = [];
for (const file of files.filter((f) => found.includes(f))) {
  const text = execFileSync('git', ['show', `:${file}`], { encoding: 'utf8', maxBuffer: 64 << 20 });
  text.split('\n').forEach((line, i) => {
    if (!OLD.test(line)) return;
    const rest = KEEP.reduce((l, re) => l.replace(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'), ''), line);
    if (OLD.test(rest)) hits.push(`${file}:${i + 1}: ${line.trim().slice(0, 140)}`);
  });
}
if (hits.length) {
  console.error(`An old name is still shown in ${hits.length} place(s); it is Moviemigo now:\n${hits.join('\n')}`);
  process.exit(1);
}
console.log(`✓ name check: ${files.length} files, no old name`);
