import type { PlayerAdapter, PlayerEvent } from './player.ts';

/**
 * The Twitch player's state machine (cards SRC3, SRC4), apart from the iframe so the sync engine's tests can drive it
 * against a fake Twitch (`sync-engine.test.ts`, "Twitch"). `apps/web/src/players/twitch.ts` wires it to the real frame.
 *
 * It speaks the postMessage protocol of Twitch's own embed script (`embed.twitch.tv/embed/v1.js`, the official Player
 * JS API): host → player `{ namespace: 'twitch-embed-player-proxy', eventName: <number>, params }` (`TWITCH_CMD`);
 * player → host `{ namespace: 'twitch-embed', eventName }` (`ready`, `play`, `playing`, `pause`, `ended`, `seek`,
 * `offline`) and `{ namespace: 'twitch-embed-player-proxy', eventName: 'UPDATE_STATE', params: { currentTime,
 * duration, muted, volume, … } }`.
 *
 * - `vod` (a past broadcast): fully synced. Twitch seeks only while playing, so a seek asked while paused is held until
 *   the next play. Twitch's seeks snap to its segments (a few seconds off): the gap after our own seek is remembered
 *   and taken off the time we report, so the engine does not jump again and again.
 * - `live` (a live channel, card SRC4): play / pause are synced, there is nothing to seek. Twitch's live player goes
 *   back to the live edge when it plays again. The time we report is our own clock (it runs while the player plays),
 *   so the engine never sees a gap and never seeks; a seek only moves that clock.
 * - Twitch pauses by itself the moment any part of its frame is hidden (a notice of ours over it, a neighbour on the
 *   same pixel) and refuses a play until nothing is. A pause while the person is not in Twitch's frame
 *   (`TwitchLink.inFrame`) is that, never a choice: it does not reach the room (it would pause everyone); the play is
 *   asked again every `TWITCH_RESUME_MS` until Twitch plays; the engine then brings it back to the room's time.
 */
export const TWITCH_CMD = { pause: 2, play: 3, seek: 4, muted: 10, volume: 11 } as const;
export const TWITCH_READY_TIMEOUT_MS = 8000;
export const TWITCH_PLAY_CONFIRM_MS = 4000;
/** While Twitch has paused by itself (its frame was covered), the play is asked again this often. */
export const TWITCH_RESUME_MS = 1000;
/** A gap up to this size right after our own seek is Twitch's segment snap, not a real difference. */
export const TWITCH_SNAP_SECONDS = 6;
/** How long a position report far from our seek's target counts as sent before the seek landed. */
export const TWITCH_SEEK_WAIT_MS = 3000;

export interface TwitchLink {
  /** Sends one command to the player frame. */
  post(command: number, params?: unknown): void;
  /** A millisecond clock (the page's `performance.now`). */
  now(): number;
  /** Twitch says the channel is offline or the video can't play. */
  onError(): void;
  /** The frame is gone (the adapter was destroyed). */
  onDestroy(): void;
  /**
   * Is the person using Twitch's own frame (it has the focus: they clicked or tapped in it)? Then a pause there is
   * theirs and goes to the room; otherwise Twitch paused by itself. Left out: every pause is the person's.
   */
  inFrame?(): boolean;
}

export interface TwitchControl {
  /** Feed every message the frame sends here (already checked for origin and source). */
  receive(data: unknown): void;
  /** Resolves with the adapter once Twitch says `ready` (or after `TWITCH_READY_TIMEOUT_MS`). */
  ready: Promise<PlayerAdapter>;
}

