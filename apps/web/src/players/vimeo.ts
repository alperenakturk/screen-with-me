import type { PlayerAdapter, PlayerEvent } from '@swm/shared/player';
import { parseVimeoMessage, vimeoCommand, vimeoPlayFailure } from '@swm/shared/vimeo-protocol';

/**
 * Vimeo videos through Vimeo's own embed player (card P1, `docs/internal/research/more-players.md`):
 * `https://player.vimeo.com/video/<id>?h=<hash>` in an iframe, driven with the postMessage protocol Vimeo's player.js
 * SDK speaks (we talk it directly, no third-party script; the wire format is `@swm/shared/vimeo-protocol`). Host →
 * player: `play`, `pause`, `setCurrentTime` seconds, `setMuted`, `getDuration`, `addEventListener` event name, `ping`.
 * Player → host: ready (`{ event: 'ready' }` or the answer to `ping`), `{ event, data }` for the events we asked for
 * (`play` / `playing`, `pause`, `ended`, `timeupdate` / `seeked` with `{ seconds, duration }`, `error` with
 * `{ name, message, method? }`), and `{ method, value }` answers.
 *
 * Card SRC3-fix1 (owner, Vimeo on live showed "Your browser blocked autoplay" every time): only the browser's real
 * refusal (`NotAllowedError`) counts as blocked, like YouTube's `onAutoplayBlocked`. A play that is slow to come back
 * (Vimeo loads the video on its first play) is not a refusal any more: the sync engine asks again while it waits. Vimeo's own bar stays (quality, captions, its volume). Always 1×: speed only works on
 * videos from paid Vimeo accounts. `dnt=1`: Vimeo sets no tracking cookies for our viewers.
 */
export const VIMEO_ORIGIN = 'https://player.vimeo.com';
/** If the player never says it is ready, the room still goes on (commands are then sent anyway). */
const READY_TIMEOUT_MS = 8000;
/**
 * After "play", wait this long for "play" back; then the promise settles 'ok' anyway (the engine retries a player that
 * still stands). Never 'blocked' on time alone: that was the SRC3 bug.
 */
const PLAY_CONFIRM_MS = 4000;
const EVENTS = ['play', 'playing', 'pause', 'ended', 'timeupdate', 'seeked', 'error', 'volumechange'];

export function vimeoEmbedUrl(id: string, hash?: string): string {
  const params = new URLSearchParams({
    ...(hash ? { h: hash } : {}),
    dnt: '1',
    autoplay: '0',
    playsinline: '1',
    title: '0',
    byline: '0',
    portrait: '0',
    pip: '0',
  });
  return `${VIMEO_ORIGIN}/video/${encodeURIComponent(id)}?${params}`;
}

