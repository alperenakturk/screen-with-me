// Card CI5: how the flake tracker reads a job's log and names a failure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { failLines, shape } from './ci-flakes.mjs';

test('failing checks come out of a job log without timestamps', () => {
  const log = [
    '2026-11-22T10:00:00.1234567Z ok   1366: a Short opens the Shorts view',
    '2026-11-22T10:00:01.1234567Z FAIL 1920: a Short opens the Shorts view',
    '2026-11-22T10:00:02.1234567Z ##[error]offline chunk: the shortcuts card opens',
    '2026-11-22T10:00:03.1234567Z ##[error]Process completed with exit code 1.',
    '2026-11-22T10:00:04.1234567Z page.click: Timeout 30000ms exceeded.',
  ].join('\n');
  assert.deepEqual(failLines(log), ['1920: a Short opens the Shorts view', 'offline chunk: the shortcuts card opens', 'page.click: Timeout 30000ms exceeded.']);
});

test('one name for a failure whatever its numbers', () => {
  assert.equal(shape('tablet/quizPlay/stage: shown about as big (14.2 px vs 16.8 px) → detail'), shape('tablet/quizPlay/stage: shown about as big (12 px vs 16 px)'));
  assert.equal(shape('phone: the reveal keeps the canvas size'), 'phone: the reveal keeps the canvas size');
  assert.equal(shape('ws://localhost:8787/api/rooms/gs0haltq/ws closed'), shape('ws://localhost:8787/api/rooms/abcdef/ws closed'));
});
