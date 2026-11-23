/**
 * Card RC3 (owner's picks, 23 Nov 2026; design `docs/internal/design/recap-photo.md`): the group photo at the end of
 * the session recap show. This file holds the pure parts: the timings, the pose rules and each design's layout (where
 * everyone's spot goes on the 1600 × 900 design frame). The drawing lives in the site's lazy chunk `ui/recap-photo.ts`.
 * Nothing here knows about the room's theme: the three designs are self-coloured.
 */

export const PHOTO_DESIGNS = ['premiere', 'lanterns', 'scrapbook'] as const;
export type PhotoDesign = (typeof PHOTO_DESIGNS)[number];
/** Owner's pick (23 Nov 2026): a first photo uses Premiere. */
export const PHOTO_DEFAULT_DESIGN: PhotoDesign = 'premiere';
export function isPhotoDesign(x: unknown): x is PhotoDesign {
  return typeof x === 'string' && (PHOTO_DESIGNS as readonly string[]).includes(x);
}

/** How a person appears: their live camera, their avatar, or not at all (no picture, no name). */
export type PhotoPose = 'cam' | 'avatar' | 'out';
export function isPhotoPose(x: unknown): x is PhotoPose {
  return x === 'cam' || x === 'avatar' || x === 'out';
}

/**
 * The pose before anyone picks. OPEN owner question (23 Nov 2026): (a) `camera-if-on` = 📷 if my camera is already on
 * for the room, else 🙂; (b) `avatar` = always 🙂. Both are built; this one constant chooses. Until the owner answers,
 * `avatar`. A default never turns a camera on.
 */
export type PhotoDefaultPose = 'avatar' | 'camera-if-on';
export const PHOTO_DEFAULT_POSE: PhotoDefaultPose = 'avatar';
export function defaultPose(camOn: boolean, rule: PhotoDefaultPose = PHOTO_DEFAULT_POSE): PhotoPose {
  return rule === 'camera-if-on' && camOn ? 'cam' : 'avatar';
}

/** Get ready (pick a design and a pose) before the first photo. */
export const PHOTO_READY_MS = 10_000;
/** The 3 · 2 · 1. */
export const PHOTO_COUNT_MS = 3_000;
/** The poster scene stays this long before the show moves on to the photo. */
export const PHOTO_AFTER_POSTER_MS = 5_000;
/** "↻ One more": a new countdown this far ahead (so every browser has it), at most `PHOTO_TAKES` per show. */
export const PHOTO_AGAIN_LEAD_MS = 3_000;
export const PHOTO_TAKES = 3;
/** One "↻ One more" per room in this long. */
export const PHOTO_AGAIN_GAP_MS = 20_000;
/** One pose change per person per second (server). */
export const PHOTO_POSE_GAP_MS = 1_000;
/** Spots in the frame; with more people the first ones by join order get spots and a line names the rest. */
export const PHOTO_MAX_SPOTS = 12;
/** Under this many people in the frame the photo scene is skipped (the show ends at the poster). */
export const PHOTO_MIN_PEOPLE = 2;

/** Card RC3: the photo part of a room's recap show (`RecapShow.photo`). Old clients ignore it. */
export interface RecapPhoto {
  /** Server time this take's countdown block starts: get ready for take 1, the 3 · 2 · 1 for takes 2 and 3. */
  at: number;
  /** 1 … `PHOTO_TAKES`. */
  take: number;
  /** Poses picked so far, by the public person id the people list uses (never a browser id). */
  poses?: Record<string, PhotoPose>;
}

/** Server time of this take's shot. */
export function shotAt(photo: Pick<RecapPhoto, 'at' | 'take'>): number {
  return photo.at + (photo.take <= 1 ? PHOTO_READY_MS : 0) + PHOTO_COUNT_MS;
}

/**
 * "↻ One more" (server): the next take, or null when it isn't allowed: before this take's shot, past `PHOTO_TAKES`,
 * or within `PHOTO_AGAIN_GAP_MS` of the last one. The new take skips get ready: its 3 · 2 · 1 starts
 * `PHOTO_AGAIN_LEAD_MS` from now, so every browser has it in time.
 */
export function nextTake(photo: Pick<RecapPhoto, 'at' | 'take'>, now: number, lastAgain: number): RecapPhoto | null {
  if (photo.take >= PHOTO_TAKES || now < shotAt(photo) || now - lastAgain < PHOTO_AGAIN_GAP_MS) return null;
  return { at: now + PHOTO_AGAIN_LEAD_MS, take: photo.take + 1 };
}

