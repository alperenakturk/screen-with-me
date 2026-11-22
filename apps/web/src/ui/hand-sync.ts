// Card NX2 (owner's pick A, 22 Nov 2026): a film page watched without the extension. A web page can't read or control
// another site's video (same-origin rule), so each person opens the film in a window of their own beside the room and
// the room keeps a hand remote: ✅ Ready → ▶ Start together (a server-timed 3-2-1, everyone presses play on
// "Together!") → ⏸ Pause everyone (with an optional "we're at 1:02:15"). The same remote floats over the film window in
// the Document Picture-in-Picture window (talk-window.ts) on Chrome / Edge. Extension users never see any of this:
// their overlay syncs the film itself. Rules and state: @swm/shared/hand-sync, the room's Durable Object.
import { handPhase, type HandOp, type HandSync } from '@swm/shared/hand-sync';
import type { QueueItem } from '@swm/shared/protocol';
import { isPhone } from '../device.ts';
import { t } from '../i18n.ts';
import { playSound } from '../sound.ts';
import { canTalkWindow, closePip, openPip, pipShows, setPipPart, updatePip } from './talk-window.ts';

/** The film window's name: a second "Open the film" reuses it instead of opening another. */
export const FILM_WINDOW = 'sidelit-film';

let filmWin: Window | null = null;

/**
 * Opens (or brings forward) the film window. Called only from a click (pop-up blockers). The window starts blank and
 * same-origin, loses its way back to us (`opener = null`: the film site can't navigate the room tab, Security review),
 * then goes to the film. We keep the handle to see it close and to focus it. Returns false when the browser blocked it.
 */
export function openFilmWindow(url: string): boolean {
  if (filmWin && !filmWin.closed) {
    try {
      filmWin.focus();
    } catch {
      // Focus is a wish; the window is open either way.
    }
    return true;
  }
  // Computers: a real window, two thirds of the screen wide on its left (the room stays visible on the right).
  // Phones: a tab (they have no windows).
  const s = screen as Screen & { availLeft?: number; availTop?: number };
  const features = isPhone()
    ? ''
    : `popup,width=${Math.round(s.availWidth * (2 / 3))},height=${s.availHeight},left=${s.availLeft ?? 0},top=${s.availTop ?? 0}`;
  let w: Window | null = null;
  try {
    w = window.open('', FILM_WINDOW, features);
  } catch {
    w = null;
  }
  if (!w) return false;
  let blank = false;
  try {
    // Ours and blank: a new window. Reading it throws when it's our earlier film window (on the film site now).
    blank = w.location.href === 'about:blank';
  } catch {
    blank = false;
  }
  if (blank) {
    try {
      w.opener = null;
    } catch {
      // Older browsers: the film site could still see `opener`; the room never trusts anything from it anyway.
    }
    w.location.href = url;
  }
  filmWin = w;
  try {
    w.focus();
  } catch {
    // As above.
  }
  return true;
}

export function filmWindowOpen(): boolean {
  return !!filmWin && !filmWin.closed;
}

export interface HandRemoteHooks {
  send: (op: HandOp, at?: string) => void;
  /** Server time (ServerClock). */
  now: () => number;
  people: () => { id: string; name: string }[];
  myId: () => string | null;
  /** A locked room (host only) and I'm not the host: start / pause are the host's. */
  locked: () => boolean;
  /** The room's 3-2-1 over the video's place (`left`: ms to "Together!"). */
  countdown: (left: () => number) => void;
  /** A grey activity line in the chat. */
  log: (text: () => string) => void;
}

export interface HandRemote {
  /** The room's item now (a film page shows the remote; anything else hides it). */
  item: (item: QueueItem | null) => void;
  set: (hand: HandSync | null) => void;
  render: () => void;
  /** For the Test Lab. */
  state: () => Record<string, unknown>;
}

