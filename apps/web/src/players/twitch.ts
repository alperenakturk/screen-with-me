import type { Media } from '@swm/shared/protocol';
import type { PlayerAdapter, PlayerEvent } from '@swm/shared/player';

/**
 * Twitch and Kick in their own embed players (card SRC3, `docs/internal/research/competitors/no-extension-sources.md`).
 *
 * - A past broadcast (`{kind:'twitch', video}`) is synced: `player.twitch.tv/?video=v<id>&parent=<our host>` in an
 *   iframe, driven with the postMessage protocol Twitch's `embed/v1.js` speaks (we talk it directly, no third-party
 *   script). Host → player: `{ namespace: 'twitch-embed-player-proxy', eventName: <number>, params }` (2 pause, 3 play,
 *   4 seek seconds, 10 muted, 11 volume 0–1). Player → host: `{ namespace: 'twitch-embed', eventName }` (`ready`,
 *   `play`, `pause`, `playing`, `ended`, `seek`) and `{ namespace: 'twitch-embed-player-proxy', eventName:
 *   'UPDATE_STATE', params: { currentTime, duration, playback, muted, volume } }`. `parent` is the page's own host
 *   name (Twitch refuses to play anywhere else; it works on workers.dev and on any later domain alike).
 *   Twitch seeks snap to its segments (up to a few seconds off): the gap after our own seek is remembered and taken off
 *   the time we report, so the engine does not jump again and again. A seek while paused is held until the next play
 *   (Twitch seeks only while playing).
 * - A clip (`{kind:'twitch', clip}`) and a live channel (`{kind:'live'}`, Twitch or Kick) have nothing to sync: their
 *   frame opens with autoplay when the room plays (everyone's clip starts together, live is live) and closes when it
 *   pauses. The adapter simply follows the engine, so it never sees a gap.
 */
export const TWITCH_ORIGIN = 'https://player.twitch.tv';
const READY_TIMEOUT_MS = 8000;
const PLAY_CONFIRM_MS = 4000;
/** A gap up to this size right after our own seek is Twitch's segment snap, not a real difference. */
const SNAP_SECONDS = 6;
const CMD = { pause: 2, play: 3, seek: 4, muted: 10, volume: 11 } as const;

type StreamMedia = Extract<Media, { kind: 'twitch' } | { kind: 'live' }>;

/** The embed address for a Twitch / Kick item; `autoplay` only for clips and live channels. */
export function streamEmbedUrl(media: StreamMedia, parent: string): string {
  if (media.kind === 'live' && media.site === 'kick') return `https://player.kick.com/${encodeURIComponent(media.channel)}?autoplay=true`;
  const params = new URLSearchParams({ parent, autoplay: String(!(media.kind === 'twitch' && 'video' in media)) });
  if (media.kind === 'live') params.set('channel', media.channel);
  else if ('video' in media) params.set('video', `v${media.video}`);
  else return `https://clips.twitch.tv/embed?clip=${encodeURIComponent(media.clip)}&${params}`;
  return `${TWITCH_ORIGIN}/?${params}`;
}

export function createStreamPlayer(container: HTMLElement, media: StreamMedia, onError: () => void): Promise<PlayerAdapter> {
  const frame = document.createElement('iframe');
  frame.allow = 'autoplay; fullscreen; encrypted-media';
  frame.title = media.kind === 'live' && media.site === 'kick' ? 'Kick' : 'Twitch';
  frame.className = 'stream-frame';
  container.append(frame);
  const url = streamEmbedUrl(media, location.hostname);
  return Promise.resolve(media.kind === 'twitch' && 'video' in media ? twitchVideo(frame, url, onError) : follower(frame, url));
}

/** Clips and live channels: the frame plays while the room plays; the reported time is the engine's own. */
function follower(frame: HTMLIFrameElement, url: string): PlayerAdapter {
  // The engine counts the events its commands cause: each command reports its own.
  const listeners = new Set<(event: PlayerEvent) => void>();
  let playing = false;
  let time = 0;
  let timeAt = performance.now();
  const getTime = () => (playing ? time + (performance.now() - timeAt) / 1000 : time);
  frame.src = 'about:blank';
  return {
    fineRate: false,
    getTime,
    getDuration: () => 0,
    isPaused: () => !playing,
    isEnded: () => false,
    getRate: () => 1,
    setRate: () => {},
    play: async () => {
      if (!playing) {
        time = getTime();
        timeAt = performance.now();
        playing = true;
        frame.src = url;
        listeners.forEach((listener) => listener('play'));
      }
      return 'ok';
    },
    pause: () => {
      if (!playing) return;
      time = getTime();
      playing = false;
      frame.src = 'about:blank';
      listeners.forEach((listener) => listener('pause'));
    },
    seek: (seconds) => {
      time = Math.max(0, seconds);
      timeAt = performance.now();
    },
    onEvent: (listener) => {
      listeners.add(listener);
    },
    destroy: () => frame.remove(),
  };
}

