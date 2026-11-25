// Card CI5: what scripts/check-waits.mjs counts as a fixed wait.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asyncPredicates, waitsIn } from './check-waits.mjs';

test('fixed waits over 300 ms count', () => {
  assert.equal(waitsIn('await page.waitForTimeout(800);').length, 1);
  assert.equal(waitsIn('await wait(1200);').length, 1);
  assert.equal(waitsIn('await sleep(1_500);').length, 1);
  assert.equal(waitsIn('await new Promise((r) => setTimeout(r, 500));').length, 1);
  assert.equal(waitsIn('await wait(2 * 1000);').length, 1);
  // waitForTimeout with a name: always counted (its size is unknown).
  assert.equal(waitsIn('await page.waitForTimeout(ms);').length, 1);
});

test('short waits, other calls and allowed waits do not count', () => {
  assert.equal(waitsIn('await page.waitForTimeout(150);').length, 0);
  assert.equal(waitsIn('await wait(200);').length, 0);
  // A polling loop's step.
  assert.equal(waitsIn('await new Promise((r) => setTimeout(r, 250));').length, 0);
  assert.equal(waitsIn('await sleep(300);').length, 0);
  assert.equal(waitsIn('await until(() => ok(), 8000);').length, 0);
  assert.equal(waitsIn("await page.waitForFunction(() => x, null, { timeout: 5000 });").length, 0);
  assert.equal(waitsIn('const t = setTimeout(() => ws.close(), 5000);').length, 0);
  assert.equal(waitsIn('await wait(3000); // wait-ok: nothing may reload meanwhile').length, 0);
  assert.equal(waitsIn('// wait-ok: the server paces joins\nawait sleep(1500);').length, 0);
  assert.equal(waitsIn('// await wait(5000);').length, 0);
  assert.equal(waitsIn('obj.wait(5000);').length, 0);
});

test('CI10: an async waitForFunction predicate is found (it never waits), comments and sync ones are not', () => {
  assert.deepEqual(asyncPredicates('a();\nconst ok = page.waitForFunction(async (r) => {\n  return (await x()).ok;\n}, 1);'), [2]);
  assert.deepEqual(asyncPredicates('page.waitForFunction(\n  async () => true,\n);'), [1]);
  assert.deepEqual(asyncPredicates('page.waitForFunction(() => window.ok);'), []);
  assert.deepEqual(asyncPredicates('// not waitForFunction(async …)\n/* nor waitForFunction(async () => 1) */'), []);
});
