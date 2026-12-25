/**
 * The page around YouTube's player. It is part of the app, not loaded from anywhere, so nobody can change it on the way.
 * YouTube wants to know which app shows its video: the page's address is `https://<app id>` (youtube-view.tsx).
 */
export interface PageOptions { videoId: string; start: number; key: string; appId: string }

export const VIDEO_ID = /^[\w-]{11}$/;
/** Many years, because a live channel counts from its start. */
export const MAX_SECONDS = 1e9;
/** A video that shows no picture for this long is not warmed up any further; the site waits as long. */
const WARM_MS = 8000;
const HUSH_MS = 2000;
/** So close to the start going back is not worth it. */
const NEAR_MS = 150;

/** Our page's key is only in this script: other frames cannot read it, and a page that replaces ours does not have it. */
export function playerPage({ videoId, start, key, appId }: PageOptions): string {
  if (typeof videoId !== 'string' || !VIDEO_ID.test(videoId)) throw new Error('not a video id');
  if (typeof start !== 'number' || !(start >= 0 && start <= MAX_SECONDS)) throw new Error('not a start time');
  if (!/^[0-9a-f]{32}$/.test(key)) throw new Error('not a page key');
  if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/.test(appId)) throw new Error('not an app id');
  const policy = [
    "default-src 'none'",
    `script-src 'nonce-${key}' https://www.youtube.com`,
    `style-src 'nonce-${key}'`,
    'frame-src https://www.youtube-nocookie.com https://www.youtube.com',
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  return `<!doctype html>
<html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style nonce="${key}">html, body { margin: 0; height: 100%; background: #000; overflow: hidden } iframe { display: block; border: 0; width: 100%; height: 100% }</style>
</head><body><div id="player"></div>
<script nonce="${key}">
(() => {
  const bridge = window.ReactNativeWebView;
  const send = (message) => bridge.postMessage(JSON.stringify({ key: '${key}', ...message }));
  let player = null;
  let wanted = ${JSON.stringify(videoId)};
  let early = null;
  let plays = false;
  let done = 0;
  let quietUntil = 0;
  // Another video was asked for, and what is to be seen is still the one before.
  let old = false;
  // Warming up: YouTube loads nothing before a video plays, so it plays without sound up to its first picture, goes back
  // and waits. That is nobody's play or pause: until somebody plays it, it still counts as only ready (5). Where the time
  // of the start is known ("until") and has come, it does not go back but simply plays on.
  let warming = null;
  let warm = false;
  let cooling = false;
  let soundAt = 0;
  let silentUntil = 0;
  const state = () => { const real = player.getPlayerState(); return warm && real !== 0 ? 5 : real; };
  // The sound is back, whatever comes next.
  const endWarming = () => {
    if (!warming) return;
    clearTimeout(warming.over);
    if (!warming.muted) { soundAt = Date.now(); player.unMute(); }
    warming = null;
  };
  const cool = () => {
    if (!warming) return;
    const { at } = warming;
    if (warming.until && Date.now() > warming.until - ${NEAR_MS}) return goOn();
    endWarming();
    warm = cooling = true;
    quietUntil = 0;
    player.pauseVideo();
    player.seekTo(at, true);
    report();
  };
  // Up to a moment early; the app hears of it at the start, or it would take it for a video that should still stand.
  const goOn = () => {
    if (!warming) return;
    silentUntil = warming.until;
    endWarming();
    quietUntil = 0;
    plays = true;
    player.playVideo();
    if (Date.now() < silentUntil) setTimeout(report, silentUntil - Date.now()); else report();
  };
  const warmUp = (at, until, begin) => {
    // YouTube still says "muted" for a moment after it was given the sound back.
    const muted = Date.now() - soundAt > ${HUSH_MS} && player.isMuted();
    warming = { at, until, muted, ticks: 0, over: setTimeout(until ? goOn : cool, until ? Math.max(0, until - Date.now()) : ${WARM_MS}) };
    if (!muted) player.mute();
    begin();
  };
  const shows = () => { const named = /[?&]v=([\\w-]{11})(?:&|#|$)/.exec(player.getVideoUrl() || ''); return named ? named[1] : wanted; };
  const report = () => {
    if (!player || warming || Date.now() < Math.max(quietUntil, silentUntil)) return;
    send({ t: 'state', video: shows(), state: state(), time: Math.max(0, player.getCurrentTime() || 0), duration: Math.max(0, player.getDuration() || 0), rate: player.getPlaybackRate() || 1, loaded: Math.min(1, Math.max(0, player.getVideoLoadedFraction() || 0)), at: Date.now(), done });
  };
  // Without "play" it only gets the video ready: the room is paused, or starts it in a moment.
  // Right after it YouTube still tells how the video before stood, so nothing is said until something changes.
  const show = ({ play, until, ...video }) => {
    endWarming();
    warm = false;
    silentUntil = 0;
    plays = play;
    quietUntil = Date.now() + 1000;
    old = true;
    if (play) player.loadVideoById(video);
    else if (until > Date.now()) warmUp(video.startSeconds, until, () => player.loadVideoById(video));
    else player.cueVideoById(video);
  };
  const changed = ({ data }) => {
    quietUntil = 0;
    if (old && data !== 0 && data !== 2 && shows() === wanted) { old = false; send({ t: 'opens', video: wanted }); }
    // The video before may still have its last word.
    if (warming) { if (data === 1 && shows() === wanted) cool(); return; }
    // The picture may move on for a moment after it was told to stop; the next time it moves somebody has pressed play.
    if (warm && data === 2) cooling = false;
    if (warm && (data === 0 || (data === 1 && !cooling))) warm = false;
    if (warm) return report();
    if (data === 1) plays = true;
    if (data === 2 || data === 0) plays = false;
    report();
  };
  window.onYouTubeIframeAPIReady = () => {
    const made = new YT.Player('player', {
      host: 'https://www.youtube-nocookie.com',
      videoId: wanted,
      width: '100%',
      height: '100%',
      playerVars: { playsinline: 1, rel: 0, fs: 0, controls: 1, iv_load_policy: 3, start: ${Math.floor(start)}, origin: location.origin },
      events: {
        onReady: () => {
          player = made;
          send({ t: 'ready' });
          if (early) show(early);
          report();
        },
        onStateChange: changed,
        onPlaybackRateChange: report,
        onError: (event) => { endWarming(); send({ t: 'error', code: event.data, done }); },
        onAutoplayBlocked: () => { if (warming) cool(); else send({ t: 'blocked' }); },
      },
    });
  };
  let quarter = 0;
  setInterval(() => {
    if (!player) return;
    // YouTube sometimes drops a play that comes right after it got ready.
    if (warming && ++warming.ticks % 3 === 0 && [-1, 5].includes(player.getPlayerState())) player.playVideo();
    // It must stand while it waits: told again until it does.
    if (warm && cooling && player.getPlayerState() === 1) player.pauseVideo();
    if (state() === 1 || ++quarter % 4 === 0) report();
  }, 250);
  const commands = {
    play: () => { if (player) { endWarming(); warm = false; plays = true; player.playVideo(); } },
    pause: () => { plays = false; if (early) early.play = early.until = 0; if (warming) { warming.until = 0; cool(); } else if (player) player.pauseVideo(); },
    prime: () => {
      if (!player || warming || warm || ![-1, 5].includes(player.getPlayerState())) return;
      warmUp(player.getCurrentTime() || 0, 0, () => player.playVideo());
    },
    seek: (seconds) => {
      if (!player) return;
      if (warming || warm) return show({ videoId: wanted, startSeconds: seconds, play: false });
      // YouTube starts a video that only stands ready, or is over, when it is told to jump. Ours waits at the new place.
      if (plays || [1, 2, 3].includes(player.getPlayerState())) player.seekTo(seconds, true);
      else show({ videoId: wanted, startSeconds: seconds, play: false });
    },
    rate: (rate) => player && player.setPlaybackRate(rate),
    // Asked for before YouTube is ready, the newest one is kept until it is.
    load: (id, startSeconds, play, until) => {
      wanted = id;
      early = { videoId: id, startSeconds, play, until };
      if (player) show(early);
    },
  };
  // Each has its number and is answered with it, so the app can tell a word from before its last command.
  window.app = Object.fromEntries(Object.entries(commands).map(([name, run]) => [name, (nr, ...given) => { done = nr; run(...given); report(); }]));
})();
</script>
<script nonce="${key}" src="https://www.youtube.com/iframe_api"></script>
</body></html>`;
}
