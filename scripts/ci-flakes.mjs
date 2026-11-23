// Card CI5: the flake tracker. Reads the recent "Tests" runs on GitHub Actions, finds every failed step and the
// harness check that failed in it (the first `FAIL …` / `::error` line of the job's log), and lists the repeat
// offenders: which checks fail again and again, and how often the same commit later passed (a flake, not a bug).
// Writes docs/internal/ci-flakes.md (or --out=<file>; `-` prints).
//
//   GITHUB_TOKEN=… node scripts/ci-flakes.mjs [--days=3] [--out=docs/internal/ci-flakes.md]
// In a cloud session the network proxy signs api.github.com:
//   NODE_USE_ENV_PROXY=1 node scripts/ci-flakes.mjs
// On Actions: .github/workflows/ci-flakes.yml (daily; the report is the run's summary and an artifact).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const REPO = process.env.GITHUB_REPOSITORY || 'alperenakturk/screen-with-me';
const WORKFLOW = arg('workflow', 'test.yml');
const DAYS = Number(arg('days', '3'));
const OUT = arg('out', 'docs/internal/ci-flakes.md');
const SINCE = Date.now() - DAYS * 86400_000;
const API = `https://api.github.com/repos/${REPO}`;
// The `test` job only gathers the others; the deploy and live jobs fail for other reasons (keys, the live site).
const SKIP_JOBS = /^(test|settle)$/;

