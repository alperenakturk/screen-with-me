import type { RoomConnectionOptions } from '@swm/shared/connection';
import { LEFT_CLOSE_CODE, type ClientMessage, type ServerMessage } from '@swm/shared/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetRooms, letGo } from './forget.ts';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const welcome = (owner: boolean, saved: boolean) => ({ t: 'welcome', you: 'm', owner, settings: { waitForAll: true, saved } }) as unknown as ServerMessage;

function room() {
  const sent: ClientMessage[] = [];
  const closed: (number | undefined)[] = [];
  let given!: RoomConnectionOptions;
  const answer = letGo('friday123', {
    origin: 'https://site', cid: 'c', name: 'Kim', avatar: 'fairy',
    connect: (options) => { given = options; return { connect: () => {}, close: (code?: number) => void closed.push(code), send: (m) => { sent.push(m); return true; } }; },
  });
  return { answer, sent, closed, says: (m: ServerMessage) => given.onMessage(m) };
}

describe('letting go of a room I keep', () => {
  it('waits until the room says it is no longer kept, and leaves for good', async () => {
    const { answer, sent, closed, says } = room();
    says(welcome(true, true));
    expect(sent).toEqual([{ t: 'settings', saved: false }]);
    says({ t: 'settings', settings: { waitForAll: false, saved: true } } as ServerMessage);
    expect(closed).toEqual([]);
    says({ t: 'settings', settings: { waitForAll: true, saved: false } } as ServerMessage);
    expect(await answer).toBe(true);
    expect(closed).toEqual([LEFT_CLOSE_CODE]);
  });

  it('changes nothing in a room that is not mine any more, or that nobody keeps', async () => {
    for (const said of [welcome(false, true), welcome(true, false)]) {
      const { answer, sent, says } = room();
      says(said);
      expect(await answer).toBe(true);
      expect(sent).toEqual([]);
    }
  });

  it('says so when the room refuses or does not answer', async () => {
    const refused = room();
    refused.says(welcome(true, true));
    refused.says({ t: 'error', code: 'not_host' });
    expect(await refused.answer).toBe(false);
    const silent = room();
    await vi.advanceTimersByTimeAsync(8000);
    expect(await silent.answer).toBe(false);
    expect(silent.closed).toHaveLength(1);
  });
});

describe('all my rooms', () => {
  it('asks three at a time and names the ones it could not reach', async () => {
    let now = 0;
    let most = 0;
    const failed = await (async () => {
      const all = forgetRooms(['a', 'b', 'c', 'd', 'e'], async (id) => {
        most = Math.max(most, ++now);
        await new Promise((r) => setTimeout(r, 100));
        now--;
        if (id === 'd') throw new Error('no line');
        return id !== 'b';
      });
      await vi.advanceTimersByTimeAsync(1000);
      return all;
    })();
    expect([most, failed.sort()]).toEqual([3, ['b', 'd']]);
    expect(await forgetRooms([], () => Promise.resolve(false))).toEqual([]);
  });
});
