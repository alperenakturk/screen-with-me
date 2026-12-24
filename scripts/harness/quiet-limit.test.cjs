// Card CI17: `node --test scripts/harness/quiet-limit.test.cjs`
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const HOOK = path.join(__dirname, 'quiet-limit.cjs');

/** Runs `code` as a script at `where` with the hook and a limit of 0.6 s. */
function run(where, code) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiet-'));
  const file = path.join(dir, where);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, code);
  const r = spawnSync(process.execPath, ['--require', HOOK, file], { encoding: 'utf8', timeout: 20_000, env: { ...process.env, NODE_OPTIONS: '', SWM_QUIET_MIN: '0.01', GITHUB_ACTIONS: '' } });
  fs.rmSync(dir, { recursive: true });
  return r;
}

test('a test that hangs fails and names its last line', () => {
  const r = run('scripts/harness/room2/run.cjs', "console.log('ok   first'); console.log('ok   second'); setInterval(() => {}, 1000);");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /FAIL room2\/run\.cjs: no line for \d+ s, so it hangs\. Its last line: ok {3}second/);
});

test('a test that keeps printing is left alone', () => {
  const r = run('scripts/e2e/x.mjs', "let n = 0; const t = setInterval(() => { console.log('ok', ++n); if (n === 6) clearInterval(t); }, 250);");
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim().split('\n').length, 6);
});

test('a test that ends is not held open', () => {
  const r = run('scripts/harness/x/run.cjs', "console.log('ok');");
  assert.equal(r.status, 0);
});

test('any other script may stay silent', () => {
  const r = run('tools/build.cjs', 'setTimeout(() => {}, 1500);');
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
});
