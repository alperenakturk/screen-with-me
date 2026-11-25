// Card CI5: no new fixed waits in the test code. A fixed sleep (`page.waitForTimeout(800)`, `await wait(1200)`,
// `new Promise((r) => setTimeout(r, 500))`) passes on a fast machine and flakes on a busy CI runner; the fix is always to
// wait for the state the check needs (`waitForFunction`, an `until` loop, an event). About 1 in 4 PR runs needed a rerun
// in Nov 2026, most of them from waits like these.
//
// The harnesses had ~1400 such waits when this check came in, so it is a ratchet: `scripts/check-waits-baseline.json`
// holds each file's count; a file may not go above it (a new file starts at 0). A wait that is right on purpose (a check
// that nothing happens for a while, a pause a person makes, a pace the server needs) carries a comment on its line or
// the line above:   // wait-ok: <why>
// Waits up to SHORT ms are not counted: a frame or two for the layout, and the step of a polling loop (`until`
// helpers sleep 100–300 ms between looks; that is waiting for state, not a fixed wait).
//
//   node scripts/check-waits.mjs            check (CI, `checks` job)
//   node scripts/check-waits.mjs --against origin/main   a PR: a file may also keep the count it has on its base (a PR
//                                           that merged without this check must not fail everyone else's PRs)
//   node scripts/check-waits.mjs --warn     on main: report as warnings, never fail (the PR was the place to stop it)
//   node scripts/check-waits.mjs --list     every counted wait, file:line
//   node scripts/check-waits.mjs --update   lower the baseline to today's counts (never raises it)
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BASELINE = join(ROOT, 'scripts/check-waits-baseline.json');
const DIRS = ['scripts/harness', 'scripts/e2e'];
const SHORT = 300;
const ALLOW = /wait-ok\b/;

/** Fixed waits on one line: [call, ms or null when the argument is not a plain number]. */
const CALLS = [
  // page.waitForTimeout(x): always a fixed wait, whatever x is.
  /\bwaitForTimeout\(\s*([^)]*)\)/g,
  // The harnesses' own helpers: wait(ms), sleep(ms), delay(ms), pause(ms) with a number.
  /(?<![.\w])(?:wait|sleep|delay|pause)\(\s*([\d_]+(?:\s*\*\s*[\d_]+)?)\s*\)/g,
  // new Promise((r) => setTimeout(r, ms)).
  /setTimeout\(\s*(?:r|res|resolve|ok|done)\s*,\s*([\d_]+(?:\s*\*\s*[\d_]+)?)\s*\)/g,
];
const number = (s) => {
  const t = s.replace(/_/g, '').trim();
  if (!/^\d+(\s*\*\s*\d+)?$/.test(t)) return null;
  return t.split('*').reduce((a, b) => a * Number(b), 1);
};

export function waitsIn(text) {
  const out = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '');
    if (ALLOW.test(line) || (i > 0 && ALLOW.test(lines[i - 1]))) return;
    for (const re of CALLS) {
      for (const m of code.matchAll(re)) {
        const ms = number(m[1]);
        if (ms !== null && ms <= SHORT) continue;
        out.push({ line: i + 1, text: m[0] });
      }
    }
  });
  return out;
}

function files(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'node_modules') out.push(...files(p));
    } else if (/\.(c|m)?js$/.test(name) && !/\.test\.(c|m)?js$/.test(name)) out.push(p);
  }
  return out;
}

/**
 * CI10: `waitForFunction(async …)` never waits: Playwright does not await the predicate's Promise, and a Promise is
 * truthy, so it returns at once (rail-speed's "the rate reached everyone" said yes whatever the rate was). Poll with
 * `page.evaluate` in an `until` loop instead. Returns the lines (comments ignored); always an error, no baseline.
 */
export function asyncPredicates(text) {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/\/\/.*$/gm, '');
  const out = [];
  for (const m of code.matchAll(/waitForFunction\(\s*async\b/g)) out.push(code.slice(0, m.index).split('\n').length);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const asyncHits = [];
  for (const dir of DIRS) {
    for (const f of files(join(ROOT, dir))) {
      for (const line of asyncPredicates(readFileSync(f, 'utf8'))) asyncHits.push(`${relative(ROOT, f).replace(/\\/g, '/')}:${line}`);
    }
  }
  if (asyncHits.length) {
    console.log('✗ waitForFunction(async …) returns at once (a Promise is truthy): poll with page.evaluate in an until loop.');
    for (const h of asyncHits) {
      console.log(`  ${h}`);
      if (process.env.GITHUB_ACTIONS) console.log(`::error file=${h.split(':')[0]}::waitForFunction(async …) never waits (scripts/check-waits.mjs)`);
    }
    process.exit(1);
  }
  const counts = {};
  const found = {};
  for (const dir of DIRS) {
    for (const f of files(join(ROOT, dir))) {
      const w = waitsIn(readFileSync(f, 'utf8'));
      if (!w.length) continue;
      const key = relative(ROOT, f).replace(/\\/g, '/');
      counts[key] = w.length;
      found[key] = w;
    }
  }
  const base = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const flag = (name) => process.argv.find((a, i) => process.argv[i - 1] === name);
  const against = flag('--against');
  const warn = process.argv.includes('--warn');
  /** The file's count at a git ref (0 when it is not there). */
  const countAt = (ref, f) => {
    try {
      return waitsIn(execFileSync('git', ['show', `${ref}:${f}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).length;
    } catch {
      return 0;
    }
  };
  if (process.argv.includes('--list')) {
    for (const [f, w] of Object.entries(found)) for (const x of w) console.log(`${f}:${x.line}  ${x.text}`);
  }
  if (process.argv.includes('--update')) {
    const next = {};
    for (const f of Object.keys(base).sort()) if (counts[f]) next[f] = Math.min(base[f], counts[f]);
    writeFileSync(BASELINE, JSON.stringify(next, null, 2) + '\n');
    console.log(`Baseline lowered where counts went down (${Object.values(next).reduce((a, b) => a + b, 0)} waits in ${Object.keys(next).length} files).`);
    process.exit(0);
  }
  const over = [];
  const lower = [];
  for (const [f, n] of Object.entries(counts)) {
    let allowed = base[f] ?? 0;
    if (n > allowed && against) allowed = Math.max(allowed, countAt(against, f));
    if (n > allowed) over.push({ f, n, allowed });
    else if (n < allowed) lower.push(f);
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (over.length) {
    console.log('✗ New fixed waits in test code. Wait for the state the check needs (waitForFunction, an until loop, an event),');
    console.log('  or, if the wait is right on purpose, say why on its line or the line above:  // wait-ok: <why>\n');
    for (const { f, n, allowed } of over) {
      console.log(`  ${f}: ${n} fixed waits (allowed ${allowed})`);
      for (const x of found[f]) console.log(`    ${f}:${x.line}  ${x.text}`);
      if (process.env.GITHUB_ACTIONS) console.log(`::${warn ? 'warning' : 'error'} file=${f}::${n} fixed waits, allowed ${allowed} (scripts/check-waits.mjs)`);
    }
    process.exit(warn ? 0 : 1);
  }
  if (lower.length) console.log(`(${lower.length} file(s) have fewer fixed waits than the baseline: \`node scripts/check-waits.mjs --update\` locks that in.)`);
  console.log(`✓ No new fixed waits in test code (${total} left from before CI5, none added)`);
}
