import type { PlayerAdapter } from '@swm/shared/player';

/**
 * Card VS1: how long a video takes from the link to its first moving frame, step by step, in this tab (Test Lab
 * `video.startTiming`; nothing is sent anywhere). Marks are milliseconds from the start of the timeline:
 *   link   the link was sent (only when this tab sent it, within the last 15 s)
 *   state  the room's new video arrived from the server
 *   api    YouTube's player code was there (YouTube only)
 *   ready  the player was built (YouTube's `onReady`)
 *   attach the sync engine took the player
 *   go     the room's start after a lead-in arrived (everyone primed, or the lead-in's cap; card VS2)
 *   play   the first play command reached the player
 *   frame  the video's time first moved
 *   rebuild the player never moved and was built anew (card VS1 `onStuck`)
 * plus how often the player was told to play / seek before the first frame, where it started (`startAt`, seconds) and
 * how far the room's clock was past the start when the frame came (`roomAhead`, seconds; a big number means the video
 * had to be skipped forward to catch the room).
 */
export interface StartTimeline {
  item: string;
  kind: string;
  people: number;
  marks: Partial<Record<'link' | 'state' | 'api' | 'ready' | 'attach' | 'go' | 'play' | 'frame' | 'rebuild', number>>;
  plays: number;
  seeks: number;
  startAt: number | null;
  roomAhead: number | null;
}

const LINK_FRESH_MS = 15_000;
const KEEP = 5;

export class StartTiming {
  private linkAt: number | null = null;
  private t0 = 0;
  private live: StartTimeline | null = null;
  private done: StartTimeline[] = [];
  private poll: ReturnType<typeof setInterval> | null = null;
  private originals = new WeakMap<PlayerAdapter, { play: PlayerAdapter['play']; seek: PlayerAdapter['seek'] }>();

  /** This tab just sent a link to play now. */
  linkSent(): void {
    this.linkAt = performance.now();
  }

  /** A new video arrived from the room. */
  begin(item: string, kind: string, people: number): void {
    this.stopPoll();
    const now = performance.now();
    const link = this.linkAt !== null && now - this.linkAt < LINK_FRESH_MS ? this.linkAt : null;
    this.linkAt = null;
    this.t0 = link ?? now;
    this.live = { item, kind, people, marks: {}, plays: 0, seeks: 0, startAt: null, roomAhead: null };
    if (link !== null) this.live.marks.link = 0;
    this.mark('state');
  }

  /** One step reached (the first time only). */
  mark(step: keyof StartTimeline['marks'], item?: string): void {
    const live = this.live;
    if (!live || (item !== undefined && item !== live.item)) return;
    if (live.marks[step] === undefined) live.marks[step] = Math.round(performance.now() - this.t0);
  }

  /** Milliseconds since the timeline began, while its first frame has not come yet (null otherwise). */
  waiting(item: string): number | null {
    const live = this.live;
    if (!live || live.item !== item || live.marks.frame !== undefined) return null;
    return performance.now() - this.t0;
  }

  /**
   * Wraps the player so play / seek calls before the first frame are counted, and watches for that frame.
   * `roomTime` gives the room's position now (seconds) for `roomAhead`.
   */
  watch<P extends PlayerAdapter>(item: string, player: P, roomTime: () => number | null): P {
    const live = this.live;
    if (!live || live.item !== item) return player;
    // Card VS2: a reused YouTube player (Shorts) is watched again for every video: wrap its own methods once, never
    // the previous wrappers (they used to pile up, one per Short).
    let own = this.originals.get(player);
    if (!own) {
      own = { play: player.play.bind(player), seek: player.seek.bind(player) };
      this.originals.set(player, own);
    }
    const { play, seek } = own;
    player.play = () => {
      if (this.live === live && live.marks.frame === undefined) {
        live.plays++;
        this.mark('play', item);
      }
      return play();
    };
    // The first frame = the time moved forward in two small steady steps in a row (a seek is a jump, not a frame).
    let from: number | null = null;
    let last: number | null = null;
    let steps = 0;
    const reset = () => {
      from = last = null;
      steps = 0;
    };
    player.seek = (seconds: number) => {
      if (this.live === live && live.marks.frame === undefined) live.seeks++;
      reset();
      seek(seconds);
    };
    this.stopPoll();
    this.poll = setInterval(() => {
      if (this.live !== live) return this.stopPoll();
      let time: number;
      let paused: boolean;
      try {
        time = player.getTime();
        paused = player.isPaused();
      } catch {
        return;
      }
      if (paused) return reset();
      if (last === null) {
        from = last = time;
        return;
      }
      const step = time - last;
      last = time;
      steps = step > 0.005 && step < 0.5 ? steps + 1 : 0;
      if (steps === 0) from = time;
      else if (steps >= 2 && from !== null) {
        this.mark('frame', item);
        live.startAt = Math.round(from * 100) / 100;
        const room = roomTime();
        live.roomAhead = room === null ? null : Math.round((room - time) * 100) / 100;
        this.finish();
      }
    }, 50);
    return player;
  }

  private finish(): void {
    this.stopPoll();
    if (this.live) this.done = [...this.done, this.live].slice(-KEEP);
  }

  private stopPoll(): void {
    if (this.poll !== null) clearInterval(this.poll);
    this.poll = null;
  }

  /** The video being started now (if it has no frame yet) and the last few finished ones, newest last. */
  report(): { now: StartTimeline | null; last: StartTimeline[] } {
    const live = this.live && this.live.marks.frame === undefined ? this.live : null;
    return { now: live, last: this.done };
  }
}
