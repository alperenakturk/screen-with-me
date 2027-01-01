import { expect, it, vi } from 'vitest';
import { createChoice } from './choice.ts';

const store = (kept = new Map<string, string>()) => ({ get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() });
const STEPS = ['off', 'low', 'full'] as const;

it('begins with the usual step, remembers another one and tells who listens', () => {
  const plain = store();
  const choice = createChoice(plain, 'sounds', STEPS, 'full');
  const heard = vi.fn();
  const stop = choice.subscribe(heard);
  expect(choice.get()).toBe('full');
  choice.set('low');
  expect([choice.get(), createChoice(plain, 'sounds', STEPS, 'full').get(), heard.mock.calls.length]).toEqual(['low', 'low', 1]);
  choice.clear();
  expect([choice.get(), heard.mock.calls.length]).toEqual(['full', 2]);
  stop();
  choice.set('off');
  expect(heard).toHaveBeenCalledTimes(2);
});

it('takes over the switch that stood there before: off stays off, on is the usual step', () => {
  expect(createChoice(store(new Map([['sounds', 'off']])), 'sounds', STEPS, 'full').get()).toBe('off');
  expect(createChoice(store(new Map([['sounds', 'on']])), 'sounds', STEPS, 'full').get()).toBe('full');
});

it('counts until the app is closed on a full phone', () => {
  const choice = createChoice({ get: () => null, set: () => { throw new Error('full'); }, clear: () => {} }, 'sounds', STEPS, 'full');
  choice.set('low');
  expect(choice.get()).toBe('low');
});
