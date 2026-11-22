import Hls from 'hls.js/light';

/**
 * HLS streams (`.m3u8`, card SRC3) in browsers that don't play them by themselves (Chrome, Edge, Firefox on a
 * computer; Safari and iOS do): hls.js (Apache-2.0, `third-party-notices.txt`) feeds the stream into the same `<video>`
 * the html5 player made, so the engine syncs it like any video file. A lazy chunk: only a room that plays an HLS link
 * downloads it. The stream's host must allow other sites to read it (CORS); hls.js fetches its playlist and pieces
 * itself (CSP `connect-src https:`). No worker (`worker-src 'self'` has no `blob:`).
 */
export function attachHls(video: HTMLVideoElement, url: string, onError: () => void): () => void {
  if (!Hls.isSupported()) {
    onError();
    return () => {};
  }
  const hls = new Hls({ enableWorker: false });
  hls.on(Hls.Events.ERROR, (_event, data) => {
    if (data.fatal) onError();
  });
  hls.loadSource(url);
  hls.attachMedia(video);
  return () => hls.destroy();
}
