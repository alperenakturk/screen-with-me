import type { PlayerAdapter, PlayerEvent } from '@swm/shared/player';
import { AUDIO_POSTER } from './html5.ts';

/**
 * A web radio station (card SRC3): its live stream in a `<video>` that shows the music card (`AUDIO_POSTER`). A live
 * stream has nothing to seek, so the room syncs only "on" and "off": playing opens the stream fresh (the live edge),
 * pausing closes it. The time reported is the engine's own (it never sees a gap, never seeks). The browser's own
 * controls stay: a press on its ⏸ / ▶ pauses or plays the room, like any video.
 */
export function createRadioPlayer(container: HTMLElement, url: string, onError: () => void): PlayerAdapter {
  const audio = document.createElement('video');
  audio.poster = AUDIO_POSTER;
  audio.className = 'audio-cover radio-stream';
  audio.controls = true;
  audio.playsInline = true;
  audio.preload = 'none';
  audio.setAttribute('controlslist', 'nofullscreen noplaybackrate');
  container.append(audio);

  const listeners = new Set<(event: PlayerEvent) => void>();
  let playing = false;
  let time = 0;
  let timeAt = performance.now();
  const getTime = () => (playing ? time + (performance.now() - timeAt) / 1000 : time);
  const setPlaying = (on: boolean) => {
    if (on === playing) return false;
    time = getTime();
    timeAt = performance.now();
    playing = on;
    return true;
  };
  const emit = (event: PlayerEvent) => listeners.forEach((listener) => listener(event));
  // A press on the browser's own controls: the room follows. Our own commands report their event themselves (the
  // engine counts the events its commands cause), so the element's echo of them is not reported twice.
  audio.addEventListener('play', () => {
    if (setPlaying(true)) emit('play');
  });
  audio.addEventListener('pause', () => {
    // Reopening the stream makes the browser say "pause" with nothing loaded yet: that is not a person's press.
    if (audio.readyState === HTMLMediaElement.HAVE_NOTHING) return;
    if (setPlaying(false)) emit('pause');
  });
  audio.addEventListener('error', () => {
    if (audio.getAttribute('src')) onError();
  });

  return {
    fineRate: false,
    getTime,
    getDuration: () => 0,
    isPaused: () => !playing,
    isEnded: () => false,
    getRate: () => 1,
    setRate: () => {},
    play: async () => {
      if (setPlaying(true)) emit('play');
      // Fresh each time: a stream paused for a while would play old sound first.
      if (!audio.getAttribute('src') || audio.paused) audio.src = url;
      try {
        await audio.play();
        return 'ok';
      } catch (error) {
        if ((error as DOMException | null)?.name === 'NotAllowedError') {
          playing = false;
          return 'blocked';
        }
        return 'ok';
      }
    },
    pause: () => {
      if (setPlaying(false)) emit('pause');
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    },
    seek: (seconds) => {
      time = Math.max(0, seconds);
      timeAt = performance.now();
    },
    onEvent: (listener) => {
      listeners.add(listener);
    },
    getVolume: () => audio.volume,
    setVolume: (volume) => (audio.volume = Math.min(1, Math.max(0, volume))),
    isMuted: () => audio.muted,
    setMuted: (muted) => (audio.muted = muted),
    destroy: () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      container.replaceChildren();
    },
  };
}