export function createTwitchControl(link: TwitchLink, mode: 'vod' | 'live'): TwitchControl {
  const live = mode === 'live';
  const listeners = new Set<(event: PlayerEvent) => void>();
  const emit = (event: PlayerEvent) => listeners.forEach((listener) => listener(event));
  let ready = false;
  let destroyed = false;
  let playing = false;
  let ended = false;
  /** Twitch's last reported position (s) and when it came (live: our own clock). */
  let time = 0;
  let timeAt = link.now();
  let duration = 0;
  let muted = false;
  let volume = 1;
  /** Where our last seek asked to go, until Twitch reports where it landed. */
  let target: number | null = null;
  let targetAt = 0;
  /** Twitch's segment snap after our last seek (landed − asked), taken off the reported time. */
  let snap = 0;
  /** A seek asked while paused: sent with the next play. */
  let held: number | null = null;
  let confirmPlay: (() => void) | null = null;
  /** The room wants it playing (our play, or a play in Twitch's own bar), until our pause or a pause of the person. */
  let wantPlay = false;
  /** Twitch paused by itself while the room plays: the play is asked again every `TWITCH_RESUME_MS`. */
  let resumeTimer: ReturnType<typeof setInterval> | null = null;
  const stopResume = () => {
    if (resumeTimer !== null) clearInterval(resumeTimer);
    resumeTimer = null;
  };
  const queued: [number, unknown][] = [];
  let resolveReady: (adapter: PlayerAdapter) => void = () => {};

  const post = (command: number, params?: unknown) => {
    if (destroyed) return;
    if (!ready) queued.push([command, params]);
    else link.post(command, params);
  };
  const raw = () => (playing ? time + (link.now() - timeAt) / 1000 : time);
  /** Sends a seek held while Twitch was not playing, right behind a play. */
  const sendHeld = () => {
    if (held === null) return;
    target = held;
    targetAt = link.now();
    post(TWITCH_CMD.seek, held);
    held = null;
  };
  const markPlaying = () => {
    ended = false;
    wantPlay = true;
    confirmPlay?.();
    if (resumeTimer !== null) {
      // Back after pausing by itself (the engine seeks it back to the room's time, as for any lag).
      stopResume();
      sendHeld();
      return;
    }
    if (playing) return;
    time = raw();
    playing = true;
    timeAt = link.now();
    emit('play');
  };
  const becomeReady = () => {
    if (ready || destroyed) return;
    ready = true;
    for (const [command, params] of queued.splice(0)) link.post(command, params);
    resolveReady(adapter);
  };

  const receive = (input: unknown) => {
    if (destroyed || typeof input !== 'object' || input === null) return;
    const data = input as { namespace?: unknown; eventName?: unknown; params?: unknown };
    if (data.namespace === 'twitch-embed-player-proxy' && data.eventName === 'UPDATE_STATE') {
      const state = (typeof data.params === 'object' && data.params !== null ? data.params : {}) as Record<string, unknown>;
      if (typeof state.muted === 'boolean') muted = state.muted;
      // Security review 5, R5-5: only a real 0–1 number.
      if (typeof state.volume === 'number' && Number.isFinite(state.volume)) volume = Math.min(1, Math.max(0, state.volume));
      if (live) return;
      if (typeof state.duration === 'number' && Number.isFinite(state.duration) && state.duration > 0) duration = state.duration;
      if (typeof state.currentTime === 'number' && Number.isFinite(state.currentTime)) {
        if (target !== null) {
          const gap = state.currentTime - target;
          // A report sent before our seek landed (still the old place): wait for the next one, a while at most.
          if (Math.abs(gap) > TWITCH_SNAP_SECONDS && link.now() - targetAt < TWITCH_SEEK_WAIT_MS) return;
          snap = Math.abs(gap) <= TWITCH_SNAP_SECONDS ? gap : 0;
          target = null;
        }
        time = state.currentTime;
        timeAt = link.now();
      }
      return;
    }
    if (data.namespace !== 'twitch-embed') return;
    switch (data.eventName) {
      case 'ready':
        return becomeReady();
      case 'play':
      case 'playing':
        return markPlaying();
      case 'pause':
        if (wantPlay && playing && link.inFrame && !link.inFrame()) {
          // Twitch paused by itself (its frame was covered): ask again until it plays; the room never hears of it.
          if (resumeTimer === null) resumeTimer = setInterval(() => post(TWITCH_CMD.play), TWITCH_RESUME_MS);
          return;
        }
        // Always reported, also after our own "pause": the engine counts the events its commands cause.
        wantPlay = false;
        stopResume();
        time = raw();
        timeAt = link.now();
        playing = false;
        return emit('pause');
      case 'seek':
        // Someone used Twitch's own bar: no snap to take off any more.
        if (target === null) snap = 0;
        return;
      case 'ended':
        stopResume();
        playing = false;
        ended = !live;
        return;
      case 'offline':
        link.onError();
        return;
    }
  };

  const adapter: PlayerAdapter = {
    fineRate: false,
    seekNoise: false,
    getTime: () => {
      if (live) return raw();
      const now = Math.max(0, raw() - snap);
      return duration > 0 ? Math.min(now, duration) : now;
    },
    getDuration: () => (live ? 0 : duration),
    isPaused: () => !playing,
    isEnded: () => ended,
    getRate: () => 1,
    setRate: () => {},
    play: () =>
      new Promise((done) => {
        wantPlay = true;
        if (playing) return done('ok');
        const timer = setTimeout(() => {
          confirmPlay = null;
          done(playing || !ready ? 'ok' : 'blocked');
        }, TWITCH_PLAY_CONFIRM_MS);
        confirmPlay = () => {
          clearTimeout(timer);
          confirmPlay = null;
          done('ok');
        };
        post(TWITCH_CMD.play);
        sendHeld();
      }),
    pause: () => {
      wantPlay = false;
      stopResume();
      if (playing) time = raw();
      timeAt = link.now();
      playing = false;
      post(TWITCH_CMD.pause);
    },
    seek: (seconds) => {
      ended = false;
      const to = Math.max(0, duration > 0 ? Math.min(seconds, duration) : seconds);
      time = to;
      timeAt = link.now();
      if (live) return;
      snap = 0;
      if (playing && resumeTimer === null) {
        target = to;
        targetAt = link.now();
        post(TWITCH_CMD.seek, to);
      } else held = to;
    },
    onEvent: (listener) => {
      listeners.add(listener);
    },
    getVolume: () => volume,
    setVolume: (level) => {
      volume = Math.min(1, Math.max(0, level));
      post(TWITCH_CMD.volume, volume);
    },
    isMuted: () => muted,
    setMuted: (on) => {
      muted = on;
      post(TWITCH_CMD.muted, on);
    },
    destroy: () => {
      destroyed = true;
      confirmPlay = null;
      stopResume();
      listeners.clear();
      link.onDestroy();
    },
  };

  const readyPromise = new Promise<PlayerAdapter>((resolve) => {
    resolveReady = resolve;
  });
  setTimeout(becomeReady, TWITCH_READY_TIMEOUT_MS);
  return { receive, ready: readyPromise };
}
