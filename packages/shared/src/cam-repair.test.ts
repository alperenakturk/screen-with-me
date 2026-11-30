import { describe, expect, it } from 'vitest';
import { freshRepair, REST_MS, STALL_LOOKS, STEP_WAIT_MS, stepRepair, type RepairState } from './cam-repair.ts';
import { cleanSignal } from './protocol.ts';

// Card VC6: the repair ladder for one friend's camera reaching me.
describe('cam-repair: the ladder', () => {
  const walk = (looks: { stalled: boolean; at: number }[], from: RepairState = freshRepair()) => {
    let state = from;
    const actions: string[] = [];
    for (const l of looks) {
      const out = stepRepair(state, l.stalled, l.at);
      state = out.state;
      actions.push(out.action);
    }
    return { state, actions };
  };

  it('starts only after STALL_LOOKS stalled looks in a row; a frame in between starts the count again', () => {
    expect(STALL_LOOKS).toBe(2);
    expect(walk([{ stalled: true, at: 0 }, { stalled: false, at: 5000 }, { stalled: true, at: 10000 }]).actions).toEqual(['none', 'none', 'none']);
    expect(walk([{ stalled: true, at: 0 }, { stalled: true, at: 5000 }]).actions).toEqual(['none', 'ice']);
  });

  it('each step waits STEP_WAIT_MS, then: ICE restart → video restart → rebuild → rest', () => {
    const t = [0, 5000, 10000, 15000, 20000, 25000, 30000];
    const { actions, state } = walk(t.map((at) => ({ stalled: true, at })));
    expect(STEP_WAIT_MS).toBeLessThanOrEqual(10000);
    expect(actions).toEqual(['none', 'ice', 'none', 'video', 'none', 'rebuild', 'none']);
    const end = stepRepair(state, true, 40000);
    expect(end.action).toBe('rest');
    expect(end.state).toMatchObject({ step: 0, runs: 1, restUntil: 40000 + REST_MS[0] });
  });

  it('never loops: a rest blocks a new ladder, and each rest is longer (1 min, 2 min, then 5 min)', () => {
    let state: RepairState = { step: 0, stalls: 0, at: 0, runs: 1, restUntil: 100_000 };
    for (let at = 0; at < 100_000; at += 5000) {
      const out = stepRepair(state, true, at);
      expect(out.action).toBe('none');
      state = out.state;
    }
    expect(stepRepair(state, true, 100_000).action).toBe('ice');
    const rest = (runs: number) => stepRepair({ step: 3, stalls: 9, at: 0, runs, restUntil: 0 }, true, STEP_WAIT_MS).state.restUntil - STEP_WAIT_MS;
    expect([rest(0), rest(1), rest(2), rest(7)]).toEqual([60_000, 120_000, 300_000, 300_000]);
  });

  it('a frame during a repair heals it and forgets the earlier runs', () => {
    const out = stepRepair({ step: 2, stalls: 4, at: 0, runs: 2, restUntil: 0 }, false, 1000);
    expect(out.action).toBe('healed');
    expect(out.state).toEqual(freshRepair());
  });

  it('the heal signal is validated and copied (only 1 or 2, a connection id)', () => {
    expect(cleanSignal({ heal: 1, c: 'abc', x: 1 })).toEqual({ heal: 1, c: 'abc' });
    expect(cleanSignal({ heal: 2, c: 'no spaces' })).toEqual({ heal: 2 });
    expect(cleanSignal({ heal: 3 })).toBeNull();
    expect(cleanSignal({ heal: '1' })).toBeNull();
  });
});
