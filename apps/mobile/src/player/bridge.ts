import type { PlayerAdapter, PlayerEvent } from '@swm/shared/player';
import type { PlayerMessage } from './messages.ts';

/** What the web view can be told (youtube-view.tsx). */
export interface PlayerView {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  rate(rate: number): void;
  /** `until` (`Date.now()`, 0 = nobody knows): the room starts it then. The page loads it meanwhile and is silent until it can start. */
  load(videoId: string, start: number, play: boolean, until: number): void;
  /** Load it as far as its first picture, without a sound, and stay at the start. */
  prime(): void;
  /** Quieter while somebody talks, or as before. It is no command to the video: nobody counts it and nothing is reported for it. */
  soft(on: boolean): void;
}

export interface BridgeOptions {
  now(): number;
  /** The wanted video is there: the engine may take the player, afresh if it had it already. */
  onOpened(): void;
  /** The player shows something nobody asked for: ask for the right video again. */
  onLost(): void;
  /** The video before is gone from the player: what is to be seen there from now on is this one. */
  onShows?(video: string): void;
  /** YouTube's number for why this video cannot play. */
  onRefused(code: number): void;
}

/**
 * Makes YouTube's page, which only sends a report now and then, look like any other player to the shared engine.
 * The engine asks for the time twice a second; between two reports the clock runs on here.
 */
export interface Bridge extends PlayerAdapter {
  /** The page's last report, for the diagnostics page. */
  readonly last: Report | null;
  /** The page is on the screen, showing this video at this second (`null`: it is gone). */
  view(view: PlayerView, videoId: string, start: number): void;
  view(view: null): void;
  /** `inMs`: the room starts it that much later. */
  show(videoId: string, start: number, play: boolean, inMs?: number): void;
  message(message: PlayerMessage): void;
  /** A finger went down on the player. */
  touched(): void;
  /** Quieter while somebody talks; a new page hears of it too. */
  soft(on: boolean): void;
}

type Report = Extract<PlayerMessage, { t: 'state' }>;

/** Longer than this without a word from a playing page, and nobody knows where the video is. */
const SILENT_MS = 1500;
const OLD_MS = 1000;
/** After this long a command the page has not counted is lost: the page was not there yet. */
const LOST_MS = 1000;
/** YouTube takes no longer video than this (12 hours), so a longer one is a live channel, which counts from its start. */
const LONGEST_S = 12 * 3600;
/** A page that has spoken before is there, only slow on a busy phone. It is waited for longer, but not for ever. */
const SLOW_MS = 4000;
/** A new video gets this long to say its first word; the one before may still speak meanwhile. */
const OPEN_MS = 4000;
const PLAY_MS = 5000;
/** YouTube sometimes drops a play that comes right after it got ready or after a jump. */
const PLAY_AGAIN_MS = 800;
/** YouTube may still do this late what the page has just told it; until then its word is our own doing, not a person's. */
const OURS_MS = 2000;
/** The same video once more: a word about a place farther than this from the new one is about the time before. */
const NEAR_S = 5;
/** So long a jump may take to load. Another one to almost the same place would only begin the loading anew. */
const LOAD_MS = 10_000;
/** A phone whose jumps come this late or later jumps ahead by as much, else it would never catch up; and at most so far. */
const LEAD_S = 0.5;
const MAX_LEAD_S = 3;
/** A jump of ours has arrived when the page tells a time this close to it. */
const THERE_S = 0.7;
/** After words that did not count, a time this far from the one we gave last is a new start. */
const STEP_S = 0.5;
/** A pause this soon after a finger on the player may be that finger's (card SYNC3). */
const TOUCH_MS = 2000;

