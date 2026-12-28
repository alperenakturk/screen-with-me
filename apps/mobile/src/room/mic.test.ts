import { expect, it } from 'vitest';
import type { VoiceState } from '../core/voice.ts';
import { louder, micOf, quieter } from './mic.ts';

const out: VoiceState = { offered: true, on: 'no', mic: 'none', cam: 'no', front: true, pictures: new Map(), covered: new Set(), talking: [], unreached: [], problem: null, volumes: new Map() };

it('the one button of voice says what a tap does, and shows how my microphone is', () => {
  expect(micOf(null, 0)).toBeNull();
  expect(micOf({ ...out, offered: false }, 2)).toBeNull();
  expect(micOf(out, 0)).toMatchObject({ icon: 'mic', word: 'Talk', say: 'Talk with the room', count: 0, open: false, busy: false });
  expect(micOf(out, 2)).toMatchObject({ say: 'Talk with the room. In voice: 2', count: 2 });
  expect(micOf({ ...out, on: 'coming' }, 2)).toMatchObject({ busy: true, count: 0 });
  expect(micOf({ ...out, on: 'yes', mic: 'on' }, 2)).toMatchObject({ icon: 'mic', word: 'Mic', say: 'Your microphone is on. Turn it off', open: true, count: 0 });
  expect(micOf({ ...out, on: 'yes', mic: 'off' }, 2)).toMatchObject({ icon: 'mute', word: 'Muted', say: 'Your microphone is off. Turn it on', open: false });
  expect(micOf({ ...out, on: 'yes' }, 2)).toMatchObject({ icon: 'mute', word: 'Muted' });
});

it('while my camera is on the button shows it, wherever I do not see myself', () => {
  const seen: VoiceState = { ...out, on: 'yes', mic: 'on', cam: 'yes' };
  expect(micOf(seen, 1)).toMatchObject({ seen: true, say: 'Your microphone is on. Turn it off. Your camera is on' });
  expect(micOf({ ...seen, mic: 'off' }, 1)).toMatchObject({ seen: true, icon: 'mute' });
  expect(micOf({ ...seen, cam: 'no' }, 1)).toMatchObject({ seen: false, say: 'Your microphone is on. Turn it off' });
  expect(micOf(out, 1)!.seen).toBe(false);
});

it('a friend is made louder or quieter in steps, from silent to twice as loud', () => {
  expect([louder(0), louder(1), louder(1.5), louder(2)]).toEqual([0.25, 1.5, 2, null]);
  expect([quieter(2), quieter(1), quieter(0.25), quieter(0)]).toEqual([1.5, 0.75, 0, null]);
});

it('push to talk: the button is held, and says so', () => {
  expect(micOf({ ...out, on: 'yes', mic: 'off' }, 1, true)).toMatchObject({ icon: 'mute', word: 'Hold', say: 'Hold to talk. Your friends do not hear you now', hold: true, open: false });
  expect(micOf({ ...out, on: 'yes', mic: 'on' }, 1, true)).toMatchObject({ icon: 'mic', word: 'Hold', say: 'Your friends hear you. Let go to stop', hold: true, open: true });
  // Whoever only listens is asked for the microphone first, and that is a tap.
  expect(micOf({ ...out, on: 'yes' }, 1, true)).toMatchObject({ hold: false, word: 'Muted' });
  expect(micOf(out, 1, true)).toMatchObject({ hold: false, word: 'Talk' });
  expect(micOf({ ...out, on: 'yes', mic: 'on' }, 1)).toMatchObject({ hold: false });
});
