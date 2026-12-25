// Card EXT9-1b: builds two development extensions for the mixed-versions harness (embed/mixed.mjs): the previous
// release's (the highest `v*` tag, or the ref given) and this checkout's, both pointed at the given site. CI runs the
// site against the previous release's extension, so a site ↔ extension contract change that forgets `EXT_COMPAT`
// (packages/shared/src/shell.ts) fails there instead of breaking store users.
//
//   node scripts/harness/embed/prev-extension.mjs <out-dir> [site-origin] [ref]
//   → <out-dir>/prev (previous release) and <out-dir>/now (this checkout); prints the previous tag.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';

const OUT = resolve(process.argv[2] ?? 'prev-ext');
const SITE = process.argv[3] ?? 'http://localhost:8787';
const ROOT = resolve('.');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
/**
 * Card NIGHT1: links that work on Windows too. A plain symlink needs an administrator there (EPERM), so a folder gets a
 * junction (absolute target, no rights needed) and a file is copied.
 */
const link = (target, path) => {
  if (process.platform !== 'win32') return symlinkSync(target, path);
  const abs = resolve(path, '..', target);
  if (statSync(abs).isDirectory()) symlinkSync(abs, path, 'junction');
  else cpSync(abs, path);
};

let ref = process.argv[4];
if (!ref) {
  try {
    // (`--depth=1` only where the history is short already, as on CI: in a full clone it would cut the history off.)
    const short = git('rev-parse', '--is-shallow-repository') === 'true';
    git('fetch', '--quiet', '--tags', ...(short ? ['--depth=1'] : []), 'origin');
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
let viaWorktree = false;
rmSync(tree, { recursive: true, force: true });
try {
  git('worktree', 'prune');
  try {
    git('worktree', 'add', '--force', '--detach', tree, ref);
    viaWorktree = true;
  } catch (error) {
    if (process.platform !== 'win32') throw error;
    // Windows (card NIGHT1): some old releases carry a stray screenshot folder whose name has a colon ("http:"), which
    // no Windows checkout can write. Export the tag's files without such names (the build needs no git); tracked
    // symlinks stay out too (Windows' tar can't make them, and the build doesn't use them).
    rmSync(tree, { recursive: true, force: true });
    git('worktree', 'prune');
    const names = git('ls-tree', '--name-only', ref).split('\n').filter((name) => name && !/[:*?"<>|]/.test(name));
    const links = git('ls-tree', '-r', ref, '--', ...names).split('\n').filter((line) => line.startsWith('120000 ')).map((line) => `:(exclude)${line.split('\t')[1]}`);
    // core.protectNTFS refuses to even read such a tree; this export only writes the names kept above.
    const archive = execFileSync('git', ['-c', 'core.protectNTFS=false', 'archive', '--format=tar', ref, '--', ...names, ...links], { maxBuffer: 1 << 30 });
    mkdirSync(tree, { recursive: true });
    execFileSync(join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe'), ['-x', '-C', tree], { input: archive });
  }
  // The old tree uses this checkout's packages (esbuild); its own shared sources come from the tag. Card ALT3: the
  // workspace links (`node_modules/@swm/*`) must point into the old tree: linking the whole node_modules made the old
  // build use this checkout's `@swm/shared` (its EXT_COMPAT and messages), so it looked newer than it is.
  const nm = join(tree, 'node_modules');
  if (!existsSync(nm)) {
    mkdirSync(nm);
    for (const name of readdirSync(join(ROOT, 'node_modules'))) {
      if (name === '@swm') continue;
      link(join(ROOT, 'node_modules', name), join(nm, name));
    }
    mkdirSync(join(nm, '@swm'));
    for (const name of readdirSync(join(ROOT, 'node_modules/@swm'))) {
      const target = readlinkSync(join(ROOT, 'node_modules/@swm', name));
      // npm links a workspace relatively on Linux (it then lands in the old tree) but absolutely on Windows (a
      // junction into this checkout): point an absolute one at the same folder inside the old tree.
      const abs = isAbsolute(target) ? target.replace(/^\\\\\?\\/, '') : null;
      link(abs ? join(tree, relative(ROOT, abs)) : target, join(nm, '@swm', name));
    }
  }
  const extNm = join(tree, 'apps/extension/node_modules');
  if (!existsSync(extNm) && existsSync(join(ROOT, 'apps/extension/node_modules'))) link(join(ROOT, 'apps/extension/node_modules'), extNm);
  build(tree, join(OUT, 'prev'));
} finally {
  // Windows: the junctions go first (rmSync unlinks a junction, never its target), so removing the old tree can't
  // reach into this checkout's packages.
  if (process.platform === 'win32') {
    for (const dir of [join(tree, 'node_modules'), join(tree, 'apps/extension/node_modules')]) rmSync(dir, { recursive: true, force: true });
  }
  try {
    if (viaWorktree) git('worktree', 'remove', '--force', tree);
    else rmSync(tree, { recursive: true, force: true });
  } catch {
    // Already gone.
  }
}
build(ROOT, join(OUT, 'now'));
console.log(`previous release: ${ref}`);