export function createBridge({ now, onOpened, onLost, onShows, onRefused }: BridgeOptions): Bridge {
  let page: PlayerView | null = null;
  let soft = false;
  /** The number of the last command given to this page, and when that was. */
  let given = 0;
  let givenAt = 0;
  /** The last of them the page has carried out; our last pause; the last play or pause, and when it was given. */
  let counted = 0;
  let pauseNr = 0;
  let askedNr = 0;
  let askedAt = -Infinity;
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
  /** Since when it plays. */
  let ranAt = -Infinity;
  /** A play we asked for has not even begun to load: a "paused" only says how things were. */
  let begun = true;
  /** The same for a pause and a "playing". */
  let stopped = true;
  /** The page has said something since its last word that counted. */
  let skipped = false;
  /**
   * Where our last jump or video goes, until the page is there: its number, when it was asked for, until when an old time
   * may still come, and whether the engine has meanwhile asked for a place close by.
   */
  let aim: { to: number; from: number | null; nr: number; at: number; until: number; heard: boolean; again: boolean } | null = null;
  const aimAt = (to: number, from: number | null = null) => { aim = { to, from, nr: given, at: now(), until: now() + SLOW_MS, heard: false, again: false }; };
  const reached = (done: number) => { if (aim && !aim.heard && done >= aim.nr) { aim.heard = true; aim.until = now() + OURS_MS; } };
  /** How late our jumps within a video come, in seconds: half of what the last one was late is added each time. */
  let late = 0;
  /** A new place for a video that stands ready: given to the page together with the play that may follow at once. */
  let placed: ReturnType<typeof setTimeout> | null = null;
  let touchedAt = -Infinity;
  /** Somebody waits for the video to be warmed up: the page is silent until it is. */
  let warming: { nr: number; done: () => void } | null = null;
  /** It was loaded for a start to come: its first word says whether it stands there or is already on its way. */
  let warms = false;
  let warm = false;
  let listener: ((event: PlayerEvent) => void) | null = null;
  let answer: ((result: 'ok' | 'blocked') => void) | null = null;

  const tell = (command: (page: PlayerView) => void) => { if (!page) return; given++; givenAt = now(); command(page); };
  /** The page said it before it did what we asked for last. */
  function older(done: number) {
    return done < given && now() - givenAt < (first ? LOST_MS : SLOW_MS);
  }
  /** On a busy phone the page does it much later than we asked: only from then on can it be known whose word it is. */
  function count(done: number) {
    if (counted < pauseNr && done >= pauseNr) {
      ourPause = now() + OURS_MS;
      if (ourPlay > -Infinity && ourPlay < Infinity) ourPlay = now() + OURS_MS;
    }
    reached(done);
    counted = done;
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
    warming = null;
    warms = warm = false;
    askPlay(play);
    again = id === video;
    video = id;
    start = at;
    // Even when the page starts it by itself: the engine has to ask too, or it never notices that nothing comes.
    wants = false;
    report = null;
    aim = null;
    begun = stopped = true;
    shownAt = now();
    opening = setTimeout(opened, OPEN_MS);
  }

  /**
   * The video runs because it should. Else the page's own word is all there is: our pause or play may still be on its way.
   * Nor in the first second: from standing still, the clock and the page's delay together would look like a jump.
   */
  const runs = () => state() === 1 && wants && begun && counted >= askedNr && now() - ranAt > 1000;
  function isPaused() {
    // What the page has not heard of yet, or not begun with, counts as done: else its first step would look like a person's.
    if ((counted < askedNr || (state() === 2 && !begun)) && now() - askedAt < PLAY_MS) return !wants;
    return state() === 1 ? false : state() === 2 || state() === 0 ? true : !wants;
  }
  function getTime() {
    if (aim) return aim.to;
    if (!report || report.state === -1 || report.state === 5) return start;
    const passed = runs() ? Math.min(SILENT_MS, Math.max(0, now() - report.at)) : 0;
    const time = report.time + (passed / 1000) * report.rate;
    // A live stream is longer than the length it began with.
    return report.duration > 0 ? Math.max(report.time, Math.min(report.duration, time)) : time;
  }

  function heard(m: Report) {
    if (Math.abs(now() - m.at) > OLD_MS || older(m.done)) { skipped = true; reached(m.done); return; }
    if (warming && m.done >= warming.nr) { const { done } = warming; warming = null; done(); }
    if (warms && m.video === video) {
      warms = false;
      warm = m.state === 5;
      // Late, it did not wait but plays: that was us.
      if (!warm) askPlay(true);
    }
    const unheard = skipped;
    skipped = false;
    count(m.done);
    const wrong = m.video !== video;
    const early = first;
    first = false;
    // A play the page got before YouTube was there is lost: the engine has to ask again.
    if (early && m.done >= askedNr) wants = false;
    if (wrong) {
      if (early || now() - shownAt > OPEN_MS) { shownAt = now(); onLost(); }
      return;
    }
    onShows?.(video);
    if (opening && again && m.state !== 5 && Math.abs(m.time - start) > NEAR_S && now() - shownAt < OPEN_MS) return;
    const before = report;
    const shown = getTime();
    // A video that stands ready, or none yet, has no time of its own (getTime): it counts as there once the page has heard.
    const near = !aim || (!wants && counted >= aim.nr && (m.state === 5 || m.state === -1)) || (m.time > aim.to - THERE_S && m.time < aim.to + THERE_S + (m.state === 1 ? Math.max(0, OURS_MS - aim.until + now()) / 1000 : 0));
    // "Loading" at the old time is YouTube on its way, however long it takes.
    const astray = !near && now() >= (m.state === 3 ? aim!.at + LOAD_MS : aim!.until);
    // The room stopped a little further on while it loaded: a video that plays is brought there by the engine itself.
    const missed = near && aim?.again === true && !wants;
    if (near && aim) {
      start = aim.to;
      if (m.state === 1 && wants && aim.from !== null) late = Math.min(MAX_LEAD_S, Math.max(0, late + (aim.from + ((m.at - aim.at) / 1000) * m.rate - m.time) / 2));
    }
    // Neither our play nor our jump woke it: both are lost. It stands ready at the new place, and the engine has to ask again.
    const asleep = astray && wants && (m.state === 5 || m.state === -1);
    if (asleep) { start = aim!.to; wants = false; }
    if (near || astray) aim = null;
    // The old time once more, although the page has heard of the jump: the video is on its way.
    report = aim ? { ...m, time: aim.to } : m;
    // The same state once more may only be older than what we have just asked for.
    const changed = m.state !== before?.state;
    // Our pause is on its way: the time stands already, and if the video stops far from there that is not a person's jump.
    const stopping = !stopped && !wants;
    if (stopping && m.state === 1 && before) report = { ...report, time: shown };
    const slid = stopping && m.state !== 1 && Math.abs(getTime() - shown) > STEP_S;
    // Told to play from where it stood ready, it may begin somewhere else: at 0, when that place is past its end.
    const strayed = wants && (before?.state === 5 || before?.state === -1) && Math.abs(getTime() - shown) > STEP_S && now() - touchedAt >= TOUCH_MS;
    if (changed && m.state === 1) ranAt = now();
    if (m.state === 1 || m.state === 3) begun = true; else stopped = true;
    const ours = m.state === 2 ? !begun || now() < ourPause : m.state === 1 && (!stopped || now() < ourPlay);
    // Also when it began by itself, as part of `load`: else it would count as paused while its next jump loads.
    if (m.state === 1 && (ourPlay === Infinity || (changed && !ours))) wants = true;
    if (changed && !ours && (m.state === 2 || m.state === 0)) wants = false;
    if (m.state === 1 && ourPlay === Infinity) ourPlay = -Infinity;
    // Its first word, however late: whatever time it says is where YouTube put it, not where a person went.
    if (opening || !before) return opened();
    if (asleep) return;
    // The page was away or behind (a busy phone), or our jump ended somewhere else or too early. Where the video is by now is
    // for the engine a fresh start, not somebody's jump.
    if (astray || missed || slid || strayed || (before.state === 1 && m.at - before.at > SILENT_MS) || (unheard && Math.abs(getTime() - shown) > STEP_S)) return onOpened();
    if (changed && !ours && m.state === 1) listener?.('play');
    if (changed && !ours && m.state === 2) listener?.('pause');
    if (m.rate !== before.rate) listener?.('ratechange');
  }

  return {
    get last() { return report; },
    fineRate: false,
    // Not on a live stream: at its newest second the time is past the length it began with.
    mayNudge: () => report?.state === 1 && report.time < report.duration && report.duration <= LONGEST_S,
    seekNoise: true,
    // From the app's own view around the page, not the page's word: a phone may count our own commands in it as a tap.
    pressed: () => Math.abs(now() - touchedAt) < TOUCH_MS,
    touched() { touchedAt = now(); },
    soft(on) { if (on === soft) return; soft = on; page?.soft(on); },
    view(next: PlayerView | null, videoId: string = '', at: number = 0) {
      page = next;
      given = counted = pauseNr = askedNr = 0;
      begun = stopped = true;
      skipped = false;
      first = true;
      video = '';
      ourPlay = ourPause = -Infinity;
      // YouTube takes only whole seconds for the first video (page.ts).
      if (next) expect(videoId, Math.floor(at), false);
      else { answer?.('ok'); stopWaiting(); notPlaced(); warming = null; report = null; aim = null; wants = false; }
    },
    show(id, at, play, inMs = 0) {
      if (!page) return;
      const stops = !play && (wants || ourPlay > now());
      expect(id, at, play);
      warms = !play && inMs > 0;
      tell((p) => p.load(id, at, play, warms ? now() + inMs : 0));
      if (stops) { stopped = false; pauseNr = given; ourPause = now() + OURS_MS; }
      aimAt(at);
    },
    message(m) {
      switch (m.t) {
        // YouTube is there. A play asked for before may be lost or still on its way: its first word tells (`heard`).
        case 'ready': first = true; counted = 0; report = null; if (aim) aim.from = null; if (soft) page?.soft(true); break;
        case 'opens': if (m.video === video) onShows?.(video); break;
        case 'state': heard(m); break;
        case 'blocked': wants = false; ourPlay = -Infinity; answer?.('blocked'); break;
        case 'error': if (!older(m.done)) onRefused(m.code); break;
      }
    },

    getTime,
    getDuration: () => report?.duration ?? 0,
    getRate: () => report?.rate ?? 1,
    isPaused,
    isEnded: () => state() === 0,
    // What is loaded is still from the old place while a jump is on its way.
    // All of it counts too: nobody knows how long a live file is, and Vimeo loads nothing before it plays.
    canPlayThrough: () => !aim && (state() === 1 || (report !== null && (report.loaded === 1 || report.loaded * report.duration - report.time > 2))),
    prime: () => new Promise((done) => {
      // One that has played, or was asked to, is loaded or on its way.
      if (!page || warm || !standing() || state() === 0) return done();
      tell((p) => p.prime());
      warming = { nr: given, done };
    }),
    play() {
      answer?.('ok');
      warming = null;
      warm = false;
      const onItsWay = wants && !begun && counted < askedNr && now() - askedAt < SLOW_MS;
      wants = true;
      begun = false;
      stopped = true;
      askPlay(true);
      return new Promise((done) => {
        const began = now();
        let repeated = false;
        const finish = (result: 'ok' | 'blocked') => { clearInterval(timer); if (answer === finish) answer = null; done(result); };
        const timer = setInterval(() => {
          if (state() === 1 || now() - began > PLAY_MS) return finish('ok');
          if (!repeated && wants && now() - began > PLAY_AGAIN_MS && (state() === -1 || state() === 5 || (state() === 2 && !begun && counted === given))) { repeated = true; tell((p) => p.play()); }
        }, 200);
        answer = finish;
        if (placed) { notPlaced(); tell((p) => p.load(video, start, true, 0)); }
        // One that is still on its way is not sent again: a busy page would only get further behind.
        else if (!onItsWay) tell((p) => p.play());
        if (!onItsWay) { askedNr = given; askedAt = began; }
      });
    },
    pause() {
      // Only where there is something to pause: a tap on a video that stands ready stays the person's.
      const ours = wants || state() === 1 || ourPlay > now();
      if (ours) ourPause = now() + OURS_MS;
      // The clock stops here too, not only when the page has heard of it.
      if (report && !aim) report = { ...report, time: getTime(), at: now() };
      askPlay(false);
      wants = false;
      begun = true;
      tell((p) => p.pause());
      if (ours) { stopped = false; pauseNr = given; }
      askedNr = given;
      askedAt = now();
    },
    seek(seconds) {
      if (!standing()) {
        // One jump at a time: sent again and again it would never be done. The engine asks again once the page is there.
        if (aim && Math.abs(seconds - aim.to) < NEAR_S && now() - aim.at < LOAD_MS) { aim.again = true; return; }
        const to = wants && late >= LEAD_S && seconds + late < (report?.duration ?? 0) - NEAR_S ? seconds + late : seconds;
        tell((p) => p.seek(to));
        return aimAt(to, seconds);
      }
      start = seconds;
      notPlaced();
      warm = false;
      // It is not over any more, or a room that plays it in a loop would wait for it.
      if (state() === 0) report = null;
      placed = setTimeout(() => { placed = null; tell((p) => p.load(video, start, false, 0)); }, 0);
    },
    setRate(rate) { tell((p) => p.rate(rate)); },
    // One engine at a time: it asks again each time it takes the player.
    onEvent(next) { listener = next; },
    destroy() { answer?.('ok'); stopWaiting(); notPlaced(); warming = null; page = null; listener = null; },
  };
}
