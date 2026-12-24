import type { PlayerAdapter, PlayerEvent } from '@swm/shared/player';
import type { PlayerMessage } from './messages.ts';

/** What the web view can be told (youtube-view.tsx). */
export interface PlayerView {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  rate(rate: number): void;
  load(videoId: string, start: number, play: boolean): void;
}

export interface BridgeOptions {
  now(): number;
  /** The wanted video is there: the engine may take the player, afresh if it had it already. */
  onOpened(): void;
  /** The player shows something nobody asked for: ask for the right video again. */
  onLost(): void;
  /** YouTube's number for why this video cannot play. */
  onRefused(code: number): void;
}

/**
 * Makes YouTube's page, which only sends a report now and then, look like any other player to the shared engine.
 * The engine asks for the time twice a second; between two reports the clock runs on here.
 */
export interface Bridge extends PlayerAdapter {
  /** The page is on the screen, showing this video at this second (`null`: it is gone). */
  view(view: PlayerView, videoId: string, start: number): void;
  view(view: null): void;
  show(videoId: string, start: number, play: boolean): void;
  message(message: PlayerMessage): void;
}

type Report = Extract<PlayerMessage, { t: 'state' }>;

/** Longer than this without a word from a playing page, and nobody knows where the video is. */
const SILENT_MS = 1500;
const OLD_MS = 1000;
/** After this long a command the page has not counted is lost: the page was not there yet. */
const LOST_MS = 1000;
/** YouTube takes no longer video than this (12 hours), so a longer one is a live channel, which counts from its start. */
const LONGEST_S = 12 * 3600;
/** A new video gets this long to say its first word; the one before may still speak meanwhile. */
const OPEN_MS = 4000;
const PLAY_MS = 5000;
/** YouTube sometimes drops a play that comes right after it got ready or after a jump. */
const PLAY_AGAIN_MS = 800;
/** The page may still do this late what we have just told it; until then its word is our own doing, not a person's. */
const OURS_MS = 2000;
/** The same video once more: a word about a place farther than this from the new one is about the time before. */
const NEAR_S = 5;