export function createHandRemote(root: HTMLElement, hooks: HandRemoteHooks): HandRemote {
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const openBtn = q<HTMLButtonElement>('#hand-open');
  const openNote = q('#hand-open-note');
  const status = q('#hand-status');
  const who = q('#hand-who');
  const readyBtn = q<HTMLButtonElement>('#hand-ready');
  const startBtn = q<HTMLButtonElement>('#hand-start');
  const pauseBtn = q<HTMLButtonElement>('#hand-pause');
  const atInput = q<HTMLInputElement>('#hand-at');
  const pipBtn = q<HTMLButtonElement>('#hand-pip');

  let item: QueueItem | null = null;
  let hand: HandSync | null = null;
  /** The countdown / pause I already reacted to (a re-sent state must not ring twice). */
  let seenStart: number | null = null;
  let seenPause: number | null = null;
  let tick: ReturnType<typeof setInterval> | null = null;
  let closedTimer: ReturnType<typeof setInterval> | null = null;
  const titleBefore = { text: '', flashing: false };

  const url = () => (item?.media.kind === 'page' ? item.media.url : null);
  const mine = () => (hand && item && hand.item === item.id ? hand : null);
  const here = () => {
    const people = hooks.people();
    const ids = new Set(people.map((p) => p.id));
    const ready = (mine()?.ready ?? []).filter((id) => ids.has(id));
    return { people, ready };
  };
  const amReady = () => {
    const me = hooks.myId();
    return !!me && here().ready.includes(me);
  };
  const left = () => {
    const h = mine();
    return h?.startAt !== undefined ? h.startAt - hooks.now() : 0;
  };

  function statusText(): string {
    const h = mine();
    const phase = handPhase(h, hooks.now());
    if (phase === 'paused') {
      const p = h!.pause!;
      return p.at ? t('hand.pausedAt', { name: p.by, at: p.at }) : t('hand.paused', { name: p.by });
    }
    if (phase === 'countdown') return t('hand.countdown', { n: Math.max(1, Math.ceil(left() / 1000)) });
    if (phase === 'playing') return t('hand.playing', { name: h!.startBy ?? '' });
    return t('hand.idle');
  }

  function render(): void {
    const u = url();
    root.hidden = u === null;
    if (u === null) return;
    const open = filmWindowOpen();
    openBtn.textContent = t(open ? 'hand.show' : 'hand.open');
    const { people, ready } = here();
    const phase = handPhase(mine(), hooks.now());
    status.textContent = statusText();
    status.dataset.phase = phase;
    const names = people.filter((p) => ready.includes(p.id)).map((p) => p.name);
    who.textContent = t('hand.readyCount', { n: ready.length, total: people.length }) + (names.length ? ` · ${names.join(', ')}` : '');
    who.hidden = phase === 'playing' || phase === 'countdown';
    const meReady = amReady();
    readyBtn.textContent = t(meReady ? 'hand.unready' : 'hand.ready');
    readyBtn.setAttribute('aria-pressed', String(meReady));
    readyBtn.hidden = phase === 'playing' || phase === 'countdown';
    const locked = hooks.locked();
    startBtn.hidden = phase === 'playing' || phase === 'countdown';
    startBtn.disabled = locked;
    startBtn.classList.toggle('primary', ready.length > 0 && ready.length >= people.length);
    pauseBtn.disabled = locked || phase === 'idle' || (phase === 'paused' && !atInput.value.trim());
    pauseBtn.hidden = phase === 'countdown';
    startBtn.title = pauseBtn.title = locked ? t('error.not_host') : '';
    pipBtn.hidden = !canTalkWindow();
    pipBtn.setAttribute('aria-pressed', String(pipShows('film')));
    updatePip();
  }

  // Cross-origin film window: only "is it closed" can be read. A light poll flips the button back.
  function watchClosed(): void {
    if (closedTimer !== null) return;
    closedTimer = setInterval(() => {
      if (filmWindowOpen() && url()) return;
      if (closedTimer !== null) clearInterval(closedTimer);
      closedTimer = null;
      render();
    }, 1000);
  }

  openBtn.addEventListener('click', () => {
    const u = url();
    if (!u) return;
    const ok = openFilmWindow(u);
    openNote.hidden = ok;
    if (ok) watchClosed();
    render();
  });
  readyBtn.addEventListener('click', () => hooks.send(amReady() ? 'unready' : 'ready'));
  startBtn.addEventListener('click', () => hooks.send('start'));
  pauseBtn.addEventListener('click', () => {
    const at = atInput.value.trim();
    hooks.send('pause', at || undefined);
    atInput.value = '';
  });
  atInput.addEventListener('input', render);
  pipBtn.addEventListener('click', () => {
    if (pipShows('film')) return closePip('film');
    void openPip('film').then(render);
  });

  // ---- The floating film remote (one part of the talk window) ----
  let pip: { status: HTMLElement; n: HTMLElement; ready: HTMLButtonElement; start: HTMLButtonElement; pause: HTMLButtonElement } | null = null;
  setPipPart('film', {
    height: 190,
    wanted: () => url() !== null,
    gone: () => {
      pip = null;
      render();
    },
    build: (doc) => {
      const make = (text: string, onClick: () => void) => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.addEventListener('click', onClick);
        return b;
      };
      const n = doc.createElement('div');
      n.className = 'hand-n';
      const s = doc.createElement('p');
      s.className = 'hand-status';
      s.setAttribute('role', 'status');
      const ready = make('', () => readyBtn.click());
      const start = make('', () => startBtn.click());
      const pause = make('', () => hooks.send('pause'));
      const row = doc.createElement('div');
      row.className = 'hand-row';
      row.append(ready, start, pause);
      pip = { status: s, n, ready, start, pause };
      const box = doc.createElement('div');
      box.append(n, s, row);
      return box;
    },
    update: () => {
      if (!pip) return;
      const phase = handPhase(mine(), hooks.now());
      const ms = left();
      pip.n.textContent = phase === 'countdown' ? String(Math.max(1, Math.ceil(ms / 1000))) : '';
      pip.n.hidden = phase !== 'countdown';
      pip.status.textContent = statusText();
      pip.ready.textContent = readyBtn.textContent;
      pip.ready.hidden = readyBtn.hidden;
      pip.ready.classList.toggle('on', amReady());
      pip.start.textContent = t('hand.start');
      pip.start.hidden = startBtn.hidden;
      pip.start.disabled = startBtn.disabled;
      pip.pause.textContent = t('hand.pause');
      pip.pause.hidden = phase === 'countdown';
      pip.pause.disabled = hooks.locked() || phase === 'idle' || phase === 'paused';
      const doc = pip.status.ownerDocument;
      doc.title = t('hand.pipTitle');
    },
  });

  // ---- The moment: sound, tab title, vibration (eyes are on the film window, not on this tab) ----
  /** The tab's title says the count (`text`), or goes back to what it was (`null`). */
  function flashTitle(text: string | null): void {
    if (text !== null && !titleBefore.flashing) {
      titleBefore.text = document.title;
      titleBefore.flashing = true;
    }
    if (text !== null) document.title = `${text} · ${titleBefore.text}`;
    else if (titleBefore.flashing) {
      document.title = titleBefore.text;
      titleBefore.flashing = false;
    }
  }

  function runCountdown(): void {
    if (tick !== null) clearInterval(tick);
    hooks.countdown(left);
    try {
      navigator.vibrate?.([80, 920, 80, 920, 80, 920, 400]);
    } catch {
      // No vibration here.
    }
    let lastN = -1;
    const step = () => {
      const ms = left();
      const n = ms > 0 ? Math.ceil(ms / 1000) : 0;
      if (n !== lastN) {
        lastN = n;
        playSound(n > 0 ? 'tick' : 'filmTime');
        flashTitle(n > 0 ? `${n}…` : t('hand.tabGo'));
      }
      render();
      if (ms <= -1500) {
        if (tick !== null) clearInterval(tick);
        tick = null;
        flashTitle(null);
        render();
      }
    };
    step();
    tick = setInterval(step, 100);
  }

  function set(next: HandSync | null): void {
    hand = next;
    const h = mine();
    if (h?.startAt !== undefined && h.startAt !== seenStart) {
      seenStart = h.startAt;
      if (h.startAt - hooks.now() > 0) runCountdown();
      if (h.startAt - hooks.now() > -2000 && h.startBy) {
        const by = h.startBy;
        hooks.log(() => t('hand.logStart', { name: by }));
      }
    }
    if (h?.pause && h.pause.ts !== seenPause) {
      const fresh = seenPause !== null || hooks.now() - h.pause.ts < 5000;
      seenPause = h.pause.ts;
      if (fresh) {
        if (tick !== null) clearInterval(tick);
        tick = null;
        hooks.countdown(() => 0);
        flashTitle(null);
        playSound('homeCall');
        const p = h.pause;
        hooks.log(() => (p.at ? t('hand.pausedAt', { name: p.by, at: p.at }) : t('hand.paused', { name: p.by })));
      }
    }
    render();
  }

  addEventListener('langchange', render);

  return {
    item: (next) => {
      if (next?.id !== item?.id) {
        seenStart = seenPause = null;
        openNote.hidden = true;
      }
      item = next?.media.kind === 'page' ? next : null;
      render();
      if (filmWindowOpen()) watchClosed();
    },
    set,
    render,
    state: () => {
      const { people, ready } = here();
      return {
        shown: !root.hidden,
        phase: handPhase(mine(), hooks.now()),
        ready: ready.length,
        people: people.length,
        me: amReady(),
        window: filmWindowOpen(),
        pip: pipShows('film'),
        status: status.textContent,
        startIn: mine()?.startAt !== undefined ? Math.round(left()) : null,
        pausedAt: mine()?.pause?.at ?? null,
      };
    },
  };
}