const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(path, raw = false) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(path.startsWith('http') ? path : API + path, { headers });
    if (res.ok) return raw ? res.text() : res.json();
    if (res.status === 404 || res.status === 410) return null;
    if (attempt >= 4) throw new Error(`${res.status} ${path}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

/** Every run of the workflow since SINCE (newest first). */
async function runs() {
  const out = [];
  for (let page = 1; page < 20; page++) {
    const j = await get(`/actions/workflows/${WORKFLOW}/runs?per_page=100&page=${page}`);
    const list = j?.workflow_runs ?? [];
    for (const r of list) if (Date.parse(r.created_at) >= SINCE) out.push(r);
    if (!list.length || Date.parse(list[list.length - 1].created_at) < SINCE) break;
  }
  return out;
}

/** Every job of a run, every attempt. */
async function jobs(runId) {
  const out = [];
  for (let page = 1; page < 10; page++) {
    const j = await get(`/actions/runs/${runId}/jobs?filter=all&per_page=100&page=${page}`);
    out.push(...(j?.jobs ?? []));
    if (!j || out.length >= j.total_count) break;
  }
  return out;
}

/** The failing checks in a job's log: `FAIL <label>` lines (the harnesses) or `::error` titles, without timestamps. */
export function failLines(log) {
  const out = [];
  for (const raw of log.split('\n')) {
    const line = raw.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z\s?/, '');
    let m = line.match(/^\s*(?:FAIL|✗ FAIL|not ok \d+ -)\s+(.*)$/);
    if (!m) m = line.match(/^##\[error\](?!Process completed)(.*)$/);
    if (!m) m = line.match(/^\s*(page\.\w+: Timeout \d+ms exceeded.*|TimeoutError: .*|Error: .*)$/);
    if (m) out.push(m[1].trim());
  }
  return [...new Set(out)];
}

/** One name for a failure however its numbers came out ("14.2 px vs 16.8 px" → "N px vs N px"). */
export function shape(msg) {
  return msg
    .replace(/\s*→.*$/, '')
    .replace(/\b[0-9a-f]{7,40}\b/g, 'SHA')
    .replace(/\/(r|rooms)\/[\w-]+/g, '/$1/ROOM')
    .replace(/-?\d+(\.\d+)?/g, 'N')
    .slice(0, 160);
}

const link = (job) => `[${job.run_id}](https://github.com/${REPO}/actions/runs/${job.run_id}/job/${job.id})`;

async function main() {
  const all = await runs();
  const done = all.filter((r) => r.status === 'completed');
  // A run whose some attempt failed: its jobs (every attempt) tell what failed and whether the same commit passed.
  const suspects = done.filter((r) => r.conclusion === 'failure' || r.run_attempt > 1);
  const failed = [];
  const passedBy = new Map(); // `${sha} ${job name}` → passed at least once
  for (const r of done) {
    for (const j of await jobs(r.id)) {
      if (SKIP_JOBS.test(j.name)) continue;
      const key = `${r.head_sha} ${j.name}`;
      if (j.conclusion === 'success') passedBy.set(key, true);
      if (j.conclusion !== 'failure' || !suspects.includes(r)) continue;
      const steps = (j.steps ?? []).filter((s) => s.conclusion === 'failure').map((s) => s.name);
      failed.push({ run: r, job: j, key, steps: steps.length ? steps : ['(no step)'] });
    }
  }
  for (const f of failed) {
    const log = await get(`/actions/jobs/${f.job.id}/logs`, true).catch(() => null);
    f.fails = log ? failLines(log).filter((l) => !/check\(s\) failed|^Process completed/.test(l)) : [];
    f.flake = passedBy.has(f.key);
  }

  // Per step, and per failing check inside it.
  const bySteps = new Map();
  const byCheck = new Map();
  for (const f of failed) {
    for (const step of f.steps) {
      const k = `${f.job.name} · ${step}`;
      const s = bySteps.get(k) ?? { k, n: 0, flake: 0, shas: new Set(), main: 0, jobs: [] };
      s.n++;
      if (f.flake) s.flake++;
      s.shas.add(f.run.head_sha);
      if (f.run.head_branch === 'main') s.main++;
      s.jobs.push(f.job);
      bySteps.set(k, s);
    }
    for (const msg of f.fails.slice(0, 3)) {
      const k = `${f.job.name} · ${shape(msg)}`;
      const c = byCheck.get(k) ?? { k, n: 0, flake: 0, shas: new Set(), example: msg, jobs: [] };
      c.n++;
      if (f.flake) c.flake++;
      c.shas.add(f.run.head_sha);
      c.jobs.push(f.job);
      byCheck.set(k, c);
    }
  }
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const verdict = (x) => (x.flake ? 'flaky' : x.shas.size > 1 ? 'repeats (check)' : 'one commit');
  const rows = (map, min) =>
    [...map.values()].filter((x) => x.n >= min).sort((a, b) => b.flake - a.flake || b.n - a.n);
  const lines = [
    '# CI flakes (generated)',
    '',
    `Generated by \`scripts/ci-flakes.mjs\` (card CI5) on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC from the`,
    `"Tests" runs of the last ${DAYS} days: ${done.length} finished runs, ${suspects.length} with a failed attempt, ${failed.length} failed jobs.`,
    'Do not edit by hand: run `NODE_USE_ENV_PROXY=1 node scripts/ci-flakes.mjs` (cloud session) or the "CI flakes" workflow.',
    '',
    '**flaky** = the same commit passed the same job on another attempt or run; **repeats** = failed on several commits',
    '(a flake or a bug that keeps coming back); **one commit** = most likely a real failure of that change.',
    '',
    '## Repeat offenders: failing checks',
    '',
    '| Job · check (numbers as N) | Fails | Same commit passed | Commits | Verdict | Runs |',
    '|---|---|---|---|---|---|',
    ...rows(byCheck, 2).map((c) => `| ${esc(c.k)} | ${c.n} | ${c.flake} | ${c.shas.size} | ${verdict(c)} | ${c.jobs.slice(0, 4).map(link).join(' ')} |`),
    '',
    '## Failed steps',
    '',
    '| Job · step | Fails | Same commit passed | Commits | On main | Verdict |',
    '|---|---|---|---|---|---|',
    ...rows(bySteps, 1).map((s) => `| ${esc(s.k)} | ${s.n} | ${s.flake} | ${s.shas.size} | ${s.main} | ${verdict(s)} |`),
    '',
    '## Single failing checks (one time each)',
    '',
    ...rows(byCheck, 1)
      .filter((c) => c.n === 1)
      .map((c) => `- ${esc(c.k)}${c.flake ? ' (**flaky**: passed on rerun)' : ''}: ${link(c.jobs[0])}`),
    '',
  ];
  // Card CI7: the hand-written "Fixes" section (what a flake turned out to be and what fixed it) is kept from the file
  // being replaced, everything from its marker line on.
  const kept = OUT !== '-' && existsSync(OUT) ? readFileSync(OUT, 'utf8').split(FIXES_MARK)[1] : undefined;
  if (kept !== undefined) lines.push(FIXES_MARK + kept.replace(/\n+$/, ''), '');
  const text = lines.join('\n');
  if (OUT === '-') console.log(text);
  else writeFileSync(OUT, text);
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  console.log(`${done.length} runs, ${failed.length} failed jobs, ${[...byCheck.values()].filter((c) => c.flake).length} flaky checks → ${OUT}`);
}

/** Everything from this line on in the output file is written by hand and kept when the file is generated again. */
export const FIXES_MARK = '<!-- Fixes: written by hand, kept by scripts/ci-flakes.mjs -->';

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