export function createBridge({ now, onOpened, onLost, onRefused }: BridgeOptions): Bridge {
  let page: PlayerView | null = null;
  /** Commands given to this page, and when the last one was. */
  let given = 0;
  let givenAt = 0;
  let video = '';
  let start = 0;
  /** What was asked for last. While YouTube loads, this says whether the video counts as playing. */
  let wants = false;
  let report: Report | null = null;
  let shownAt = 0;
  let opening: ReturnType<typeof setTimeout> | null = null;
  /** The page has only just begun to speak: another video now means that it never heard of the wanted one. */
  let first = true;
  /** The same video was on before. */
  let again = false;
  /** Until when a "playing" or a "paused" is our own doing. For ever, as long as a play we asked for has not come. */
  let ourPlay = -Infinity;
  let ourPause = -Infinity;
  /** A new place for a video that stands ready: given to the page together with the play that may follow at once. */
  let placed: ReturnType<typeof setTimeout> | null = null;
  let listener: ((event: PlayerEvent) => void) | null = null;
  let answer: ((result: 'ok' | 'blocked') => void) | null = null;

  const tell = (command: (page: PlayerView) => void) => { if (!page) return; given++; givenAt = now(); command(page); };
  /** The page said it before it did what we asked for last. */
  function older(done: number) {
    if (done >= given) return false;
    if (now() - givenAt < LOST_MS) return true;
    given = done;
    return false;
  }
  const state = () => report?.state ?? -1;
  /** Only ready, or over: YouTube would start it on a jump, and nobody has written down which time it gives. */
  const standing = () => !wants && state() !== 1 && state() !== 2 && state() !== 3;
  const notPlaced = () => { if (placed) clearTimeout(placed); placed = null; };
  const stopWaiting = () => { if (opening) clearTimeout(opening); opening = null; };
  const opened = () => { stopWaiting(); onOpened(); };
  const askPlay = (play: boolean) => { if (play) ourPlay = Infinity; else if (ourPlay > now()) ourPlay = now() + OURS_MS; };
  function expect(id: string, at: number, play: boolean) {
    answer?.('ok');
    stopWaiting();
    notPlaced();
    askPlay(play);
    again = id === video;
    video = id;
    start = at;
    // Even when the page starts it by itself: the engine has to ask too, or it never notices that nothing comes.
    wants = false;
    report = null;
    shownAt = now();
    opening = setTimeout(opened, OPEN_MS);
  }

  function heard(m: Report) {
    if (Math.abs(now() - m.at) > OLD_MS || older(m.done)) return;
    const wrong = m.video !== video;
    const early = first;
    first = false;
    if (wrong) {
      if (early || now() - shownAt > OPEN_MS) { shownAt = now(); onLost(); }
      return;
    }
    if (opening && again && m.state !== 5 && Math.abs(m.time - start) > NEAR_S && now() - shownAt < OPEN_MS) return;
    const before = report;
    report = m;
    // The same state once more may only be older than what we have just asked for.
    const changed = m.state !== before?.state;
    const ours = now() < (m.state === 1 ? ourPlay : m.state === 2 ? ourPause : -Infinity);
    if (changed && !ours && m.state === 1) wants = true;
    if (changed && !ours && (m.state === 2 || m.state === 0)) wants = false;
    if (m.state === 1) ourPlay = -Infinity;
    // Its first word, however late: whatever time it says is where YouTube put it, not where a person went.
    if (opening || !before) return opened();
    // The page was away (a busy phone) and the video ran on: for the engine that is a fresh start, not somebody's jump.
    if (before.state === 1 && m.at - before.at > SILENT_MS) return onOpened();
    if (changed && !ours && m.state === 1) listener?.('play');
    if (changed && !ours && m.state === 2) listener?.('pause');
    if (m.rate !== before.rate) listener?.('ratechange');
  }

  return {
    fineRate: false,
    // Not on a live stream: at its newest second the time is past the length it began with.
    mayNudge: () => report?.state === 1 && report.time < report.duration && report.duration <= LONGEST_S,
    seekNoise: true,
    view(next: PlayerView | null, videoId: string = '', at: number = 0) {
      page = next;
      given = 0;
      first = true;
      video = '';
      ourPlay = ourPause = -Infinity;
      // YouTube takes only whole seconds for the first video (page.ts).
      if (next) expect(videoId, Math.floor(at), false);
      else { answer?.('ok'); stopWaiting(); notPlaced(); report = null; wants = false; }
    },
    show(id, at, play) {
      if (!page) return;
      expect(id, at, play);
      tell((p) => p.load(id, at, play));
    },
    message(m) {
      switch (m.t) {
        // A new page, perhaps after "Try again": it begins with the first video it was given.
        case 'ready': first = true; report = null; wants = false; break;
        case 'state': heard(m); break;
        case 'blocked': wants = false; ourPlay = -Infinity; answer?.('blocked'); break;
        case 'error': if (!older(m.done)) onRefused(m.code); break;
      }
    },

    getTime() {
      if (!report || report.state === -1 || report.state === 5) return start;
      const passed = report.state === 1 ? Math.min(SILENT_MS, Math.max(0, now() - report.at)) : 0;
      const time = report.time + (passed / 1000) * report.rate;
      // A live stream is longer than the length it began with.
      return report.duration > 0 ? Math.max(report.time, Math.min(report.duration, time)) : time;
    },
    getDuration: () => report?.duration ?? 0,
    getRate: () => report?.rate ?? 1,
    isPaused: () => (state() === 1 ? false : state() === 2 || state() === 0 ? true : !wants),
    isEnded: () => state() === 0,
    canPlayThrough: () => state() === 1 || (report !== null && report.loaded * report.duration - report.time > 2),
    play() {
      answer?.('ok');
      wants = true;
      askPlay(true);
      return new Promise((done) => {
        const began = now();
        let repeated = false;
        const finish = (result: 'ok' | 'blocked') => { clearInterval(timer); if (answer === finish) answer = null; done(result); };
        const timer = setInterval(() => {
          if (state() === 1 || now() - began > PLAY_MS) return finish('ok');
          if (!repeated && wants && now() - began > PLAY_AGAIN_MS && (state() === -1 || state() === 5)) { repeated = true; tell((p) => p.play()); }
        }, 200);
        answer = finish;
        if (placed) { notPlaced(); tell((p) => p.load(video, start, true)); } else tell((p) => p.play());
      });
    },
    pause() {
      // Only where there is something to pause: a tap on a video that stands ready stays the person's.
      if (wants || state() === 1 || ourPlay > now()) ourPause = now() + OURS_MS;
      askPlay(false);
      wants = false;
      tell((p) => p.pause());
    },
    seek(seconds) {
      if (!standing()) return tell((p) => p.seek(seconds));
      start = seconds;
      notPlaced();
      placed = setTimeout(() => { placed = null; tell((p) => p.load(video, start, false)); }, 0);
    },
    setRate(rate) { tell((p) => p.rate(rate)); },
    // One engine at a time: it asks again each time it takes the player.
    onEvent(next) { listener = next; },
    destroy() { answer?.('ok'); stopWaiting(); notPlaced(); page = null; listener = null; },
  };
}