export type PhotoPhase = 'wait' | 'ready' | 'count' | 'done';
/** Where a take is at server time `now`. */
export function photoPhase(photo: Pick<RecapPhoto, 'at' | 'take'>, now: number): PhotoPhase {
  if (now < photo.at) return 'wait';
  const shot = shotAt(photo);
  if (now >= shot) return 'done';
  return now >= shot - PHOTO_COUNT_MS ? 'count' : 'ready';
}

// ---------------------------------------------------------------------------------------------------------------
// Layouts on the 1600 × 900 design frame (the saved picture is the same frame at 1920 × 1080).
// ---------------------------------------------------------------------------------------------------------------
export const FRAME_W = 1600;
export const FRAME_H = 900;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One person's place. `face` is where the picture goes (its shape is the design's), `box` the whole spot with the name. */
export interface Spot {
  /** Index into the people drawn. */
  i: number;
  shape: 'arch' | 'circle' | 'square';
  face: Box;
  box: Box;
  /** Degrees, around the box's centre (Scrapbook's tilted prints). */
  rot: number;
  /** Premiere's seat number ("A1"). */
  seat?: string;
  /** Design numbers the drawing needs (seat width, lantern radius, print width). */
  size: number;
  cx: number;
  cy: number;
}

/** Fixed things each design draws that a spot must never cover (caption, ticket, mascot …). */
export function fixedBoxes(design: PhotoDesign, n: number): Box[] {
  const one = Math.min(n, PHOTO_MAX_SPOTS) <= 4;
  if (design === 'premiere') {
    const sh = one ? 270 : 232;
    return [
      { x: 284, y: 54, w: 1032, h: sh + 86 }, // the screen with the fan on top
      { x: 30, y: 720, w: 290, h: 150 }, // the ticket
      { x: 1340, y: 660, w: 260, h: 230 }, // popcorn + Glowbeam
    ];
  }
  if (design === 'lanterns') {
    return [
      { x: 40, y: 30, w: 640, h: 126 }, // room name + "Sidelit remembers…"
      { x: 14, y: 786, w: 590, h: 96 }, // the ribbon
      { x: 1350, y: 770, w: 230, h: 120 }, // logo + date stamp
      { x: 740, y: 690, w: 130, h: 110 }, // Glowbeam on the roof
    ];
  }
  return [
    { x: 40, y: 20, w: 620, h: 150 }, // the torn label
    { x: 650, y: 30, w: 130, h: 110 }, // the Glowbeam sticker
    { x: 1124, y: 30, w: 430, h: 180 }, // the ticket
    { x: 1200, y: 844, w: 300, h: 50 }, // doodles + "best night"
  ];
}

/**
 * Lantern night: one zig-zag row for up to 8 (high, low, high …; as big as the gaps allow), two staggered rows for
 * 9–12. Every lantern stays under the room name (top left), above the roofs and Glowbeam, and ≥ 24 px from the next.
 */
function lanternSlots(m: number): Array<[number, number, number]> {
  if (m === 1) return [[800, 400, 150]];
  if (m <= 8) {
    const span = Math.min(1200, (m - 1) * 360);
    const step = span / (m - 1);
    let r = 128;
    const fits = (rr: number) => {
      const hi = 200 + LANTERN_ABOVE * rr;
      const lo = Math.max(hi, 676 - LANTERN_BELOW * rr);
      return step >= (LANTERN_TAG / 2 + 1.2) * rr + 24 && Math.hypot(step, lo - hi) >= 2.4 * rr + 24;
    };
    while (r > 40 && !fits(r)) r -= 1;
    const hi = 200 + LANTERN_ABOVE * r;
    const lo = Math.max(hi, 676 - LANTERN_BELOW * r);
    return Array.from({ length: m }, (_, j) => [800 - span / 2 + j * step, j % 2 ? hi : lo, r] as [number, number, number]);
  }
  // 9–12: columns left to right, every other one in the back row, so neighbours in a row have two columns between.
  const r = m <= 10 ? 70 : 60;
  const step = 1200 / (m - 1);
  return Array.from({ length: m }, (_, k) => [200 + k * step, k % 2 ? 676 - LANTERN_BELOW * r : 196 + LANTERN_ABOVE * r, r] as [number, number, number]);
}

