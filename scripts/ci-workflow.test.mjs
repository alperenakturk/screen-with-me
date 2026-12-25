// node --test scripts/ci-workflow.test.mjs — guards in .github/workflows/test.yml that once broke silently (card CI2).
// A job whose `if` has no status function gets an implicit success() over every job up its `needs` chain; on a push
// the PR-only test jobs are skipped, so deploy / tag were skipped too. No YAML library here (the `changes` job runs
// before `npm ci`): the jobs are read by indentation, which is enough for these few lines.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '.github', 'workflows', 'test.yml');

/** Every job under `jobs:` as { needs, if, block } (single-line values; `block` = the job's own lines). */
function jobs(text) {
  const out = {};
  const lines = text.split('\n');
  const start = lines.indexOf('jobs:');
  let name = null;
  for (const line of lines.slice(start + 1)) {
    const job = line.match(/^ {2}([a-z][\w-]*):\s*$/);
    if (job) { name = job[1]; out[name] = { block: '' }; continue; }
    if (!name) continue;
    if (!line.trimStart().startsWith('#')) out[name].block += `${line}\n`;
    const key = line.match(/^ {4}(needs|if):\s*(.+)$/);
    if (key) out[name][key[1]] = key[2].trim();
  }
  return out;
}

const all = jobs(readFileSync(FILE, 'utf8'));
const cond = (job) => (all[job]?.if ?? '').replace(/^\$\{\{\s*|\s*\}\}$/g, '');

test('the jobs are found', () => {
  for (const name of ['changes', 'checks', 'e2e', 'site', 'site-more', 'contrast', 'games', 'games-more', 'game-windows', 'test', 'deploy', 'live-e2e', 'tag']) assert.ok(all[name], name);
});

test('the summary job `test` always reports and waits for every test job', () => {
  assert.match(cond('test'), /\balways\(\)/);
  for (const job of ['changes', 'checks', 'e2e', 'site', 'site-more', 'contrast', 'games', 'games-more', 'game-windows']) assert.match(all.test.needs, new RegExp(`\\b${job}\\b`));
});

test('the phone app has its own jobs: gated by the summary job, no secret, never in the way of a deploy (card APP2)', () => {
  assert.equal(cond('mobile'), "needs.changes.outputs.mobile == 'true'");
  assert.equal(cond('mobile-apk'), "needs.changes.outputs.apk == 'true' && github.event_name != 'push'");
  for (const job of ['mobile', 'mobile-apk']) {
    assert.match(all.test.needs, new RegExp(`\\b${job}\\b`));
    assert.doesNotMatch(all[job].block, /secrets\./, `${job} sees no secret`);
    assert.match(all[job].block, /working-directory: apps\/mobile/);
  }
  assert.match(all.mobile.block, /working-directory: \. [^\n]*\n\s+run: node scripts\/check-name\.mjs && node scripts\/check-domain\.mjs/, 'the checks run from the root');
  assert.match(all['mobile-apk'].block, /node scripts\/check-apk\.mjs \.bundle\/moviemigo-release-x86_64\.apk/);
  for (const output of ['mobile', 'apk']) assert.match(all.changes.block, new RegExp(`${output}: \\$\\{\\{ steps\\.diff\\.outputs\\.${output} \\}\\}`));
  for (const job of ['deploy', 'live-e2e', 'tag']) assert.doesNotMatch(all[job].block, /apps\/mobile/, `${job} never touches the app`);
});

test('the summary script: a fault of the phone app stops its PR, but never a release of the site (card APP2)', () => {
  const script = all.test.block.match(/run: \|\n([\s\S]*?)\n {6}- name:/)[1];
  const good = { CHANGES: 'success', CODE: 'true', CHECKS: 'success', MOBILE: 'true', MOBILE_CHECKS: 'success', APK_BUILD: 'success', RESULTS: 'success skipped success', EVENT: 'pull_request' };
  const passes = (over) => spawnSync('bash', ['-e', '-c', script], { env: { PATH: process.env.PATH, ...good, ...over } }).status === 0;
  assert.ok(passes({}));
  assert.ok(passes({ MOBILE: 'false', MOBILE_CHECKS: 'skipped', APK_BUILD: 'skipped' }));
  for (const fault of [{ MOBILE_CHECKS: 'failure' }, { MOBILE_CHECKS: 'skipped' }, { MOBILE_CHECKS: 'cancelled' }, { APK_BUILD: 'failure' }, { APK_BUILD: 'cancelled' }]) {
    assert.ok(!passes(fault), `a PR with ${JSON.stringify(fault)}`);
    assert.ok(passes({ ...fault, EVENT: 'push' }), `a push with ${JSON.stringify(fault)}`);
  }
  for (const fault of [{ CHANGES: 'failure' }, { CHECKS: 'failure' }, { CHECKS: 'skipped' }, { RESULTS: 'success failure skipped' }])
    for (const EVENT of ['push', 'pull_request']) assert.ok(!passes({ ...fault, EVENT }), `the site: ${EVENT} ${JSON.stringify(fault)}`);
});

