/**
 * Card CI4: a stand-in for YouTube's player in test browsers, so a required CI step never waits on YouTube's servers
 * (a real Short took up to 15 s to load on a busy runner and failed many first attempts). It serves its own
 * `https://www.youtube.com/iframe_api` (same address, so the site's CSP and loader don't change) with a small `YT.Player`
 * that keeps time like the real one (UNSTARTED → BUFFERING → PLAYING, PAUSED, ENDED, CUED, rate, volume, seek), and
 * answers the embed pages with a plain black page. Real-YouTube behaviour stays covered by the non-required
 * `games-youtube` / `yt-*` steps and by the owner's hand tests.
 *
 *   const { fakeYouTube } = require('../fake-youtube.cjs');
 *   await fakeYouTube(ctx);                 // every page in this context gets the stand-in
 *   await fakeYouTube(ctx, { duration: 30 }); // seconds each video lasts (default 60)
 *
 * Card VS1: optional real-world delays for start-time measurements (all default to the old instant behaviour):
 *   readyMs   time from `new YT.Player` to `onReady` (the iframe and YouTube's player code loading)
 *   bufferMs  time a play from an unbuffered spot stays BUFFERING (the first play, a seek outside the buffer)
 *   aheadS    seconds buffered ahead of a playing position (a seek inside it is instant)
 *   dropPlays the first N `playVideo` calls are silently ignored (YouTube sometimes drops a play sent right after
 *             `onReady` or a seek: the player stays UNSTARTED / CUED)
 *   deadPlayers the first N players built in the page never play at all (a player that is stuck for good)
 * Card VIDEO-WHY: errors  { videoId: code }: that video answers with YouTube's error number (100 gone, 101 / 150 not on
 *   other sites) and never plays
 * Card VS2: the next video in the same player (Shorts):
 *   cueMs     time `cueVideoById` / `loadVideoById` takes to fetch the new video's details (UNSTARTED meanwhile)
 *   the buffer is the old video's: a new video starts with nothing buffered (`bufferMs` again)
 * Card SYNC5: with `aheadS` a video that was cued at a place says 0 for a moment when it is told to play, like the real
 *   one (measured 27 Dec 2026).
 */
