import { describe, expect, it, vi } from 'vitest';
import { createDeletion } from './deletion.ts';

function setup({ failed = 0, wipe = () => Promise.resolve() }: { failed?: number; wipe?: () => Promise<void> } = {}) {
  const did: string[] = [];
  let answer: (failed: number) => void = () => {};
  const deletion = createDeletion({
    leave: () => void did.push('leave'),
    reach: () => new Promise((resolve) => { did.push('reach'); answer = resolve; }),
    wipe: () => { did.push('wipe'); return wipe(); },
  });
  return { did, deletion, answer: () => answer(failed) };
}

describe('"Delete my Moviemigo data"', () => {
  it('out of the room, then my rooms, then this phone', async () => {
    const { did, deletion, answer } = setup();
    const heard = vi.fn();
    deletion.subscribe(heard);
    const end = deletion.start(async () => true);
    expect([deletion.busy(), did]).toEqual([true, ['leave', 'reach']]);
    answer();
    expect(await end).toBe('done');
    // Whatever room was entered while my rooms were asked is left too, or it would write itself back.
    expect(did).toEqual(['leave', 'reach', 'leave', 'wipe']);
    expect([deletion.busy(), heard.mock.calls.length]).toEqual([false, 2]);
  });

  it('runs once, however often it is asked for', async () => {
    const { did, deletion, answer } = setup();
    const end = deletion.start(async () => true);
    expect(await deletion.start(async () => true)).toBe('running');
    answer();
    await end;
    expect(did.filter((what) => what === 'wipe')).toHaveLength(1);
  });

  it('asks when rooms could not be reached; "Later" keeps the phone as it is', async () => {
    const { did, deletion, answer } = setup({ failed: 2 });
    const asked = vi.fn(async () => false);
    const end = deletion.start(asked);
    answer();
    expect(await end).toBe('later');
    expect(asked).toHaveBeenCalledWith(2);
    expect(did).not.toContain('wipe');
    expect(deletion.busy()).toBe(false);
  });

  it('says when the phone kept something, and can be tried again', async () => {
    const { deletion, answer } = setup({ wipe: () => Promise.reject(new Error('locked')) });
    const end = deletion.start(async () => true);
    answer();
    expect(await end).toBe('kept');
    expect(deletion.busy()).toBe(false);
  });
});
