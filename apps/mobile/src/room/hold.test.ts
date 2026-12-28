import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHold } from './hold.ts';

let did: string[];
let hold: ReturnType<typeof createHold>;
beforeEach(() => {
  vi.useFakeTimers();
  did = [];
  hold = createHold({ open: (on) => did.push(on ? 'open' : 'closed'), short: () => did.push('short') });
});
afterEach(() => vi.useRealTimers());

it('is open while the finger is down, and a moment longer: the last sound of a word comes late', () => {
  hold.down();
  expect(did).toEqual(['open']);
  vi.advanceTimersByTime(3000);
  hold.up();
  hold.press(true);
  expect(did).toEqual(['open']);
  vi.advanceTimersByTime(200);
  expect(did).toEqual(['open', 'closed']);
});

it('pressed again at once it stays open', () => {
  hold.down();
  vi.advanceTimersByTime(1000);
  hold.up();
  vi.advanceTimersByTime(50);
  hold.down();
  vi.advanceTimersByTime(1000);
  expect(did).toEqual(['open', 'open']);
  hold.up();
  vi.advanceTimersByTime(200);
  expect(did).toEqual(['open', 'open', 'closed']);
});

it('a short tap closes too, and says that it wants to be held', () => {
  hold.down();
  vi.advanceTimersByTime(100);
  hold.up();
  hold.press(true);
  vi.advanceTimersByTime(200);
  expect(did).toEqual(['open', 'short', 'closed']);
});

it('a screen reader cannot hold: its press opens, the next one closes', () => {
  hold.press(false);
  hold.press(true);
  expect(did).toEqual(['open', 'closed']);
  // A finger that let go outside of the button leaves nothing behind for the next press.
  hold.down();
  vi.advanceTimersByTime(1000);
  hold.up();
  vi.advanceTimersByTime(1000);
  hold.press(false);
  expect(did).toEqual(['open', 'closed', 'open', 'closed', 'open']);
});

it('the button goes away under the finger: closed at once, and only then', () => {
  hold.drop();
  expect(did).toEqual([]);
  hold.down();
  hold.drop();
  expect(did).toEqual(['open', 'closed']);
  vi.advanceTimersByTime(1000);
  hold.up();
  vi.advanceTimersByTime(1000);
  expect(did).toEqual(['open', 'closed']);
});
