import type { PlayerAdapter, PlayerEvent } from '@swm/shared/player';

let apiReady: Promise<void> | null = null;

/**
 * Loads YouTube's official player API once, only when a YouTube video is about to play (card 6a: a room page with
 * nothing from YouTube on it makes no request to YouTube).
 */
export function loadYouTubeApi(): Promise<void> {
  if ('YT' in window && typeof YT.Player === 'function') return Promise.resolve();
  apiReady ??= new Promise<void>((resolve, reject) => {
    const w = window as unknown as { onYouTubeIframeAPIReady?: () => void };
    const previous = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      apiReady = null;
      reject(new Error('YouTube API could not be loaded'));
    };
    document.head.append(script);
  });
  return apiReady;
}

/** Oynat dedikten sonra en fazla bu kadar "engellendi" haberi beklenir. */
const PLAY_CONFIRM_MS = 5000;
/** Card VS1: a prime (muted load, see `prime`) gives up after this long. */
const PRIME_MAX_MS = 8000;
/**
 * Card VS1: YouTube sometimes drops a play sent right after `onReady` or a seek (it stays UNSTARTED / CUED, no error):
 * a play that has not even begun to load after this long is sent again.
 */
const PLAY_RESEND_MS = 800;

export async function createYouTubePlayer(
  container: HTMLElement,
  videoId: string,
  onError: (code: number) => void,
): Promise<PlayerAdapter> {
  await loadYouTubeApi();
  const host = document.createElement('div');
  container.append(host);
  const listeners = new Set<(event: PlayerEvent) => void>();
  const emit = (event: PlayerEvent) => listeners.forEach((listener) => listener(event));

  return new Promise((resolve) => {
    // Oynatıcıdan en son ne istendi: oynamak mı, durmak mı?
    // YouTube "oynat"tan sonra bir süre yükleniyor (UNSTARTED/BUFFERING) durumunda
    // kalır. Bu arada videonun oynuyor mu duraklatılmış mı sayılacağına bu karar verir:
    // - Biz oynat dediysek yükleme "oynuyor" sayılır; motor tekrar tekrar oynat demez.
    // - Kullanıcı duraklatmışken başlayan yükleme (örn. ileri sarma) "duraklatılmış" sayılır.
    let wantsToPlay = false;
    let destroyed = false;
    let shown = videoId;
    /**
     * Card SYNC5: where a video that has not played yet stands (`place`). YouTube tells a new place late, and 0 for a
     * moment when it is then told to play, which would look like somebody's jump to the start.
     */
    let standsAt: number | null = null;
    let played = false;
    let onBlocked: (() => void) | null = null;
    /** Card VS1: a prime is running (muted play until the first frame, then back to the start, paused). */
    let priming: { at: number; muted: boolean; done: () => void; timer: ReturnType<typeof setTimeout>; resend: ReturnType<typeof setInterval> } | null = null;
    /** Not loading at all yet (a dropped play leaves it here). */
    const idle = () => state() === YT.PlayerState.UNSTARTED || state() === YT.PlayerState.CUED;
    /** The PAUSED that ends a prime is ours too. */
    let quietPause = 0;
    /** `hold`: stop where it started (paused); otherwise a real play takes over and it keeps going. */
    const endPrime = (hold: boolean) => {
      const p = priming;
      if (!p) return;
      priming = null;
      clearTimeout(p.timer);
      clearInterval(p.resend);
      if (hold) {
        quietPause = state() !== YT.PlayerState.PAUSED ? Date.now() + 1500 : 0;
        player.pauseVideo();
        player.seekTo(p.at, true);
      }
      if (!p.muted) player.unMute();
      p.done();
    };

    const player: YT.Player = new YT.Player(host, {
      // Privacy-enhanced mode (card 6a, security review 2 H2): the player comes from youtube-nocookie.com, so YouTube
      // stores nothing in the browser until the person plays the video.
      host: 'https://www.youtube-nocookie.com',
      videoId,
      width: '100%',
      height: '100%',
      // Option A (owner's choice, 0.9.91.1): YouTube's own bar is back (quality, caption language, chapters…); our
      // buttons live in the toolbar under the video and, in fullscreen, in the dock on the right. Since 0.9.91.18
      // Shorts too (YouTube's rules: nothing of ours in front of its player; scrolling works around the video).
      // `fs: 0`: YouTube's own fullscreen would show the bare video without the room; ours is the ⛶ under the video.
      playerVars: { playsinline: 1, rel: 0, fs: 0, controls: 1, iv_load_policy: 3 },
      events: {
        onReady: () => resolve(adapter),
        onStateChange: (event) => {
          // Card VS1: while priming, YouTube's own play / pause are ours, not the person's.
          if (priming) {
            if (event.data === YT.PlayerState.PLAYING) endPrime(true);
            return;
          }
          const quiet = Date.now() < quietPause;
          quietPause = 0;
          if (quiet && event.data === YT.PlayerState.PAUSED) return;
          if (event.data === YT.PlayerState.PLAYING) {
            standsAt = null;
            played = true;
            wantsToPlay = true;
            emit('play');
          } else if (event.data === YT.PlayerState.PAUSED) {
            wantsToPlay = false;
            emit('pause');
          } else if (event.data === YT.PlayerState.ENDED) {
            wantsToPlay = false;
          }
        },
        onPlaybackRateChange: () => emit('ratechange'),
        onError: (event) => onError(event.data),
        // Tarayıcı sesli otomatik oynatmayı gerçekten engellediğinde YouTube bunu söyler.
        onAutoplayBlocked: () => {
          wantsToPlay = false;
          onBlocked?.();
        },
      } as YT.Events,
    });

    const state = () => player.getPlayerState();
    let captionsOn = false;
    /** Not part of the typed API, but stable for years: which modules (captions) this video offers. */
    const options = () => ((player as unknown as { getOptions?: () => string[] }).getOptions?.() ?? []) as string[];
    const videoData = () => (player as unknown as { getVideoData?: () => { isLive?: boolean } | undefined }).getVideoData?.();
    const modules = player as unknown as { loadModule?: (name: string) => void; unloadModule?: (name: string) => void };

    const adapter: PlayerAdapter = {
      fineRate: false,
      // Card SYNC2: a live stream has nothing ahead to hurry to. Which video is live is not in YouTube's documents
      // (`isLive`); at the live edge the time is past the length, which says so too.
      mayNudge: () => state() === YT.PlayerState.PLAYING && !videoData()?.isLive && player.getCurrentTime() < player.getDuration(),
      seekNoise: true,
      // Card SYNC3: a press inside YouTube's frame counts for the page around it (measured: mouse and keys yes, YouTube's
      // own pause no). It lasts about 5 s in Chrome.
      pressed: () => navigator.userActivation?.isActive === true,
      getTime: () => standsAt ?? player.getCurrentTime(),
      getDuration: () => player.getDuration() || 0,
      isPaused: () => {
        if (priming) return true;
        const current = state();
        if (current === YT.PlayerState.PLAYING) return false;
        if (current === YT.PlayerState.PAUSED || current === YT.PlayerState.ENDED) return true;
        return !wantsToPlay;
      },
      isEnded: () => state() === YT.PlayerState.ENDED,
      // Yüklenen kısım, şu anki konumun en az 2 saniye ötesine geçtiyse hazır.
      canPlayThrough: () =>
        state() === YT.PlayerState.PLAYING ||
        player.getVideoLoadedFraction() * (player.getDuration() || 0) - player.getCurrentTime() > 2,
      getRate: () => player.getPlaybackRate(),
      play() {
        // A real play during a prime: the prime has done its job (the video is loading), play from here.
        if (priming) endPrime(false);
        wantsToPlay = true;
        player.playVideo();
        // Sadece YouTube "engellendi" derse engellenmiş sayılır. Yükleme uzun sürse
        // bile yanlış alarm verilmez; video başlayınca ya da süre dolunca 'ok' döner.
        return new Promise((done) => {
          const started = Date.now();
          const finish = (result: 'ok' | 'blocked') => {
            clearInterval(timer);
            onBlocked = null;
            done(result);
          };
          onBlocked = () => finish('blocked');
          let resent = false;
          const timer = setInterval(() => {
            // Oynatıcı bu arada kapatıldıysa yoklamayı bırak.
            if (destroyed || state() === YT.PlayerState.PLAYING || Date.now() - started > PLAY_CONFIRM_MS) return finish('ok');
            if (!resent && wantsToPlay && Date.now() - started > PLAY_RESEND_MS && idle()) {
              resent = true;
              player.playVideo();
            }
          }, 200);
        });
      },
      pause: () => {
        wantsToPlay = false;
        if (priming) return;
        player.pauseVideo();
      },
      prime: () =>
        new Promise<void>((done) => {
          const current = state();
          // Only a video that has not started loading yet needs it (a played or paused one has its buffer).
          if (destroyed || priming || (current !== YT.PlayerState.UNSTARTED && current !== YT.PlayerState.CUED)) return done();
          const muted = player.isMuted();
          priming = {
            // Just put in place (`place`): YouTube still tells the old time for a moment.
            at: standsAt ?? player.getCurrentTime(),
            muted,
            done,
            timer: setTimeout(() => endPrime(true), PRIME_MAX_MS),
            resend: setInterval(() => idle() && player.playVideo(), PLAY_RESEND_MS),
          };
          // Muted, so the browser always allows it and nobody hears the first frames.
          if (!muted) player.mute();
          player.playVideo();
        }),
      seek: (seconds) => {
        if (standsAt !== null) standsAt = seconds;
        player.seekTo(seconds, true);
      },
      place: (seconds) => {
        // Loading although we never told it to: somebody has pressed YouTube's own button already, so it starts, from there.
        const pressed = !played && state() === YT.PlayerState.BUFFERING;
        if (priming || wantsToPlay || !(pressed || idle())) return false;
        standsAt = seconds;
        if (pressed) player.seekTo(seconds, true);
        else player.cueVideoById({ videoId: shown, startSeconds: seconds });
        return true;
      },
      setRate: (rate) => player.setPlaybackRate(rate),
      load: (id) =>
        new Promise<void>((done) => {
          endPrime(false);
          wantsToPlay = false;
          captionsOn = false;
          shown = id;
          standsAt = null;
          played = false;
          player.cueVideoById(id);
          const started = Date.now();
          const timer = setInterval(() => {
            if (destroyed || state() === YT.PlayerState.CUED || Date.now() - started > 4000) {
              clearInterval(timer);
              done();
            }
          }, 50);
        }),
      getVolume: () => player.getVolume() / 100,
      setVolume: (volume) => player.setVolume(Math.round(Math.min(1, Math.max(0, volume)) * 100)),
      isMuted: () => player.isMuted(),
      setMuted: (muted) => (muted ? player.mute() : player.unMute()),
      captions: () => (options().some((name) => name === 'captions' || name === 'cc') ? captionsOn : null),
      setCaptions: (on) => {
        captionsOn = on;
        if (on) modules.loadModule?.('captions');
        else modules.unloadModule?.('captions');
      },
      onEvent: (listener) => listeners.add(listener),
      destroy: () => {
        destroyed = true;
        if (priming) {
          clearTimeout(priming.timer);
          clearInterval(priming.resend);
          priming.done();
          priming = null;
        }
        listeners.clear();
        player.destroy();
        container.replaceChildren();
      },
    };
  });
}
