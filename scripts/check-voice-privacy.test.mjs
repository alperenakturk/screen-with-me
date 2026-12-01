import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { liveProblem, pageMode, textProblems } from './check-voice-privacy.mjs';

const page = readFileSync(join(import.meta.dirname, '../apps/web/public/privacy.html'), 'utf8');

test('the real privacy page names p2p and its text agrees', () => {
  assert.equal(pageMode(page), 'p2p');
  assert.deepEqual(textProblems(page), []);
});

test('a page without the meta, or with it twice, names no mode', () => {
  assert.equal(pageMode('<p>never through our server</p>'), null);
  assert.equal(pageMode('<meta name="voice-mode" content="p2p" /><meta name="voice-mode" content="sfu" />'), null);
  assert.equal(pageMode('<meta name="voice-mode" content="relay" />'), null);
});

test('the meta and the words must agree', () => {
  const p2pMeta = '<meta name="voice-mode" content="p2p" />';
  assert.equal(textProblems(`${p2pMeta}<p>never through our server</p>`).length, 1, 'the Turkish sentence is missing');
  const sfu = '<meta name="voice-mode" content="sfu" />';
  assert.equal(textProblems(`${sfu}<p>Cloudflare Realtime</p><p>Cloudflare Realtime</p>`).length, 0);
  assert.ok(textProblems(`${sfu}<p>Cloudflare Realtime</p><p>Cloudflare Realtime</p><p>never through our server</p>`).length > 0);
});

test('live: the SFU on a p2p page fails; matching modes and voice off pass', () => {
  assert.match(liveProblem({ voice: true, voiceMode: 'sfu' }, 'p2p'), /Cloudflare Realtime/);
  assert.equal(liveProblem({ voice: true, voiceMode: 'p2p' }, 'p2p'), null);
  assert.equal(liveProblem({ voice: true }, 'p2p'), null, 'an older server without voiceMode is p2p');
  assert.equal(liveProblem({ voice: true, voiceMode: 'sfu' }, 'sfu'), null);
  assert.equal(liveProblem({ voice: false, voiceMode: 'p2p' }, null), null);
  assert.ok(liveProblem({ voice: true, voiceMode: 'p2p' }, null));
});