function twitchVideo(frame: HTMLIFrameElement, url: string, onError: () => void): Promise<PlayerAdapter> {
  frame.src = url;
  const listeners = new Set<(event: PlayerEvent) => void>();
  const emit = (event: PlayerEvent) => listeners.forEach((listener) => listener(event));
  let ready = false;
  let destroyed = false;
  let playing = false;
  let ended = false;
  /** Twitch's last reported position (s) and when it came. */
  let time = 0;
  let timeAt = performance.now();
  let duration = 0;
  let muted = false;
  let volume = 1;
  /** Where our last seek asked to go, until Twitch reports where it landed. */
  let target: number | null = null;
  /** Twitch's segment snap after our last seek (landed − asked), taken off the reported time. */
  let snap = 0;
  /** A seek asked while paused: sent with the next play. */
  let held: number | null = null;
  let confirmPlay: (() => void) | null = null;
  const queued: [number, unknown][] = [];

  const send = (command: number, params?: unknown) =>
    frame.contentWindow?.postMessage({ namespace: 'twitch-embed-player-proxy', eventName: command, params }, TWITCH_ORIGIN);
  const post = (command: number, params?: unknown) => {
    if (destroyed) return;
    if (!ready) queued.push([command, params]);
    else send(command, params);
  };
  const raw = () => (playing ? time + (performance.now() - timeAt) / 1000 : time);
  const markPlaying = () => {
    ended = false;
    confirmPlay?.();
    if (playing) return;
    playing = true;
    timeAt = performance.now();
    emit('play');
  };

  return new Promise((resolve) => {
    const becomeReady = () => {
      if (ready || destroyed) return;
      ready = true;
      for (const [command, params] of queued.splice(0)) send(command, params);
      resolve(adapter);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== TWITCH_ORIGIN || event.source !== frame.contentWindow) return;
      const data = event.data as { namespace?: unknown; eventName?: unknown; params?: unknown } | null;
      if (typeof data !== 'object' || data === null) return;
      if (data.namespace === 'twitch-embed-player-proxy' && data.eventName === 'UPDATE_STATE') {
        const state = (typeof data.params === 'object' && data.params !== null ? data.params : {}) as Record<string, unknown>;
        if (typeof state.duration === 'number' && Number.isFinite(state.duration) && state.duration > 0) duration = state.duration;
        if (typeof state.muted === 'boolean') muted = state.muted;
        // Security review 5, R5-5: only a real 0–1 number.
        if (typeof state.volume === 'number' && Number.isFinite(state.volume)) volume = Math.min(1, Math.max(0, state.volume));
        if (typeof state.currentTime === 'number' && Number.isFinite(state.currentTime)) {
          time = state.currentTime;
          timeAt = performance.now();
          if (target !== null) {
            const gap = time - target;
            snap = Math.abs(gap) <= SNAP_SECONDS ? gap : 0;
            target = null;
          }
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
          // Always reported, also after our own "pause": the engine counts the events its commands cause.
          time = raw();
          timeAt = performance.now();
          playing = false;
          return emit('pause');
        case 'seek':
          // Someone used Twitch's own bar: no snap to take off any more.
          if (target === null) snap = 0;
          return;
        case 'ended':
          playing = false;
          ended = true;
          return;
        case 'offline':
          onError();
          return;
      }
    };
    addEventListener('message', onMessage);

    const adapter: PlayerAdapter = {
      fineRate: false,
      seekNoise: false,
      getTime: () => {
        const now = Math.max(0, raw() - snap);
        return duration > 0 ? Math.min(now, duration) : now;
      },
      getDuration: () => duration,
      isPaused: () => !playing,
      isEnded: () => ended,
      getRate: () => 1,
      setRate: () => {},
      play: () =>
        new Promise((done) => {
          if (playing) return done('ok');
          const timer = setTimeout(() => {
            confirmPlay = null;
            done(playing || !ready ? 'ok' : 'blocked');
          }, PLAY_CONFIRM_MS);
          confirmPlay = () => {
            clearTimeout(timer);
            confirmPlay = null;
            done('ok');
          };
          post(CMD.play);
          if (held !== null) {
            target = held;
            post(CMD.seek, held);
            held = null;
          }
        }),
      pause: () => {
        if (playing) time = raw();
        playing = false;
        post(CMD.pause);
      },
      seek: (seconds) => {
        ended = false;
        const to = Math.max(0, duration > 0 ? Math.min(seconds, duration) : seconds);
        time = to;
        timeAt = performance.now();
        snap = 0;
        if (playing) {
          target = to;
          post(CMD.seek, to);
        } else held = to;
      },
      onEvent: (listener) => {
        listeners.add(listener);
      },
      getVolume: () => volume,
      setVolume: (level) => {
        volume = Math.min(1, Math.max(0, level));
        post(CMD.volume, volume);
      },
      isMuted: () => muted,
      setMuted: (on) => {
        muted = on;
        post(CMD.muted, on);
      },
      destroy: () => {
        destroyed = true;
        confirmPlay = null;
        removeEventListener('message', onMessage);
        frame.remove();
      },
    };
    setTimeout(becomeReady, READY_TIMEOUT_MS);
  });
}
