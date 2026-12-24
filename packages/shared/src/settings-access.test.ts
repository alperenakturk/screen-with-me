import { describe, expect, it } from 'vitest';
import { guestMay, sameSettings, SETTING_ACCESS } from './settings-access.ts';
import { parseClientMessage } from './protocol.ts';

describe('S9-4: a settings message that changes nothing', () => {
  it('is told from one that does', () => {
    expect(sameSettings({ waitForAll: true, loop: true }, { loop: true, waitForAll: true })).toBe(true);
    expect(sameSettings({ waitForAll: true, loop: true }, { waitForAll: true })).toBe(false);
    expect(sameSettings({ waitForAll: true, startsAt: 5 }, { waitForAll: true, startsAt: 6 })).toBe(false);
  });

  it('"never set" is not "off": turning off what is on by default is a change', () => {
    expect(sameSettings({ waitForAll: true, autoNext: false }, { waitForAll: true })).toBe(false);
    expect(sameSettings({ waitForAll: true }, { waitForAll: true, countdown: false })).toBe(false);
  });
});

describe('who may change a room setting (card ROOM2)', () => {
  it('lets a guest switch loop unless the host turned "Everyone can use loop" off', () => {
    expect(guestMay({ waitForAll: true }, 'loop')).toBe(true);
    expect(guestMay({ waitForAll: true, loopHostOnly: false }, 'loop')).toBe(true);
    expect(guestMay({ waitForAll: true, loopHostOnly: true }, 'loop')).toBe(false);
    // Host mode doesn't lock loop: only its own switch does.
    expect(guestMay({ waitForAll: true, hostOnly: true }, 'loop')).toBe(true);
  });

  it('lets a guest change the playback settings until the host takes playback', () => {
    for (const key of ['autoNext', 'countdown', 'waitForAll'] as const) {
      expect(guestMay({ waitForAll: true }, key)).toBe(true);
      expect(guestMay({ waitForAll: true, hostOnly: true }, key)).toBe(false);
    }
  });

  it('keeps moderation, privacy and the room itself with the host', () => {
    const hostOnly = Object.entries(SETTING_ACCESS).filter(([, a]) => a === 'host').map(([k]) => k);
    expect(hostOnly.sort()).toEqual(['feedHostOnly', 'hostOnly', 'knock', 'liveHostOnly', 'lockQueue', 'loopHostOnly', 'name', 'noReactions', 'reactionGap', 'saved', 'startsAt']);
    for (const key of hostOnly) expect(guestMay({ waitForAll: true }, key as keyof typeof SETTING_ACCESS)).toBe(false);
  });

  it('carries the new loopHostOnly field through validation', () => {
    expect(parseClientMessage(JSON.stringify({ t: 'settings', loopHostOnly: true }))).toEqual({ t: 'settings', loopHostOnly: true });
    expect(parseClientMessage(JSON.stringify({ t: 'settings', loopHostOnly: 'yes' }))).toBeNull();
  });
});
