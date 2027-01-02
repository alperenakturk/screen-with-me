import type { Media } from '@swm/shared/protocol';
import { MAX_SECONDS } from './page.ts';

/** What plays here beside YouTube: Vimeo in its own player, a video file or a radio station in the phone's. */
export type Film = Extract<Media, { kind: 'vimeo' | 'html5' | 'radio' }>;
/** What the button of a radio station is called, in the language of the app. */
export interface RadioWords { play: string; pause: string }
export interface FilmOptions { film: Film; start: number; key: string; appId: string; words?: RadioWords }

const VIMEO = 'https://player.vimeo.com';
const FILE_URL = /^https:\/\/[^/\s"\\][\x21-\x7e]{0,2040}$/;
/** While somebody talks this much of the sound is left; the way there takes six small steps. */
const SOFT = 0.35;
const SOFT_STEPS = 6;
const SOFT_MS = 50;
/** So long Vimeo may take to say that a jump has arrived, and so close to it a word counts as that. */
const JUMP_MS = 10_000;
const THERE_S = 1.5;
/** So long Vimeo gets to put another copy on after a mistake of its own (it tries a protected one first). */
const MEND_MS = 8000;
/** So long a play that we took back before Vimeo answered it may still come. */
const BACK_MS = 10_000;
/** A station that stops sooner than this after it was opened is not opened once more. */
const AGAIN_MS = 10_000;
/** As YouTube says it (room-session.ts): it may not play here, and it does not open. */
const REFUSED = 150;
const BROKEN = 5;

export const isFileUrl = (url: unknown): url is string => typeof url === 'string' && FILE_URL.test(url);
const isFilm = (film: Film): boolean => (film.kind === 'vimeo'
  ? typeof film.id === 'string' && /^\d{1,12}$/.test(film.id) && (film.hash === undefined || /^[0-9a-f]{6,20}$/i.test(film.hash))
  : (film.kind === 'html5' || film.kind === 'radio') && isFileUrl(film.url));

/** Its text inside a script: nothing in it can end the script. */
const quoted = (text: string) => JSON.stringify(text).replace(/</g, '\\u003c');

/** Vimeo's own bar and the maker's name stay on it; `dnt` = it remembers nobody. */
const vimeoAddress = ({ id, hash }: { id: string; hash?: string }) => `${VIMEO}/video/${id}?${hash ? `h=${hash}&` : ''}dnt=1&autoplay=0&playsinline=1&pip=0`;

/** The phone's own player. It says itself how it stands, so nothing is remembered here. */
const FILE = (url: string) => `
  const film = document.getElementById('film');
  const whole = () => (Number.isFinite(film.duration) ? film.duration : 0);
  const arrived = () => {
    if (film.readyState >= 4) return 1;
    const { buffered: parts, currentTime: now } = film;
    for (let i = 0; i < parts.length; i++) if (parts.start(i) <= now + 0.1 && parts.end(i) >= now) return whole() ? Math.min(1, parts.end(i) / whole()) : 0;
    return 0;
  };
  let ours = 0;
  const player = {
    plays: () => !film.paused, waits: () => film.readyState < 3, jumps: () => film.seeking || film.readyState < 3, over: () => film.ended,
    time: () => film.currentTime, length: whole, rate: () => film.playbackRate, arrived, silent: () => film.muted || film.volume === 0,
    play: () => { Promise.resolve(film.play()).catch((error) => { if (error.name === 'NotAllowedError') send({ t: 'blocked' }); }); },
    pause: () => film.pause(),
    // The phone puts a second past the end at the end: read again, it says where it really goes.
    seek: (seconds) => { film.currentTime = seconds; ours = film.currentTime; },
    setRate: (rate) => { film.playbackRate = rate; },
    volume: () => film.volume, setVolume: (level) => { film.volume = level; },
  };
  const notes = document.getElementById('notes');
  const sounds = () => { if (film.videoWidth === 0) notes.style.display = 'block'; else if (notes.style.display) notes.style.display = 'none'; };
  film.addEventListener('loadedmetadata', () => { sounds(); isThere(); });
  film.addEventListener('resize', sounds);
  film.addEventListener('play', () => { begun = true; });
  // Its own bar can be moved before it has ever played: from then on its time is a person's, not the one it was put to.
  film.addEventListener('seeking', () => { if (there && Math.abs(film.currentTime - ours) > 0.1) begun = true; });
  for (const name of ['play', 'playing', 'pause', 'waiting', 'seeked', 'ended', 'canplay', 'ratechange', 'volumechange']) film.addEventListener(name, () => report());
  film.addEventListener('error', () => fail(${BROKEN}));
  film.src = ${quoted(url)};`;

/**
 * A radio station (the website's is players/radio.ts). It has no second to go to, so only "on" and "off" are the room's: on
 * opens the stream anew, at what is on the air now, off closes it. The time is the room's own, or the engine would see delays.
 */
const RADIO = (url: string, { play, pause }: RadioWords) => `
  const sound = document.getElementById('film');
  const button = document.getElementById('press');
  let on = false;
  let at = 0;
  let since = Date.now();
  let opened = 0;
  const now = () => (on ? at + (Date.now() - since) / 1000 : at);
  const shown = () => {
    button.className = on ? (sound.readyState < 3 || sound.paused ? 'on opens' : 'on') : '';
    button.setAttribute('aria-label', on ? ${quoted(pause)} : ${quoted(play)});
  };
  const turn = (to) => { at = now(); since = Date.now(); on = to; shown(); };
  const open = () => {
    turn(true);
    opened = Date.now();
    sound.src = ${quoted(url)};
    Promise.resolve(sound.play()).catch((error) => { if (on && error.name === 'NotAllowedError') { close(); send({ t: 'blocked' }); } });
  };
  // Without an address nothing more of it is loaded, and the next "on" is not half a minute late.
  const close = () => { turn(false); sound.pause(); sound.removeAttribute('src'); sound.load(); };
  const player = {
    plays: () => on, waits: () => false, jumps: () => false, over: () => false,
    time: now, length: () => 0, rate: () => 1, arrived: () => 1, silent: () => sound.muted || sound.volume === 0,
    play: () => { if (!on) open(); }, pause: () => { if (on) close(); },
    seek: (seconds) => { at = seconds; since = Date.now(); },
    setRate: () => {},
    volume: () => sound.volume, setVolume: (level) => { sound.volume = level; },
  };
  button.addEventListener('click', () => { if (!there) return; if (on) close(); else { open(); begun = true; } report(); });
  for (const name of ['playing', 'waiting', 'stalled']) sound.addEventListener(name, shown);
  // The phone itself stopped it (a call, headphones pulled out): the same as a press.
  sound.addEventListener('pause', () => { if (on && sound.readyState > 0 && !sound.ended) { close(); report(); } });
  const broken = () => { if (on) { close(); fail(${BROKEN}); } };
  // A station that ends its stream is opened anew, unless it has only just begun: then it is no station.
  sound.addEventListener('ended', () => { if (on && Date.now() - opened > ${AGAIN_MS}) open(); else broken(); });
  sound.addEventListener('error', broken);
  shown();
  setTimeout(isThere, 0);`;

/**
 * Vimeo's player, driven in the words of its own library (\`@swm/shared/vimeo-protocol\`; the website's is players/vimeo.ts).
 * It loads nothing before its first play, and a jump would start it: where it shall begin is told with that play.
 */
const VIMEO_FRAME = (address: string) => `
  const frame = document.getElementById('film');
  let runs = false;
  let asked = false;
  let ended = false;
  let loads = false;
  let at = 0;
  let since = 0;
  let duration = 0;
  let level = 1;
  let muted = false;
  let begins = null;
  let jump = null;
  // Where it was seen while it should stand, and how often it had moved on since.
  let seen = null;
  let steps = 0;
  // Our play waits for its answer; until when it may still come although we took it back; Vimeo took the sound away for it.
  let owed = false;
  let back = 0;
  let hushed = false;
  let broken = null;
  const tell = (method, value) => frame.contentWindow.postMessage(value === undefined ? { method } : { method, value }, '${VIMEO}');
  const jumping = () => jump !== null && Date.now() < jump.until;
  const now = () => { const time = runs && !loads && !jumping() ? at + (Date.now() - since) / 1000 : at; return duration ? Math.min(time, duration) : time; };
  const stand = (seconds) => { at = seconds; since = Date.now(); };
  const go = (seconds) => { jump = { to: seconds, until: Date.now() + ${JUMP_MS} }; stand(seconds); tell('setCurrentTime', seconds); };
  const word = ({ seconds, duration: total }) => {
    if (typeof total === 'number' && total > 0 && total < Infinity) duration = total;
    if (typeof seconds !== 'number' || !(seconds >= 0) || begins !== null) return;
    if (jumping() && Math.abs(seconds - jump.to) > ${THERE_S}) return;
    jump = null;
    stand(seconds);
  };
  const answered = () => {
    owed = false;
    back = 0;
    if (hushed) tell('setMuted', false);
    hushed = false;
  };
  const started = (info) => {
    if (Date.now() < back) return tell('pause', {});
    clearTimeout(broken);
    asked = false;
    ended = false;
    loads = false;
    seen = null;
    steps = 0;
    runs = begun = true;
    // Somebody pressed Vimeo's own button before we did: it goes to where the room is.
    if (begins !== null) { const to = begins; begins = null; go(to); } else word(info);
  };
  const player = {
    plays: () => runs || asked, waits: () => !runs || loads || jumping(), jumps: () => asked || loads || jumping(), over: () => ended,
    time: now, length: () => duration, rate: () => 1, arrived: () => 1, silent: () => muted || level === 0,
    play: () => { if (runs) return; asked = owed = true; back = 0; if (begins !== null) { const to = begins; begins = null; go(to); } tell('play', {}); },
    pause: () => { stand(now()); runs = asked = false; if (owed) back = Date.now() + ${BACK_MS}; tell('pause', {}); },
    seek: (seconds) => { ended = false; if (begun) go(seconds); else { begins = seconds; stand(seconds); } },
    setRate: () => {},
    volume: () => level, setVolume: (to) => { level = to; tell('setVolume', to); },
  };
  const refused = ({ name, method }) => {
    if (name === 'PasswordError' || name === 'PrivacyError') return fail(${REFUSED});
    if (!method) { clearTimeout(broken); broken = setTimeout(() => fail(${BROKEN}), ${MEND_MS}); return; }
    if (method !== 'play') return;
    answered();
    asked = false;
    if (name === 'NotAllowedError') send({ t: 'blocked' });
    report();
  };
  addEventListener('message', ({ origin, source, data }) => {
    if (origin !== '${VIMEO}' || source !== frame.contentWindow) return;
    let said = data;
    if (typeof said === 'string') { try { said = JSON.parse(said); } catch { return; } }
    if (typeof said !== 'object' || said === null) return;
    if (said.event === 'ready' || said.method === 'ping') {
      if (there) return;
      for (const name of ['play', 'playing', 'pause', 'ended', 'timeupdate', 'seeked', 'bufferstart', 'bufferend', 'volumechange', 'error']) tell('addEventListener', name);
      tell('getDuration');
      return isThere();
    }
    if (said.method === 'play') return answered();
    if (said.method === 'getDuration') { word({ duration: said.value }); return report(); }
    const info = typeof said.data === 'object' && said.data !== null ? said.data : {};
    switch (said.event) {
      case 'play': case 'playing': started(info); break;
      case 'pause': word(info); runs = asked = false; break;
      case 'ended': word(info); runs = asked = false; ended = begun = true; break;
      case 'seeked': jump = null; word(info); break;
      case 'bufferstart': stand(now()); loads = true; break;
      case 'bufferend': stand(now()); loads = false; break;
      case 'volumechange': if (typeof info.volume === 'number') level = info.volume; if (owed && info.muted === true && !muted) hushed = true; muted = info.muted === true; break;
      case 'error': return refused(info);
      case 'timeupdate': {
        // It moves on, and nobody ever said "play": that word was lost. Three steps, so a last word after our pause is none.
        if (!runs) {
          const step = seen === null ? 0 : info.seconds - seen;
          seen = info.seconds;
          steps = step > 0.05 && step < 2 ? steps + 1 : 0;
          if (steps < 3) return;
          started(info);
          break;
        }
        word(info);
        return;
      }
      default: return;
    }
    report();
  });
  frame.addEventListener('load', () => { if (!there) tell('ping'); });
  frame.src = '${address}';`;

/** Three notes for a file that is only sound. */
const NOTES = '<svg id="notes" viewBox="0 0 24 24" fill="none" stroke="#ffc65a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17V6l9-2v11"/><circle cx="6.5" cy="17" r="2.500"/><circle cx="15.500" cy="15" r="2.500"/></svg>';

/** A record with the button in its middle. It turns while the station is heard; the ring around it runs while it opens. */
const RECORD = `<button id="press"><svg viewBox="0 0 100 100" aria-hidden="true">
<g class="disc"><circle cx="50" cy="50" r="42" fill="#08061a" stroke="#7467a8" stroke-width="1.5"/><g fill="none" stroke="#2a1f59" stroke-width="1.600"><circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="31"/><circle cx="50" cy="50" r="26"/></g>
<path d="M50 50L24 18A41 41 0 0 1 40 10.200zM50 50L76 82A41 41 0 0 1 60 89.800z" fill="#c3b9e4" opacity="0.180"/></g>
<circle class="ring" cx="50" cy="50" r="47" fill="none" stroke="#ffc65a" stroke-width="3" stroke-linecap="round" stroke-dasharray="60 235.300"/>
<circle cx="50" cy="50" r="17" fill="#ffc65a"/><path class="play" d="M45.500 42v16l13-8z" fill="#140d33"/><path class="pause" d="M44 42.500h4v15h-4zM52 42.500h4v15h-4z" fill="#140d33"/></svg></button>`;
const RECORD_STYLE = `button { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; background: radial-gradient(circle at 50% 45%, #2a1f59, #08061a 75%); -webkit-tap-highlight-color: transparent }
button:focus-visible { outline: 3px solid #ffc65a; outline-offset: -6px } button svg { display: block; height: min(84%, 84vw); width: 100% }
.disc, .ring { transform-origin: 50px 50px } .disc { animation: turn 3.6s linear infinite paused } .on:not(.opens) .disc { animation-play-state: running } .ring { display: none; animation: turn 1.1s linear infinite } .opens .ring { display: inline }
.pause, .on .play { display: none } .on .pause { display: inline } @keyframes turn { to { transform: rotate(360deg) } } @media (prefers-reduced-motion: reduce) { .disc, .ring { animation: none } }`;

/**
 * The page around one film that is not YouTube's: the same locked page, the same words to the app (messages.ts) and the same
 * numbers for how it stands, so everything behind it is the same too (bridge.ts). Another film gets another page.
 */
export function filmPage({ film, start, key, appId, words = { play: 'Play', pause: 'Pause' } }: FilmOptions): string {
  if (!isFilm(film)) throw new Error('not a film');
  if (typeof start !== 'number' || !(start >= 0 && start <= MAX_SECONDS)) throw new Error('not a start time');
  if (!/^[0-9a-f]{32}$/.test(key)) throw new Error('not a page key');
  if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/.test(appId)) throw new Error('not an app id');
  const policy = ["default-src 'none'", `script-src 'nonce-${key}'`, `style-src 'nonce-${key}'`, film.kind === 'vimeo' ? `frame-src ${VIMEO}` : 'media-src https:', "base-uri 'none'", "form-action 'none'"].join('; ');
  const body = film.kind === 'vimeo'
    ? '<iframe id="film" title="Vimeo" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>'
    : film.kind === 'radio' ? `${RECORD}<audio id="film" preload="none"></audio>` : `${NOTES}<video id="film" controls playsinline preload="auto" controlslist="nofullscreen nodownload noremoteplayback" disablepictureinpicture disableremoteplayback></video>`;
  return `<!doctype html>
<html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="referrer" content="${film.kind === 'vimeo' ? 'strict-origin-when-cross-origin' : 'no-referrer'}">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style nonce="${key}">html, body { margin: 0; height: 100%; background: #000; overflow: hidden } iframe, video { position: absolute; inset: 0; display: block; border: 0; width: 100%; height: 100% } svg { display: none; position: absolute; inset: 0; margin: auto; height: 34% }${film.kind === 'radio' ? RECORD_STYLE : ''}</style>
</head><body>${body}
<script nonce="${key}">
(() => {
  const bridge = window.ReactNativeWebView;
  const send = (message) => bridge.postMessage(JSON.stringify({ key: '${key}', ...message }));
  let there = false;
  // It has played since it was put where it stands; until then it only counts as ready (5).
  let begun = false;
  // Where it was before a jump of ours that still loads. YouTube says that time meanwhile too, and the app waits for the new one.
  let from = null;
  let early = { start: ${start}, play: false };
  let done = 0;
  const state = () => (!begun ? 5 : player.over() ? 0 : from !== null ? 3 : !player.plays() ? 2 : player.waits() ? 3 : 1);
  const report = () => {
    if (!there) return;
    if (!player.jumps()) from = null;
    send({ t: 'state', state: state(), time: Math.max(0, (from === null ? player.time() : from) || 0), duration: player.length(), rate: player.rate(), loaded: player.arrived(), at: Date.now(), done, quiet: player.silent() });
  };
  const fail = (code) => send({ t: 'error', code, done });
  const show = ({ start, play }) => {
    if (!play && player.plays()) player.pause();
    from = !play ? null : from === null ? player.time() : from;
    begun = false;
    player.seek(start);
    if (play) { player.play(); begun = true; }
  };
  const isThere = () => {
    if (there) return;
    there = true;
    send({ t: 'ready' });
    show(early);
    report();
  };
${film.kind === 'vimeo' ? VIMEO_FRAME(vimeoAddress(film)) : film.kind === 'radio' ? RADIO(film.url, words) : FILE(film.url)}
  // Quieter while somebody talks, in small steps, and back to what it was.
  let loudness = null;
  let volume = 0;
  let fading = null;
  const soft = (on) => {
    if (!there || (!on && loudness === null)) return;
    if (loudness === null) loudness = volume = player.volume();
    const to = on ? loudness * ${SOFT} : loudness;
    const step = loudness * ${(1 - SOFT) / SOFT_STEPS};
    clearTimeout(fading);
    const go = () => {
      volume = Math.abs(to - volume) <= step ? to : volume + Math.sign(to - volume) * step;
      player.setVolume(volume);
      if (volume !== to) fading = setTimeout(go, ${SOFT_MS});
      else if (!on) loudness = null;
    };
    go();
  };
  let quarter = 0;
  setInterval(() => { if (there && (state() === 1 || ++quarter % 4 === 0)) report(); }, 250);
  const commands = {
    play: () => { if (there) { player.play(); begun = true; } },
    pause: () => { early.play = false; if (there) player.pause(); },
    prime: () => {},
    seek: (seconds) => { if (!there) return; if (begun && from === null) from = player.time(); player.seek(seconds); },
    rate: (rate) => { if (there) player.setRate(rate); },
    // Asked for before it is there, the newest one is kept until it is.
    load: (_, start, play) => { early = { start, play }; if (there) show(early); },
  };
  // Each has its number and is answered with it, so the app can tell a word from before its last command.
  window.app = Object.fromEntries(Object.entries(commands).map(([name, run]) => [name, (nr, ...given) => { done = nr; run(...given); report(); }]));
  window.app.soft = soft;
})();
</script>
</body></html>`;
}
