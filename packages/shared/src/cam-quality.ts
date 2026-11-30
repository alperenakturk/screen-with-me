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

/**
 * Sharpest first. Card CAM7 (owner, 23 Nov 2026: "never go below 480p or 360p, lower looks terrible"): no step is
 * smaller than CAM_FLOOR (480×360). More people, or a struggling link, lower the frame rate and the bitrate instead;
 * a link that cannot carry even the last step gets no video at all for a while (`LinkState.paused`: the friend keeps my
 * last frame, frozen, with my face over it) rather than a smaller picture.
 */
export const CAM_LEVELS: readonly CamLevel[] = [
  { scale: 1, maxBitrate: 900_000, maxFramerate: 24 }, // 640×480: two people
  { scale: 1, maxBitrate: 600_000, maxFramerate: 20 }, // 640×480: three people
  { scale: 4 / 3, maxBitrate: 400_000, maxFramerate: 15 }, // 480×360: four or five people, or 3–4 cameras
  { scale: 4 / 3, maxBitrate: 280_000, maxFramerate: 15 }, // 480×360: six or more, or 5+ cameras
  { scale: 4 / 3, maxBitrate: 180_000, maxFramerate: 12 }, // 480×360: a struggling link (the floor)
];

/** CAM7: the smallest picture any friend ever gets of my camera (360p, 4:3). */
export const CAM_FLOOR = { width: 480, height: 360 } as const;

/** CAM7: the lowest frame rate a step may ask for. */
export const CAM_MIN_FPS = 12;

/**
 * How many steps a weak link can go below the room's step. CAM7: every step keeps the floor size, so a weak link may
 * go down to the last one (only frame rate and bitrate fall) before its video pauses.
 */
export const MAX_DROP = 4;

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
  /**
   * CAM7: weak even at the last step: this friend gets no video for now (their copy pauses on my last frame) instead of
   * a picture under the floor. Three calm looks start it again.
   */
  paused?: boolean;
  /** VC6: pauses in a row (each waits longer before the video is tried again; a step back up clears it). */
  pauses?: number;
  /** VC6: looks spent in this pause. */
  looks?: number;
  /** VC6: the next weak look is not judged (the first look after a pause still carries the pause's stats). */
  grace?: number;
  /** 🐞 Test Lab (VC6 `voice.camFreeze`): my own looks keep this pause (only a heal or camera off / on ends it). */
  labHold?: boolean;
}

/**
 * Card CAM9e (owner, 23 Nov 2026: a phone friend's camera died when they switched apps or pulled down the notification
 * shade, and never came back): when the page is visible again, my camera is opened anew if it is still meant to be on
 * but its track ended (the system took it) or stayed muted (no frames, iOS). Not while hidden: a phone refuses the
 * camera to a page in the background, so the reopen waits for the page to show.
 */
export function camNeedsReopen(s: { joined: boolean; camOn: boolean; switching: boolean; hidden: boolean; track: { readyState: string; muted: boolean } | null }): boolean {
  if (!s.joined || !s.camOn || s.switching || s.hidden) return false;
  return !s.track || s.track.readyState === 'ended' || s.track.muted;
}
