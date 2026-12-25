import { el } from '../dom.ts';
import { canShareSheet, isPhoneLayout, onPhoneLayout, onTurn } from '../device.ts';
import { t, type I18nKey } from '../i18n.ts';
import { debugHooks } from '../debug-lab.ts';
import { flashHint } from './hint.ts';
import { switchNote, watchCamVideo } from './cam-watch.ts';
import type { PartySwitch, SettingsSection } from './room-more.ts';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

/**
 * The room on a phone: an app screen (PH1, owner's pick A of `docs/internal/design/phone-room.md`, 13 Nov 2026).
 *
 * The page keeps the desktop room's DOM (every feature works the same); room.css lays it out under
 * `<html class="ph-room">` and a bottom tab bar (`data-ph-tab` on <html>) switches between four panels, no router:
 * - 🎬 Room: the video, the strip (faces · 📌 ⏩ 🔄 ⏭), the chat with its activity lines, ONE input row
 *   (🔗 · box · 🎙 · 📷 · 😀; ➤ takes 🎙 📷's place while typing; 😀 = reactions + 🖼 Send an image).
 * - 🔍 Search: the room's own link / search box and results, and "Up next" (the queue).
 * - 🎮 Games: the games hall (games/stage.ts opens it next to this tab's own hidden trigger).
 * - 👤 Me: the profile and every settings category as cards (borrowed from the settings window, all shown).
 * Panels borrow the room's own nodes and put them back when another tab opens; the tab is kept per room for a reload.
 * A face whose camera is on shows the live picture in its circle; tapping the faces opens the People sheet.
 */
export interface PhoneRoomDeps {
  root: HTMLElement;
  myId: () => string | null;
  /** The settings window (Shorts' ⋯ → Settings; in the room the Me tab holds the categories). */
  openSettings: (section?: SettingsSection) => void;
  /** The settings window's categories and its "lend them to the Me tab" switch (PH1). */
  settings: { sections: () => HTMLElement[]; setInPage: (on: boolean) => void };
  /** The Me tab's head: my avatar and name (a tap opens the profile). */
  meHead: () => HTMLElement;
  /** The hidden 🎮 the games hall opens beside on the Games tab. Made by room.ts (card BUD2: this module loads only
   * once the phone layout turns on, but games/stage.ts takes its triggers when the room starts). */
  gamesButton: HTMLButtonElement;
  /** Card PARTY1: the room's party lights switch (a row in the 😀 sheet). */
  party: PartySwitch;
}

/** The settings categories the Me tab holds (the phone essentials). */
const ME_SECTIONS = ['me', 'room', 'sound', 'about'];
/** PH5c: the most camera tiles the phone's row shows (the last place goes to "+k" when there are more). */
const CAM_ROW_MAX = 3;
/** PH5e: the most tiles the big grid in an empty frame shows. */
const CAM_BIG_MAX = 6;
type Borrowed = { node: Element; parent: Node; next: Node | null };
type Tab = 'room' | 'search' | 'games' | 'me';
const TABS: [Tab, string, I18nKey][] = [
  ['room', '🎬', 'phone.tab.room'],
  ['search', '🔍', 'phone.tab.search'],
  ['games', '🎮', 'phone.tab.games'],
  ['me', '👤', 'phone.tab.me'],
];
const SECTION_TITLES: Record<string, I18nKey> = {
  me: 'settings.secMe',
  room: 'settings.secRoom',
  sound: 'settings.secSound',
  about: 'settings.secAbout',
};

