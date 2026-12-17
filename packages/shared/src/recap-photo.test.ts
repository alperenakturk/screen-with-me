import { describe, expect, it } from 'vitest';
import {
  dateStamp,
  defaultPose,
  fixedBoxes,
  FRAME_H,
  FRAME_W,
  framePeople,
  isPhotoDesign,
  isPhotoPose,
  nextTake,
  PHOTO_AGAIN_GAP_MS,
  PHOTO_AGAIN_LEAD_MS,
  PHOTO_COUNT_MS,
  PHOTO_DEFAULT_DESIGN,
  PHOTO_DEFAULT_POSE,
  PHOTO_DESIGNS,
  PHOTO_MAX_SPOTS,
  PHOTO_READY_MS,
  photoFileName,
  photoLayout,
  photoPhase,
  shotAt,
  spotParts,
  type Box,
  type Circle,
} from './recap-photo.ts';

const bb = (a: Box, b: Box) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
const cb = (c: Circle, b: Box) => Math.hypot(Math.max(b.x - c.x, 0, c.x - (b.x + b.w)), Math.max(b.y - c.y, 0, c.y - (b.y + b.h))) - c.r;
const cc = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
type Parts = { circles: Circle[]; boxes: Box[] };
/** The smallest gap between two sets of shapes (negative: they overlap). */
function gap(p: Parts, q: Parts): number {
  let g = Infinity;
  for (const a of p.circles) {
    for (const b of q.circles) g = Math.min(g, cc(a, b));
    for (const b of q.boxes) g = Math.min(g, cb(a, b));
  }
  for (const a of p.boxes) {
    for (const b of q.circles) g = Math.min(g, cb(b, a));
    for (const b of q.boxes) g = Math.min(g, bb(a, b));
  }
  return g;
}

describe('recap photo layouts (card RC3)', () => {
  for (const design of PHOTO_DESIGNS) {
    for (let n = 1; n <= 15; n++) {
      it(`${design}: ${n} people fit, apart and clear of the fixed parts`, () => {
        const spots = photoLayout(design, n);
        expect(spots).toHaveLength(Math.min(n, PHOTO_MAX_SPOTS));
        const parts = spots.map(spotParts);
        for (const p of parts) {
          const outer = [...p.boxes, ...p.circles.map((c) => ({ x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 }))];
          for (const b of outer) {
            expect(b.x).toBeGreaterThanOrEqual(0);
            expect(b.y).toBeGreaterThanOrEqual(0);
            expect(b.x + b.w).toBeLessThanOrEqual(FRAME_W);
            expect(b.y + b.h).toBeLessThanOrEqual(FRAME_H);
          }
          for (const f of fixedBoxes(design, n)) expect(gap(p, { circles: [], boxes: [f] }), JSON.stringify(f)).toBeGreaterThanOrEqual(0);
        }
        // Spots never touch: at least 24 px between any two (pictures, plaques, lanterns, tags, prints).
        for (let a = 0; a < parts.length; a++) {
          for (let b = a + 1; b < parts.length; b++) expect(gap(parts[a]!, parts[b]!), `${design} ${n}: ${a} and ${b}`).toBeGreaterThanOrEqual(24);
        }
        // A face is big enough to see someone.
        for (const s of spots) expect(s.face.w).toBeGreaterThanOrEqual(80);
      });
    }
  }

  it('Premiere seats are numbered by row (B behind, A in front)', () => {
    expect(photoLayout('premiere', 3).map((s) => s.seat)).toEqual(['A1', 'A2', 'A3']);
    expect(photoLayout('premiere', 5).map((s) => s.seat)).toEqual(['B1', 'B2', 'A1', 'A2', 'A3']);
  });

  it('the face sits inside its spot', () => {
    for (const design of PHOTO_DESIGNS) {
      for (const s of photoLayout(design, 6)) {
        expect(s.face.x).toBeGreaterThanOrEqual(s.box.x - 0.01);
        expect(s.face.x + s.face.w).toBeLessThanOrEqual(s.box.x + s.box.w + 0.01);
        expect(s.face.y).toBeGreaterThanOrEqual(s.box.y - 0.01);
        expect(s.face.y + s.face.h).toBeLessThanOrEqual(s.box.y + s.box.h + 0.01);
      }
    }
  });
});

