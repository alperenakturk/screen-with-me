import type { Media } from '@swm/shared/protocol';
import type { PlayerAdapter, PlayerEvent } from '@swm/shared/player';
import { createTwitchControl } from '@swm/shared/twitch-player';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

/**
 * Twitch and Kick in their own embed players (cards SRC3, SRC4; `docs/internal/research/competitors/no-extension-sources.md`).
 *
 * - A past broadcast (`{kind:'twitch', video}`) is fully synced and a Twitch live channel (`{kind:'live', site:'twitch'}`)
 *   has its play / pause synced: `player.twitch.tv/?video=v<id>|channel=<name>&parent=<our host>` in an iframe, driven
 *   by the shared state machine `@swm/shared/twitch-player` (the postMessage protocol of Twitch's official embed
 *   script, spoken directly: no third-party script in our page). `parent` is the page's own host name (Twitch refuses
 *   to play anywhere else; it works on workers.dev and on any later domain alike).
 * - A clip (`{kind:'twitch', clip}`) and a Kick live channel have no control API (Twitch documents none for clips; Kick's
 *   player reads only `autoplay` / `muted`): their frame opens with autoplay when the room plays (everyone's clip starts
 *   together, live is live) and closes when it pauses. The adapter simply follows the engine, so it never sees a gap.
 */
export const TWITCH_ORIGIN = 'https://player.twitch.tv';

type StreamMedia = Extract<Media, { kind: 'twitch' } | { kind: 'live' }>;

/** The embed address for a Twitch / Kick item; `autoplay` only where the frame opens when the room plays (clips, Kick). */
export function streamEmbedUrl(media: StreamMedia, parent: string): string {
  if (media.kind === 'live' && media.site === 'kick') return `https://player.kick.com/${encodeURIComponent(media.channel)}?autoplay=true`;
  const params = new URLSearchParams({ parent, autoplay: String(media.kind === 'twitch' && 'clip' in media) });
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
  // Twitch's embed plays only while no part of its frame is hidden (an empty click-through layer over it, a rounded
  // corner clipping it, the rail's edge on the same pixel) and pauses the moment one is: `twitch-on` on the video's
  // place keeps the room's own layers off it (`room.css`).
  const twitch = !(media.kind === 'live' && media.site === 'kick');
  if (twitch) frame.dataset.twitch = '';
  const wrap = twitch ? container.closest('.player-wrap') : null;
  wrap?.classList.add('twitch-on');
  const unmark = () => {
    if (!wrap?.querySelector('iframe.stream-frame[data-twitch]')) wrap?.classList.remove('twitch-on');
  };
  const url = streamEmbedUrl(media, location.hostname);
  if (media.kind === 'twitch' && 'video' in media) return twitchPlayer(frame, url, 'vod', onError, unmark);
  if (media.kind === 'live' && media.site === 'twitch') return twitchPlayer(frame, url, 'live', onError, unmark);
  return Promise.resolve(follower(frame, url, unmark));
}

/** Clips and Kick live channels: the frame plays while the room plays; the reported time is the engine's own. */
function follower(frame: HTMLIFrameElement, url: string, unmark: () => void): PlayerAdapter {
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
    destroy: () => {
      frame.remove();
      unmark();
    },
  };
}

/** A past broadcast (synced) or a Twitch live channel (play / pause synced): the shared state machine on the frame. */
function twitchPlayer(frame: HTMLIFrameElement, url: string, mode: 'vod' | 'live', onError: () => void, unmark: () => void): Promise<PlayerAdapter> {
  frame.src = url;
  const onMessage = (event: MessageEvent) => {
    if (event.origin !== TWITCH_ORIGIN || event.source !== frame.contentWindow) return;
    control.receive(event.data);
  };
  const control = createTwitchControl(
    {
      post: (command, params) => frame.contentWindow?.postMessage({ namespace: 'twitch-embed-player-proxy', eventName: command, params }, TWITCH_ORIGIN),
      now: () => performance.now(),
      onError,
      // A click or tap in Twitch's own frame moves the focus there.
      inFrame: () => document.activeElement === frame,
      onDestroy: () => {
        removeEventListener('message', onMessage);
        frame.remove();
        unmark();
      },
    },
    mode,
  );
  addEventListener('message', onMessage);
  return control.ready;
}
