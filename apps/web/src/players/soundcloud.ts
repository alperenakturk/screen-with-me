import { soundcloudPage } from '@swm/shared/media';
import type { PlayerAdapter, PlayerEvent } from '@swm/shared/player';

/**
 * SoundCloud tracks through SoundCloud's own widget (card SRC3, `docs/internal/research/more-players.md`):
 * `https://w.soundcloud.com/player/?url=<track page>` in an iframe, driven with the postMessage protocol SoundCloud's
 * Widget API (`api.js`) speaks; we talk it directly, no third-party script. Host → widget: a JSON string
 * `{ method, value? }` (`play`, `pause`, `seekTo` ms, `setVolume` 0–100, `getDuration`, `addEventListener` event name).
 * Widget → host: a JSON string `{ widgetId, method, value }`, where `method` is an event (`ready`, `play`, `pause`,
 * `finish`, `seek`, `playProgress` with `{ currentPosition }` ms, `error`) or the name of a getter it answers. The
 * widget's own bar stays (its artwork, waveform and volume). Always 1×: the widget has no speed setting.
 */
export const SOUNDCLOUD_ORIGIN = 'https://w.soundcloud.com';
/** If the widget never says it is ready, the room still goes on (commands are then sent anyway). */
const READY_TIMEOUT_MS = 8000;
/** After "play", wait this long for "play" back before telling the engine the browser blocked autoplay. */
const PLAY_CONFIRM_MS = 4000;
/** QA6 (2): how long the widget's own play / pause / jumps after a track opens or after our command are ignored. */
const SETTLE_MS = 6000;
const EVENTS = ['play', 'pause', 'finish', 'seek', 'playProgress', 'error'];

export function soundcloudEmbedUrl(media: { user: string; track: string; secret?: string }): string {
  const params = new URLSearchParams({
    url: soundcloudPage(media),
    auto_play: 'false',
    visual: 'true',
    hide_related: 'true',
    show_comments: 'false',
    show_reposts: 'false',
    show_teaser: 'false',
    buying: 'false',
    sharing: 'false',
    download: 'false',
    single_active: 'false',
  });
  return `${SOUNDCLOUD_ORIGIN}/player/?${params}`;
}

export function createSoundCloudPlayer(
  container: HTMLElement,
  media: { user: string; track: string; secret?: string },
  onError: (code: number) => void,
): Promise<PlayerAdapter> {
  const frame = document.createElement('iframe');
  frame.src = soundcloudEmbedUrl(media);
  frame.allow = 'autoplay; encrypted-media';
  frame.title = 'SoundCloud';
  frame.className = 'soundcloud-frame';
  container.append(frame);

  const listeners = new Set<(event: PlayerEvent) => void>();
  const emit = (event: PlayerEvent) => listeners.forEach((listener) => listener(event));
  let ready = false;
  let destroyed = false;
  let playing = false;
  let ended = false;
  /** Last reported position in seconds and when it came (it moves on between reports while playing). */
  let time = 0;
  let timeAt = performance.now();
  let duration = 0;
  let muted = false;
  let volume = 100;
  let confirmPlay: (() => void) | null = null;
  const queued: { method: string; value?: unknown }[] = [];

  const send = (method: string, value?: unknown) =>
    frame.contentWindow?.postMessage(JSON.stringify(value === undefined ? { method } : { method, value }), SOUNDCLOUD_ORIGIN);
  const post = (method: string, value?: unknown) => {
    if (destroyed) return;
    if (!ready) queued.push({ method, value });
    else send(method, value);
  };
  const setTime = (value: unknown) => {
    const ms = typeof value === 'object' && value !== null ? (value as { currentPosition?: unknown }).currentPosition : value;
    if (typeof ms === 'number' && Number.isFinite(ms)) {
      time = ms / 1000;
      timeAt = performance.now();
    }
  };

  return new Promise((resolve) => {
    const becomeReady = () => {
      if (ready || destroyed) return;
      ready = true;
      for (const name of EVENTS) send('addEventListener', name);
      send('getDuration');
      for (const { method, value } of queued.splice(0)) send(method, value);
      resolve(adapter);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== SOUNDCLOUD_ORIGIN || event.source !== frame.contentWindow) return;
      let data: unknown = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (typeof data !== 'object' || data === null) return;
      const { method, value } = data as { method?: unknown; value?: unknown };
      switch (method) {
        case 'ready':
          return becomeReady();
        case 'getDuration':
          if (typeof value === 'number' && Number.isFinite(value) && value > 0) duration = value / 1000;
          return;
        case 'playProgress':
          setTime(value);
          // The widget's first progress can come before its "play": count it as playing.
          if (!playing) {
            playing = true;
            ended = false;
            confirmPlay?.();
            emit('play');
          }
          return;
        case 'seek':
          return setTime(value);
        case 'play':
          setTime(value);
          if (duration === 0) send('getDuration');
          if (playing) return;
          playing = true;
          ended = false;
          confirmPlay?.();
          return emit('play');
        case 'pause':
          // Always reported, also after our own "pause": the engine counts the events its commands cause.
          setTime(value);
          playing = false;
          return emit('pause');
        case 'finish':
          if (duration > 0) time = duration;
          timeAt = performance.now();
          playing = false;
          ended = true;
          return;
        case 'error':
          onError(0);
          return;
      }
    };
    addEventListener('message', onMessage);

    const adapter: PlayerAdapter = {
      fineRate: false,
      // A seek gives "seek", never play / pause of its own: a pause is sent at once and a quick play is not swallowed.
      seekNoise: false,
      // Card QA6 (2): after it opens a track and after our seek / play / pause, the widget reports "pause", "play" and
      // old positions of its own for a few seconds (hand tests: "Sam seeked to 0:20", "paused", "played" with nobody
      // touching it). Those are its noise, not the person's.
      settleMs: SETTLE_MS,
      getTime: () => {
        const now = playing ? time + (performance.now() - timeAt) / 1000 : time;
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
          // The widget says nothing when the browser refuses to start it: no "play" back in time = blocked.
          const timer = setTimeout(() => {
            confirmPlay = null;
            done(playing || !ready ? 'ok' : 'blocked');
          }, PLAY_CONFIRM_MS);
          confirmPlay = () => {
            clearTimeout(timer);
            confirmPlay = null;
            done('ok');
          };
          post('play');
        }),
      pause: () => {
        if (playing) time = adapter.getTime();
        playing = false;
        post('pause');
      },
      seek: (seconds) => {
        ended = false;
        time = Math.max(0, duration > 0 ? Math.min(seconds, duration) : seconds);
        timeAt = performance.now();
        post('seekTo', Math.round(time * 1000));
      },
      onEvent: (listener) => {
        listeners.add(listener);
      },
      getVolume: () => volume / 100,
      setVolume: (level) => {
        volume = Math.round(Math.min(1, Math.max(0, level)) * 100);
        if (!muted) post('setVolume', volume);
      },
      isMuted: () => muted,
      setMuted: (on) => {
        muted = on;
        post('setVolume', on ? 0 : volume);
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
