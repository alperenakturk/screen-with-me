// Card LAB2: the Test Lab's coverage map (apps/web/src/ui/lab-coverage.json) stays true, so no new feature or card
// skips the lab. Fails when:
//   1. a source file of the site (apps/web/src) or the extension (apps/extension/src) is in no area and not a helper
//      (a new feature file: put it in its area, or a new area with its hooks);
//   2. a file listed in the map no longer exists;
//   3. an area names a hook nobody registers, or a registered hook is in no area;
//   4. an area has no hook and no `gap` saying why;
//   5. a card with a changelog/next/<branch>.md file (its id starts the branch's slug: claude-cam14-… → CAM14) has no
//      entry in `cards`, or its entry names a hook nobody registers (`none: <why>` is allowed for cards with nothing
//      to test in a page).
//   node scripts/check-lab-coverage.mjs [--list]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath, not .pathname: on Windows .pathname gives /C:/… which no fs call opens.
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAP_PATH = 'apps/web/src/ui/lab-coverage.json';
const map = JSON.parse(readFileSync(join(ROOT, MAP_PATH), 'utf8'));
const errors = [];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...walk(path));
    else if (/\.ts$/.test(entry.name) && !/\.(test|d)\.ts$/.test(entry.name)) out.push(path);
  }
  return out;
}
const sources = [...walk('apps/web/src'), ...walk('apps/extension/src')].sort();

/** `apps/web/src/games/*.ts` style patterns: one `*` within a single folder. */
const matches = (pattern, file) => {
  if (!pattern.includes('*')) return pattern === file;
  const [head, tail] = pattern.split('*');
  return file.startsWith(head) && file.endsWith(tail) && !file.slice(head.length, file.length - tail.length).includes('/');
};

// 1 + 2: every file in exactly one place; every listed file exists.
const places = Object.entries(map.areas).map(([id, area]) => [id, area.files]);
places.push(['helpers', map.helpers.files]);
for (const [id, files] of places) {
  for (const pattern of files) {
    if (!pattern.includes('*') && !existsSync(join(ROOT, pattern))) errors.push(`${MAP_PATH}: "${pattern}" (area ${id}) does not exist`);
    if (pattern.includes('*') && !sources.some((f) => matches(pattern, f))) errors.push(`${MAP_PATH}: "${pattern}" (area ${id}) matches no file`);
  }
}
for (const file of sources) {
  const found = places.filter(([, files]) => files.some((p) => matches(p, file))).map(([id]) => id);
  if (found.length === 0) errors.push(`${file} is in no Test Lab area: add it to an area in ${MAP_PATH} (with the hook that tests it), or to "helpers" if it has no behaviour of its own`);
  else if (found.length > 1) {
    // A file named in one area may also match another area's `*` pattern: the named listing wins.
    const explicit = places.filter(([, files]) => files.includes(file)).map(([id]) => id);
    if (explicit.length !== 1) errors.push(`${file} is in more than one area (${found.join(', ')})`);
  }
}

// 3: registered hook names (string literals given to debugHooks.register / registerSideLab, comments stripped).
const registered = new Map();
for (const file of sources) {
  const code = readFileSync(join(ROOT, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  for (const m of code.matchAll(/(?:debugHooks\.register|registerSideLab|lazyLabHooks)\(\s*'([^']+)'/g)) registered.set(m[1], file);
}
const named = new Set();
for (const [id, area] of Object.entries(map.areas)) {
  if (!area.title?.en || !area.title?.tr) errors.push(`${MAP_PATH}: area ${id} needs a title { en, tr }`);
  for (const hook of area.hooks) {
    named.add(hook);
    if (!registered.has(hook)) errors.push(`${MAP_PATH}: area ${id} names hook "${hook}", which nothing registers`);
  }
  // 4
  if (area.hooks.length === 0 && !(area.gap?.en && area.gap?.tr)) errors.push(`${MAP_PATH}: area ${id} has no hook: register one (debugHooks.register) or say why in "gap": { en, tr }`);
}
for (const [hook, file] of registered) {
  if (!named.has(hook)) errors.push(`${file} registers lab hook "${hook}", which is in no area of ${MAP_PATH}`);
}

// 5: cards with a changelog/next file.
const cardFiles = ['docs/internal/CARDS.md', 'docs/internal/cards-app.md', 'docs/internal/cards-games.md', 'docs/internal/cards-proposed.md', 'docs/internal/archive/cards-done.md'];
const cardIds = new Set();
for (const f of cardFiles) {
  if (!existsSync(join(ROOT, f))) continue;
  for (const m of readFileSync(join(ROOT, f), 'utf8').matchAll(/^#{2,4} ([A-Z][A-Za-z0-9-]*[0-9A-Za-z])\./gm)) if (m[1].length >= 2) cardIds.add(m[1]);
}
/** The card a branch slug is about: the longest card id that the slug starts with (then `-` or the end). */
export function cardOf(slug, ids) {
  let best = null;
  for (const id of ids) {
    const low = id.toLowerCase();
    if ((slug === low || slug.startsWith(`${low}-`)) && (!best || id.length > best.length)) best = id;
  }
  return best;
}
const nextDir = join(ROOT, 'changelog/next');
const nextFiles = existsSync(nextDir) ? readdirSync(nextDir).filter((f) => f.endsWith('.md') && f !== 'README.md') : [];
for (const f of nextFiles) {
  const slug = f.replace(/\.md$/, '').replace(/^claude-/, '').toLowerCase();
  const card = cardOf(slug, cardIds);
  if (!card) continue;
  const entry = map.cards[card];
  if (entry === undefined) errors.push(`changelog/next/${f} is card ${card}: add "${card}": "<its lab hook>" (or "none: <why>") to "cards" in ${MAP_PATH}`);
  else if (typeof entry !== 'string' || (!entry.startsWith('none: ') && !registered.has(entry))) errors.push(`${MAP_PATH}: card ${card} names "${entry}", which is no registered hook (or "none: <why>")`);
}

if (process.argv.includes('--list')) {
  for (const [id, area] of Object.entries(map.areas)) console.log(`${id.padEnd(10)} ${area.hooks.length ? area.hooks.join(', ') : `(gap) ${area.gap.en}`}`);
}
if (errors.length) {
  console.error(`Test Lab coverage (card LAB2): ${errors.length} problem(s)\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Test Lab coverage OK: ${sources.length} files in ${Object.keys(map.areas).length} areas, ${registered.size} hooks, ${nextFiles.length} changelog/next files checked.`);
