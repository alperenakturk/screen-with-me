// Card VC2 part 2 (Planner: "cameras look soft in the frame / fullscreen with 1–2 cameras"): how sharp my camera is
// sent to each friend. Voice is a mesh (everyone sends everyone their own copy, see voice-p2p.ts), so what I send
// costs upload once per friend: few people → a sharp picture, more people or cameras → smaller and lighter. A friend
// whose link struggles (losses, a low bandwidth estimate, the encoder held back by bandwidth or CPU) gets a step less
// for themselves only, and a step back after a calm while. Simulcast would not help here: in a mesh each friend has a
// connection of their own, so that connection's encoding is simply set for them.

/** One quality step: the picture is the camera's (640×480) divided by `scale`. */
export interface CamLevel {
  scale: number;
  /** Bits per second, per friend. */
  maxBitrate: number;
  maxFramerate: number;
}

/** What the camera is opened at (the sharpest step sends it whole). */
export const CAM_CAPTURE = { width: 640, height: 480, frameRate: 24 } as const;

/** Sharpest first. 3 is what every camera sent before VC2 (320×240, 280 kbit/s, 15 fps); 4 only for a weak link. */
export const CAM_LEVELS: readonly CamLevel[] = [
  { scale: 1, maxBitrate: 900_000, maxFramerate: 24 }, // 640×480: two people
  { scale: 1, maxBitrate: 600_000, maxFramerate: 20 }, // 640×480: three people
  { scale: 1.5, maxBitrate: 400_000, maxFramerate: 15 }, // 427×320: four or five people, or 3–4 cameras
  { scale: 2, maxBitrate: 280_000, maxFramerate: 15 }, // 320×240: six or more, or 5+ cameras
  { scale: 8 / 3, maxBitrate: 150_000, maxFramerate: 12 }, // 240×180: a struggling link
];

/** How many steps a weak link can go below the room's step. */
export const MAX_DROP = 2;

/**
 * The room's step for my camera: `others` = people in voice besides me (each gets a copy), `cams` = cameras on in
 * voice, mine included (many cameras = small tiles on every screen, a big picture is wasted there).
 */
export function camGroupLevel(others: number, cams: number): number {
  const byPeople = others <= 1 ? 0 : others === 2 ? 1 : others <= 4 ? 2 : 3;
  const byCams = cams <= 2 ? 0 : cams <= 4 ? 2 : 3;
  return Math.max(byPeople, byCams);
}

/** The step one friend gets: the room's step plus that link's own drop, never past the last step. */
export function camLevelFor(group: number, drop: number): number {
  return Math.min(CAM_LEVELS.length - 1, group + drop);
}

export interface LinkState {
  /** Steps below the room's step for this friend (0–MAX_DROP). */
  drop: number;
  /** Calm looks in a row (three bring a step back). */
  calm: number;
}