export function createPhoneRoom(deps: PhoneRoomDeps) {
  const { root } = deps;
  const html = document.documentElement;
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel) ?? document.querySelector<T>(sel);
  const roomBox = $('.room');
  const borrow = (nodes: Element[]): Borrowed[] => nodes.map((node) => ({ node, parent: node.parentNode!, next: node.nextSibling }));
  const giveBack = (list: Borrowed[]) => {
    for (const { node, parent, next } of list.reverse()) parent.insertBefore(node, next && next.parentNode === parent ? next : null);
  };

  // ---- When the phone layout is on: a phone (or a phone-narrow window), in the room, not the Shorts view / TV ----
  const decide = () => {
    const phone = isPhoneLayout() && !html.classList.contains('tv-mode');
    const shorts = phone && html.classList.contains('shorts-view');
    if (shorts !== html.classList.contains('ph-shorts')) {
      html.classList.toggle('ph-shorts', shorts);
      placeShortsBar(shorts);
      if (!shorts && sheet.dataset.sheet?.startsWith('shorts')) closeSheet();
    }
    const on = phone && !shorts;
    if (on === html.classList.contains('ph-room')) return;
    html.classList.toggle('ph-room', on);
    if (on) {
      // The tab kept from before a reload opens once the room has finished setting up (the Me tab draws the
      // settings, which read the room's state).
      setTab('room', false);
      const saved = savedTab();
      if (saved !== 'room') queueMicrotask(() => html.classList.contains('ph-room') && setTab(saved, false));
    }
    else {
      setTab('room', false);
      if (!sheet.dataset.sheet?.startsWith('shorts')) closeSheet();
    }
    placeCams();
  };

  // ---- Bottom sheets (People, the chat sideways and in Shorts, Shorts' ⋯): list rows, no grip, no shadow ----
  const backdrop = el('div', { class: 'ph-backdrop', hidden: '' });
  const sheet = el('section', { class: 'ph-sheet', role: 'dialog', 'aria-modal': 'true', hidden: '' });
  const head = el('div', { class: 'ph-sheet-head' });
  const body = el('div', { class: 'ph-sheet-body' });
  sheet.append(head, body);
  // Inside the room's root: the room's code finds the panels a sheet borrows (it searches the root, not the page).
  root.append(backdrop, sheet);
  let borrowed: Borrowed[] = [];
  let onSheetClose: (() => void) | null = null;
  /** A history entry while a sheet is open: the phone's back button closes it. */
  let historyEntry = false;

  function openSheet(opts: { title?: string; nodes: Element[]; tall?: boolean; borrow?: Element[]; onClose?: () => void; name: string }): void {
    closeSheet(true);
    head.replaceChildren(...(opts.title ? [el('h3', {}, opts.title)] : []));
    const close = el('button', { type: 'button', class: 'icon-btn ph-sheet-close', 'aria-label': t('close'), title: t('close') }, '✕');
    close.addEventListener('click', () => closeSheet());
    head.append(close);
    borrowed = borrow(opts.borrow ?? []);
    body.replaceChildren(...opts.nodes);
    sheet.classList.toggle('tall', opts.tall === true);
    sheet.dataset.sheet = opts.name;
    onSheetClose = opts.onClose ?? null;
    backdrop.hidden = false;
    sheet.hidden = false;
    sheet.style.translate = '';
    if (!historyEntry) {
      history.pushState({ ...(history.state ?? {}), phSheet: true }, '');
      historyEntry = true;
    }
  }

  function closeSheet(keepHistory = false): void {
    if (sheet.hidden) return;
    sheet.hidden = true;
    backdrop.hidden = true;
    giveBack(borrowed);
    borrowed = [];
    body.replaceChildren();
    const done = onSheetClose;
    onSheetClose = null;
    done?.();
    if (historyEntry && !keepHistory) {
      historyEntry = false;
      if (history.state?.phSheet) history.back();
    }
  }
  addEventListener('popstate', () => {
    // Card UI6c: a dialog's own entry above the sheet's went back (the dialog closed): the sheet stays.
    if (!historyEntry || history.state?.phSheet) return;
    historyEntry = false;
    closeSheet(true);
  });
  backdrop.addEventListener('click', () => closeSheet());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !sheet.hidden) closeSheet();
  });
  // Pull the sheet down by its head to close it.
  let drag: { y: number; id: number } | null = null;
  head.addEventListener('pointerdown', (event) => {
    if ((event.target as Element).closest('button')) return;
    drag = { y: event.clientY, id: event.pointerId };
    head.setPointerCapture(event.pointerId);
  });
  head.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    sheet.style.translate = `0 ${Math.max(0, event.clientY - drag.y)}px`;
  });
  const endDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const moved = event.clientY - drag.y;
    drag = null;
    if (moved > 90) closeSheet();
    else sheet.style.translate = '';
  };
  head.addEventListener('pointerup', endDrag);
  head.addEventListener('pointercancel', endDrag);

  // The room's own small windows (emoji tray, games, speed) are bottom sheets on a phone too, but a tap on the video
  // never reaches the page (YouTube's frame takes it), so they get a backdrop: a tap on it is a press outside them,
  // which closes them by their own rules.
  const popBackdrop = el('div', { class: 'ph-backdrop ph-pop-backdrop', hidden: '' });
  root.append(popBackdrop);
  const POPS = '.toolbar :is(.react-tray, .speed-pop), .shorts-bar :is(.react-tray, .shorts-feed-pop, .game-menu)';
  const watchPops = () => {
    const open = (html.classList.contains('ph-room') || html.classList.contains('ph-shorts')) && !!root.querySelector(`:is(${POPS}):not([hidden])`);
    // Only on a change: setting the attribute is itself a mutation this observer sees.
    if (popBackdrop.hidden === open) popBackdrop.hidden = !open;
  };
  new MutationObserver(watchPops).observe(root, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

  /** A sheet's or the Me tab's list row: icon, words, an optional muted value at the end (decision 1: rows, not tiles). */
  const row = (icon: string, label: string, action: () => void, end?: string) => {
    const button = el('button', { type: 'button', class: 'ph-row' }, el('span', { class: 'ph-row-ico', 'aria-hidden': 'true' }, icon), el('span', { class: 'ph-row-label' }, label));
    if (end) button.append(el('span', { class: 'ph-row-end' }, end));
    button.addEventListener('click', action);
    return button;
  };
  /** Closes the sheet, then presses one of the room's own buttons (its popups open as sheets of their own). */
  const press = (selector: string) => () => {
    closeSheet();
    requestAnimationFrame(() => $<HTMLButtonElement>(selector)?.click());
  };
  /** 🔗: the room's invite (the phone's share sheet, or the link copied with a note by `anchor`). */
  const invite = (anchor: HTMLElement) => {
    closeSheet();
    $<HTMLButtonElement>('#invite-btn')?.click();
    if (!canShareSheet()) flashHint(anchor, t('phone.more.copied'));
  };

  // ---- The bottom tab bar (option A): 🎬 Room · 🔍 Search · 🎮 Games · 👤 Me ----
  const tabKey = `phTab:${location.pathname}`;
  const savedTab = (): Tab => {
    try {
      const v = sessionStorage.getItem(tabKey);
      return v === 'search' || v === 'games' || v === 'me' ? v : 'room';
    } catch {
      return 'room';
    }
  };
  const tabBar = el('nav', { class: 'ph-tabs', role: 'tablist', 'aria-label': t('phone.tabs') });
  const tabButtons = new Map<Tab, HTMLButtonElement>();
  const panels = new Map<Tab, HTMLElement>();
  for (const [tab, icon, label] of TABS) {
    const button = el(
      'button',
      { type: 'button', class: 'ph-tab', role: 'tab', id: `ph-tab-${tab}`, 'data-ph-tab': tab, 'aria-selected': 'false', tabindex: '-1' },
      el('span', { class: 'ph-tab-ico', 'aria-hidden': 'true' }, icon),
      el('span', { class: 'ph-tab-label', 'data-i18n': label }, t(label)),
    ) as HTMLButtonElement;
    button.addEventListener('click', () => setTab(tab));
    tabButtons.set(tab, button);
    tabBar.append(button);
    if (tab !== 'room') {
      const panel = el('section', { class: 'ph-panel', role: 'tabpanel', 'data-ph-panel': tab, 'aria-labelledby': `ph-tab-${tab}`, hidden: '' });
      panels.set(tab, panel);
      roomBox?.append(panel);
    }
  }
  // Arrow keys move between the tabs, like the computer's tabs.
  tabBar.addEventListener('keydown', (event) => {
    const order = TABS.map(([tab]) => tab);
    const at = order.indexOf(tab);
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = order[(at + step + order.length) % order.length]!;
    setTab(next);
    tabButtons.get(next)?.focus();
  });
  roomBox?.append(tabBar);

  let tab: Tab = 'room';
  let lent: Borrowed[] = [];
  /** Hidden trigger the games hall opens beside (games/stage.ts moves its hall next to the 🎮 pressed). */
  const { gamesButton } = deps;
  const gamesWrap = el('div', { class: 'game-menu-wrap ph-games-wrap' }, gamesButton);
  panels.get('games')?.append(gamesWrap);
  const meBody = el('div', { class: 'ph-me' });
  panels.get('me')?.append(meBody);

  function syncGamesDot(): void {
    const waiting = !!$('#game-btn')?.classList.contains('game-waiting') || (html.classList.contains('ph-game-tab') && tab !== 'games');
    tabButtons.get('games')?.classList.toggle('game-waiting', waiting);
  }

  function setTab(next: Tab, remember = true): void {
    if (next !== 'room' && !html.classList.contains('ph-room')) next = 'room';
    const was = tab;
    if (was === next && html.dataset.phTab === next && (next !== 'games' || !$('#game-menu')?.hidden)) return;
    // Leaving a panel: its borrowed nodes go home first.
    if (was !== next) {
      if (was === 'me') {
        deps.settings.setInPage(false);
        meBody.replaceChildren();
      }
      giveBack(lent);
      lent = [];
      panels.get(was)?.setAttribute('hidden', '');
    }
    tab = next;
    html.dataset.phTab = next;
    for (const [key, button] of tabButtons) {
      button.setAttribute('aria-selected', String(key === next));
      button.tabIndex = key === next ? 0 : -1;
    }
    if (remember) {
      try {
        sessionStorage.setItem(tabKey, next);
      } catch {
        /* storage blocked: the tab is simply not kept */
      }
    }
    const panel = panels.get(next);
    if (panel) panel.hidden = false;
    if (next === 'search') fillSearch(panel!);
    else if (next === 'me') fillMe();
    // PH2: a game open in the Games tab shows there (not the hall over it).
    else if (next === 'games' && $('#game-menu')?.hidden && !html.classList.contains('ph-game-tab')) requestAnimationFrame(() => gamesButton.click());
    if (next !== 'room') closeSheet();
    syncGamesDot();
  }

  // 🔍 Search: the room's link box, its results and "Up next" (the queue).
  function fillSearch(panel: HTMLElement): void {
    const nodes = ['#media-form', '#sources-paste', '#media-done'].map((sel) => $(sel)).filter((n): n is HTMLElement => !!n);
    const queue = $('[data-panel="queue"]');
    lent = borrow(queue ? [...nodes, queue] : nodes);
    const title = el('h4', { class: 'ph-sub' }, `${t('phone.upNext')} ${$('#queue-count')?.textContent ?? ''}`.trim());
    panel.replaceChildren(...nodes, ...(queue ? [title, queue] : []));
  }
  // "Play now" shows the video at once: back to the Room tab. "Add to queue" stays (Up next grows).
  $('#media-form button[value="load"]')?.addEventListener('click', () => {
    if (tab === 'search') setTimeout(() => setTab('room'), 0);
  });
  // Card SR2: a tapped result row plays it now, and "📋 Paste and play" plays the pasted link: the same way back.
  // "＋ Queue" stays.
  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (tab === 'search' && target?.closest?.('#search-results .search-main, #sources-paste')) setTimeout(() => setTab('room'), 0);
  });

  // 🎮 Games: the hall shows in the panel; picking a game (PH2: it plays in this panel) keeps the tab, closing the hall
  // without one goes back to the Room tab.
  const gameMenu = $('#game-menu');
  if (gameMenu) {
    new MutationObserver(() => {
      if (tab === 'games' && gameMenu.hidden) requestAnimationFrame(() => tab === 'games' && $('#game-menu')?.hidden && !html.classList.contains('ph-game-tab') && setTab('room'));
      // Opened from anywhere else (the Test Lab, a link): it shows in the Games tab too, never over the tabs. Not from a
      // table's own 🎮 (a game on the whole screen keeps its hall over it).
      else if (!gameMenu.hidden && html.classList.contains('ph-room') && !html.classList.contains('ph-game') && !gameMenu.closest('.ph-games-wrap')) {
        gamesWrap.append(gameMenu);
        setTab('games');
      }
    }).observe(gameMenu, { attributes: true, attributeFilter: ['hidden'] });
  }

  // 👤 Me: my avatar and name, then every settings category as a card, then the room's extras.
  function fillMe(): void {
    // Phone essentials (Planner, 13 Nov 2026): me, saving the room, sounds and the voice check, and About. Speed,
    // Recap, Film time, editing the Room rules and the font stay on computers and tablets.
    const sections = deps.settings.sections().filter((sec) => ME_SECTIONS.includes(sec.dataset.sec ?? ''));
    // Card PARTY1: of "My screen" only the party lights' own switch is for a phone too (off = not on this device).
    const lights = $('#party-row')!;
    lent = borrow([...sections, lights]);
    const cards: HTMLElement[] = [];
    for (const sec of sections) {
      const key = SECTION_TITLES[sec.dataset.sec ?? ''];
      const card = el('div', { class: 'ph-me-card', 'data-me-card': sec.dataset.sec ?? '' }, ...(key ? [el('h4', { class: 'ph-me-title' }, t(key))] : []), sec);
      cards.push(card);
    }
    const view = el('div', { class: 'ph-me-card', 'data-me-card': 'view' }, el('h4', { class: 'ph-me-title' }, t('settings.secView')), el('div', { class: 'set-box' }, lights));
    cards.splice(Math.max(0, cards.length - 1), 0, view);
    const extras = labRow();
    meBody.replaceChildren(deps.meHead(), ...cards, ...(extras.length ? [el('div', { class: 'ph-me-card' }, ...extras)] : []));
    deps.settings.setInPage(true);
  }

  // ---- The Room tab ----
  // The strip under the video: the faces (tap → People) and the video's own controls, one tap each.
  const stripTool = (icon: string, label: I18nKey, target: string) => {
    const button = el('button', { type: 'button', class: 'cam-ctl ph-strip-tool', 'data-press': target, title: t(label), 'aria-label': t(label) }, icon);
    button.addEventListener('click', () => {
      const real = $<HTMLButtonElement>(target);
      if (real?.disabled) return flashHint(button, real.title || t('hostLock'));
      real?.click();
    });
    return button;
  };
  const stripTools = el(
    'div',
    { class: 'ph-strip-tools' },
    stripTool('📌', 'tool.pin', '#pin-btn'),
    stripTool('🔄', 'tool.sync', '#sync-all'),
    stripTool('⏭', 'skip', '#skip'),
  );
  // QA-S7 (25 Nov sweep): while I am in voice the strip shows "🚪 Leave voice" (on a phone it was only in my face's menu).
  const leaveVoice = el('button', { type: 'button', class: 'btn small-btn ph-voice-leave' }, el('span', { 'aria-hidden': 'true' }, '🚪 '), t('voice.leaveVoice'));
  leaveVoice.addEventListener('click', () => $<HTMLButtonElement>('#voice-leave')?.click());
  $('.together-strip')?.append(leaveVoice, stripTools);
  // Card SH1: after "↩ Room view" a playing Short can come back to the Shorts view from here. The computer's
  // "📱 Shorts view" (#shorts-enter) sits in the toolbar a phone room hides; this one shows exactly when that one does.
  const shortsBackLabel = el('span', {}, t('shorts.view'));
  const shortsBack = el('button', { type: 'button', class: 'btn small-btn ph-shorts-back', hidden: '' }, '📱 ', shortsBackLabel);
  shortsBack.addEventListener('click', () => $<HTMLButtonElement>('#shorts-enter')?.click());
  const shortsEnter = $('#shorts-enter');
  if (shortsEnter) {
    const mirror = () => (shortsBack.hidden = shortsEnter.hidden);
    new MutationObserver(mirror).observe(shortsEnter, { attributes: true, attributeFilter: ['hidden'] });
    mirror();
  }
  stripTools.prepend(shortsBack);
  addEventListener('langchange', () => {
    for (const button of stripTools.querySelectorAll<HTMLElement>('.ph-strip-tool')) {
      const key = ({ '#pin-btn': 'tool.pin', '#sync-all': 'tool.sync', '#skip': 'skip' } as Record<string, I18nKey>)[button.dataset.press ?? ''];
      if (key) button.title = button.ariaLabel = t(key);
    }
    shortsBackLabel.textContent = t('shorts.view');
    tabBar.setAttribute('aria-label', t('phone.tabs'));
  });

  // The faces open the People sheet (who is here, 👑 host, 🎙, then 🔗 Invite); a camera tile opens that person.
  let toPerson = false;
  function openPeople(): void {
    const people = $('[data-panel="people"]');
    if (!people) return;
    const inviteRow = row('🔗', t('phone.more.invite'), () => invite(inviteRow));
    openSheet({ name: 'people', title: `${t('tab.people')} ${$('#people-count')?.textContent ?? ''}`.trim(), nodes: [people, inviteRow], borrow: [people], tall: true });
  }
  $('#voice-people')?.addEventListener(
    'click',
    (event) => {
      if (!html.classList.contains('ph-room') || toPerson) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      openPeople();
    },
    true,
  );

  // Card VOL1 (owner, 17 Dec 2026: "as Discord does"): in the People sheet, tapping someone in voice (their picture or
  // name) opens their menu with their own volume and "Mute for me", as their face does on a computer. Both of us must
  // be in voice. The rows are redrawn on every change, so they are marked again each time.
  const faceOf = (id: string) => root.querySelector<HTMLElement>(`#voice-people .voice-face[data-voice-id="${CSS.escape(id)}"]`)?.closest<HTMLElement>('.together-person') ?? null;
  const inVoice = (id: string | null) => !!id && faceOf(id)?.hasAttribute('data-in-voice') === true;
  const memberList = $('#members');
  function markPeople(): void {
    const open = html.classList.contains('ph-room') && inVoice(deps.myId());
    for (const row of memberList?.querySelectorAll<HTMLElement>('li.person[data-id]') ?? []) {
      const on = open && inVoice(row.dataset.id!);
      row.classList.toggle('ph-person-open', on);
      const name = row.querySelector<HTMLElement>('.person-name-box');
      if (!name) continue;
      if (on) {
        name.setAttribute('role', 'button');
        name.tabIndex = 0;
        name.setAttribute('aria-label', `${row.querySelector('.person-name')?.textContent ?? ''}: ${t('voice.volume')}`);
      } else {
        for (const a of ['role', 'tabindex', 'aria-label']) name.removeAttribute(a);
      }
    }
  }
  function openPerson(row: HTMLElement): void {
    const id = row.dataset.id!;
    const face = faceOf(id);
    if (!face) return;
    closeSheet();
    lastFace = id;
    toPerson = true;
    face.click();
    toPerson = false;
  }
  if (memberList) new MutationObserver(markPeople).observe(memberList, { childList: true });
  if ($('#voice-people')) new MutationObserver(markPeople).observe($('#voice-people')!, { childList: true });
  memberList?.addEventListener('click', (event) => {
    const target = event.target as Element;
    const row = target.closest<HTMLElement>('li.ph-person-open');
    if (!row || target.closest('button')) return;
    openPerson(row);
  });
  memberList?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const row = (event.target as Element).closest<HTMLElement>('li.ph-person-open');
    if (!row || !(event.target as Element).matches('.person-name-box')) return;
    event.preventDefault();
    openPerson(row);
  });

  // The one input row: 🔗 invites, 🎙 📷 are voice's own quick buttons, 😀 opens the reactions (with 🖼 in them).
  const inviteButton = $<HTMLButtonElement>('#chat-invite');
  inviteButton?.addEventListener('click', () => invite(inviteButton));
  // 😀 opens the room's emoji tray (a bottom sheet on a phone). The tray closes itself on a press outside, which this
  // press is too: remember whether it was open, so a second 😀 closes it instead of opening it again.
  const reactButton = $('#chat-react');
  let trayWasOpen = false;
  reactButton?.addEventListener('pointerdown', () => (trayWasOpen = $('.toolbar .react-open')?.getAttribute('aria-expanded') === 'true'), true);
  reactButton?.addEventListener('click', () => {
    if (!trayWasOpen) $<HTMLButtonElement>('.toolbar .react-open')?.click();
    trayWasOpen = false;
  });
  // 🖼 Send an image sits in the reactions sheet on a phone (the tray redraws itself: the row goes back in each time).
  const trayBar = $('.toolbar .tray-bar');
  const imageRow = row('🖼', t('phone.plus.image'), () => {
    $<HTMLButtonElement>('.toolbar .react-open')?.click();
    $<HTMLButtonElement>('#chat-attach')?.click();
  });
  imageRow.classList.add('ph-tray-image');
  // Card PARTY1: the room's party lights right under it: a full row of the sheet that already holds the room's fun. The
  // press closes the sheet, so the lights are seen coming on.
  const { party } = deps;
  const partyRow = row('', t('party'), () => {
    const locked = party.locked();
    if (locked) return flashHint(partyRow, locked);
    $<HTMLButtonElement>('.toolbar .react-open')?.click();
    party.flip();
  }, '–');
  partyRow.classList.add('ph-tray-image', 'ph-tray-party');
  partyRow.setAttribute('role', 'switch');
  partyRow.firstElementChild!.classList.add('party-ball');
  const drawPartyRow = () => {
    partyRow.setAttribute('aria-checked', String(party.on()));
    partyRow.querySelector('.ph-row-label')!.textContent = t('party');
    partyRow.querySelector('.ph-row-end')!.textContent = t(party.on() ? 'settings.on' : 'settings.off');
  };
  drawPartyRow();
  addEventListener('swm-party', drawPartyRow);
  addEventListener('langchange', drawPartyRow);
  const placeImageRow = () => {
    const tray = trayBar?.querySelector('.react-tray');
    if (tray && partyRow.parentElement !== tray) tray.append(imageRow, partyRow);
  };
  if (trayBar) new MutationObserver(placeImageRow).observe(trayBar, { childList: true, subtree: true });
  placeImageRow();
  addEventListener('langchange', () => (imageRow.querySelector('.ph-row-label')!.textContent = t('phone.plus.image')));

  // The empty room: 🔍 Search a video (the Search tab) and 🔗 Invite.
  $('#empty-search')?.addEventListener('click', () => setTab('search'));
  const emptyInvite = $<HTMLButtonElement>('#empty-invite-ph');
  emptyInvite?.addEventListener('click', () => invite(emptyInvite));

  // No top bar here: the connection's state shows as a dot on the Room tab (yellow while connecting, red when cut off).
  const titleDot = $('.room-title-dot');
  const showStatus = () => {
    const roomTab = tabButtons.get('room');
    if (roomTab && titleDot) roomTab.dataset.status = titleDot.dataset.status ?? '';
  };
  if (titleDot) new MutationObserver(showStatus).observe(titleDot, { attributes: true, attributeFilter: ['data-status'] });
  showStatus();

  // ---- Cameras in the faces strip (7A) and big in the person sheet ----
  let cams = new Map<string, MediaStream>();
  /** Test Lab `phone.cams draw N`: drawn cameras kept beside the real ones. */
  let labCams = new Map<string, MediaStream>();
  const videos = new Map<string, HTMLVideoElement>();
  function camVideo(id: string, stream: MediaStream): HTMLVideoElement {
    let video = videos.get(id);
    if (!video) {
      video = el('video', { autoplay: '', playsinline: '', class: 'face-cam', 'aria-hidden': 'true' }) as HTMLVideoElement;
      video.muted = true;
      videos.set(id, video);
    }
    if (video.srcObject !== stream) video.srcObject = stream;
    video.classList.toggle('mine', id === deps.myId());
    return video;
  }
  // A simple row of cameras under the faces strip (owner, 0.9.92.6: one picture per person, the face stays a face;
  // no free camera windows on a phone). A tap opens that person's sheet with the camera big.
  // PH5c (owner, 24 Nov 2026: "half of a camera shows"): the row never scrolls and never cuts a picture: at most
  // `CAM_ROW_MAX` whole tiles share its width (the others first, mine last), the rest is one "+k" chip that opens People.
  // While a game takes the screen (PH5b) the row sits at the top of the Games panel, smaller (`ph-cams-top`).
  const camRow = el('div', { class: 'ph-cams', hidden: '' });
  const camMore = el('button', { type: 'button', class: 'ph-cam-more' }) as HTMLButtonElement;
  camMore.addEventListener('click', () => openPeople());
  $('.together-strip')?.after(camRow);
  /**
   * Where the row sits: PH5e (owner, 24 Nov 2026) with nothing in my frame (no video, no game) the cameras fill the
   * video's place as a grid of big tiles (`ph-cams-big`, like a computer's empty frame); a game on the whole screen puts
   * them on top of it (`ph-cams-top`); otherwise the fixed row under the faces. Returns the most tiles that mode shows.
   */
  function seat(): number {
    const playing = html.classList.contains('ph-game-tab');
    const big = !playing && cams.size > 0 && !roomBox?.classList.contains('has-item');
    camRow.classList.toggle('ph-cams-big', big);
    camRow.classList.toggle('ph-cams-top', playing);
    if (big) $('.player-wrap')?.append(camRow);
    else if (playing) panels.get('games')?.prepend(camRow);
    else if (camRow.previousElementSibling !== $('.together-strip')) $('.together-strip')?.after(camRow);
    return big ? CAM_BIG_MAX : CAM_ROW_MAX;
  }
  if (roomBox) new MutationObserver(() => placeCams()).observe(roomBox, { attributes: true, attributeFilter: ['class'] });
  function placeCams(): void {
    const on = html.classList.contains('ph-room');
    for (const [id, video] of videos) {
      if (!cams.has(id) || !on) {
        video.closest('.ph-cam')?.remove();
        if (!cams.has(id)) {
          video.srcObject = null;
          videos.delete(id);
        }
      }
    }
    camRow.hidden = !on || cams.size === 0;
    if (!on) return;
    const max = seat();
    const me = deps.myId();
    const order = [...cams.keys()].sort((a, b) => Number(a === me) - Number(b === me));
    const shown = order.length > max ? order.slice(0, max - 1) : order;
    // The big grid: 1 column for one camera, 2 up to four, 3 after.
    const cells = shown.length + (order.length > shown.length ? 1 : 0);
    camRow.style.setProperty('--ph-cam-cols', String(cells <= 1 ? 1 : cells <= 4 ? 2 : 3));
    for (const id of order) {
      const stream = cams.get(id)!;
      const video = camVideo(id, stream);
      let tile = video.closest<HTMLElement>('.ph-cam');
      if (!shown.includes(id)) {
        // Not on screen: no tile (the picture keeps its element for when it comes back into the row).
        tile?.remove();
        video.remove();
        continue;
      }
      if (!tile) {
        tile = el('button', { type: 'button', class: 'ph-cam' }, video, el('span', { class: 'ph-cam-name' }));
        tile.addEventListener('click', () => {
          const person = root.querySelector<HTMLElement>(`#voice-people .voice-face[data-voice-id="${CSS.escape(id)}"]`)?.closest<HTMLElement>('.together-person');
          lastFace = id;
          toPerson = true;
          person?.click();
          toPerson = false;
        });
      }
      tile.dataset.voiceId = id;
      camRow.append(tile);
      const person = root.querySelector<HTMLElement>(`#voice-people .voice-face[data-voice-id="${CSS.escape(id)}"]`)?.closest<HTMLElement>('.together-person');
      const name = id === me ? t('voice.me') : (person?.title.split(' · ')[0] ?? '');
      tile.querySelector('.ph-cam-name')!.textContent = name;
      // CAM1: replayed when paused, "waiting for the picture…" / "camera changing…" over it when it shows nothing.
      watchCamVideo(video, tile, name || id.slice(0, 4), () => switchNote(id));
      tile.setAttribute('aria-label', name);
      if (video.paused) void video.play().catch(() => {});
    }
    const rest = order.length - shown.length;
    camMore.hidden = rest === 0;
    camMore.textContent = `+${rest}`;
    camMore.setAttribute('aria-label', t('phone.camsMore', { n: String(rest) }));
    if (rest) camRow.append(camMore);
    else camMore.remove();
  }
  const people = $('#voice-people');
  // The voice card redraws the faces on every change: put the pictures back each time.
  if (people) new MutationObserver(placeCams).observe(people, { childList: true });

  // Tapping a face opens the person menu (a bottom sheet here): their camera goes on top of it, big.
  let lastFace: string | null = null;
  people?.addEventListener('pointerdown', (event) => {
    lastFace = (event.target as Element).closest<HTMLElement>('.together-person')?.querySelector<HTMLElement>('[data-voice-id]')?.dataset.voiceId ?? null;
  });
  new MutationObserver((records) => {
    if (!html.classList.contains('ph-room')) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement) || !node.classList.contains('person-pop') || !lastFace) continue;
        const stream = cams.get(lastFace);
        if (!stream) continue;
        const big = el('video', { autoplay: '', playsinline: '', class: 'person-cam', 'aria-hidden': 'true' }) as HTMLVideoElement;
        big.muted = true;
        big.srcObject = stream;
        big.classList.toggle('mine', lastFace === deps.myId());
        const host = el('div', { class: 'person-cam-box' }, big);
        node.prepend(host);
        void big.play().catch(() => {});
        const who = lastFace;
        watchCamVideo(big, host, 'sheet', () => switchNote(who));
      }
    }
  }).observe(document.body, { childList: true });

  // ---- Shorts on a phone (0.9.92.4, pick 5A): the video takes the screen; one slim bar under it holds the seats
  // (faces, cameras inside), the newest message for a moment, and 💬 😀 ▲ ▼ ⋯. The desktop Shorts bar stays in the
  // page out of sight: its windows (emoji tray, add, feed, games) open as sheets from the ⋯ / 😀 buttons. ----
  const shortsBar = el('div', { class: 'ph-shorts-bar' });
  const faces = el('div', { class: 'ph-faces' });
  // Card SH1 (3): room above and below for the speaking ring (this scrolling row clips what sticks out), taken back
  // with a negative margin so the bar keeps its height. Inline: the room's CSS budget is full.
  faces.style.paddingBlock = '6px';
  faces.style.marginBlock = '-6px';
  const toast = el('div', { class: 'ph-toast', role: 'status', hidden: '' });
  const barButton = (icon: string, label: string, action: () => void, id: string) => {
    const button = el('button', { type: 'button', class: 'chat-tool ph-bar-btn', id, title: label, 'aria-label': label }, icon);
    button.addEventListener('click', action);
    return button;
  };
  const count = el('span', { class: 'ph-left ph-cap', 'aria-hidden': 'true' });
  /** Card FD1b: a bar button with a short caption under it (the button keeps its full name for screen readers). */
  const cell = (button: HTMLElement, caption: string | HTMLElement) =>
    el('span', { class: 'ph-cell' }, button, typeof caption === 'string' ? el('span', { class: 'ph-cap', 'aria-hidden': 'true' }, caption) : caption);
  // Messages that came in while the chat was out of sight: a count on each 💬.
  let unread = 0;
  const badges: HTMLElement[] = [];
  function unreadBadge(): HTMLElement {
    const badge = el('span', { class: 'badge ph-unread', hidden: '' });
    badges.push(badge);
    return badge;
  }
  function drawUnread(): void {
    for (const badge of badges) {
      badge.hidden = unread === 0;
      badge.textContent = unread > 9 ? '9+' : String(unread);
    }
  }
  const shortsChat = barButton('💬', t('chat'), () => openShortsChat(), 'ph-shorts-chat');
  shortsChat.append(unreadBadge());
  // Card FD1b: 💬 Chat · 😀 React · ♾ Feed · ▲ (n left) ▼ · ⋯ More; ♾ is "on" while a feed runs (the rail's ♾ says so).
  const feedButton = barButton('♾', t('feed.short'), () => $<HTMLButtonElement>('#shorts-feed')?.click(), 'ph-shorts-feed');
  const railFeed = $('#shorts-feed');
  const mirrorFeed = () => {
    const on = railFeed?.getAttribute('aria-pressed') === 'true';
    feedButton.classList.toggle('on', on);
    feedButton.setAttribute('aria-pressed', String(on));
  };
  if (railFeed) new MutationObserver(mirrorFeed).observe(railFeed, { attributes: true, attributeFilter: ['aria-pressed'] });
  mirrorFeed();
  // PH5 (owner, 24 Nov 2026): ↩ back to the room view sits last in the bar, in plain sight (it left the ⋯ sheet); the
  // left end can be under the Shorts notes (`.yt-notices-shorts`, bottom left).
  const roomViewButton = barButton('↩', t('shorts.roomView'), () => $<HTMLButtonElement>('#shorts-exit')?.click(), 'ph-shorts-room');
  shortsBar.append(
    faces,
    toast,
    cell(shortsChat, t('tab.chat')),
    cell(barButton('😀', t('reactTray.hint'), () => $<HTMLButtonElement>('#shorts-bar .react-open')?.click(), 'ph-shorts-react'), t('reactTray')),
    cell(feedButton, t('shorts.feed')),
    el('span', { class: 'ph-nav' }, cell(barButton('▲', t('shorts.prev'), () => $<HTMLButtonElement>('#shorts-prev')?.click(), 'ph-shorts-prev'), count), cell(barButton('▼', t('shorts.next'), () => $<HTMLButtonElement>('#shorts-next')?.click(), 'ph-shorts-next'), '')),
    cell(barButton('⋯', t('phone.more'), () => openShortsMore(), 'ph-shorts-more'), t('shorts.moreLabel')),
    cell(roomViewButton, t('phone.tab.room')),
  );
  const seatsL = $('#seats-l');
  const seatsR = $('#seats-r');
  const seatsHome = seatsL ? { parent: seatsL.parentElement!, next: seatsL } : null;
  const stage = $('.stage');
  /** Moves the seats into the bar while the phone shows Shorts, and back after. */
  function placeShortsBar(on: boolean): void {
    if (!seatsL || !seatsR || !stage || !seatsHome) return;
    if (on) {
      faces.append(seatsL, seatsR);
      stage.append(shortsBar);
      count.textContent = $('#shorts-left')?.textContent ?? '';
    } else if (shortsBar.isConnected) {
      seatsHome.parent.insertBefore(seatsL, seatsHome.parent.querySelector('#theater'));
      // seats-r sits after the ▲▼ column on a computer.
      $('#shorts-nav')?.after(seatsR);
      shortsBar.remove();
    }
  }
  const left = $('#shorts-left');
  if (left) new MutationObserver(() => (count.textContent = left.textContent ?? '')).observe(left, { childList: true, characterData: true, subtree: true });

  /** The chat as a sheet (Shorts' 💬, and 💬 on a phone held sideways); its unread count resets. */
  function openShortsChat(): void {
    const panel = $('[data-panel="chat"]');
    if (!panel) return;
    unread = 0;
    drawUnread();
    openSheet({ name: 'shorts-chat', title: t('chat'), nodes: [panel], borrow: [panel] });
    requestAnimationFrame(() => {
      const list = $('#chat-list');
      if (list) list.scrollTop = list.scrollHeight;
    });
  }

  // LABFAB: with the Test Lab on, an upright phone has no floating 🐞 in the room (it sat over the player, chat names or
  // the Shorts video): the Me tab and Shorts' ⋯ get this row instead, red-ringed like 🐞 while there are errors.
  function labRow(): HTMLElement[] {
    const fab = $<HTMLButtonElement>('.debug-fab');
    if (!fab) return [];
    const error = fab.classList.contains('has-error');
    const button = row('🐞', t(error ? 'phone.more.labError' : 'phone.more.lab'), () => {
      closeSheet();
      fab.click();
    });
    button.classList.add('ph-lab-row');
    button.classList.toggle('has-error', error);
    return [button];
  }

  function openShortsMore(): void {
    const rows: HTMLElement[] = [];
    if (!$('#shorts-voice')?.hidden) {
      const mic = $('#shorts-mic');
      const cam = $('#shorts-cam');
      rows.push(row('🎙', mic?.title || t('voice.join'), press('#shorts-mic')));
      if (cam && !cam.hidden) rows.push(row('📷', cam.title || t('voice.camOn'), press('#shorts-cam')));
    }
    const inviteRow = row('🔗', t('phone.more.invite'), () => invite($('#ph-shorts-more')!));
    rows.push(
      row('＋', t('shorts.add'), press('#shorts-add')),
      // Card RC1: the session recap (✨ on the computer's rail).
      row('✨', t('recap.title'), press('#recap-open')),
      inviteRow,
      row('⚙️', t('tab.settings'), () => {
        closeSheet();
        deps.openSettings();
      }),
      ...labRow(),
    );
    openSheet({ name: 'shorts-more', nodes: rows });
  }

  // The newest message from someone else shows in the bar for a few seconds (the chat itself is one tap away).
  let toastTimer = 0;
  const chatList = $('#chat-list');
  if (chatList) {
    new MutationObserver((records) => {
      const shortsOn = html.classList.contains('ph-shorts');
      const sidewaysOn = html.classList.contains('ph-room') && html.classList.contains('sideways');
      if ((!shortsOn && !sidewaysOn) || sheet.dataset.sheet === 'shorts-chat' && !sheet.hidden) return;
      // A full redraw (language change, history) adds many lines at once: only a single new line is a new message.
      if (records.length !== 1 || records[0]!.addedNodes.length !== 1) return;
      const line = records[0]!.addedNodes[0];
      if (!(line instanceof HTMLElement) || !line.classList.contains('chat-line') || line.classList.contains('me')) return;
      let name = line.querySelector('.chat-name')?.textContent ?? '';
      // A follow-up line from the same person has no name: take it from the line above.
      for (let prev = line.previousElementSibling; !name && prev; prev = prev.previousElementSibling) name = prev.querySelector('.chat-name')?.textContent ?? '';
      const text = line.querySelector('.chat-text')?.textContent ?? (line.querySelector('.chat-image-btn, .chat-image-missing') ? '🖼️' : '');
      if (!text) return;
      // PH1: 💬 counts what came in while the chat was out of sight (Shorts, and a phone held sideways).
      unread++;
      drawUnread();
      if (!shortsOn || !sheet.hidden) return;
      toast.textContent = name ? `${name}: ${text}` : text;
      toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => (toast.hidden = true), 4000);
    }).observe(chatList, { childList: true });
  }
  toast.addEventListener('click', () => openShortsChat());

  // ---- Games on a phone (0.9.92.5, pick 10A): full screen, the video a small preview in the game's head ----
  // games/stage.ts sets `ph-game`; here the strip's 🎙 / 📷 move into the game's head and back, and a tap on the
  // preview (the theater, shrunk by phone.css) goes back to the video.
  const stripVoice = $('#strip-voice');
  const stripVoiceHome = stripVoice ? { parent: stripVoice.parentElement!, next: stripVoice.nextSibling } : null;
  const gameMinimize = () => document.querySelector<HTMLButtonElement>('#game-stage .game-minimize');
  let inGame = false;
  // PH2: a game in the Games tab (`ph-game-tab`): it opens that tab; the 🎙 goes into its head (the strip is on Room).
  let inTabGame = false;
  new MutationObserver(() => {
    const now = html.classList.contains('ph-game');
    const nowTab = html.classList.contains('ph-game-tab');
    if (now === inGame && nowTab === inTabGame) return;
    const opened = nowTab && !inTabGame;
    const gone = !nowTab && inTabGame;
    inGame = now;
    inTabGame = nowTab;
    if (now) {
      closeSheet();
      if (tab !== 'room') setTab('room');
    }
    if (opened) {
      closeSheet();
      setTab('games');
    }
    // PH5c / PH5e: the cameras move with the game (on top of it while it takes the screen, back after).
    if (opened || gone) placeCams();
    // PH5b: the game closed or was put away. While the room plays something the Room tab shows "The room is watching X
    // — join in?" (the game had my frame); otherwise the hall shows on the Games tab again.
    if (gone && tab === 'games') {
      if (roomBox?.classList.contains('has-item')) setTab('room');
      else if ($('#game-menu')?.hidden) requestAnimationFrame(() => gamesButton.click());
    }
    syncGamesDot();
    const head = document.querySelector('#game-stage .game-stage-head');
    if ((now || nowTab) && head) head.querySelector('.game-hub-open')?.before(gameChat);
    else if (!now && !nowTab) gameChat.remove();
    if (!stripVoice || !stripVoiceHome) return;
    if ((now || nowTab) && head) head.querySelector('.game-hub-open')?.before(stripVoice);
    else if (!now && !nowTab && stripVoice.parentElement !== stripVoiceHome.parent) stripVoiceHome.parent.insertBefore(stripVoice, stripVoiceHome.next);
  }).observe(html, { attributes: true, attributeFilter: ['class'] });
  $('#theater')?.addEventListener('click', (event) => {
    if (!inGame) return;
    event.preventDefault();
    event.stopPropagation();
    gameMinimize()?.click();
  }, true);
  // PH5b: the video no longer shows above a phone game (the game has my frame), so the PH2 strip and its "▶ Back to
  // video" bar are gone; 💬 in the game's head opens the chat sheet (with its message box), 🎙 sits beside it.
  const gameChat = el('button', { type: 'button', class: 'icon-btn ph-game-chat', id: 'ph-game-chat' }, '💬') as HTMLButtonElement;
  const gameChatLabel = () => {
    gameChat.title = t('phone.gameChat');
    gameChat.setAttribute('aria-label', gameChat.title);
  };
  gameChatLabel();
  addEventListener('langchange', gameChatLabel);
  gameChat.addEventListener('click', () => openShortsChat());
  // A minimized table puts a dot on the Games tab, which brings it back; so does a game left running in the Games tab
  // while another tab shows (PH2).
  const gameButton = $<HTMLButtonElement>('#game-btn');
  if (gameButton) {
    new MutationObserver(syncGamesDot).observe(gameButton, { attributes: true, attributeFilter: ['class'] });
    syncGamesDot();
  }

  // ---- Fullscreen on a phone (0.9.92.6, owner; PH1: ⛶ Watch fullscreen is in the sideways column) ----
  // PH5 (owner, 24 Nov 2026): the sideways-fullscreen 💬 side panel is gone; 💬 there is the dock's own quick chat.
  const theaterEl = $('#theater');
  const inFs = () => !!theaterEl && (document.fullscreenElement === theaterEl || theaterEl.classList.contains('fake-fs'));
  // Sideways without fullscreen (0.9.92.8, owner: "use it upright, or sideways in fullscreen; nothing by itself"): the
  // video big on the left, and on the right only one big ⛶ (the browser's fullscreen, which also locks the phone
  // sideways) or "hold the phone upright". No chat, faces or camera boxes there.
  const turnFs = el('button', { type: 'button', class: 'btn primary ph-turn-fs' }, `⛶ ${t('phone.turn.fs')}`);
  // Opened from here: turning the phone upright again leaves it (Android locks the phone sideways meanwhile).
  let fsFromTurn = false;
  turnFs.addEventListener('click', () => {
    fsFromTurn = true;
    $<HTMLButtonElement>('#fullscreen')?.click();
  });
  onTurn((sideways) => {
    if (sideways || !fsFromTurn) return;
    fsFromTurn = false;
    if (inFs()) $<HTMLButtonElement>('#fullscreen')?.click();
  });
  const turnText = el('p', { class: 'muted' });
  // PH1: with a video, the sideways column also holds 💬 (the chat as a sheet, with a count) and 🎙 (voice's own).
  const sideChat = el('button', { type: 'button', class: 'btn ph-turn-chat', id: 'ph-side-chat' }, '💬 ', el('span', { 'data-i18n': 'phone.chat' }, t('phone.chat')), unreadBadge());
  sideChat.addEventListener('click', () => openShortsChat());
  const sideMicIcon = el('span', { 'aria-hidden': 'true' }, '🎙');
  const sideMicText = el('span', {}, t('voice.join'));
  const sideMic = el('button', { type: 'button', class: 'btn ph-turn-mic', id: 'ph-side-mic' }, sideMicIcon, ' ', sideMicText);
  sideMic.addEventListener('click', () => $<HTMLButtonElement>('#strip-mic')?.click());
  // Night 17 Dec 2026 (real Android): the sideways 🎙 said "Join voice" while I was in voice. It presses the strip's mic,
  // so it says what that one says (Join voice / Mute / Unmute) and shows 🔇 while my mic is off.
  const stripMic = $<HTMLButtonElement>('#strip-mic');
  const drawSideMic = () => {
    sideMicText.textContent = stripMic?.getAttribute('aria-label') || t('voice.join');
    const off = !!stripMic?.classList.contains('off');
    sideMicIcon.textContent = off ? '🔇' : '🎙';
    sideMic.classList.toggle('off', off);
  };
  if (stripMic) new MutationObserver(drawSideMic).observe(stripMic, { attributes: true, attributeFilter: ['aria-label', 'class'] });
  drawSideMic();
  const turn = el('div', { class: 'ph-turn' }, turnFs, sideChat, sideMic, turnText);
  roomBox?.append(turn);
  // BH13: a video that can't be played here (the player's error card) has nothing to watch fullscreen.
  const playerError = $('#player-error');
  const drawTurn = () => {
    const playing = !!$('.room.has-item') && (!playerError || playerError.hidden);
    turnFs.hidden = sideChat.hidden = sideMic.hidden = !playing;
    turnText.textContent = t(playing ? 'phone.turn.or' : 'phone.turn.upright');
  };
  if (roomBox) new MutationObserver(drawTurn).observe(roomBox, { attributes: true, attributeFilter: ['class'] });
  if (playerError) new MutationObserver(drawTurn).observe(playerError, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('langchange', drawTurn);
  drawTurn();
  onPhoneLayout(decide);
  new MutationObserver(decide).observe(html, { attributes: true, attributeFilter: ['class'] });
  decide();

  // 🐞 Test Lab (PH1): the tab, the input row's state and which of the room's controls show.
  const shows = (sel: string) => {
    const node = $(sel);
    return !!node && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
  };
  const phoneState = () => ({
    on: html.classList.contains('ph-room'),
    tab,
    typing: !!$<HTMLInputElement>('#chat-input')?.value,
    sheet: sheet.hidden ? null : (sheet.dataset.sheet ?? null),
    unread,
    visible: Object.fromEntries(
      ['#chat-invite', '#chat-input', '#strip-mic', '#strip-cam', '#chat-send', '#chat-react', '.ph-strip-tools', '.ph-tabs', '.ph-empty-actions', '.ph-turn']
        .map((sel) => [sel, shows(sel)]),
    ),
  });
  debugHooks.register('phoneRoom', () => ({
    commands: [{
      id: 'phoneRoom.state',
      tab: 'screen',
      available: () => html.classList.contains('ph-room') || { en: 'not the phone room', tr: 'telefon odası değil' },
      run: () => JSON.stringify(phoneState()),
    }],
    status: () => html.classList.contains('ph-room') ? [[{ en: 'Phone tab', tr: 'Telefon sekmesi' }, tab]] : [],
  }));
  // PH5b + PH5c: a game on the whole screen (no video, no tabs, 💬 and 🎙 in its head) and the fixed camera row.
  const shown = (node: Element | null) => !!node && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
  const pageScrolls = () => document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1;
  // Its own group name: `phone` is ui/turn-note.ts' (a second register under one name replaces the first).
  debugHooks.register('phoneSimple', () => ({
    commands: [{
      id: 'phone.game',
      tab: 'screen',
      available: () => html.classList.contains('ph-room') || { en: 'not the phone room', tr: 'telefon odası değil' },
      run: () => {
        const stage = document.querySelector<HTMLElement>('#game-stage');
        const s = stage?.getBoundingClientRect();
        return JSON.stringify({
          tab,
          game: html.classList.contains('ph-game-tab'),
          frame: html.dataset.frame ?? null,
          video: shown($('#theater')),
          tabs: shown($('.ph-tabs')),
          chat: shown(gameChat),
          voice: !!stripVoice && !!stripVoice.closest('#game-stage'),
          joinIn: shown(document.getElementById('frame-join')),
          stage: s ? { top: Math.round(s.top), bottom: Math.round(s.bottom), height: Math.round(s.height) } : null,
          pageScrolls: pageScrolls(),
        });
      },
    }, {
      id: 'phone.cams',
      tab: 'screen',
      available: () => html.classList.contains('ph-room') || { en: 'not the phone room', tr: 'telefon odası değil' },
      run: (arg) => {
        // "draw N": N drawn test cameras in the row, beside the real ones ("draw 0" takes them away).
        const draw = /^draw\s+(\d+)$/.exec(arg?.trim() ?? '');
        if (draw) {
          const next = new Map<string, MediaStream>();
          for (let i = 0; i < Math.min(Number(draw[1]), 12); i++) {
            const canvas = el('canvas', { width: '160', height: '120' }) as HTMLCanvasElement;
            const g = canvas.getContext('2d')!;
            g.fillStyle = `hsl(${i * 67} 70% 45%)`;
            g.fillRect(0, 0, 160, 120);
            const stream = canvas.captureStream(5);
            // A frame now and then, so the picture counts as live.
            const tick = setInterval(() => (stream.active ? g.fillRect(0, 0, 1, 1) : clearInterval(tick)), 200);
            next.set(`lab-cam-${i}`, stream);
          }
          for (const old of labCams.values()) for (const track of old.getTracks()) track.stop();
          labCams = next;
          cams = new Map([...[...cams].filter(([id]) => !id.startsWith('lab-cam-')), ...labCams]);
          placeCams();
        }
        const row = camRow.getBoundingClientRect();
        const tiles = [...camRow.querySelectorAll<HTMLElement>('.ph-cam')].map((t) => t.getBoundingClientRect());
        return JSON.stringify({
          cams: cams.size,
          tiles: tiles.length,
          more: camMore.isConnected && !camMore.hidden ? camMore.textContent : null,
          top: camRow.classList.contains('ph-cams-top'),
          mode: camRow.classList.contains('ph-cams-big') ? 'big' : camRow.classList.contains('ph-cams-top') ? 'top' : 'row',
          minH: tiles.length ? Math.round(Math.min(...tiles.map((r) => r.height))) : 0,
          shown: shown(camRow),
          whole: tiles.every((r) => r.width > 40 && r.left >= Math.max(0, row.left) - 0.5 && r.right <= Math.min(innerWidth, row.right) + 0.5 && r.top >= row.top - 0.5 && r.bottom <= row.bottom + 0.5 && r.bottom <= innerHeight),
          rowScrolls: camRow.scrollWidth > camRow.clientWidth + 1,
          pageScrolls: pageScrolls(),
        });
      },
    }],
  }));

  return {
    /** The cameras on screen (member → picture), from the voice card. */
    setCams(next: Map<string, MediaStream>): void {
      cams = labCams.size ? new Map([...next, ...labCams]) : next;
      placeCams();
    },
    closeSheet,
    /** The hidden 🎮 the games hall opens beside on the Games tab (for games/stage.ts' triggers). */
    gamesButton,
    /** PH1: the settings window shows as the Me tab on a phone; false when this isn't the phone room. */
    openMe(section?: SettingsSection): boolean {
      if (!html.classList.contains('ph-room')) return false;
      setTab('me');
      const card = section && meBody.querySelector<HTMLElement>(`[data-me-card="${section === 'save' ? 'room' : section}"]`);
      card?.scrollIntoView({ block: 'start' });
      return true;
    },
    setTab,
  };
}
