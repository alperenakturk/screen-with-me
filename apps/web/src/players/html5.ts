import type { PlayerAdapter } from '@swm/shared/player';
import { isAudioFileUrl, isHlsUrl } from '@swm/shared/media';
import { loadChunk } from '../ui/lazy.ts';
import { wrapVideoElement } from '@swm/shared/video-element';

/**
 * An audio file with no cover art of its own (card SRC3: a pasted `.mp3`, `.flac` …) shows this card instead of a
 * black video box: a night-gold music note on the room's dark background (`public/audio-poster.svg`).
 */
export const AUDIO_POSTER = '/audio-poster.svg';

/** Doğrudan video linkleri (.mp4, .webm) için tarayıcının kendi oynatıcısı. */
export function createHtml5Player(container: HTMLElement, url: string, onError: () => void, poster?: string): PlayerAdapter {
  const video = document.createElement('video');
  // Card SRC3: an HLS stream plays by itself in Safari / iOS; elsewhere hls.js (a lazy chunk) feeds it in.
  let stopHls: (() => void) | null = null;
  let gone = false;
  if (isHlsUrl(url) && !video.canPlayType('application/vnd.apple.mpegurl')) {
    void loadChunk(() => import('./hls.ts')).then((hls) => {
      if (!hls) return onError();
      if (!gone) stopHls = hls.attachHls(video, url, onError);
    });
  } else video.src = url;
  // An audio file with cover art (card P2's podcast episodes, taken out by card UI6d; an old queue may still hold one)
  // shows it instead of a black box.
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
    // An audio file has no picture (videoWidth 0): null, the room keeps 16:9 for its cover.
    getAspect: () => (video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : null),
    destroy: () => {
      gone = true;
      stopHls?.();
      adapter.release();
      video.removeAttribute('src');
      video.load();
      container.replaceChildren();
    },
  };
}