const PLAYER = (duration, o = {}) => `(() => {
  const S = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
  const DURATION = ${Number(duration) || 60};
  const READY_MS = ${Number(o.readyMs) || 30};
  const BUFFER_MS = ${Number(o.bufferMs) || 80};
  const AHEAD_S = ${Number(o.aheadS) || 0};
  const CUE_MS = ${Number(o.cueMs) || 0};
  const ERRORS = ${JSON.stringify(o.errors || {})};
  let dropPlays = ${Number(o.dropPlays) || 0};
  let deadPlayers = ${Number(o.deadPlayers) || 0};
  class Player {
    constructor(host, opts = {}) {
      const el = typeof host === 'string' ? document.getElementById(host) : host;
      const frame = document.createElement('iframe');
      frame.src = (opts.host || 'https://www.youtube.com') + '/embed/' + encodeURIComponent(opts.videoId || '') + '?swmFake=1';
      frame.title = 'YouTube video player';
      frame.width = '100%';
      frame.height = '100%';
      frame.setAttribute('allow', 'autoplay');
      if (el.id) frame.id = el.id;
      el.replaceWith(frame);
      this._frame = frame;
      this._events = opts.events || {};
      this._state = S.UNSTARTED;
      this._time = 0;
      this._at = performance.now();
      this._rate = 1;
      this._volume = 100;
      this._muted = false;
      this._video = opts.videoId || '';
      this._dead = deadPlayers > 0;
      if (this._dead) deadPlayers--;
      // Card VS1: what has been buffered (seconds, [from, to]); null = nothing yet.
      this._buf = null;
      this._timer = setInterval(() => {
        if (this._state === S.PLAYING && this._now() >= DURATION) this._set(S.ENDED, DURATION);
      }, 200);
      setTimeout(() => { this._events.onReady && this._events.onReady({ target: this }); this._fail(); }, READY_MS);
      if (opts.playerVars && opts.playerVars.autoplay) setTimeout(() => this.playVideo(), 40);
    }
    _fail() {
      const code = ERRORS[this._video];
      if (code) setTimeout(() => this._events.onError && this._events.onError({ target: this, data: code }), 60);
      return !!code;
    }
    _now() {
      return this._state === S.PLAYING ? Math.min(DURATION, this._time + ((performance.now() - this._at) / 1000) * this._rate) : this._time;
    }
    _set(state, time) {
      this._time = time === undefined ? this._now() : time;
      this._at = performance.now();
      if (this._state === state) return;
      this._state = state;
      setTimeout(() => this._events.onStateChange && this._events.onStateChange({ target: this, data: state }), 0);
    }
    _buffered(t) {
      if (!AHEAD_S) return false;
      const b = this._buf;
      return !!b && t >= b[0] - 0.01 && t <= b[1] + (this._state === S.PLAYING ? AHEAD_S : 0);
    }
    _grow() {
      const t = this._now();
      if (this._buf && this._buffered(t)) this._buf[1] = Math.max(this._buf[1], t);
      else this._buf = [t, t];
    }
    playVideo() {
      if (this._state === S.PLAYING || this._state === S.BUFFERING) return;
      if (this._dead || ERRORS[this._video]) return;
      // Card VS2: a play while the new video's details are still coming starts once they are there.
      if (this._cueing) { this._wantPlay = true; return; }
      if (dropPlays > 0) { dropPlays--; return; }
      if (this._now() >= DURATION) this._time = 0;
      const wait = this._buffered(this._now()) ? 30 : BUFFER_MS;
      const at = this._now();
      const cued = this._state === S.CUED;
      const video = this._cue;
      this._set(S.BUFFERING);
      if (AHEAD_S && cued) this._zeroUntil = performance.now() + Math.min(160, wait / 2);
      setTimeout(() => {
        // Card VS2: a load for an earlier video (before the player switched) never starts the new one.
        if (video !== this._cue) return;
        if (this._state === S.BUFFERING) { this._set(S.PLAYING); this._grow(); }
        // Like YouTube, a load that was paused meanwhile still fills its buffer.
        else if (AHEAD_S && !this._buffered(at)) this._buf = [at, at + AHEAD_S];
      }, wait);
    }
    pauseVideo() { this._wantPlay = false; if (this._state !== S.ENDED) this._set(S.PAUSED); }
    stopVideo() { this._set(S.CUED, 0); }
    seekTo(seconds) {
      const to = Math.max(0, Math.min(DURATION, Number(seconds) || 0));
      const playing = this._state === S.PLAYING;
      if (playing) this._grow();
      const inBuffer = this._buffered(to);
      this._time = to;
      this._at = performance.now();
      if (this._state === S.ENDED && to < DURATION) this._set(S.PAUSED, to);
      // Card VS1 (only with bufferMs / aheadS): a seek outside the buffer rebuffers; YouTube plays an unstarted or cued
      // video on seekTo.
      if (AHEAD_S && playing && !inBuffer) {
        this._set(S.BUFFERING, to);
        const video = this._cue;
        setTimeout(() => { if (video === this._cue && this._state === S.BUFFERING) { this._set(S.PLAYING); this._buf = [to, to]; } }, BUFFER_MS);
      } else if (AHEAD_S && (this._state === S.UNSTARTED || this._state === S.CUED)) this.playVideo();
    }
    _switch(id, start, then) {
      this._video = typeof id === 'object' ? id.videoId : id;
      this._buf = null;
      this._set(S.UNSTARTED, Number(typeof id === 'object' ? id.startSeconds : start) || 0);
      const token = (this._cue = (this._cue || 0) + 1);
      this._cueing = !!CUE_MS;
      const go = () => { if (this._cue === token) { this._cueing = false; if (!this._fail()) then(); } };
      if (CUE_MS) setTimeout(go, CUE_MS); else go();
    }
    loadVideoById(id, start) {
      this._switch(id, start, () => { this._wantPlay = false; this._set(S.UNSTARTED); this.playVideo(); });
    }
    cueVideoById(id, start) {
      this._switch(id, start, () => { const play = this._wantPlay; this._wantPlay = false; this._set(S.CUED); if (play) this.playVideo(); });
    }
    getCurrentTime() { return performance.now() < this._zeroUntil ? 0 : this._now(); }
    getDuration() { return DURATION; }
    getPlayerState() { return this._state; }
    getPlaybackRate() { return this._rate; }
    // Card SYNC2: like the real one (measured 24 Dec 2026), a speed is rounded down to 0.05 and only a change is told.
    setPlaybackRate(rate) {
      const next = Math.floor((Number(rate) || 1) * 20 + 1e-6) / 20;
      if (next === this._rate) return;
      this._time = this._now();
      this._at = performance.now();
      this._rate = next;
      setTimeout(() => this._events.onPlaybackRateChange && this._events.onPlaybackRateChange({ target: this, data: next }), 3);
    }
    getAvailablePlaybackRates() { return [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]; }
    getVideoLoadedFraction() {
      if (!AHEAD_S) return 1;
      return this._buf ? Math.min(1, (this._buf[1] + (this._state === S.PLAYING ? AHEAD_S : 0)) / DURATION) : 0;
    }
    getVolume() { return this._volume; }
    setVolume(v) { this._volume = Math.max(0, Math.min(100, Number(v) || 0)); }
    isMuted() { return this._muted; }
    mute() { this._muted = true; }
    unMute() { this._muted = false; }
    getVideoData() { return { video_id: this._video, title: 'Test video ' + this._video, author: 'Test channel' }; }
    getVideoUrl() { return 'https://www.youtube.com/watch?v=' + this._video; }
    getIframe() { return this._frame; }
    addEventListener(name, fn) { this._events[name] = fn; }
    removeEventListener(name) { delete this._events[name]; }
    destroy() { clearInterval(this._timer); this._frame.remove(); }
  }
  window.YT = { Player, PlayerState: S, loaded: 1, ready: (fn) => fn() };
  setTimeout(() => typeof window.onYouTubeIframeAPIReady === 'function' && window.onYouTubeIframeAPIReady(), 0);
})();`;

const EMBED = '<!doctype html><meta charset="utf-8"><title>YouTube</title><body style="margin:0;background:#000"></body>';

exports.fakeYouTube = async (ctx, { duration = 60, ...delays } = {}) => {
  await ctx.route('https://www.youtube.com/iframe_api*', (route) => route.fulfill({ contentType: 'text/javascript', body: PLAYER(duration, delays) }));
  for (const host of ['https://www.youtube.com/embed/**', 'https://www.youtube-nocookie.com/embed/**']) {
    await ctx.route(host, (route) => route.fulfill({ contentType: 'text/html', body: EMBED }));
  }
  // Thumbnails and YouTube's other assets: an empty answer at once instead of a slow or blocked request.
  await ctx.route(/^https:\/\/(i\.ytimg\.com|www\.youtube\.com\/(s|generate_204|youtubei))\b/, (route) => route.fulfill({ status: 204, body: '' }));
};
