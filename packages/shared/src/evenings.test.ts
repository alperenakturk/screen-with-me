import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEvenings, type EveningRoom } from './evenings.ts';
import type { Member, PlaybackState } from './protocol.ts';

// The rules themselves are held by the app's tests (apps/mobile/src/core/evenings.test.ts). Here: what only a browser does.
const kim: Member = { id: 'k1', name: 'Kim' };
const sam: Member = { id: 's1', name: 'Sam', pk: 'sam' };
const alex: Member = { id: 'a1', name: 'Alex', pk: 'alex' };
const off = { item: null, paused: true, position: 0, rate: 1, updatedAt: 0 } as PlaybackState;

function room(...others: Member[]) {
  const state: EveningRoom = { place: 'in', link: 'open', me: 'k1', members: [kim, ...others], blocked: [], playback: off, settings: {} };
  const listeners = new Set<() => void>();
  return { get: () => state, subscribe: (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); }, tell: () => listeners.forEach((l) => l()) };
}
const minutes = (n: number) => vi.advanceTimersByTime(n * 60_000);

describe('evenings in a browser', () => {
  const kept = new Map<string, string>();
  const plain = { get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v) };
  const tab = (more = {}) => createEvenings(plain, Date.now, { tabs: true, ...more });
  beforeEach(() => { kept.clear(); vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 18, 21, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('keeps what another tab wrote meanwhile', () => {
    const [one, two] = [tab(), tab()];
    const first = one.watch('friday123', room(sam), () => null);
    const second = two.watch('sunday456', room(alex), () => null);
    minutes(12);
    first();
    second();
    expect(tab().list().map((e) => e.people[0]!.name).sort()).toEqual(['Alex', 'Sam']);
    one.forget(one.list().find((e) => e.room === 'sunday456')!.id);
    expect(two.list().map((e) => e.room)).toEqual(['friday123']);
  });

  it('shows a tab what has been written since it was opened', () => {
    const home = tab();
    const leave = tab().watch('friday123', room(sam), () => null);
    minutes(12);
    leave();
    expect(home.list()).toHaveLength(1);
  });

  it('does not take my own second tab for company', () => {
    const mine = { ...kim, pk: 'kim' };
    const alone = room({ ...mine, id: 'k2' });
    alone.get().members = [mine, { ...mine, id: 'k2' }];
    const leave = tab().watch('friday123', alone, () => null);
    minutes(12);
    expect(leave()).toBeNull();
    expect(kept.get('evenings') ?? '[]').toBe('[]');
  });

  it('leaves out whom I block after coming back, too', () => {
    const friday = room(sam, alex);
    tab().watch('friday123', friday, () => null);
    minutes(12);
    const leave = tab().watch('friday123', friday, () => null);
    friday.get().blocked = ['a1'];
    minutes(1);
    leave();
    expect(kept.get('evenings')).not.toContain('Alex');
  });

  it('counts on in a tab nobody looks at, which the browser wakes once a minute', () => {
    const friday = room(sam);
    const every = (asleep?: number) => {
      const leave = tab(asleep ? { asleep } : {}).watch('friday123', friday, () => null);
      for (let i = 0; i < 12; i++) { vi.setSystemTime(Date.now() + 60_000); friday.tell(); }
      return leave();
    };
    expect(every()).toBeNull();
    expect(every(150_000)!.ms).toBe(12 * 60_000);
  });
});
