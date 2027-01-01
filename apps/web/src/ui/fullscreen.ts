import { cleanChatText } from '@swm/shared/protocol';
import type { PlayerAdapter } from '@swm/shared/player';
import { formatTime } from '../media-info.ts';
import { canElementFullscreen, hasMouse, isPhoneLayout, isTouch, lockLandscape, onTurn, unlockOrientation } from '../device.ts';
import { t } from '../i18n.ts';
import { load, postToExtension, save } from '../storage.ts';
import { flashHint } from './hint.ts';
import { setIcon } from './icons.ts';
import { isTyping } from './reactions.ts';
import { debugHooks } from '../debug-lab.ts';
import { isTabbing } from './keys.ts';
import { frameOwner } from './frame-owner.ts';

/** Tam ekrandaki hızlı mesaj kutusu kısa mesajlar içindir. */
export const QUICK_CHAT_MAX = 120;
/** Fare bu kadar süre hareketsiz kalınca kontroller gizlenir. */
const IDLE_MS = 2500;
/** Card VC1: a click in the player gives the focus back after this when the volume didn't move… */
const FOCUS_FIRST_MS = 400;
/** …or this long after the volume stopped changing (a drag on YouTube's slider), and never later than FOCUS_MAX_MS. */
const FOCUS_REST_MS = 1200;
const FOCUS_MAX_MS = 10_000;
/**
 * The rail's hide toggle changed (the button on the rail itself or Settings → My screen); the new value is in
 * `opt:railAuto` ('1' = waits for the edge; anything else, the default since card RAIL2, = always out).
 */
export const RAIL_PIN_EVENT = 'swm-railpin';

interface FullscreenOptions {
  /**
   * Film sayfasının üstündeki katmandayız (kabuk): tarayıcının tam ekranı film sayfasının tamamına
   * uygulanır (video ve katman birlikte), oda kendi tam ekran görünümüne geçer (`fake-fs`).
   */
  shell?: boolean;
  /** Is our bar this player's remote (Shorts, the sync test; also in the window)? Otherwise the dock (option A). */
  ownControls?: () => boolean;
  /** Fullscreen started / ended. */
  onActive?: (on: boolean) => void;
  /** Is the video landscape (a phone turns sideways for it in fullscreen; not for Shorts)? */
  landscape?: () => boolean;
  theater: HTMLElement;
  getPlayer: () => PlayerAdapter | null;
  /** Card SYNC4: play / pause pressed on our own controls (button, picture, K / Space). */
  press: (play: boolean) => void;
  /** Card CHAT-KEEP: false when nothing went out; the words then stay in their box. */
  say: (text: string, box: HTMLInputElement) => boolean;
  onSkip: () => void;
  onRate: (rate: number) => void;
}

/**
 * Kendi tam ekran modumuz: ekranda sadece video kalır. Fare oynayınca altta
 * oynat/durdur, ilerleme çubuğu, emojiler, hızlı mesaj, sonraki video ve hız
 * belirir; hareketsiz kalınca kaybolur (fare imleci de gizlenir).
 *
 * YouTube iframe'i fare hareketlerini sayfaya iletmediği için tam ekranda
 * videonun üstüne görünmez bir katman (catcher) konur: hareketi o yakalar,
 * tek tık oynat/durdur, çift tık tam ekrandan çıkış yapar.
 */
