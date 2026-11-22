import type { PlayerAdapter } from '@swm/shared/player';
import { isAudioFileUrl } from '@swm/shared/media';
import { wrapVideoElement } from '@swm/shared/video-element';

/**
 * An audio file with no cover art of its own (card SRC3: a pasted `.mp3`, `.flac` …) shows this card instead of a
 * black video box: a night-gold music note on the room's dark background.
 */
export const AUDIO_POSTER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#14141c"/>' +
      '<path transform="translate(26.5 13.5) scale(.7)" d="M88 22v34.5a9 9 0 1 1-4-7.5V30l-18 4v28.5a9 9 0 1 1-4-7.5V30z" fill="#f2c14e"/></svg>',
  );

/** Doğrudan video linkleri (.mp4, .webm) için tarayıcının kendi oynatıcısı. */
export function createHtml5Player(container: HTMLElement, url: string, onError: () => void, poster?: string): PlayerAdapter {
  const video = document.createElement('video');
  video.src = url;
  // A podcast episode (card P2): an audio file shows its cover art instead of a black box.
  if (poster) {
    video.poster = poster;
    video.classList.add('audio-cover');
  } else if (isAudioFileUrl(url)) {
    video.poster = AUDIO_POSTER;
    video.classList.add('audio-cover');
  }
  // Option A (0.9.91.1): the browser's own controls are the remote again; our buttons sit under the video and in the
  // fullscreen dock.
  video.controls = true;
  video.playsInline = true;
  video.preload = 'auto';
  // Tarayıcının kendi tam ekranı yerine bizimki kullanılsın (emojiler ve kontroller orada görünür).
  video.setAttribute('controlslist', 'nofullscreen');
  video.addEventListener('error', onError);
  container.append(video);

  const adapter = wrapVideoElement(video);
  return {
    ...adapter,
    getVolume: () => video.volume,
    setVolume: (volume) => (video.volume = Math.min(1, Math.max(0, volume))),
    isMuted: () => video.muted,
    setMuted: (muted) => (video.muted = muted),
    destroy: () => {
      adapter.release();
      video.removeAttribute('src');
      video.load();
      container.replaceChildren();
    },
  };
}