/** A lantern's name tag width in radii. */
const LANTERN_TAG = 1.7;
/** Lantern i's whole height below its centre (body, tassel, the name tag). */
export const LANTERN_BELOW = 1.2 + 0.08 + 0.18 + 0.28;
/** Lantern's top above its centre (cap and ring). */
export const LANTERN_ABOVE = 1.2 + 0.1 + 0.42;

/** The tilt of Scrapbook print i (degrees), fixed so every copy matches. */
export function printTilt(i: number): number {
  const x = Math.sin((i + 5) * 12.9898 + 78.233) * 43758.5453;
  return ((x - Math.floor(x)) - 0.5) * 8;
}

/** Spots for `n` people (at most `PHOTO_MAX_SPOTS`) in a design. */
export function photoLayout(design: PhotoDesign, n: number): Spot[] {
  const m = Math.max(0, Math.min(n, PHOTO_MAX_SPOTS));
  if (m === 0) return [];
  if (design === 'premiere') return premiereLayout(m);
  if (design === 'lanterns') return lanternLayout(m);
  return scrapbookLayout(m);
}

function premiereLayout(m: number): Spot[] {
  const rows = m <= 4 ? [m] : [Math.floor(m / 2), Math.ceil(m / 2)];
  const one = rows.length === 1;
  const bottom = FRAME_H - 22;
  const avail = FRAME_W - 640;
  const sy = 124;
  const sh = one ? 270 : 232;
  const frontN = rows[rows.length - 1]!;
  const wF = Math.min(one ? 250 : 200, avail / frontN - 22, one ? (bottom - (sy + sh + 50)) / 1.25 : 999);
  const wB = wF * 0.82;
  const fTop = bottom - wF * 1.25;
  const out: Spot[] = [];
  const row = (cnt: number, w: number, top: number, letter: string) => {
    const gap = w * 0.1;
    const tot = cnt * w + (cnt - 1) * gap;
    const x0 = FRAME_W / 2 - tot / 2 + w / 2;
    for (let j = 0; j < cnt; j++) {
      const cx = x0 + j * (w + gap);
      const x = cx - w / 2;
      out.push({
        i: out.length,
        shape: 'arch',
        face: { x: x + w * 0.12, y: top + w * 0.14, w: w * 0.76, h: w * 0.84 },
        box: { x, y: top, w, h: w * 1.25 },
        rot: 0,
        seat: `${letter}${j + 1}`,
        size: w,
        cx,
        cy: top,
      });
    }
  };
  if (one) row(rows[0]!, wF, fTop, 'A');
  else {
    row(rows[0]!, wB, fTop - wB * 1.27, 'B');
    row(rows[1]!, wF, fTop, 'A');
  }
  return out;
}

function lanternLayout(m: number): Spot[] {
  return lanternSlots(m).map(([x, y, r], i) => {
    const fr = r * 0.86;
    const rx = r * 1.13;
    return {
      i,
      shape: 'circle' as const,
      face: { x: x - fr, y: y - fr, w: fr * 2, h: fr * 2 },
      box: { x: x - rx, y: y - r * LANTERN_ABOVE, w: rx * 2, h: r * (LANTERN_ABOVE + LANTERN_BELOW) },
      rot: 0,
      size: r,
      cx: x,
      cy: y,
    };
  });
}

function scrapbookLayout(m: number): Spot[] {
  const rows = m <= 4 ? [m] : [Math.ceil(m / 2), Math.floor(m / 2)];
  const one = rows.length === 1;
  const wP = one ? Math.min(330, 1300 / m - 40) : Math.min(228, 1340 / rows[0]! - 56);
  const h = wP * 1.2;
  const out: Spot[] = [];
  rows.forEach((cnt, ri) => {
    const step = wP + (one ? 50 : 60);
    const tot = (cnt - 1) * step;
    // Two rows keep clear of each other (≥ 24 px) and of the label and the ticket on top.
    const cy = one ? 540 : ri ? 836 - h / 2 - 8 : 222 + h / 2 + 8;
    const shift = one ? 0 : (ri ? 1 : -1) * (cnt >= 5 ? 30 : 60);
    for (let j = 0; j < cnt; j++) {
      const i = out.length;
      const cx = FRAME_W / 2 - tot / 2 + j * step + shift;
      const mm = wP * 0.06;
      const ph = wP - 2 * mm;
      const x = cx - wP / 2;
      const y = cy - h / 2;
      out.push({ i, shape: 'square', face: { x: x + mm, y: y + mm, w: ph, h: ph }, box: { x, y, w: wP, h }, rot: printTilt(i), size: wP, cx, cy });
    }
  });
  return out;
}

