import { describe, expect, it } from 'vitest';
import { adaptLink, camSize, camTraffic } from './cam-links.ts';
import { CAM_LEVELS, camGroupLevel, camLevelFor, type LinkState } from './cam-quality.ts';

describe('camera quality per people and cameras (card VC2)', () => {
  it('two people get the sharp picture; more people or cameras step it down', () => {
    expect(camSize(camGroupLevel(1, 1))).toEqual({ width: 640, height: 480 });
    expect(camSize(camGroupLevel(1, 2))).toEqual({ width: 640, height: 480 });
    expect(camSize(camGroupLevel(2, 2))).toEqual({ width: 640, height: 480 });
    expect(CAM_LEVELS[camGroupLevel(2, 2)]!.maxBitrate).toBeLessThan(CAM_LEVELS[camGroupLevel(1, 2)]!.maxBitrate);
    expect(camSize(camGroupLevel(3, 1))).toEqual({ width: 427, height: 320 });
    expect(camSize(camGroupLevel(2, 3))).toEqual({ width: 427, height: 320 });
    expect(camSize(camGroupLevel(5, 1))).toEqual({ width: 320, height: 240 });
    expect(camSize(camGroupLevel(3, 5))).toEqual({ width: 320, height: 240 });
  });

  it('upload and download per person for 2, 4 and 6 people, all cameras on: at most 1.4 Mbit/s each way', () => {
    const table = Object.fromEntries([2, 4, 6].map((n) => [n, camTraffic(n, n)]));
    // Kbit/s, each person: 2 → 900 up / 900 down; 4 → 1200 / 1200; 6 → 1400 / 1400 (the old cap: 5 × 280).
    expect(table).toEqual({ 2: { up: 900_000, down: 900_000 }, 4: { up: 1_200_000, down: 1_200_000 }, 6: { up: 1_400_000, down: 1_400_000 } });
    // Up to 6 people never past 1.4 Mbit/s each way; from 6 on exactly what every camera sent before (280 kbit/s each).
    for (const n of [2, 3, 4, 5, 6]) expect(Math.max(camTraffic(n, n).up, camTraffic(n, n).down)).toBeLessThanOrEqual(1_400_000);
    for (const n of [6, 7, 8]) expect(camTraffic(n, n)).toEqual({ up: (n - 1) * 280_000, down: (n - 1) * 280_000 });
  });

  it('a weak link steps down at once, at most two steps, and back up after three calm looks', () => {
    let s: LinkState = { drop: 0, calm: 0 };
    s = adaptLink(s, { lost: 0.12 }, 0);
    expect(s.drop).toBe(1);
    s = adaptLink(s, { available: 200_000 }, 0);
    expect(s.drop).toBe(2);
    s = adaptLink(s, { limited: 'cpu' }, 0);
    expect(s.drop).toBe(2);
    expect(camLevelFor(0, s.drop)).toBe(2);
    for (let i = 0; i < 2; i++) s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.drop).toBe(2);
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.drop).toBe(1);
    // A loss in between starts the count again.
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    s = adaptLink(s, { lost: 0.04, available: 5_000_000 }, 0);
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.drop).toBe(1);
    s = adaptLink(s, { lost: 0, available: 5_000_000 }, 0);
    expect(s.drop).toBe(0);
  });

  it('the last step is the floor (240×180) and a busy computer (cpu) counts as weak', () => {
    let s: LinkState = { drop: 0, calm: 0 };
    for (let i = 0; i < 4; i++) s = adaptLink(s, { limited: 'cpu' }, 3);
    expect(camLevelFor(3, s.drop)).toBe(CAM_LEVELS.length - 1);
    expect(camSize(CAM_LEVELS.length - 1)).toEqual({ width: 240, height: 180 });
  });

  it('a healthy link with a high estimate stays where it is; the browser\'s own "bandwidth" hold is not a weak link', () => {
    expect(adaptLink({ drop: 0, calm: 0 }, { lost: 0.01, available: 3_000_000 }, 0)).toEqual({ drop: 0, calm: 0 });
    expect(adaptLink({ drop: 0, calm: 0 }, { lost: 0, available: 2_000_000, limited: 'bandwidth' }, 0)).toEqual({ drop: 0, calm: 0 });
  });
});
