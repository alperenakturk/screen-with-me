// hls.js ships one type file for both builds; the light build (no subtitles, no DRM, no alternate audio) has the same API.
declare module 'hls.js/light' {
  export { default } from 'hls.js';
}