test('the app is not a workspace of the site: its packages are never installed in the job that deploys (card APP2)', () => {
  const { workspaces } = JSON.parse(readFileSync(join(dirname(FILE), '..', '..', 'package.json'), 'utf8'));
  assert.deepEqual(workspaces, ['packages/*', 'apps/web', 'apps/server', 'apps/extension']);
});

test('deploy runs despite skipped test jobs, but only after the tests passed, never in a cancelled run', () => {
  const c = cond('deploy');
  assert.match(c, /!cancelled\(\)/, 'a status function, so skipped jobs up the chain do not skip the deploy');
  assert.doesNotMatch(c, /\balways\(\)/, 'always() would deploy from a cancelled run');
  assert.match(c, /needs\.test\.result == 'success'/);
  assert.match(c, /needs\.changes\.outputs\.code == 'true'/, 'a docs-only push deploys nothing');
  assert.match(c, /github\.ref == 'refs\/heads\/main'/);
});

test('tag runs only after a live deploy, never in a cancelled run', () => {
  const c = cond('tag');
  assert.match(c, /!cancelled\(\)/);
  assert.match(c, /needs\.deploy\.result == 'success'/);
  assert.match(c, /needs\.deploy\.outputs\.deployed == 'true'/);
  assert.match(c, /needs\.live-e2e\.result == 'success'/, 'QA1 part 1b: only after every live e2e shard passed');
});

test('the live e2e runs in shards on separate runners, only after a deploy, never skipping a shard on a failure', () => {
  const c = cond('live-e2e');
  assert.match(c, /!cancelled\(\)/);
  assert.match(c, /needs\.deploy\.outputs\.deployed == 'true'/);
  const block = all['live-e2e'].block;
  assert.match(block, /fail-fast: false/);
  assert.match(block, /shard: \[1, 2, 3\]/);
  assert.match(block, /SWM_E2E_SHARD: \$\{\{ matrix\.shard \}\}\/3/);
  assert.match(block, /npm run e2e -- /);
});

test('tag: only contents: write + actions: read, never workflows; the catch-up script does the tagging (TAG1)', () => {
  const perms = all.tag.block.match(/^ {4}permissions:\n((?: {6}.+\n)+)/m)?.[1] ?? '';
  const granted = perms.trim().split('\n').map((l) => l.trim()).sort();
  assert.deepEqual(granted, ['actions: read', 'contents: write']);
  assert.match(all.tag.block, /node scripts\/tag-live\.mjs/);
  assert.match(all.tag.block, /fetch-depth: 0/, 'the catch-up reads older commits');
  for (const [name, job] of Object.entries(all)) {
    if (name !== 'tag') assert.doesNotMatch(job.block, /contents: write/, `${name} must not write to the repository`);
    assert.doesNotMatch(job.block, /workflows: write/, `${name} must not get workflow rights`);
  }
});

test('CI3: on main the PR test jobs are skipped only for code a green PR run tested, and a green PR marks its code', () => {
  for (const job of ['e2e', 'site', 'site-more', 'contrast', 'games', 'games-more', 'game-windows']) {
    const c = cond(job);
    assert.match(c, /\(github\.event_name != 'push' \|\| needs\.changes\.outputs\.proven != 'true'\)/, `${job}: runs on main unless proven`);
    assert.doesNotMatch(c, /github\.event_name != 'push' &&/, `${job}: no plain "PR only" left`);
  }
  assert.match(all.changes.block, /proven: \$\{\{ steps\.diff\.outputs\.proven \}\}/);
  assert.match(all.changes.block, /tree: \$\{\{ steps\.diff\.outputs\.tree \}\}/);
  assert.match(all.changes.block, /actions: read/, 'listing the caches');
  const save = all.test.block;
  assert.match(save, /actions\/cache\/save@[0-9a-f]{40}/, 'a pinned save');
  assert.match(save, /key: tested-code-\$\{\{ needs\.changes\.outputs\.tree \}\}/);
  assert.match(save, /if: github\.event_name == 'pull_request' && needs\.changes\.outputs\.code == 'true'/, 'only a PR marks its code');
});

test('CI3: main waits for a quiet main first; only that job may cancel a run, and PRs never wait', () => {
  assert.equal(cond('settle'), '', 'never skipped: a skipped job would skip every job after it (#464 first run)');
  assert.match(all.settle.block, /if: github\.event_name == 'push'\n\s+env:[\s\S]*node scripts\/ci-settle\.mjs/);
  assert.match(all.changes.needs, /\bsettle\b/);
  assert.equal(cond('changes'), '');
  assert.match(all.test.block, /\[ "\$CODE" != true \] \|\| \[ "\$CHECKS" = success \]/, 'code changed: checks must have run');
  for (const [name, job] of Object.entries(all)) {
    if (name !== 'settle') assert.doesNotMatch(job.block, /actions: write/, `${name} must not cancel or start runs`);
  }
});