/** Premiere's brass plaque: at most this share of the seat's width (longer names are cut to fit). */
export const PLAQUE_MAX = 0.84;

export interface Circle {
  x: number;
  y: number;
  r: number;
}

/** Lantern i's name tag: at most this many radii wide (longer names are cut to fit). */
export const LANTERN_TAG_MAX = 1.7;

/**
 * The shapes a spot really covers (for the layout tests: nothing touches): Premiere's window and plaque, a lantern's
 * paper body, cap and tag, a print's turned box.
 */
export function spotParts(s: Spot): { circles: Circle[]; boxes: Box[] } {
  if (s.shape === 'arch') {
    const w = s.size;
    return { circles: [], boxes: [s.face, { x: s.cx - w * PLAQUE_MAX / 2, y: s.cy + w * 1.04, w: w * PLAQUE_MAX, h: w * 0.15 }] };
  }
  if (s.shape === 'circle') {
    const r = s.size;
    return {
      circles: [{ x: s.cx, y: s.cy, r: r * 1.2 }],
      boxes: [
        { x: s.cx - r * 0.5, y: s.cy - r * LANTERN_ABOVE, w: r, h: r * 0.52 },
        { x: s.cx - (r * LANTERN_TAG_MAX) / 2, y: s.cy + r * 1.28, w: r * LANTERN_TAG_MAX, h: r * 0.46 },
      ],
    };
  }
  return { circles: [], boxes: [turnedBox(s)] };
}

/** A spot's outer box after its tilt (the axis-aligned box round the turned print). */
export function turnedBox(s: Spot): Box {
  if (!s.rot) return s.box;
  const a = (Math.abs(s.rot) * Math.PI) / 180;
  const w = s.box.w * Math.cos(a) + s.box.h * Math.sin(a);
  const h = s.box.w * Math.sin(a) + s.box.h * Math.cos(a);
  const cx = s.box.x + s.box.w / 2;
  const cy = s.box.y + s.box.h / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

// ---------------------------------------------------------------------------------------------------------------
// Who is in the picture.
// ---------------------------------------------------------------------------------------------------------------
export interface PhotoMember {
  id: string;
  name: string;
  avatar?: string;
  /** A paired TV is its person on another screen: never a second spot. */
  tv?: boolean;
}

/**
 * The people in the frame, in the room's people order (the same list in every browser, so every copy agrees):
 * "🚫 Not me" leaves no trace (no spot, no name), a paired TV is not a person. The first `PHOTO_MAX_SPOTS` get spots;
 * the rest are named on one line.
 */
export function framePeople<T extends PhotoMember>(members: T[], poseOf: (m: T) => PhotoPose): { spots: Array<T & { pose: PhotoPose }>; also: string[] } {
  const inFrame = members.filter((m) => !m.tv).map((m) => ({ ...m, pose: poseOf(m) })).filter((m) => m.pose !== 'out');
  return { spots: inFrame.slice(0, PHOTO_MAX_SPOTS), also: inFrame.slice(PHOTO_MAX_SPOTS).map((m) => m.name) };
}

/** The old camera's date stamp: "’26 11 22". */
export function dateStamp(at: number): string {
  const d = new Date(at);
  const p = (x: number) => String(x).padStart(2, '0');
  return `’${p(d.getFullYear() % 100)} ${p(d.getMonth() + 1)} ${p(d.getDate())}`;
}

/** The saved file's name: `sidelit-<room-slug>-2026-11-22.png`. */
export function photoFileName(room: string | null, at: number, take = 1): string {
  // Letters and digits joined by single dashes (a loop, not a regex: no slow backtracking on odd names).
  const plain = (room ?? '').slice(0, 80).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase();
  let slug = '';
  for (const ch of plain) {
    if (/[a-z0-9]/.test(ch)) slug += ch;
    else if (slug && !slug.endsWith('-')) slug += '-';
  }
  slug = slug.slice(0, 40);
  if (slug.endsWith('-')) slug = slug.slice(0, -1);
  const d = new Date(at);
  const p = (x: number) => String(x).padStart(2, '0');
  const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  return `sidelit-${slug || 'movie-night'}-${day}${take > 1 ? `-${take}` : ''}.png`;
}