describe('recap photo rules', () => {
  it('validates poses and designs', () => {
    for (const p of ['cam', 'avatar', 'out']) expect(isPhotoPose(p)).toBe(true);
    for (const p of ['camera', '', null, undefined, 1, { pose: 'cam' }]) expect(isPhotoPose(p)).toBe(false);
    expect(isPhotoDesign('premiere')).toBe(true);
    expect(isPhotoDesign('cinema')).toBe(false);
    expect(PHOTO_DEFAULT_DESIGN).toBe('premiere');
  });

  it('the default pose is 📷 only with the camera already on (owner, 23 Nov 2026), never turning one on', () => {
    expect(PHOTO_DEFAULT_POSE).toBe('camera-if-on');
    expect(defaultPose(true)).toBe('cam');
    expect(defaultPose(false)).toBe('avatar');
    expect(defaultPose(true, 'avatar')).toBe('avatar');
    expect(defaultPose(false, 'camera-if-on')).toBe('avatar');
    expect(defaultPose(true, 'camera-if-on')).toBe('cam');
  });

  it('runs get ready, then the 3 · 2 · 1, then the shot', () => {
    const p = { at: 1000, take: 1 };
    expect(shotAt(p)).toBe(1000 + PHOTO_READY_MS + PHOTO_COUNT_MS);
    expect(photoPhase(p, 999)).toBe('wait');
    expect(photoPhase(p, 1000)).toBe('ready');
    expect(photoPhase(p, 1000 + PHOTO_READY_MS)).toBe('count');
    expect(photoPhase(p, shotAt(p))).toBe('done');
    // "One more": straight to the countdown.
    const again = { at: 5000, take: 2 };
    expect(photoPhase(again, 5000)).toBe('count');
    expect(shotAt(again)).toBe(5000 + PHOTO_COUNT_MS);
  });

  it('"↻ One more": after the shot, at most 3 takes, one per 20 s', () => {
    const p1 = { at: 0, take: 1 };
    const shot = shotAt(p1);
    expect(nextTake(p1, shot - 1, 0)).toBeNull();
    const p2 = nextTake(p1, shot + 30_000, 0)!;
    expect(p2).toEqual({ at: shot + 30_000 + PHOTO_AGAIN_LEAD_MS, take: 2 });
    expect(nextTake(p2, shotAt(p2) + 1, shot + 30_000)).toBeNull();
    const t3 = shot + 30_000 + PHOTO_AGAIN_GAP_MS;
    const p3 = nextTake(p2, t3, shot + 30_000)!;
    expect(p3.take).toBe(3);
    expect(nextTake(p3, shotAt(p3) + PHOTO_AGAIN_GAP_MS * 2, t3)).toBeNull();
  });

  it('"Not me" leaves no spot and no name; past 12 a line names the rest', () => {
    const members = Array.from({ length: 15 }, (_, i) => ({ id: `m${i}`, name: `P${i}` }));
    const { spots, also } = framePeople(members, (m) => (m.id === 'm1' ? 'out' : 'avatar'));
    expect(spots).toHaveLength(12);
    expect(spots.some((s) => s.name === 'P1')).toBe(false);
    expect(also).toEqual(['P13', 'P14']);
  });

  it('names the file and stamps the date', () => {
    const at = new Date(2026, 10, 22, 21, 0).getTime();
    expect(dateStamp(at)).toBe('’26 11 22');
    expect(photoFileName('Friday Film Club', at)).toBe('moviemigo-friday-film-club-2026-11-22.png');
    expect(photoFileName('Çılgın Gece!', at, 2)).toBe('moviemigo-cilgin-gece-2026-11-22-2.png');
    expect(photoFileName(null, at)).toBe('moviemigo-movie-night-2026-11-22.png');
  });
});
