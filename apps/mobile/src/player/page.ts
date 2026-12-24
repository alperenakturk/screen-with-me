/**
 * The page around YouTube's player. It is part of the app, not loaded from anywhere, so nobody can change it on the way.
 * YouTube wants to know which app shows its video: the page's address is `https://<app id>` (youtube-view.tsx).
 */
export interface PageOptions { videoId: string; start: number; key: string; appId: string }

export const VIDEO_ID = /^[\w-]{11}$/;
/** Many years, because a live channel counts from its start. */
export const MAX_SECONDS = 1e9;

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
  const report = () => {
    if (!player || Date.now() < quietUntil) return;
    const named = /[?&]v=([\\w-]{11})(?:&|#|$)/.exec(player.getVideoUrl() || '');
    send({ t: 'state', video: named ? named[1] : wanted, state: player.getPlayerState(), time: Math.max(0, player.getCurrentTime() || 0), duration: Math.max(0, player.getDuration() || 0), rate: player.getPlaybackRate() || 1, loaded: Math.min(1, Math.max(0, player.getVideoLoadedFraction() || 0)), at: Date.now(), done });
  };
  // Without "play" it only gets the video ready: the room is paused, or starts it in a moment.
  // Right after it YouTube still tells how the video before stood, so nothing is said until something changes.
  const show = ({ play, ...video }) => { plays = play; quietUntil = Date.now() + 1000; if (play) player.loadVideoById(video); else player.cueVideoById(video); };
  const changed = ({ data }) => {
    quietUntil = 0;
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
        onError: (event) => send({ t: 'error', code: event.data, done }),
        onAutoplayBlocked: () => send({ t: 'blocked' }),
      },
    });
  };
  let quarter = 0;
  setInterval(() => { if (player && (player.getPlayerState() === 1 || ++quarter % 4 === 0)) report(); }, 250);
  const commands = {
    play: () => { if (player) { plays = true; player.playVideo(); } },
    pause: () => { plays = false; if (early) early.play = false; if (player) player.pauseVideo(); },
    seek: (seconds) => {
      if (!player) return;
      // YouTube starts a video that only stands ready, or is over, when it is told to jump. Ours waits at the new place.
      if (plays || [1, 2, 3].includes(player.getPlayerState())) player.seekTo(seconds, true);
      else show({ videoId: wanted, startSeconds: seconds, play: false });
    },
    rate: (rate) => player && player.setPlaybackRate(rate),
    // Asked for before YouTube is ready, the newest one is kept until it is.
    load: (id, startSeconds, play) => {
      wanted = id;
      early = { videoId: id, startSeconds, play };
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