export function createFullscreen({ shell = false, ownControls = () => true, onActive, landscape = () => true, theater, getPlayer, press, say, onSkip, onRate }: FullscreenOptions) {
  const q = <T extends HTMLElement>(selector: string) => theater.querySelector<T>(selector)!;
  const catcher = q('#fs-catcher');
  const controls = q('#fs-controls');
  const seek = q<HTMLInputElement>('#fs-seek');
  const time = q('#fs-time');
  const playButton = q<HTMLButtonElement>('#fs-play');
  const skipButton = q<HTMLButtonElement>('#fs-skip');
  const speed = q<HTMLSelectElement>('#fs-speed');
  const exitButton = q<HTMLButtonElement>('#fs-exit');
  const chatForm = q<HTMLFormElement>('#fs-chat');
  const chatInput = q<HTMLInputElement>('#fs-chat-input');
  chatInput.maxLength = QUICK_CHAT_MAX;
  const volumeBox = q('#fs-volume-box');
  const volume = q<HTMLInputElement>('#fs-volume');
  const muteButton = q<HTMLButtonElement>('#fs-mute');
  const ccButton = q<HTMLButtonElement>('#fs-cc');
  const enterButton = q<HTMLButtonElement>('#fs-enter');
  const wrap = q('.player-wrap');
  // Option A (owner's choice, 0.9.91.1): players with their own controls (YouTube, video files, the film page) keep
  // them in fullscreen too; our buttons are a vertical dock on the right edge (talk · together · watch), so the two
  // never overlap and the film is never made smaller. Each button has a line icon and a name with its shortcut.
  const dock = q('#fs-dock');
  const dockChat = q<HTMLButtonElement>('#dock-chat');
  const dockReact = q<HTMLButtonElement>('#dock-react');
  const dockSpeed = q<HTMLButtonElement>('#dock-speed');
  // Our own players' remote on the dock (0.9.91.13: Shorts in the room view, the sync test): play / pause and volume.
  const dockPlay = q<HTMLButtonElement>('#dock-play');
  const dockVol = q<HTMLButtonElement>('#dock-vol');
  const dockVolRange = q<HTMLInputElement>('#dock-vol-range');
  const dockSkip = q<HTMLButtonElement>('#dock-skip');
  const dockExit = q<HTMLButtonElement>('#dock-exit');
  // A phone turned sideways opens our own fullscreen (no tap, so no browser fullscreen): the browser's address bar
  // stays. This button makes it the real one (0.9.92.6, owner: "a proper fullscreen, no bar on top").
  const dockFull = q<HTMLButtonElement>('#dock-full');
  // 0.9.92.8 one remote (owner's picks 2A / 3A): the toolbar under the video goes; the rail holds the common buttons
  // and ⋯ the rest (speed, sync, next, the side panel, hiding the rail). 🎮 opens the games hall next to it.
  const dockMore = q<HTMLButtonElement>('#dock-more');
  const dockGame = q<HTMLButtonElement>('#dock-game');
  dockMore.addEventListener('click', () => dockLabels());
  // Card 6e (owner): the empty room has the rail too, so voice, cameras, games and emojis work before any video; the
  // video controls stay on it dimmed and say "add a video first" when pressed (capture phase: before their own handler).
  const NEEDS_VIDEO = '#dock-pin, #dock-exit, #dock-play, #dock-speed, #dock-skip, .dock-speed-opt, #dock-speed-row, .dock-more-item[data-press="#sync-all"], .dock-more-item[data-press="#skip"]';
  dock.addEventListener(
    'click',
    (event) => {
      if (!theater.classList.contains('rail-bare')) return;
      const button = (event.target as Element | null)?.closest<HTMLButtonElement>('button');
      if (!button?.matches(NEEDS_VIDEO) || (button === dockExit && isActive())) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      flashHint(button, t('rail.needVideo'));
    },
    true,
  );
  for (const item of q('#dock-more-pop').querySelectorAll<HTMLButtonElement>('[data-press]')) {
    item.addEventListener('click', () => {
      openPop(null);
      document.querySelector<HTMLButtonElement>(item.dataset.press!)?.click();
    });
  }
  const dockChatForm = q<HTMLFormElement>('#dock-chat-form');
  const dockChatInput = q<HTMLInputElement>('#dock-chat-input');
  dockChatInput.maxLength = QUICK_CHAT_MAX;
  const pops = new Map<HTMLButtonElement, HTMLElement>([
    [dockChat, dockChatForm],
    [dockReact, q('#dock-react-pop')],
    [dockVol, q('#dock-vol-pop')],
    [dockSpeed, q('#dock-speed-pop')],
    [dockMore, q('#dock-more-pop')],
  ]);
  setIcon(dockChat, 'chat');
  setIcon(dockReact, 'smile');
  setIcon(q('#dock-pin'), 'pin');
  setIcon(dockSkip, 'skip');
  setIcon(dockExit, 'fs-exit');
  setIcon(dockFull, 'fs-enter');
  dockMore.textContent = '⋯';
  dockGame.textContent = '🎮';

  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let progressTimer: ReturnType<typeof setInterval> | null = null;
  let seeking = false;
  let hoveringControls = false;

  let fake = false;
  /**
   * The room's own fullscreen without the browser's (iPhone has no fullscreen for page elements, 0.9.91.2): the theater
   * covers the window (`.pseudo-fs`); in the shell `fake` is the film page's fullscreen instead.
   */
  const isActive = () => fake || document.fullscreenElement === theater;
  /**
   * The site plays this video itself (YouTube / video file / sync test; not the film page): our bar is its only
   * remote, also in the normal (windowed) view, shown while the mouse is over the video (0.9.90.1).
   */
  let own = false;
  const shown = () => isActive() || own;
  /**
   * A player that keeps its own controls gets the dock instead of our bar: in fullscreen, and since 0.9.91.5 in the
   * window too (owner: "always there, on the film page, YouTube, fullscreen, the window, a phone held sideways"), when
   * the video is big enough for it (not on an upright phone: there the toolbar under the video has the same buttons).
   * In the window its last button opens fullscreen instead of leaving it.
   */
  const WINDOW_DOCK = { w: 480, h: 360 };
  function renderDock(): void {
    const r = wrap.getBoundingClientRect();
    // Card SRC3-fix1 part 3: a box narrowed to an upright picture (`.has-ar`) still has the card's width for the rail;
    // judging it by the narrow box would swap the rail for the bar under the video and shrink the picture further.
    const width = theater.classList.contains('has-ar') ? Math.max(r.width, theater.getBoundingClientRect().width) : r.width;
    const fits = width >= WINDOW_DOCK.w && r.height >= WINDOW_DOCK.h;
    // Our own players (Shorts, the sync test) get the dock too since 0.9.91.13 (owner: no more old bottom bar), with
    // ⏯ and the volume on it and our click catcher kept (click = play / pause, the wheel scrolls Shorts). The Shorts
    // view has its own bar under the video: there only fullscreen shows the dock.
    const shortsView = document.documentElement.classList.contains('shorts-view');
    const player = getPlayer();
    // One rail everywhere on a computer (card 2, owner): the empty room (or a film card on the site) gets it too, so the
    // old toolbar under the video is never needed there; phones keep their own layout.
    const bare = !player && !shell && !document.documentElement.classList.contains('phone') && !shortsView;
    const docked = (!!player || bare) && (isActive() || (fits && !(own && shortsView)));
    theater.classList.toggle('dock-mode', docked);
    // Beside the video, never on it (Research: no overlay on the YouTube player; owner: the same rail everywhere, the
    // film page too). CSS keeps phones out of it.
    theater.classList.toggle('side-rail', docked);
    theater.classList.toggle('rail-bare', docked && !player);
    // Without a video these only explain themselves (see NEEDS_VIDEO): dimmed, announced as unavailable, still pressable.
    for (const button of dock.querySelectorAll<HTMLElement>(NEEDS_VIDEO)) {
      if (!player && !(button === dockExit && isActive())) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }
    theater.classList.toggle('own-dock', docked && own);
    dockPlay.hidden = !own;
    dockVol.hidden = !own || !hasVolume(getPlayer());
    theater.classList.toggle('dock-window', docked && !isActive());
    setIcon(dockExit, isActive() ? 'fs-exit' : 'fs-enter');
    dockFull.hidden = !(fake && !shell && isTouch() && canElementFullscreen());
    dockLabels();
    if (!docked) openPop(null);
  }
  let openButton: HTMLButtonElement | null = null;
  /** The rail's "mouse left" timer: closes its windows LEAVE_MS after the mouse went off it. */
  let leaveTimer: ReturnType<typeof setTimeout> | null = null;
  /** One small window next to the dock at a time (message box, emojis, speed), lined up with its button. */
  function openPop(button: HTMLButtonElement | null): void {
    openButton = button;
    // Card R26: a window opened (Enter right after a click on the film) is not closed by the "mouse left the rail" timer
    // that click started.
    if (button && leaveTimer !== null) {
      clearTimeout(leaveTimer);
      leaveTimer = null;
    }
    for (const [b, pop] of pops) {
      const open = b === button;
      pop.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
      b.classList.toggle('on', open);
      if (open) pop.style.top = `${Math.max(0, b.offsetTop + b.offsetHeight / 2 - pop.offsetHeight / 2)}px`;
    }
    if (button === dockChat) {
      dockChatInput.focus();
      // Card R2: a resting rail is `visibility: hidden` until its wake has applied, and a hidden box can't take the
      // focus: the first Enter opened an empty window and only the second put the cursor in it. Try again after it shows.
      if (document.activeElement !== dockChatInput) {
        requestAnimationFrame(() => openButton === dockChat && dockChatInput.focus());
        setTimeout(() => openButton === dockChat && document.activeElement !== dockChatInput && dockChatInput.focus(), 120);
      }
    }
    else if (document.activeElement === dockChatInput) dockChatInput.blur();
    // A window closed: the rail goes too unless the mouse is still on it or at the edge.
    if (!button && edgeMode()) hideRailSoon();
  }
  const dockLabels = () => {
    const label = (b: HTMLElement, text: string) => {
      b.title = text;
      b.setAttribute('aria-label', text);
    };
    dock.setAttribute('aria-label', t('dock.label'));
    label(dockChat, t('dock.chat'));
    label(dockReact, t('dock.react'));
    label(q('#dock-pin'), t('dock.pin'));
    label(dockSpeed, t('speed'));
    label(dockSkip, t('skip'));
    label(dockPlay, t('dock.play'));
    label(dockVol, t('dock.volume'));
    label(dockExit, t(isActive() ? 'dock.exit' : 'dock.enter'));
    label(dockFull, t('dock.realFull'));
    label(dockMore, t('dock.more'));
    label(dockGame, t('tool.game'));
    const sideLabel = q('#dock-more-side');
    sideLabel.textContent = t(document.querySelector('.room.side-hidden') ? 'sideShow' : 'sideHide');
  };
  dockLabels();
  addEventListener('langchange', dockLabels);
  for (const [button] of pops) button.addEventListener('click', () => openPop(openButton === button ? null : button));
  for (const option of dock.querySelectorAll<HTMLButtonElement>('.dock-speed-opt[data-rate]')) {
    option.addEventListener('click', () => {
      onRate(Number(option.dataset.rate));
      openPop(null);
    });
  }
  dockSkip.addEventListener('click', onSkip);
  dockPlay.addEventListener('click', () => togglePlay());
  dockVolRange.addEventListener('input', () => {
    volume.value = dockVolRange.value;
    volume.dispatchEvent(new Event('input'));
  });
  dockVolRange.addEventListener('change', saveVolume);
  new MutationObserver(() => renderDock()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  dockExit.addEventListener('click', () => toggle());
  dockFull.addEventListener('click', () => upgrade());
  dockChatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = cleanChatText(dockChatInput.value.slice(0, QUICK_CHAT_MAX));
    if (text !== null && !say(text, dockChatInput)) return;
    dockChatInput.value = '';
    openPop(null);
    wake();
  });
  dockChatInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') openPop(null);
  });
  // A click anywhere else or Esc closes the open window (pressing inside it, e.g. several emojis, keeps it).
  document.addEventListener('pointerdown', (event) => {
    if (openButton && !dock.contains(event.target as Node)) openPop(null);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (openButton) openPop(null);
    // Our own fullscreen has no browser to leave it with Esc.
    else if (fake && !shell && !document.querySelector('.dialog-backdrop:not([hidden])')) exit();
  });
  /**
   * The rail's windows (emojis, ⋯, speed, the games hall; not the message box while it holds text) close when the
   * mouse goes off the rail onto the video, or when the video is clicked (0.9.93.2, owner: "in fullscreen it opens at
   * the right but doesn't go away when I move left"): an open window used to keep the rail out, and a click on a
   * YouTube frame never reaches the page to close it. The same "outside press" the page's own windows listen for.
   */
  // The message box stays while it holds text or the cursor (R26: Enter, then a mouse move on the film, closed it).
  const keepChat = () => openButton === dockChat && (dockChatInput.value.trim() !== '' || document.activeElement === dockChatInput);
  function closeRailWindows(): void {
    if (keepChat()) return;
    // Only when one of the rail's own windows is open: a window opened elsewhere since (⋯ More → Games in the top bar,
    // 450 ms after the mouse left the rail) must not get the "outside press" (card 6e harness found it).
    const railWindowOpen = openButton !== null || dock.querySelector('.game-menu:not([hidden]), .react-tray:not([hidden])') !== null;
    if (railWindowOpen) document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    letGoOfRail();
  }
  /**
   * 0.9.93.5 (owner's screenshot: in fullscreen the rail stayed while the video's own bar had gone): a rail button
   * keeps the focus after a click (⋯, 😀, an emoji), and after any key press (Esc closing its window, a shortcut) the
   * browser counts it as keyboard focus (`:focus-visible`), which held the rail out for good. Once the mouse leaves
   * the rail, the rail lets go of the focus (not the message box while it holds text); keyboard users who Tab into it
   * still keep it.
   */
  function letGoOfRail(): void {
    const focused = document.activeElement;
    if (!(focused instanceof HTMLElement) || !dock.contains(focused) || keepChat() || isTabbing()) return;
    focused.blur();
  }
  addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Tab') return;
      // Card A11y (K2): a resting rail is out of the tab order (hidden); a Tab press brings it out so its buttons are
      // reachable right after the video, and it rests again once the focus has moved on (railBusy holds it meanwhile).
      if (theater.classList.contains('dock-idle') && !theater.matches(':fullscreen, .fake-fs')) {
        // The rail's visibility fades (a transition), and at the start of a fade it still counts as hidden: the Tab
        // that woke it could skip it (CI saw the walk jump from the empty room to the Together card). Woken by a key,
        // it appears at once, so the focus can land on it with this very press.
        theater.classList.add('tab-wake');
        wakeDock();
        void dock.offsetWidth;
        requestAnimationFrame(() => requestAnimationFrame(() => theater.classList.remove('tab-wake')));
      }
    },
    true,
  );
  const LEAVE_MS = 450;
  /** When the mouse last reached the rail or its edge (a film move reported just before it is old news). */
  let edgeAt = 0;
  /**
   * EXT1: the film's frames said "at the edge" after our overlay last saw the mouse: the film has the mouse now, so its
   * next report ("away from the edge") is news even within 300 ms (the mouse passed back over the film's edge on its
   * way to the middle, and the rail stayed out).
   */
  let filmHasMouse = false;
  function sawEdge(): void {
    edgeAt = Date.now();
    filmHasMouse = false;
  }
  dock.addEventListener('mouseenter', () => {
    hoveringControls = true;
    sawEdge();
    if (leaveTimer !== null) clearTimeout(leaveTimer);
    leaveTimer = null;
    wakeDock();
  });
  dock.addEventListener('mouseleave', leftRail);
  function leftRail(): void {
    hoveringControls = false;
    // Off the rail onto a YouTube frame no move reaches the page: the mouse has left the edge.
    nearEdge = false;
    if (!edgeMode()) return;
    if (!openButton) letGoOfRail();
    hideRailSoon();
    if (leaveTimer !== null) clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => {
      leaveTimer = null;
      if (hoveringControls || nearEdge) return;
      closeRailWindows();
      hideRailSoon();
    }, LEAVE_MS);
  }
  // A click on the YouTube video: the page only learns that its focus went into the frame.
  addEventListener('blur', () =>
    setTimeout(() => {
      const frame = document.activeElement;
      if (!(frame instanceof HTMLIFrameElement) || !theater.contains(frame)) return;
      // Card R26 (owner: "after a click on the video Enter no longer opens the message box"): the keys went into the
      // player's frame, so none of the room's shortcuts (Enter, 1–8, P, M, T…) worked until a click on our page. The
      // page takes the focus back at once; the click itself, YouTube's seek bar, settings and captions still work,
      // only the player's own keyboard shortcuts are given up. Someone who Tabbed into the player keeps it.
      if (!isTabbing()) focusBackFrom(frame);
      closeRailWindows();
      if (edgeMode()) {
        nearEdge = false;
        hideRailSoon();
      }
    }),
  );

  /**
   * Card VC1 (owner: "I can't drag YouTube's volume, one click jumps it"): taking the focus away from the player's frame
   * at once ends a drag on YouTube's own volume slider. A click that doesn't move the volume (on the video, the seek
   * bar, a menu) still gives the focus back after a moment (R26); while the player's volume or mute keeps changing, the
   * person is dragging the slider: the focus waits until it has rested for a while (at most 10 s).
   */
  let focusWatch = 0;
  function focusBackFrom(frame: HTMLIFrameElement): void {
    const player = getPlayer();
    const read = () => `${player?.getVolume?.() ?? ''}|${player?.isMuted?.() ?? ''}`;
    const token = ++focusWatch;
    const started = Date.now();
    let last = read();
    let changedAt = 0;
    const look = () => {
      if (token !== focusWatch || document.activeElement !== frame) return;
      const now = read();
      if (now !== last) {
        last = now;
        changedAt = Date.now();
      }
      const waited = Date.now() - started;
      const done = changedAt ? Date.now() - changedAt >= FOCUS_REST_MS : waited >= FOCUS_FIRST_MS;
      if (done || waited >= FOCUS_MAX_MS) frame.blur();
      else setTimeout(look, 100);
    };
    setTimeout(look, 100);
  }
  // Card VC1: Test Lab `player.focus`: is the keyboard focus in the player's frame now, and the player's volume.
  debugHooks.register('player-focus', () => ({
    commands: [
      {
        id: 'player.focus',
        tab: 'status',
        run: () => {
          const active = document.activeElement;
          const text = JSON.stringify({ inPlayer: active instanceof HTMLIFrameElement && theater.contains(active), volume: getPlayer()?.getVolume?.() ?? null });
          return { en: text, tr: text };
        },
      },
    ],
  }));

  /**
   * The dock shows and hides with the player's own bar (owner: "when one hides, the other hides too"): it shows on
   * a mouse move over the video and while the video is paused, and hides after IDLE_MS without a move or when the
   * mouse leaves the video. On the film page its frames report mouse moves (`poke`). A YouTube frame keeps its mouse
   * moves to itself: there the dock shows when the mouse comes onto the video and hides after IDLE_MS, as YouTube's
   * bar does when the mouse rests. Hovering the dock or an open window of it keeps it. On touch screens it only fades
   * (a tap on a YouTube frame never reaches the page).
   */
  let dockTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * 0.9.93 (owner: "not on every mouse move: open when the mouse reaches the right side, close at once when it
   * leaves"): on a computer (the site, not the film page) the rail comes when the mouse is at the video's right edge
   * and goes HIDE_MS after it leaves. A YouTube frame keeps its mouse moves to itself, so a see-through strip on the
   * right edge (`#rail-edge`, clear of YouTube's own buttons at the top and bottom) notices the mouse there.
   * Card RAIL2 (owner, 21 Nov 2026): the rail stays out by default; its own last button (`#rail-pin`, and Settings →
   * My screen) switches it to waiting for the edge (`opt:railAuto`, a new key so everyone starts with it out).
   * Fullscreen YouTube keeps its own rules: there it always waits for the edge (nothing of ours over the YouTube
   * player by itself). Touch screens keep it faint as before.
   */
  const railAuto = () => load('opt:railAuto') === '1';
  /**
   * Card GL1 (owner, 27 Nov 2026): a game in my frame (the video's place, big mode, its fullscreen) holds the rail out.
   * Waiting for the edge, the rail came and went while a player typed on Five Frames' letter keys at the bottom right
   * (they sit inside the edge's 72 px, and each open or close moved the game under the mouse). Videos keep their rule.
   */
  const gameInFrame = () => frameOwner.current() === 'game';
  const pinWanted = () => gameInFrame() || (!railAuto() && !(isActive() && theater.classList.contains('yt-rail')));
  let railPin = pinWanted();
  // Card 2b (owner's B, 3 Nov 2026): the film page too. There the gutter beside the film is part of our overlay, so
  // the site sees the mouse reach it; the film narrows while the rail is out and widens again when it goes.
  const edgeMode = () => (!isTouch() || hasMouse()) && !railPin;
  let nearEdge = false;
  /** Mouse on the rail, one of its windows open (emojis, message box, ⋯, the games hall) or a key focus in it. */
  const railBusy = () =>
    // The flag can miss a mouseleave (a window opened over the rail under the mouse): ask the page too.
    (hoveringControls && dock.matches(':hover')) ||
    !!openButton ||
    !!dock.querySelector('.game-menu:not([hidden])') ||
    (isTabbing() && !!dock.querySelector(':focus-visible')) ||
    document.activeElement === dockChatInput;
  // Without the edge (film page, touch screens) a paused video keeps it too. A button's focus after a click no longer
  // does (0.9.93.6: after 🎙 / 📷 / ⋯ the rail stayed for good), only a keyboard user's (railBusy).
  // Always out with nothing playing (card 2: nothing to cover). The film page waits for the edge since card 2b.
  // Card 6g.1 (owner: "it should not behave differently in each place"): the empty room's rail waits at the edge like
  // the rail with a video; it stays out only where there is no edge mode (touch screens without a mouse).
  const railFixed = () => !getPlayer() && !edgeMode();
  const dockBusy = () => railFixed() || (edgeMode() ? nearEdge || railBusy() : railBusy() || getPlayer()?.isPaused() === true);
  function sleepDock(): void {
    if (dockTimer !== null) clearTimeout(dockTimer);
    dockTimer = null;
    if (railPin) return;
    if (dockBusy()) dockTimer = setTimeout(sleepDock, IDLE_MS);
    else theater.classList.add('dock-idle');
  }
  function wakeDock(): void {
    theater.classList.remove('dock-idle');
    if (dockTimer !== null) clearTimeout(dockTimer);
    dockTimer = setTimeout(sleepDock, IDLE_MS);
  }
  /** A mouse move on the video (or the film page's): brings the rail only where it doesn't wait for the edge. */
  function moved(): void {
    if (!edgeMode()) wakeDock();
  }
  /**
   * How long after the mouse leaves the rail goes. On the film page a little longer, and it opens only after the mouse
   * stays at the edge for a moment (card 2b): every open or close refits the film, so a mouse passing by must not make
   * it jump.
   */
  const HIDE_MS = shell ? 450 : 250;
  const OPEN_MS = shell ? 140 : 0;
  let openTimer: ReturnType<typeof setTimeout> | null = null;
  function hideRailSoon(): void {
    if (dockTimer !== null) clearTimeout(dockTimer);
    dockTimer = setTimeout(sleepDock, HIDE_MS);
  }
  /** `fromFilm`: the film's frames said the mouse is in its last FILM_EDGE px (card R5), not our own overlay. */
  function setNear(near: boolean, fromFilm = false): void {
    if (near === nearEdge) return;
    nearEdge = near;
    if (near && !fromFilm) sawEdge();
    if (openTimer !== null) clearTimeout(openTimer);
    openTimer = null;
    if (!near) return hideRailSoon();
    if (dockTimer !== null) clearTimeout(dockTimer);
    dockTimer = null;
    if (!OPEN_MS || !theater.classList.contains('dock-idle')) return theater.classList.remove('dock-idle');
    openTimer = setTimeout(() => {
      openTimer = null;
      if (nearEdge) theater.classList.remove('dock-idle');
    }, OPEN_MS);
  }
  /** How far into the video (and past its right edge, the gap beside it) counts as "the right side". */
  const EDGE_IN = 72;
  const EDGE_OUT = 28;
  /**
   * Where our page last saw the mouse, and a position the film page has since reported the mouse away from. When the
   * film widens, Chrome replays the last position in our overlay as a move (the mouse is long gone onto the film): that
   * replay must not bring the rail back (card 2b).
   */
  let lastXY = { x: -1, y: -1 };
  let staleXY: { x: number; y: number } | null = null;
  const replayed = (event: MouseEvent): boolean => {
    if (staleXY && Math.abs(event.clientX - staleXY.x) < 2 && Math.abs(event.clientY - staleXY.y) < 2) return true;
    staleXY = null;
    lastXY = { x: event.clientX, y: event.clientY };
    return false;
  };
  document.addEventListener(
    'mousemove',
    (event) => {
      if (replayed(event)) return;
      if (!edgeMode() || !theater.classList.contains('dock-mode')) return;
      const r = wrap.getBoundingClientRect();
      setNear(event.clientY >= r.top && event.clientY <= r.bottom && event.clientX >= r.right - EDGE_IN && event.clientX <= r.right + EDGE_OUT);
    },
    { passive: true },
  );
  const railEdge = q('#rail-edge');
  railEdge.addEventListener('mouseenter', (event) => !replayed(event) && edgeMode() && setNear(true));
  railEdge.addEventListener('mouseleave', (event) => {
    if (!edgeMode() || dock.contains(event.relatedTarget as Node)) return;
    setNear(false);
  });
  const railPinButton = q<HTMLButtonElement>('#rail-pin');
  function renderPin(): void {
    const auto = railAuto();
    // GL1: while a game holds the rail out the button can't hide it; it says so and waits (my choice is kept).
    const held = gameInFrame();
    railPinButton.disabled = held;
    railPinButton.setAttribute('aria-pressed', String(!auto));
    setIcon(railPinButton, auto ? 'rail-keep' : 'rail-hide');
    const text = t(held ? 'rail.game' : auto ? 'rail.keep' : 'rail.hide');
    railPinButton.title = text;
    railPinButton.setAttribute('aria-label', text);
    const next = pinWanted();
    if (next === railPin && theater.classList.contains('rail-pin') === railPin && theater.classList.contains('rail-edge-mode') === edgeMode()) return;
    railPin = next;
    theater.classList.toggle('rail-pin', railPin);
    theater.classList.toggle('rail-edge-mode', edgeMode());
    // Pinned, the edge is not watched: the next move after unpinning says where the mouse is.
    nearEdge = false;
    if (railPin) wakeDock();
    else if (edgeMode()) hideRailSoon();
  }
  railPinButton.addEventListener('click', () => {
    openPop(null);
    save('opt:railAuto', railAuto() ? '0' : '1');
    // Switched to waiting with the mouse on the rail: hovering keeps it (railBusy) until the mouse leaves.
    dispatchEvent(new Event(RAIL_PIN_EVENT));
  });
  addEventListener('langchange', renderPin);
  // Entering or leaving fullscreen, or a YouTube video coming or going, can change the rule (fullscreen YouTube waits).
  new MutationObserver(renderPin).observe(theater, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('fullscreenchange', renderPin);
  frameOwner.onChange(renderPin);
  // Card RAIL2: Test Lab `rail.pin` (title in ui/lab-texts.ts).
  debugHooks.register('rail-pin', () => ({
    commands: [
      {
        id: 'rail.pin',
        tab: 'video',
        run: () => {
          const text = JSON.stringify({ saved: load('opt:railAuto') ?? 'unset (fixed)', fixed: railPin, edgeMode: edgeMode(), resting: theater.classList.contains('dock-idle'), game: gameInFrame() });
          return { en: text, tr: text };
        },
      },
    ],
  }));
  addEventListener(RAIL_PIN_EVENT, renderPin);
  renderPin();

  // Volume is mine only (never sent to the room) and remembered in this browser.
  let wantVolume = Math.min(100, Math.max(1, Number(load('opt:volume') ?? '100') || 100));
  let wantMuted = load('opt:muted') === '1';
  function applyVolume(player: PlayerAdapter): void {
    player.setVolume?.(wantVolume / 100);
    player.setMuted?.(wantMuted);
  }
  /** Volume of the film page's player: it keeps its own level (per site), we only show and change it. */
  function readVolume(player: PlayerAdapter): void {
    if (own || !player.getVolume || document.activeElement === volume) return;
    wantVolume = Math.round(player.getVolume() * 100);
    wantMuted = player.isMuted?.() ?? false;
    renderVolume();
  }
  const hasVolume = (player: PlayerAdapter | null) =>
    !!player?.setVolume && (!('hasVolume' in player) || (player.hasVolume as () => boolean)());
  /** Saved for the site's own players only (the film page's level belongs to that site). */
  function saveVolume(): void {
    if (!own) return;
    save('opt:volume', String(wantVolume));
    save('opt:muted', wantMuted ? '1' : '0');
  }
  function renderVolume(): void {
    volume.value = String(wantMuted ? 0 : wantVolume);
    dockVolRange.value = volume.value;
    setIcon(dockVol, wantMuted || wantVolume === 0 ? 'volume-off' : 'volume');
    muteButton.textContent = wantMuted || wantVolume === 0 ? '🔇' : wantVolume < 50 ? '🔉' : '🔊';
  }
  let lastPlayer: PlayerAdapter | null = null;
  /** A new video opened (or closed): which remote and which buttons it has. */
  function checkPlayer(): void {
    const player = getPlayer();
    if (player === lastPlayer) return;
    lastPlayer = player;
    own = !!player && ownControls();
    theater.classList.toggle('own-controls', own);
    renderDock();
    // A new video shows the rail for a moment (so people know it is there), then it waits for the edge.
    wakeDock();
    volumeBox.hidden = !hasVolume(player);
    if (player && own) applyVolume(player);
    renderVolume();
    if (own && !isActive()) theater.classList.add('idle');
    if (shown()) startProgress();
    else stopProgress();
  }
  setInterval(() => {
    checkPlayer();
    // A paused video always shows the dock (its own bar shows too).
    if (theater.classList.contains('dock-idle') && (railFixed() || (!edgeMode() && getPlayer()?.isPaused()))) wakeDock();
  }, 300);
  new ResizeObserver(() => renderDock()).observe(wrap);
  function startProgress(): void {
    renderProgress();
    progressTimer ??= setInterval(renderProgress, 250);
  }
  function stopProgress(): void {
    if (progressTimer !== null) clearInterval(progressTimer);
    progressTimer = null;
  }

  /** Kabukta: oda tam ekran görünümüne geçer/çıkar; eklenti film sayfasını tam ekran yapar. */
  function setFake(on: boolean, tellExtension: boolean): void {
    if (fake === on) return;
    fake = on;
    theater.classList.toggle('fake-fs', on);
    if (!shell) {
      theater.classList.toggle('pseudo-fs', on);
      document.documentElement.classList.toggle('pseudo-fs', on);
    }
    onActiveChange();
    if (tellExtension) postToExtension({ type: 'fullscreen', on });
  }
  /** A phone held upright turns sideways for a landscape video (not for Shorts). */
  function turnSideways(on: boolean): void {
    if (on && landscape()) lockLandscape();
    else if (!on) unlockOrientation();
  }
  // Turning the phone sideways while a video plays opens our fullscreen (no browser fullscreen without a tap, so the
  // room's own); upright again closes it, if it was opened this way (setting "Yan çevirince tam ekran").
  let byTurning = false;
  onTurn((sideways) => {
    // Phones (0.9.92.8, owner: "turning sideways must not do things by itself"): no automatic fullscreen; the
    // sideways room offers one big ⛶ instead (phone.css `ph-turn`). Tablets (card T): sideways is the computer layout,
    // so the setting is off unless the person turned it on.
    if (shell || !isTouch() || isPhoneLayout() || load('opt:rotateFs') !== '1') return;
    if (sideways && !isActive() && getPlayer() && landscape() && !document.querySelector('#game-stage:not([hidden])')) {
      byTurning = true;
      setFake(true, false);
    } else if (!sideways && byTurning && fake) setFake(false, false);
  });
  function enter(): void {
    if (shell) return setFake(true, true);
    if (!canElementFullscreen()) return setFake(true, false);
    theater.requestFullscreen().then(
      () => turnSideways(true),
      () => setFake(true, false),
    );
  }
  /** Our own fullscreen → the browser's (a tap is needed for that): no address bar, and a landscape video turns. */
  function upgrade(): void {
    if (!fake || shell || !canElementFullscreen()) return;
    byTurning = false;
    setFake(false, false);
    theater.requestFullscreen().then(
      () => turnSideways(true),
      () => setFake(true, false),
    );
  }
  /** TV version: the room stays in its own fullscreen (no way out, the TV has nothing else to show). */
  let pinned = false;
  function exit(): void {
    if (pinned) return;
    byTurning = false;
    if (shell) setFake(false, true);
    else if (fake) setFake(false, false);
    else {
      turnSideways(false);
      void document.exitFullscreen().catch(() => {});
    }
  }

  function wake(): void {
    moved();
    theater.classList.remove('idle');
    if (idleTimer !== null) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      // Yazı yazarken ya da kontrollerin üstündeyken gizleme. Kabukta fare film sayfasında oynayınca eklenti
      // haber verir (poke). "Video kontrollerin üstünde" seçiliyse çubuğun kendi yeri var: hep görünür.
      if (hoveringControls || openButton || document.activeElement === chatInput || seeking) wake();
      // In the window a paused video keeps its bar while the mouse is on it (like YouTube).
      else if (own && !isActive() && over && getPlayer()?.isPaused()) wake();
      else theater.classList.add('idle');
    }, IDLE_MS);
  }

  function renderProgress(): void {
    const player = getPlayer();
    const duration = player?.getDuration() ?? 0;
    const current = player?.getTime() ?? 0;
    if (!seeking) seek.value = duration > 0 ? String(Math.round((current / duration) * 1000)) : '0';
    const at = seeking && duration > 0 ? (Number(seek.value) / 1000) * duration : current;
    time.textContent = `${formatTime(at)} / ${formatTime(duration)}`;
    playButton.textContent = player && !player.isPaused() ? '⏸' : '▶';
    setIcon(dockPlay, player && !player.isPaused() ? 'pause' : 'play');
    volumeBox.hidden = !hasVolume(player);
    if (player) readVolume(player);
    // Captions: only when the video has them (YouTube says so once it plays).
    const cc = player?.captions?.() ?? null;
    ccButton.hidden = cc === null;
    ccButton.classList.toggle('on', cc === true);
  }

  function togglePlay(): void {
    const player = getPlayer();
    if (!player) return;
    // The sync engine takes it for the person's own action and tells the room, like a press on YouTube's own button.
    press(player.isPaused());
    renderProgress();
  }

  function onActiveChange(): void {
    renderDock();
    onActive?.(isActive());
    if (isActive()) {
      wake();
      startProgress();
    } else {
      if (idleTimer !== null) clearTimeout(idleTimer);
      // Back in the window: our bar waits for the mouse (only for the site's own players).
      theater.classList.toggle('idle', own);
      if (!own) stopProgress();
      chatInput.blur();
    }
  }
  /**
   * Card QA3 (1): a browser add-on can answer our fullscreen request with its own "fullscreen" (Chrome add-ons that
   * offer "Windowed / In-window / Fullscreen"): the theater is made to cover the window or a small window and
   * `document.fullscreenElement` says it is fullscreen, but the browser's `:fullscreen` never matches, so the room's
   * fullscreen look (the messages over the video, no toolbar under it) never came. Such a lent fullscreen gets our own
   * look (`fake-fs`, as on an iPhone).
   */
  const lentFullscreen = () => !shell && !fake && document.fullscreenElement === theater && !theater.matches(':fullscreen');
  function markLent(): void {
    theater.classList.toggle('lent-fs', lentFullscreen());
    theater.classList.toggle('fake-fs', fake || lentFullscreen());
  }
  document.addEventListener('fullscreenchange', () => {
    if (shell) return;
    markLent();
    if (!document.fullscreenElement) turnSideways(false);
    onActiveChange();
  });
  debugHooks.register('fullscreen', () => ({
    commands: [
      {
        // Card QA3: is the room in fullscreen, whose (the browser's, an add-on's lent one, our own) and do messages show.
        id: 'fullscreen.state',
        tab: 'screen',
        run: () =>
          JSON.stringify({
            active: isActive(),
            real: theater.matches(':fullscreen'),
            lent: theater.classList.contains('lent-fs'),
            own: fake,
            messagesShown: getComputedStyle(theater.querySelector('#toasts')!).display !== 'none',
            // QA5 (1): the messages' font is the page's (an add-on's in-window fullscreen once gave them Times New Roman).
            siteFont: getComputedStyle(theater.querySelector('#toasts')!).fontFamily === getComputedStyle(document.body).fontFamily,
          }),
      },
    ],
  }));

  for (const type of ['mousemove', 'mousedown', 'touchstart'] as const) {
    theater.addEventListener(type, () => isActive() && wake(), { passive: true });
    // In the window: only while the mouse is on the video itself.
    wrap.addEventListener(
      type,
      () => {
        if (own && !isActive()) wake();
        else if (!isActive()) moved();
      },
      { passive: true },
    );
  }
  let over = false;
  wrap.addEventListener('mouseenter', () => {
    over = true;
    moved();
  });
  // Leaving the video hides our bar at once in the window (YouTube's used to linger for seconds).
  wrap.addEventListener('mouseleave', () => {
    over = false;
    // The players' own bars hide when the mouse leaves a playing video: the dock too (not in fullscreen, where the
    // mouse never leaves).
    // BH10 (owner): "Keep the controls open" holds it in the window too (it used to rest here, pinned or not).
    if (edgeMode()) setNear(false);
    else if (!railPin && !isActive() && getPlayer()?.isPaused() === false && !railBusy()) {
      if (dockTimer !== null) clearTimeout(dockTimer);
      theater.classList.add('dock-idle');
    }
    if (!own || isActive() || seeking || document.activeElement === volume) return;
    if (idleTimer !== null) clearTimeout(idleTimer);
    theater.classList.add('idle');
  });
  controls.addEventListener('mouseenter', () => (hoveringControls = true));
  controls.addEventListener('mouseleave', () => (hoveringControls = false));

  // Çift tıkta iki kez oynat/durdur olmasın diye tek tık biraz beklenir.
  let clickTimer: ReturnType<typeof setTimeout> | null = null;
  catcher.addEventListener('click', () => {
    if (clickTimer !== null) return;
    clickTimer = setTimeout(() => {
      clickTimer = null;
      togglePlay();
    }, 220);
  });
  catcher.addEventListener('dblclick', () => {
    if (clickTimer !== null) clearTimeout(clickTimer);
    clickTimer = null;
    // Double click: out of fullscreen, or (in the window) into it, like on YouTube.
    if (isActive()) exit();
    else toggle();
  });
  enterButton.addEventListener('click', () => toggle());
  volume.addEventListener('input', () => {
    const value = Number(volume.value);
    // Sliding to 0 = muted; the last real level is kept for unmuting.
    wantMuted = value === 0;
    if (value > 0) wantVolume = value;
    const player = getPlayer();
    if (player) applyVolume(player);
    muteButton.textContent = wantMuted ? '🔇' : wantVolume < 50 ? '🔉' : '🔊';
  });
  volume.addEventListener('change', saveVolume);
  muteButton.addEventListener('click', () => {
    wantMuted = !wantMuted;
    if (!wantMuted && wantVolume === 0) wantVolume = 50;
    saveVolume();
    const player = getPlayer();
    if (player) applyVolume(player);
    renderVolume();
  });
  ccButton.addEventListener('click', () => {
    const player = getPlayer();
    const on = player?.captions?.();
    if (on === null || on === undefined) return;
    player!.setCaptions?.(!on);
    renderProgress();
  });
  playButton.addEventListener('click', togglePlay);
  skipButton.addEventListener('click', onSkip);
  exitButton.addEventListener('click', exit);
  speed.addEventListener('change', () => onRate(Number(speed.value)));

  seek.addEventListener('input', () => {
    seeking = true;
    renderProgress();
  });
  seek.addEventListener('change', () => {
    const player = getPlayer();
    const duration = player?.getDuration() ?? 0;
    // Sarma da doğrudan oynatıcıya yapılır; motor zamandaki sıçramayı görüp odaya yayar.
    const to = (Number(seek.value) / 1000) * duration;
    if (player && duration > 0 && !player.place?.(to)) player.seek(to);
    seeking = false;
    renderProgress();
  });

  // Keyboard: Enter goes to the quick message box (not while typing in a box).
  document.addEventListener('keydown', (event) => {
    // Space / K are the key router's (ui/keys.ts, card KB1: `playPause` below).
    if (!isActive() || isTyping(event.target)) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      wake();
      if (theater.classList.contains('dock-mode')) openPop(dockChat);
      else chatInput.focus();
    }
  });

  chatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = cleanChatText(chatInput.value.slice(0, QUICK_CHAT_MAX));
    if (text !== null && !say(text, chatInput)) return;
    chatInput.value = '';
    chatInput.blur();
    wake();
  });
  chatInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') chatInput.blur();
  });

  function toggle(): void {
    if (isActive()) exit();
    else enter();
  }

  return {
    isActive,
    pin(): void {
      setFake(true, false);
      pinned = true;
    },
    /**
     * Card R2: the rail's message box, for Enter where the side panel is not on screen (cinema mode). False when the
     * rail has no message box here (then the caller uses the chat panel).
     */
    openChat(): boolean {
      if (!theater.classList.contains('dock-mode') || !dockChat.getClientRects().length) return false;
      wakeDock();
      openPop(dockChat);
      return true;
    },
    /** Shows the rail for a moment even where it waits for the edge (an emoji rises from its 😀, card 2a). */
    showRail(): void {
      if (theater.classList.contains('dock-mode')) wakeDock();
    },
    /**
     * Başka yerden gelen hareket (film sayfasında fare oynadı): kontroller belirsin. `edge` (card R5, sent by extensions
     * with that card): the mouse is in the last FILM_EDGE px of the film, which brings the rail like our own edge strip
     * (after OPEN_MS, so a mouse only passing by doesn't make the film jump).
     */
    poke(edge?: boolean): void {
      if (shell && edgeMode() && edge === true) {
        filmHasMouse = true;
        setNear(true, true);
        return;
      }
      // Card 2b: a move reported by the film's frames means the mouse is on the film, not on the rail or at the edge. On
      // the film page the overlay may never hear the mouse leave (it jumps from our rail into the film's hole), so this
      // counts as leaving; a move reported right after the mouse reached the edge is from before it.
      if (shell && edgeMode() && (filmHasMouse || Date.now() - edgeAt > 300)) {
        filmHasMouse = false;
        staleXY = lastXY;
        leftRail();
      }
      if (isActive()) wake();
      else moved();
    },
    toggle,
    /** Card KB1: Space / K from the key router: play / pause the room's video (and wake the controls in fullscreen). */
    playPause(): void {
      togglePlay();
      if (isActive()) wake();
    },
    /** Kabukta film sayfasının tam ekranı bitti/başladı (Esc vb.): görünüm de uysun. */
    syncShell(on: boolean): void {
      setFake(on, false);
    },
    setRate(rate: number): void {
      // Its old select lists the usual speeds only; a custom one (card UI2) shows on the button and the pickers.
      if ([...speed.options].some((o) => Number(o.value) === rate)) speed.value = String(rate);
      dockSpeed.textContent = `${rate}×`;
      for (const option of dock.querySelectorAll<HTMLElement>('.dock-speed-opt')) option.classList.toggle('on', Number(option.dataset.rate) === rate);
    },
    setSkipEnabled(enabled: boolean): void {
      skipButton.disabled = !enabled;
      dockSkip.disabled = !enabled;
    },
  };
}