export function createVimeoPlayer(container: HTMLElement, id: string, hash: string | undefined, onError: (code: number) => void): Promise<PlayerAdapter> {
  const frame = document.createElement('iframe');
  frame.src = vimeoEmbedUrl(id, hash);
  // No "fullscreen" here: the room's own fullscreen holds the video, the chat and the rail together.
  frame.allow = 'autoplay; encrypted-media';
  frame.title = 'Vimeo';
  frame.className = 'vimeo-frame';
  container.append(frame);

  const listeners = new Set<(event: PlayerEvent) => void>();
  const emit = (event: PlayerEvent) => listeners.forEach((listener) => listener(event));
  let ready = false;
  let destroyed = false;
  let playing = false;
  let ended = false;
  /** Last reported position and when it came (the position moves on between reports while playing). */
  let time = 0;
  let timeAt = performance.now();
  let duration = 0;
  let muted = false;
  /** Card SRC3-fix1 part 3: the picture's size (`getVideoWidth` / `getVideoHeight` answers), 0 while unknown. */
  let videoWidth = 0;
  let videoHeight = 0;
  const askSize = () => {
    send('getVideoWidth');
    send('getVideoHeight');
  };
  /** The pending play's answer (`play()` waits for "play" back or a refusal). */
  let settle: ((result: 'ok' | 'blocked') => void) | null = null;
  /** `timeupdate`s in a row that moved forward while we thought the video stood (see "timeupdate"). */
  let advances = 0;
  const queued: { method: string; value?: unknown }[] = [];

  const send = (method: string, value?: unknown) => frame.contentWindow?.postMessage(vimeoCommand(method, value), VIMEO_ORIGIN);
  const post = (method: string, value?: unknown) => {
    if (destroyed) return;
    if (!ready) queued.push({ method, value });
    else send(method, value);
  };
  const setTime = (seconds: unknown, total?: unknown) => {
    if (typeof seconds === 'number' && Number.isFinite(seconds)) {
      time = seconds;
      timeAt = performance.now();
    }
    if (typeof total === 'number' && Number.isFinite(total) && total > 0) duration = total;
  };

  return new Promise((resolve) => {
    const becomeReady = () => {
      if (ready || destroyed) return;
      ready = true;
      for (const name of EVENTS) send('addEventListener', name);
      send('getDuration');
      askSize();
      for (const { method, value } of queued.splice(0)) send(method, value);
      resolve(adapter);
    };
    const started = () => {
      advances = 0;
      ended = false;
      if (!videoWidth || !videoHeight) askSize(); // Some embeds only know the size once the video loaded.
      settle?.('ok');
      settle = null;
      if (playing) return;
      playing = true;
      emit('play');
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== VIMEO_ORIGIN || event.source !== frame.contentWindow) return;
      const message = parseVimeoMessage(event.data);
      if (message === null) return;
      if (message.kind === 'ready') return becomeReady();
      if (message.kind === 'answer') {
        const value = typeof message.value === 'number' && Number.isFinite(message.value) && message.value > 0 ? message.value : 0;
        if (message.method === 'getDuration') setTime(undefined, message.value);
        else if (message.method === 'getVideoWidth') videoWidth = value;
        else if (message.method === 'getVideoHeight') videoHeight = value;
        return;
      }
      const { info } = message;
      switch (message.name) {
        case 'timeupdate': {
          const before = time;
          setTime(info.seconds, info.duration);
          // The video keeps moving forward but we never heard "play" (it came before we listened, or got lost): it
          // plays. Three steps in a row, so a last report trailing our own pause is never taken for a play.
          const step = typeof info.seconds === 'number' ? info.seconds - before : 0;
          advances = !playing && step > 0.05 && step < 2 ? advances + 1 : 0;
          if (advances >= 3) started();
          return;
        }
        case 'seeked':
          return setTime(info.seconds, info.duration);
        case 'play':
        case 'playing':
          setTime(info.seconds, info.duration);
          return started();
        case 'pause':
          // The time stands still while paused: fix it where the player says it is.
          // Always reported, also after our own "pause": the engine counts the events its commands cause.
          setTime(info.seconds, info.duration);
          playing = false;
          return emit('pause');
        case 'ended':
          setTime(info.seconds ?? duration, info.duration);
          playing = false;
          ended = true;
          return;
        case 'volumechange':
          if (typeof info.muted === 'boolean') muted = info.muted;
          else if (typeof info.volume === 'number') muted = info.volume === 0;
          return;
        case 'error': {
          if (info.method === 'play' || info.name === 'NotAllowedError') {
            const failure = vimeoPlayFailure(info);
            // Only the browser's refusal shows "Start watching"; anything else is asked again by the engine.
            settle?.(failure === 'blocked' ? 'blocked' : 'ok');
            settle = null;
            if (failure === 'error') onError(0);
            return;
          }
          if (info.method) return; // Another command it could not do (e.g. a seek past the end): nothing to show.
          onError(0);
          return;
        }
      }
    };
    addEventListener('message', onMessage);

    const adapter: PlayerAdapter = {
      fineRate: false,
      // A seek gives `seeking` / `seeked`, never play / pause of its own (unlike YouTube), so a pause is sent at once
      // and a quick play right after a seek is not swallowed. The owner's real check confirms it.
      seekNoise: false,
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
          settle?.('ok'); // An older play still waiting: this one takes over.
          let timer: ReturnType<typeof setTimeout> | undefined;
          const finish = (result: 'ok' | 'blocked') => {
            clearTimeout(timer);
            if (settle === finish) settle = null;
            done(result);
          };
          timer = setTimeout(() => finish('ok'), PLAY_CONFIRM_MS);
          settle = finish;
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
        post('setCurrentTime', time);
      },
      onEvent: (listener) => {
        listeners.add(listener);
      },
      getAspect: () => (videoWidth > 0 && videoHeight > 0 ? videoWidth / videoHeight : null),
      isMuted: () => muted,
      setMuted: (on) => {
        muted = on;
        post('setMuted', on);
      },
      destroy: () => {
        destroyed = true;
        settle?.('ok');
        settle = null;
        removeEventListener('message', onMessage);
        frame.remove();
      },
    };
    // player.js asks a frame that loaded before it listened with "ping"; we listen first, but ask anyway.
    frame.addEventListener('load', () => {
      if (!ready) send('ping');
    });
    setTimeout(becomeReady, READY_TIMEOUT_MS);
  });
}