test('CI3: the nightly date sweep tests on another day, in its own group, and never deploys', () => {
  const text = readFileSync(FILE, 'utf8');
  assert.match(text, /schedule:\n\s+- cron: '[^']+'/);
  assert.match(text, /group: ci-\$\{\{ github\.workflow \}\}-\$\{\{ \(github\.event_name == 'schedule' \|\| inputs\.sweep\) && 'date-sweep' \|\|/, 'never in main\'s group');
  assert.match(text, /SWM_TEST_DAYS: \$\{\{ \(github\.event_name == 'schedule' \|\| inputs\.sweep\) && 'sweep' \|\| '' \}\}/);
  assert.doesNotMatch(text, /^\s+NODE_OPTIONS:/m, 'NODE_OPTIONS only through prepare (after the checkout), never for the checkout itself');
  assert.match(cond('deploy'), /github\.event_name != 'schedule' && !inputs\.sweep/, 'a hand-started sweep never deploys either');
  assert.match(cond('date-sweep'), /github\.event_name == 'schedule'/);
  assert.match(all['date-sweep'].block, /issues: write/);
  const prepare = readFileSync(join(dirname(FILE), '..', 'actions', 'prepare', 'action.yml'), 'utf8');
  assert.match(prepare, /if: env\.SWM_TEST_DAYS != ''/);
  // GitHub refuses NODE_OPTIONS in GITHUB_ENV (the nights of mid-Dec 2026 ran on the real date): BASH_ENV exports it.
  assert.doesNotMatch(prepare, /NODE_OPTIONS=[^\n]*>> \"\$GITHUB_ENV\"/, 'never NODE_OPTIONS through GITHUB_ENV');
  assert.match(prepare, /export NODE_OPTIONS=\"\$NODE_OPTIONS --require %s\/scripts\/harness\/forced-date\.cjs\"/);
  assert.match(prepare, /BASH_ENV=\$RUNNER_TEMP\/node-hooks\.sh\" >> \"\$GITHUB_ENV\"/);
  assert.match(prepare, /the date sweep is not on/, 'a sweep that is not on fails instead of testing today');
});

test('CI17: a test that hangs is ended in every test job, long before the job runs out of time', () => {
  const prepare = readFileSync(join(dirname(FILE), '..', 'actions', 'prepare', 'action.yml'), 'utf8');
  assert.match(prepare, /- name: End a test that hangs\n\s+shell: bash\n[\s\S]*?export NODE_OPTIONS=\"--require %s\/scripts\/harness\/quiet-limit\.cjs\"/, 'on in every job, no condition');
  assert.ok(prepare.indexOf('quiet-limit.cjs"') < prepare.indexOf('forced-date.cjs"'), 'the file is started before the date sweep adds to it');
});

test('CI3b: CI numbers the release before the build, the tag job tags that number, a PR may not set one', () => {
  const deploy = all.deploy.block;
  assert.ok(deploy.indexOf('node scripts/release-version.mjs --apply') < deploy.indexOf('npm run build'), 'numbered before the build');
  assert.match(deploy, /version: \$\{\{ steps\.number\.outputs\.version \}\}/);
  assert.match(all.tag.block, /RELEASE_VERSION: \$\{\{ needs\.deploy\.outputs\.version \}\}/);
  assert.match(all.tag.block, /node scripts\/changelog\.mjs notes/);
  assert.match(all.changes.block, /node scripts\/check-version-edits\.mjs "\$BASE"/);
  assert.match(all.changes.block, /if: github\.event_name == 'pull_request'\n\s+env:\n\s+BASE: origin\/\$\{\{ github\.base_ref \}\}/);
});

test('CI3c: the deploy may list the released records, the tag job records every live number and always keeps the notes', () => {
  const perms = all.deploy.block.match(/^ {4}permissions:\n((?: {6}.+\n)+)/m)?.[1] ?? '';
  assert.deepEqual(perms.trim().split('\n').map((l) => l.trim()).sort(), ['actions: read', 'contents: read']);
  assert.match(all.deploy.block, /GITHUB_TOKEN: \$\{\{ github\.token \}\}\n\s+run: node scripts\/release-version\.mjs --apply/);
  assert.match(all.tag.block, /actions\/cache\/save@[0-9a-f]{40}[\s\S]*key: released-\$\{\{ needs\.deploy\.outputs\.version \}\}/);
  assert.match(all.tag.block, /GITHUB_STEP_SUMMARY/);
  assert.match(all.tag.block, /--target "\$GITHUB_SHA"/);
});

test('GR1: the deploy keeps the earlier builds\' files, after the build and before the upload', () => {
  const d = all.deploy.block;
  const keep = d.indexOf('node scripts/keep-assets.mjs');
  assert.ok(keep > d.indexOf('npm run build') && keep < d.indexOf('npm run deploy -w @swm/server'));
});

test('CI3: fewer runners per PR: the state matrix runs in game-windows, the Test Lab sweep in contrast', () => {
  assert.ok(!all['state-matrix'] && !all['lab-sweep'], 'no jobs of their own any more');
  assert.match(all['game-windows'].block, /scripts\/harness\/state-matrix\/run\.cjs/);
  assert.match(all.contrast.block, /scripts\/harness\/lab-sweep\/run\.cjs/);
  assert.doesNotMatch(all.test.block, /state-matrix\.result|lab-sweep\.result/);
});
