// Card EXT9-1b: builds two development extensions for the mixed-versions harness (embed/mixed.mjs): the previous
// release's (the highest `v*` tag, or the ref given) and this checkout's, both pointed at the given site. CI runs the
// site against the previous release's extension, so a site ↔ extension contract change that forgets `EXT_COMPAT`
// (packages/shared/src/shell.ts) fails there instead of breaking store users.
//
//   node scripts/harness/embed/prev-extension.mjs <out-dir> [site-origin] [ref]
//   → <out-dir>/prev (previous release) and <out-dir>/now (this checkout); prints the previous tag.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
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
  // The old tree uses this checkout's packages (esbuild); its own shared sources come from the tag.
  for (const dir of ['', 'apps/extension']) {
    const link = join(tree, dir, 'node_modules');
    if (!existsSync(link) && existsSync(join(ROOT, dir, 'node_modules'))) symlinkSync(join(ROOT, dir, 'node_modules'), link);
  }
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
