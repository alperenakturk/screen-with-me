import { expect, it, vi } from 'vitest';
import { createGlow } from './glow.ts';

it('shows the party lights until this phone says no, and remembers it', () => {
  const kept = new Map<string, string>();
  const plain = { get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() };
  const glow = createGlow(plain);
  const heard = vi.fn();
  const stop = glow.subscribe(heard);
  expect(glow.get()).toBe(true);
  glow.set(false);
  expect([glow.get(), createGlow(plain).get(), heard.mock.calls.length]).toEqual([false, false, 1]);
  glow.clear();
  expect([glow.get(), heard.mock.calls.length]).toEqual([true, 2]);
  stop();
  glow.set(false);
  expect(heard).toHaveBeenCalledTimes(2);
});

it('keeps two switches apart', () => {
  const kept = new Map<string, string>();
  const plain = { get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() };
  createGlow(plain, 'hands').set(false);
  expect([createGlow(plain).get(), createGlow(plain, 'hands').get()]).toEqual([true, false]);
});

it('counts until the app is closed on a full phone', () => {
  const glow = createGlow({ get: () => null, set: () => { throw new Error('full'); }, clear: () => {} });
  glow.set(false);
  expect(glow.get()).toBe(false);
});

it('a switch may also be off until somebody turns it on', () => {
  const kept = new Map<string, string>();
  const plain = { get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() };
  const quieter = createGlow(plain, 'quieter', false);
  expect(quieter.get()).toBe(false);
  quieter.set(true);
  expect([quieter.get(), createGlow(plain, 'quieter', false).get()]).toEqual([true, true]);
  quieter.clear();
  expect(quieter.get()).toBe(false);
});
