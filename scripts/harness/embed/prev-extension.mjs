// Card EXT9-1b: builds two development extensions for the mixed-versions harness (embed/mixed.mjs): the previous
// release's (the highest `v*` tag, or the ref given) and this checkout's, both pointed at the given site. CI runs the
// site against the previous release's extension, so a site ↔ extension contract change that forgets `EXT_COMPAT`
// (packages/shared/src/shell.ts) fails there instead of breaking store users.
//
//   node scripts/harness/embed/prev-extension.mjs <out-dir> [site-origin] [ref]
//   → <out-dir>/prev (previous release) and <out-dir>/now (this checkout); prints the previous tag.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const OUT = resolve(process.argv[2] ?? 'prev-ext');
const SITE = process.argv[3] ?? 'http://localhost:8787';
const ROOT = resolve('.');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

let ref = process.argv[4];
if (!ref) {
  try {
    git('fetch', '--quiet', '--tags', '--depth=1', 'origin');
  } catch {
    // Offline: use the tags there are.
  }
  ref = git('tag', '--list', 'v*', '--sort=-v:refname').split('\n')[0];
}
if (!ref) throw new Error('no previous release tag (v*) found');

/** Points a development build (localhost:5173) at SITE: the bundles and the manifest's site matches. */
function retarget(dir) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name);
    if (statSync(file).isDirectory() || !/\.(js|json)$/.test(name)) continue;
    const text = readFileSync(file, 'utf8');
    if (text.includes('http://localhost:5173')) writeFileSync(file, text.replaceAll('http://localhost:5173', SITE));
  }
}

function build(src, dest) {
  execFileSync('node', ['build.mjs', '--dev'], { cwd: join(src, 'apps/extension'), stdio: 'inherit' });
  rmSync(dest, { recursive: true, force: true });
  cpSync(join(src, 'apps/extension/dist'), dest, { recursive: true });
  retarget(dest);
}

const tree = join(OUT, 'tree');
rmSync(tree, { recursive: true, force: true });
try {
  git('worktree', 'prune');
  git('worktree', 'add', '--force', '--detach', tree, ref);
  // The old tree uses this checkout's packages (esbuild); its own shared sources come from the tag. Card ALT3: the
  // workspace links (`node_modules/@swm/*`) must point into the old tree: linking the whole node_modules made the old
  // build use this checkout's `@swm/shared` (its EXT_COMPAT and messages), so it looked newer than it is.
  const nm = join(tree, 'node_modules');
  if (!existsSync(nm)) {
    mkdirSync(nm);
    for (const name of readdirSync(join(ROOT, 'node_modules'))) {
      if (name === '@swm') continue;
      symlinkSync(join(ROOT, 'node_modules', name), join(nm, name));
    }
    mkdirSync(join(nm, '@swm'));
    for (const name of readdirSync(join(ROOT, 'node_modules/@swm'))) {
      const target = readlinkSync(join(ROOT, 'node_modules/@swm', name));
      symlinkSync(target, join(nm, '@swm', name));
    }
  }
  const extNm = join(tree, 'apps/extension/node_modules');
  if (!existsSync(extNm) && existsSync(join(ROOT, 'apps/extension/node_modules'))) symlinkSync(join(ROOT, 'apps/extension/node_modules'), extNm);
  build(tree, join(OUT, 'prev'));
} finally {
  try {
    git('worktree', 'remove', '--force', tree);
  } catch {
    // Already gone.
  }
}
build(ROOT, join(OUT, 'now'));
console.log(`previous release: ${ref}`);
