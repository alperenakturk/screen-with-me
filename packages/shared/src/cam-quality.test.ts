import { describe, expect, it } from 'vitest';
import { adaptLink, pauseLooks, camSize, camTraffic, inboundWeak, stepNotice, type NoticeState } from './cam-links.ts';
import { CAM_FLOOR, CAM_LEVELS, CAM_MIN_FPS, camGroupLevel, camLevelFor, camNeedsReopen, type LinkState } from './cam-quality.ts';

describe('camera quality per people and cameras (card VC2)', () => {
  it('two people get the sharp picture; more people or cameras step it down', () => {
    expect(camSize(camGroupLevel(1, 1))).toEqual({ width: 640, height: 480 });
    expect(camSize(camGroupLevel(1, 2))).toEqual({ width: 640, height: 480 });
    expect(camSize(camGroupLevel(2, 2))).toEqual({ width: 640, height: 480 });
    expect(CAM_LEVELS[camGroupLevel(2, 2)]!.maxBitrate).toBeLessThan(CAM_LEVELS[camGroupLevel(1, 2)]!.maxBitrate);
    expect(camSize(camGroupLevel(3, 1))).toEqual({ width: 480, height: 360 });
    expect(camSize(camGroupLevel(2, 3))).toEqual({ width: 480, height: 360 });
    expect(camSize(camGroupLevel(5, 1))).toEqual({ width: 480, height: 360 });
    expect(camSize(camGroupLevel(3, 5))).toEqual({ width: 480, height: 360 });
  });

  it('upload and download per person for 2, 4 and 6 people, all cameras on: at most 1.4 Mbit/s each way', () => {
    const table = Object.fromEntries([2, 4, 6].map((n) => [n, camTraffic(n, n)]));
    // Kbit/s, each person: 2 → 900 up / 900 down; 4 → 1200 / 1200; 6 → 1400 / 1400 (the old cap: 5 × 280).
    expect(table).toEqual({ 2: { up: 900_000, down: 900_000 }, 4: { up: 1_200_000, down: 1_200_000 }, 6: { up: 1_400_000, down: 1_400_000 } });
    // Up to 6 people never past 1.4 Mbit/s each way; from 6 on exactly what every camera sent before (280 kbit/s each).
    for (const n of [2, 3, 4, 5, 6]) expect(Math.max(camTraffic(n, n).up, camTraffic(n, n).down)).toBeLessThanOrEqual(1_400_000);
    for (const n of [6, 7, 8]) expect(camTraffic(n, n)).toEqual({ up: (n - 1) * 280_000, down: (n - 1) * 280_000 });
  });

  it('CAM7: no step is smaller than 480×360 or slower than 12 fps, for any people count or link', () => {
    for (let level = 0; level < CAM_LEVELS.length; level++) {
      const size = camSize(level);
      expect(size.width).toBeGreaterThanOrEqual(CAM_FLOOR.width);
      expect(size.height).toBeGreaterThanOrEqual(CAM_FLOOR.height);
      expect(CAM_LEVELS[level]!.maxFramerate).toBeGreaterThanOrEqual(CAM_MIN_FPS);
    }
    for (const people of [2, 4, 6, 8]) {
      for (let drop = 0; drop <= 4; drop++) {
        const size = camSize(camLevelFor(camGroupLevel(people - 1, people), drop));
        expect(size.width * size.height).toBeGreaterThanOrEqual(CAM_FLOOR.width * CAM_FLOOR.height);
      }
    }
  });

  it('a weak link steps down at once (frame rate and bitrate), then pauses at the last step; calm brings it back', () => {
    let s: LinkState = { drop: 0, calm: 0 };
    s = adaptLink(s, { lost: 0.12 }, 0);
    expect(s.drop).toBe(1);
    s = adaptLink(s, { available: 200_000 }, 0);
    expect(s.drop).toBe(2);
    s = adaptLink(s, { limited: 'cpu' }, 0);
    expect(s.drop).toBe(3);
    s = adaptLink(s, { limited: 'cpu' }, 0);
    expect(camLevelFor(0, s.drop)).toBe(CAM_LEVELS.length - 1);
    expect(s.paused).toBeFalsy();
    // Weak at the floor step: the video pauses instead of going smaller.
    s = adaptLink(s, { lost: 0.2 }, 0);
    expect(s.paused).toBe(true);
    expect(camSize(camLevelFor(0, s.drop))).toEqual({ width: 480, height: 360 });
    // Three calm looks start the video again (still at the floor step), three more bring a step back.
    for (let i = 0; i < 2; i++) s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.paused).toBe(true);
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.paused).toBeFalsy();
    for (let i = 0; i < 3; i++) s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.drop).toBe(3);
    // A loss in between starts the count again.
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    s = adaptLink(s, { lost: 0.04, available: 5_000_000 }, 0);
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.drop).toBe(3);
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.drop).toBe(2);
  });

  it('VC6: a pause never lasts for good: the video is tried again after 15 s, then 30 s, then every 60 s', () => {
    const floor = { drop: 4, calm: 0 } as LinkState;
    // Stale stats while paused (the friend's old loss report): always "weak".
    const stale = { lost: 0.3, available: 50_000 };
    let s = adaptLink(floor, stale, 0);
    expect(s.paused).toBe(true);
    expect(s.pauses).toBe(1);
    expect(pauseLooks(1)).toBe(3);
    for (let i = 0; i < 2; i++) s = adaptLink(s, stale, 0);
    expect(s.paused).toBe(true);
    s = adaptLink(s, stale, 0);
    expect(s.paused).toBeFalsy();
    expect(s.grace).toBe(1);
    // The first look after the try still carries the pause's stats: not judged.
    s = adaptLink(s, stale, 0);
    expect(s.paused).toBeFalsy();
    // Really weak again: a second pause, twice as long.
    s = adaptLink(s, stale, 0);
    expect(s.paused).toBe(true);
    expect(s.pauses).toBe(2);
    for (let i = 0; i < pauseLooks(2) - 1; i++) s = adaptLink(s, stale, 0);
    expect(s.paused).toBe(true);
    s = adaptLink(s, stale, 0);
    expect(s.paused).toBeFalsy();
    expect(pauseLooks(3)).toBe(12);
    expect(pauseLooks(9)).toBe(12);
  });

  it('VC6: a link that carries the floor again and steps up forgets its pauses', () => {
    let s: LinkState = { drop: 4, calm: 0, pauses: 2 };
    for (let i = 0; i < 3; i++) s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.drop).toBe(3);
    expect(s.pauses).toBeUndefined();
  });

  it('CAM7: the weak-connection notice comes after one weak look and goes after three calm looks (~15 s)', () => {
    let n: NoticeState = { on: false, calm: 0 };
    n = stepNotice(n, true);
    expect(n.on).toBe(true);
    n = stepNotice(n, false);
    n = stepNotice(n, false);
    expect(n.on).toBe(true);
    n = stepNotice(n, true);
    n = stepNotice(n, false);
    n = stepNotice(n, false);
    expect(n.on).toBe(true);
    n = stepNotice(n, false);
    expect(n.on).toBe(false);
  });

  it('CAM7: a friend\'s camera reaches me badly with > 8 % lost, no new frames, or nothing at all', () => {
    const a = { lost: 0, received: 100, frames: 50 };
    expect(inboundWeak(a, { lost: 2, received: 200, frames: 60 })).toBe(false);
    expect(inboundWeak(a, { lost: 20, received: 180, frames: 60 })).toBe(true);
    expect(inboundWeak(a, { lost: 0, received: 200, frames: 50 })).toBe(true);
    expect(inboundWeak(a, a)).toBe(true);
  });

  it('a healthy link with a high estimate stays where it is; the browser\'s own "bandwidth" hold is not a weak link', () => {
    expect(adaptLink({ drop: 0, calm: 0 }, { lost: 0.01, available: 3_000_000 }, 0)).toEqual({ drop: 0, calm: 0 });
    expect(adaptLink({ drop: 0, calm: 0 }, { lost: 0, available: 2_000_000, limited: 'bandwidth' }, 0)).toEqual({ drop: 0, calm: 0 });
  });
});

describe('camera recovery after the page was hidden (CAM9e)', () => {
  const base = { joined: true, camOn: true, switching: false, hidden: false, track: { readyState: 'live', muted: false } };
  it('leaves a live camera alone', () => {
    expect(camNeedsReopen(base)).toBe(false);
  });
  it('reopens an ended or muted track once the page shows', () => {
    expect(camNeedsReopen({ ...base, track: { readyState: 'ended', muted: false } })).toBe(true);
    expect(camNeedsReopen({ ...base, track: { readyState: 'live', muted: true } })).toBe(true);
    expect(camNeedsReopen({ ...base, track: null })).toBe(true);
  });
  it('waits while hidden, switching, out of voice or with the camera off', () => {
    const dead = { readyState: 'ended', muted: false };
    expect(camNeedsReopen({ ...base, track: dead, hidden: true })).toBe(false);
    expect(camNeedsReopen({ ...base, track: dead, switching: true })).toBe(false);
    expect(camNeedsReopen({ ...base, track: dead, joined: false })).toBe(false);
    expect(camNeedsReopen({ ...base, track: dead, camOn: false })).toBe(false);
  });
});
