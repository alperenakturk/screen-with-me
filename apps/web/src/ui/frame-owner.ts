/**
 * Card SLOT1 (owner, 23 Nov 2026): who owns the frame — the video's place in the room view — for THIS person.
 *
 * The frame shows one thing at a time, per person and only on this screen:
 * - `video` (default): the room's video plays and syncs here.
 * - `game` / `camera` / `stream`: something I brought into the frame. The room's video is stopped AND unloaded for me
 *   only (no sound, no player, no sync), so nothing of ours is ever drawn over a playing YouTube player. Others keep
 *   watching; nothing goes to the server.
 * - `none`: I closed the video myself ("Leave the video"), or what I brought in left. While the room has something
 *   playing the frame offers "The room is watching X — join in?"; `join()` loads and syncs the room's video again.
 *
 * One owner at a time: a new claim replaces the old one, whose `onLost` runs (it should move to a free window or close).
 * room.ts applies the state (unloads / reloads the player, shows the prompt); the owners only claim and release.
 *
 * Card DOCK2 (owner, 6 Dec 2026): a `game` claim may keep my video playing beside it (ui/video-dock.ts docks it in the
 * side panel or a corner first, then the table claims; room.ts keeps a docked video loaded). Its `beside` drops that
 * video ("Close the video" / the dock's ✕ then unloads only the video; the table keeps the frame); its release may hand
 * the frame straight back to the video (`release(claim, 'video')`, no "Join in?").
 */
export type FrameKind = 'video' | 'game' | 'camera' | 'stream' | 'none';
export type FrameGuest = 'game' | 'camera' | 'stream';

export interface Claim {
  kind: FrameGuest;
  onLost?: () => void;
  /** DOCK2: my video plays beside this claim: drop it (true when there was one). */
  beside?: () => boolean;
}

let owner: FrameKind = 'video';
let claim: Claim | null = null;
const listeners = new Set<(kind: FrameKind, was: FrameKind) => void>();

function set(next: FrameKind, again = false): void {
  if (next === owner && !again) return;
  const was = owner;
  owner = next;
  for (const fn of [...listeners]) fn(next, was);
}

export const frameOwner = {
  /** What the frame shows for me now. */
  current(): FrameKind {
    return owner;
  },
  /** Is the room's video loaded and synced in my frame? */
  watching(): boolean {
    return owner === 'video';
  },
  /**
   * Puts `kind` into my frame (stops and unloads my video). Returns the release function: it frees the frame only if
   * this claim still holds it. `onLost` runs when another kind takes the frame from this claim.
   */
  claim(kind: FrameGuest, onLost?: () => void, beside?: () => boolean): (next?: 'none' | 'video') => void {
    const mine: Claim = { kind, onLost, beside };
    const before = claim;
    claim = mine;
    if (before && before !== mine) before.onLost?.();
    set(kind);
    return (next) => frameOwner.release(mine, next);
  },
  /**
   * Frees the frame: `kind` (or a claim from `claim()`) releases only if it holds the frame. The frame then waits on
   * "join in?" (`none`); room.ts goes straight back to `video` when the room has nothing to watch.
   */
  release(which?: FrameGuest | Claim, next: 'none' | 'video' = 'none'): void {
    if (!claim) return;
    if (which && (typeof which === 'string' ? claim.kind !== which : claim !== which)) return;
    claim = null;
    set(next);
  },
  /** "Leave the video": stop watching here (the room's playback is not changed). */
  closeVideo(): void {
    // DOCK2: my video plays beside a table: only the video goes; the table keeps the frame (room.ts unloads it).
    if (claim?.beside?.()) return set(owner, true);
    const had = claim;
    claim = null;
    had?.onLost?.();
    set('none');
  },
  /** "Join in": the room's video loads and syncs in my frame again (a guest in the frame is told it lost it). */
  join(): void {
    const had = claim;
    claim = null;
    had?.onLost?.();
    set('video');
  },
  /** Called with (now, before) on every change. Returns the unsubscribe function. */
  onChange(fn: (kind: FrameKind, was: FrameKind) => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
