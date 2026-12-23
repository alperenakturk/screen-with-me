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
/** A new video gets this long to say its first word; the one before may still speak meanwhile. */
const OPEN_MS = 4000;
const PLAY_MS = 5000;
/** YouTube sometimes drops a play that comes right after it got ready or after a jump. */
const PLAY_AGAIN_MS = 800;

export function createBridge({ now, onOpened, onLost, onRefused }: BridgeOptions): Bridge {
  let page: PlayerView | null = null;
  let video = '';
  let start = 0;
  /** What was asked for last. While YouTube loads, this says whether the video counts as playing. */
  let wants = false;
  let report: Report | null = null;
  let shownAt = 0;
  let opening: ReturnType<typeof setTimeout> | null = null;
  /** The page has only just begun to speak: another video now means that it never heard of the wanted one. */
  let first = true;
  let listener: ((event: PlayerEvent) => void) | null = null;
  let answer: ((result: 'ok' | 'blocked') => void) | null = null;

  const state = () => report?.state ?? -1;
  const stopWaiting = () => { if (opening) clearTimeout(opening); opening = null; };
  const opened = () => { stopWaiting(); onOpened(); };
  function expect(id: string, at: number) {
    answer?.('ok');
    stopWaiting();
    video = id;
    start = at;
    // Even when the page starts it by itself: the engine has to ask too, or it never notices that nothing comes.
    wants = false;
    report = null;
    shownAt = now();
    opening = setTimeout(opened, OPEN_MS);
  }

  function heard(m: Report) {
    if (Math.abs(now() - m.at) > OLD_MS) return;
    const wrong = m.video !== video;
    const early = first;
    first = false;
    if (wrong) {
      if (early || now() - shownAt > OPEN_MS) { shownAt = now(); onLost(); }
      return;
    }
    // The same video once more: YouTube may first repeat that it is at its end.
    if (opening && m.state === 0 && now() - shownAt < OPEN_MS) return;
    const before = report;
    report = m;
    if (m.state === 1) wants = true;
    if (m.state === 2 || m.state === 0) wants = false;
    if (opening) return opened();
    // The page was away (a busy phone) and the video ran on: for the engine that is a fresh start, not somebody's jump.
    if (before?.state === 1 && m.at - before.at > SILENT_MS) return onOpened();
    if (m.state !== before?.state && m.state === 1) listener?.('play');
    if (m.state !== before?.state && m.state === 2) listener?.('pause');
    if (before && m.rate !== before.rate) listener?.('ratechange');
  }

  return {
    fineRate: false,
    seekNoise: true,
    view(next: PlayerView | null, videoId: string = '', at: number = 0) {
      page = next;
      first = true;
      if (next) expect(videoId, at);
      else { answer?.('ok'); stopWaiting(); report = null; wants = false; }
    },
    show(id, at, play) {
      if (!page) return;
      expect(id, at);
      page.load(id, at, play);
    },
    message(m) {
      switch (m.t) {
        // A new page, perhaps after "Try again": it begins with the first video it was given.
        case 'ready': first = true; break;
        case 'state': heard(m); break;
        case 'blocked': wants = false; answer?.('blocked'); break;
        case 'error': onRefused(m.code); break;
      }
    },

    getTime() {
      if (!report) return start;
      const passed = report.state === 1 ? Math.min(SILENT_MS, Math.max(0, now() - report.at)) : 0;
      const time = report.time + (passed / 1000) * report.rate;
      return report.duration > 0 ? Math.min(report.duration, time) : time;
    },
    getDuration: () => report?.duration ?? 0,
    getRate: () => report?.rate ?? 1,
    isPaused: () => (state() === 1 ? false : state() === 2 || state() === 0 ? true : !wants),
    isEnded: () => state() === 0,
    canPlayThrough: () => state() === 1 || (report !== null && report.loaded * report.duration - report.time > 2),
    play() {
      answer?.('ok');
      wants = true;
      return new Promise((done) => {
        const began = now();
        let again = false;
        const finish = (result: 'ok' | 'blocked') => { clearInterval(timer); if (answer === finish) answer = null; done(result); };
        const timer = setInterval(() => {
          if (state() === 1 || now() - began > PLAY_MS) return finish('ok');
          if (!again && wants && now() - began > PLAY_AGAIN_MS && (state() === -1 || state() === 5)) { again = true; page?.play(); }
        }, 200);
        answer = finish;
        page?.play();
      });
    },
    pause() { wants = false; page?.pause(); },
    seek(seconds) { page?.seek(seconds); },
    setRate(rate) { page?.rate(rate); },
    // One engine at a time: it asks again each time it takes the player.
    onEvent(next) { listener = next; },
    destroy() { answer?.('ok'); stopWaiting(); page = null; listener = null; },
  };
}
