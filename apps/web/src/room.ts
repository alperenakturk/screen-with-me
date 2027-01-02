// Card PERF1b: the room's styles load with the room chunk (Vite puts them in before this module runs), so the home
// page, /connection and the TV pages never download them.
import { extensionCompat, extensionIsOld } from './ext-update.ts';
import './room.css';
import { friendlyRoomName } from '@swm/shared/room-id';
import { createRoomMoreMenu, roomMoreItems, type MoreItem } from './ui/room-more.ts';
import { ServerClock, toMinute } from '@swm/shared/clock';
import { LEFT_CLOSE_CODE, RoomConnection, type ConnectionStatus } from '@swm/shared/connection';
import { isForwardedKey, fromFilm, isRelayable } from '@swm/shared/embed';
import { pttLayoutCode } from './ui/ptt-key.ts';
import { isKickPage, isTikTokShortLink, parseMediaInput, parseMediaList, parsePlaylist, samePage, musicList } from '@swm/shared/media';
import { ALT_VOICE_COMMANDS, cleanAltVoice, EXT_COMPAT, holePath, mergeRects, type AltVoice, type AltVoiceCommand, type FilmBlocked, type Rect, type ShellLayout } from '@swm/shared/shell';
import { boxAspect, type PlayerAdapter } from '@swm/shared/player';
import { faultOf, movesOn, type Fault } from '@swm/shared/video-fault';
import {
  COUNTDOWN_MS,
  countdownMedia,
  avatarText,
  SYSTEM_MEMBER_ID,
  cleanName,
  cleanRoomName,
  expectedPosition,
  fitRate,
  PRESET_RATES,
  stepRateFor,
  isValidMedia,
  isAvatar,
  randomAvatar,
  REACTION_GAPS,
  personOf,
  type Avatar,
  type ReactionGap,
  type ClientMessage,
  type KnockEntry,
  type Member,
  type Media,
  type PlaybackAction,
  type PlaybackState,
  type QueueItem,
  QUEUE_MAX_LENGTH,
  type RoomSettings,
  type ServerMessage,
  type RoomGame,
} from '@swm/shared/protocol';
import { SyncEngine } from '@swm/shared/sync-engine';
import { JoinFilter, personKey } from '@swm/shared/sound-policy';
import { isPoolRegionChoice, POOL_KINDS, type PoolKind, type PoolRegionChoice } from '@swm/shared/youtube-search';
import type { FeedKind } from '@swm/shared/feed';
import type { BothRoom } from './ui/both.ts';
import type { CardRoom } from './ui/idle-card.ts';
import type { ShortsMotion } from './ui/shorts-motion.ts';
import type { ShortsSpare } from './ui/shorts-spare.ts';
import { canInstallExtension, canShareSheet, hasMouse, isPhone, isPhoneLayout, isSideways, isTouch, onPhoneLayout, onTabletUpright } from './device.ts';
import { el } from './dom.ts';
import { helpHref, lang, t, translate, type I18nKey } from './i18n.ts';
import { formatTime, foundTitle, itemTitle, mediaUrl, rememberTitle } from './media-info.ts';
import { createShellPlayer, type ShellPlayer } from './players/shell.ts';
import { createHtml5Player } from './players/html5.ts';
import type { StartTiming } from './ui/start-timing.ts';
import {
  clientId,
  extensionSupportsShell,
  extKind,
  extensionsMany,
  hasExtension,
  isShell,
  load,
  onExtensionMessage,
  postToExtension,
  save,
  saveIdentity,
  roomIdentity,
  saveRoomIdentity,
  saveLastRoom,
  forgetLastRoom,
  lastRoom,
  sessionLoad,
  sessionSave,
} from './storage.ts';
import { avatarNode, openAvatarDialog } from './ui/avatar.ts';
import { autoInviteOn } from './ui/invite-option.ts';
import { createChatPanel } from './ui/chat.ts';
import { ytLogoHtml } from './ui/yt-logo.ts';
import { createQueuePanel } from './ui/queue.ts';
import { createFullscreen } from './ui/fullscreen.ts';
import { addRoomKey, plainKey, releaseReadyBox, setKeyInfo } from './ui/keys.ts';
import { createPeoplePanel } from './ui/people.ts';
import { createReactions, isTyping } from './ui/reactions.ts';
import { createSeats } from './ui/seats.ts';
import { createLazyFeed } from './ui/feed-lazy.ts';
import { createFeedRow } from './ui/feed-row.ts';
import { createPins } from './ui/pins.ts';
import { confirmDialog, copyTextDialog, kickDialog } from './ui/confirm.ts';
import { openExternalLink } from './ui/links.ts';
import { createSearch } from './ui/search.ts';
import { createSources } from './ui/sources.ts';
import { loading } from './ui/presence.ts';
import type { TroubleRoom } from './ui/trouble.ts';
import type { FilmRate } from '@swm/shared/film-rate';
import { RECAP_READY_MS, type Recap, type RecapShow, type RecapStatus } from '@swm/shared/recap';
import { forgetSaved, rememberSaved, savedRooms } from './saved-rooms.ts';
import { createSettingsPanel } from './ui/settings.ts';
import { createTabs, isTabId } from './ui/tabs.ts';
import { createSettingsDialog, type SettingsSection } from './ui/settings-dialog.ts';
import { guestMay } from '@swm/shared/settings-access';
import { rememberGift } from './games/side-gifts.ts';
import { createLazyGameStage } from './games/stage-lazy.ts';
import type { SoloRoom } from '@swm/shared/games/catalog';
import { createLive } from './ui/live.ts';
import { createVoice } from './ui/voice.ts';
import { flashHint } from './ui/hint.ts';
import { createToasts } from './ui/toasts.ts';
import { playSound, runningAudio, setFilmPlaying, unlockAudio } from './sound.ts';
import { clearTvLink, tvLab, tvLink } from './tv-lab.ts';
import { debugHooks, debugTap, lazyLabHooks, setDebugRoom, type RoomLab } from './debug-lab.ts';
import { icon, setIcon } from './ui/icons.ts';
import type { createTvRemote } from './ui/tv-remote.ts';
import type { createPhoneRoom } from './ui/phone-room.ts';
import { loadChunk, songHold, whenIdle, type SongRoom } from './ui/lazy.ts';
import { createWakeLock } from './ui/wake-lock.ts';
import { frameOwner } from './ui/frame-owner.ts';
import { createBlocks } from './ui/blocks.ts';
import type { createTvRoom } from './ui/tv-room.ts';
/** "Send feedback" (card 9): its own lazy chunk (texts, styles), so the room page stays within its size budget. */

function openFeedbackDialog(opener: HTMLElement | null): void {
  void import('./ui/feedback.ts').then(({ openFeedback }) => openFeedback(opener));
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];
/**
 * Card UI2: one speed picker everywhere (the rail's ⋯ and speed pops, the toolbar's / phone's speed sheet): the ready
 * speeds, then − value + for a custom one (0.25×–3× in 0.05 steps; YouTube moves through its own speeds).
 * `preset` is the ready buttons' class: the rail's dark buttons or the page's themed small buttons.
 */
function speedPicker(preset: string): string {
  const presets = PRESET_RATES.map((r) => `<button type="button" class="${preset}" data-rate="${r}" aria-pressed="false">${r}×</button>`).join('');
  const step = (dir: 1 | -1) => `<button type="button" class="${preset} speed-step" data-step="${dir}" data-i18n-title="${dir > 0 ? 'speedUp' : 'speedDown'}">${dir > 0 ? '+' : '−'}</button>`;
  return `<div class="dock-more-speeds speed-presets" role="group">${presets}</div><div class="speed-custom">${step(-1)}<output class="speed-value">1×</output>${step(1)}</div>`;
}
/** Card YTK: how far ← / → move the room's video, in seconds. */
const SEEK_STEP = 5;

/** The invite window and its QR encoder load when it is first opened (phone speed, 0.9.93.6). */
function openInvite(...about: Parameters<typeof import('./ui/invite.ts').openInviteDialog>): void {
  void import('./ui/invite.ts').then(({ openInviteDialog }) => openInviteDialog(...about));
}

/**
 * The TV version (hidden behind the lab switch since 0.9.91.14) loads only on a device with that switch: the TV's room
 * and the phone remote, with their stylesheet. Loaded before the room starts, so no message is missed.
 */
let tvModules: { room: typeof import('./ui/tv-room.ts'); remote: typeof import('./ui/tv-remote.ts') } | null = null;
async function loadTv(): Promise<void> {
  const [room, remote] = await Promise.all([import('./ui/tv-room.ts'), import('./ui/tv-remote.ts')]);
  tvModules = { room, remote };
}

/** The keyboard shortcuts card (card SZ: a lazy chunk, opened by ⌨️ or ?). */
const openShortcuts = () => void loadChunk(() => import('./ui/shortcuts.ts')).then((m) => m?.openShortcuts());

/**
 * Odaya giriş iki adımlıdır: önce isim, sonra avatar. İkisi de tarayıcıda
 * saklanır ve bir dahakine hazır gelir. "Odaya gir" tıklaması aynı zamanda
 * tarayıcının sesli oynatma izni için gereken etkileşimdir.
 */
/** Card QA3 (3): a saved room's name the name form already heard from the room (`/info`), for the room's first paint. */
const joinInfoName = new Map<string, string>();

// Card QA5 (JS1's first step): the "Video ended" card (ui/end-card.ts) is a lazy chunk. A newer card, or the room moving
// on, cancels one whose chunk is still loading (`endCardSeq`).
let endCardSeq = 0;
/** QA6 (3): a saved spot this close to the end (seconds) counts as finished: the video starts over. */
const RESTART_NEAR_END_S = 60;
let endCardMod: typeof import('./ui/end-card.ts') | null = null;
const endCard = () => loadChunk(() => import('./ui/end-card.ts')).then((m) => (endCardMod ??= m));
/** QA6 (1): `last` = the queue ran out: "Nothing else in the queue" and "↻ Watch again" (`startNext` plays it from 0:00). */
function showNextCard(container: HTMLElement, title: string, url: string | null, startNext: () => void, last = false): void {
  const mine = ++endCardSeq;
  void endCard().then((m) => mine === endCardSeq && m?.showNextCard(container, title, url, startNext, last));
}
function closeNextCard(): void {
  endCardSeq++;
  endCardMod?.closeNextCard();
}
debugHooks.register('endCard', () => ({ commands: [{ id: 'endcard.show', tab: 'video', run: async (arg?: string) => (await endCard())?.labShow(arg) ?? 'no chunk' }] }));

export function renderRoom(app: HTMLElement, roomId: string, waited = false): void {
  // Card BUD2: a phone starts fetching its phone-room chunk while the name form is up, so the phone layout is there
  // when the room opens (startPhoneRoom below then finds the module already loaded).
  if (!isShell && isPhoneLayout()) void loadChunk(() => import('./ui/phone-room.ts'));
  if (tvLab() && !tvModules) {
    void loadTv().then(() => renderRoom(app, roomId, waited));
    return;
  }
  // TV version: this browser is a TV paired by a phone (`/tv`): it joins as that person, no name step.
  if (new URLSearchParams(location.search).get('tv') === '1' && tvLab()) {
    const link = tvLink();
    if (!link || link.room !== roomId) {
      location.replace('/tv');
      return;
    }
    startRoom(app, roomId, 'TV', 'wizard', { resumed: true, tv: link.token });
    return;
  }
  // Film sayfasının üstündeki katman (kabuk): kişi siteden geliyor, isim/avatar sormadan girer.
  // (İsim hiç yoksa katman tam açılır, isim adımı görünsün.)
  // My name and avatar in this room (rooms are independent, 0.9.88); a room I'm new to starts from the default.
  const mine = roomIdentity(roomId);
  if (isShell) {
    const name = cleanName(mine?.name ?? load('name'));
    const avatar = mine?.avatar ?? load('avatar');
    if (name && isAvatar(avatar)) {
      startRoom(app, roomId, name, avatar, { resumed: true });
      return;
    }
    postToExtension({ type: 'layout', layout: { mode: 'open' } });
  }
  // Eklenti filmden odaya dönerken adrese #back koyar: kişi zaten odadaydı, isim/avatar sorma.
  const fromExtension = location.hash === '#back';
  if (fromExtension) history.replaceState(null, '', location.pathname + location.search);
  // Bu sekmede odaya zaten girilmişse (sayfa yenilendi) ya da filmden dönüldüyse isim/avatar
  // adımlarını atla.
  const savedName = cleanName(mine?.name ?? load('name'));
  const savedAvatar = mine?.avatar ?? load('avatar');
  if (savedName && isAvatar(savedAvatar) && (fromExtension || waited || sessionLoad(`in:${roomId}`) === '1')) {
    startRoom(app, roomId, savedName, savedAvatar, { resumed: true });
    return;
  }
  // İsim eklentide seçilmiş ama siteye henüz geçmemiş olabilir (site-bridge birazdan yazar).
  if (fromExtension && !waited) {
    setTimeout(() => renderRoom(app, roomId, true), 800);
    return;
  }

  // One screen (0.9.91.20, owner: "first-time path", PDF item 1): name, the avatar next to it (a tap changes it) and
  // "Odaya gir". Above it, who is waiting and what is on, so an invited friend knows they are in the right place.
  app.innerHTML = `
    <section class="card join-card">
      <p class="muted step-label" id="room-code"></p>
      <div id="join-invite" class="join-invite" hidden>
        <p id="join-waiting" class="join-waiting"></p>
        <p id="join-playing" class="muted small join-playing" hidden></p>
      </div>
      <form id="name-form" class="stack">
        <label for="name" class="step-title" data-i18n="yourName"></label>
        <div class="join-row">
          <button type="button" id="join-avatar" class="join-avatar" data-i18n-title="changeAvatar"></button>
          <input id="name" maxlength="32" required autocomplete="nickname" data-i18n-placeholder="namePlaceholder" />
        </div>
        <p class="join-legal muted"><span aria-hidden="true">🔒</span> <a href="/privacy.html" target="_blank" rel="noopener" id="join-privacy" data-privacy-link data-i18n="privacy"></a> · <a href="/terms.html" target="_blank" rel="noopener" id="join-terms" data-terms-link data-i18n="terms"></a></p>
        <button class="btn primary big" data-i18n="enterRoom"></button>
        <p class="muted small touch-note" data-i18n="touchNote"></p>
        <p class="muted small" data-i18n="joinHint"></p>
      </form>
      <details class="join-info">
        <summary data-i18n-title="joinInfo">ⓘ</summary>
        <p class="small"><a href="/help.html" target="_blank" rel="noopener" id="join-help" data-help-link data-i18n="help"></a></p>
      </details>
    </section>
  `;
  translate(app);

  const roomCode = app.querySelector<HTMLElement>('#room-code')!;
  let roomName: string | null = null;
  let info: { people?: string[]; count?: number; playing?: string | null; waits?: boolean } | null = null;
  const renderCode = () => {
    roomCode.textContent = roomName ? `💾 ${roomName}` : friendlyRoomName(roomId, lang());
    const people = (info?.people ?? []).filter(Boolean);
    const count = info?.count ?? 0;
    app.querySelector<HTMLElement>('#join-invite')!.hidden = count === 0;
    if (count > 0 && people.length) {
      const others = count - 1;
      app.querySelector('#join-waiting')!.textContent = others > 0 ? t('joinWaitingMany', { name: people[0]!, n: others }) : t('joinWaitingOne', { name: people[0]! });
    }
    const playing = app.querySelector<HTMLElement>('#join-playing')!;
    playing.hidden = !info?.playing && !info?.waits;
    playing.textContent = info?.waits ? t('joinWaits') : info?.playing ? t('joinPlaying', { title: info.playing }) : '';
  };
  renderCode();
  // Saved room's name, who is inside and what is on (the room answers without a connection).
  void fetch(`/api/rooms/${roomId}/info`)
    .then((r) => (r.ok ? (r.json() as Promise<{ saved: boolean; name: string | null; people?: string[]; count?: number; playing?: string | null; waits?: boolean }>) : null))
    .then((answer) => {
      if (!answer) return;
      if (answer.saved && answer.name) {
        roomName = answer.name;
        joinInfoName.set(roomId, answer.name);
        // Card QA3 (3): the tab says the saved room's own name while the name form is up too.
        document.title = `${answer.name} · Moviemigo`;
      }
      info = answer;
      renderCode();
    })
    .catch(() => {});
  window.addEventListener('langchange', renderCode);

  const input = app.querySelector<HTMLInputElement>('#name')!;
  input.value = mine?.name ?? load('name') ?? '';
  input.focus();
  input.select();

  let avatar: Avatar = isAvatar(savedAvatar) ? savedAvatar : randomAvatar();
  const avatarButton = app.querySelector<HTMLButtonElement>('#join-avatar')!;
  const renderAvatar = () => avatarButton.replaceChildren(avatarNode(avatar, 'avatar-glyph'), el('span', { class: 'join-avatar-edit', 'aria-hidden': 'true' }, '✎'));
  renderAvatar();
  avatarButton.addEventListener('click', () =>
    openAvatarDialog(
      () => avatar,
      (picked) => {
        avatar = picked;
        renderAvatar();
        input.focus();
      },
    ),
  );

  app.querySelector('#name-form')!.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = cleanName(input.value);
    if (name === null) return;
    if (name !== load('name') || avatar !== load('avatar')) saveIdentity(name, avatar);
    // PH1: wake the shared sound context inside this tap, so the intro's sound starts with its picture.
    unlockAudio();
    window.removeEventListener('langchange', renderCode);
    startRoom(app, roomId, name, avatar);
  });
}

/** İsmin önüne avatarı koyar (varsa). */
/** Kalan süre: "2 sa 13 dk", "4 dk 05 sn", "45 sn". */
function formatLeft(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return t('leftHM', { h, m });
  if (m > 0) return t('leftMS', { m, s: String(s % 60).padStart(2, '0') });
  return t('leftS', { s });
}

/** Card UI2: every speed picker shows the room's speed (its value, the ready speed that matches, the ⋯ row). */
function showRates(rate: number): void {
  for (const value of document.querySelectorAll('.speed-picker .speed-value, .dock-speed-now')) value.textContent = `${rate}×`;
  for (const button of document.querySelectorAll<HTMLElement>('.speed-picker [data-rate]')) {
    const on = Number(button.dataset.rate) === rate;
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', String(on));
  }
}

/**
 * Card EXT9-1: is the film tab on the room's film page? Its own address, or (`via`, newer extensions) the address the
 * extension sent it to, which the film site redirected here (a film site that moved to a new address).
 */
function onRoomPage(url: string, via: string | null, roomUrl: string): boolean {
  return samePage(url, roomUrl) || (via !== null && samePage(via, roomUrl));
}

/** Aynı site ve yol mu (sorgu/parça farkı önemsiz)? Film oynarken adres sorgusu değişirse aynı sayfa sayılır. */
function samePath(a: string, b: string): boolean {
  try {
    const x = new URL(a);
    const y = new URL(b);
    return x.origin === y.origin && x.pathname === y.pathname;
  } catch {
    return false;
  }
}

function withAvatar(member: { name: string; avatar?: string }): string {
  return member.avatar ? `${avatarText(member.avatar)} ${member.name}` : member.name;
}

function startRoom(app: HTMLElement, roomId: string, myName: string, myAvatar: Avatar, { resumed = false, tv }: { resumed?: boolean; tv?: string } = {}): void {
  // Card R7: the intro plays on the first entry into this room in this tab, whichever way it came (the join card, an
  // invite link, `#back` from the extension), never on a reload, in the shell or on a TV. Worked out before `in:` is set.
  const introDue = !tv && !isShell && sessionLoad(`in:${roomId}`) !== '1';
  // Sayfa yenilenirse doğrudan odaya dönülsün (sekmeye özel; yeni sekmede isim yine sorulur).
  // (A TV takes its person's name and avatar from the server: nothing of its own is saved.)
  if (!tv) {
    sessionSave(`in:${roomId}`, '1');
    saveRoomIdentity(roomId, myName, myAvatar);
  }
  // YouTube's player API is no longer loaded ahead (card 6a, privacy: no request to YouTube before a YouTube video is
  // chosen); it loads with the first YouTube item.

  app.innerHTML = `
    <div class="room fresh">
      <div class="stage">
        <form id="media-form" class="media-form">
          <div class="media-field"><input id="media-input" autocomplete="off" data-i18n-title="mediaLabel" /></div>
          <button type="button" id="media-sources" class="btn media-sources">⠿</button>
          <button class="btn media-search" value="search" data-i18n-title="searchButton"></button>
          <button class="btn primary" value="enqueue" data-i18n="addToQueue"></button>
          <button class="btn" value="load" data-i18n="playNow"></button>
        </form>
        <input id="shot-pick" type="file" accept="image/*" hidden />
        <p id="media-done" class="muted small" role="status" hidden></p>

        <div id="schedule-banner" class="schedule-banner" role="status" hidden></div>
        <div id="seats-l" class="seats seats-l shorts-only"></div>
        <div id="theater" class="theater">
          <div class="now-playing" id="now-playing" hidden>
            <div class="now-text">
              <span class="muted small" data-i18n="nowPlaying"></span>
              <span id="now-title" class="now-title"></span>
            </div>
            <span id="now-loading" class="now-loading" role="status" hidden></span>
            <button id="shorts-enter" type="button" class="btn small-btn shorts-enter" style="margin-left:auto" hidden>📱 <span data-i18n="shorts.view"></span></button>
            <button id="skip" type="button" class="btn small-btn"><span data-i18n="skip"></span> ⏭</button>
          </div>
          <div class="player-wrap">
            <div id="player" class="player"></div>
            <div id="fs-catcher" class="fs-only fs-catcher"></div>
            <div id="reactions-layer" class="reactions-layer" aria-hidden="true"></div>
            <div id="live-window" class="live-window" hidden>
              <video id="live-video" autoplay playsinline></video>
              <div class="live-bar">
                <span id="live-title" class="live-title"></span>
                <button id="live-hide-self" type="button" class="icon-btn" data-i18n-title="live.hideSelf" hidden>🙈</button>
                <button id="live-mode" type="button" class="btn small-btn live-mode"></button>
                <button id="live-close" type="button" class="icon-btn" data-i18n-title="close">✕</button>
              </div>
            </div>
            <div id="waiting-banner" class="waiting-banner" role="status" hidden></div>
            <div id="sync-badge" class="sync-badge" role="status" hidden></div>
            <div id="action-notice" class="action-notice" role="status" hidden></div>
            <div id="toasts" class="fs-only toasts" aria-live="polite"></div>
            <form id="pin-form" class="pin-form" hidden><span aria-hidden="true">📌</span><input id="pin-note" autocomplete="off" data-i18n-placeholder="pinPlaceholder" /><button class="btn small-btn primary" data-i18n="pinSave"></button></form>
            <div id="fs-controls" class="fs-only fs-controls">
              <div class="fs-progress">
                <div class="fs-seek-wrap">
                  <div id="fs-pins" class="pin-strip fs" hidden></div>
                  <input id="fs-seek" type="range" min="0" max="1000" step="1" value="0" data-i18n-title="seekLabel" />
                </div>
                <span id="fs-time" class="fs-time">0:00 / 0:00</span>
              </div>
              <div class="fs-row">
                <button id="fs-play" type="button" class="fs-btn">▶</button>
                <div class="fs-volume" id="fs-volume-box" hidden>
                  <button id="fs-mute" type="button" class="fs-btn">🔊</button>
                  <input id="fs-volume" type="range" min="0" max="100" step="1" value="100" />
                </div>
                <button id="fs-cc" type="button" class="fs-btn fs-cc" hidden>CC</button>
                <div class="reaction-bar fs-reactions" role="group"></div>
                <form id="fs-chat" class="fs-chat">
                  <input id="fs-chat-input" autocomplete="off" data-i18n-placeholder="quickChatPlaceholder" />
                </form>
                <button id="fs-pin" type="button" class="fs-btn">📌</button>
                <button id="fs-skip" type="button" class="fs-btn">⏭</button>
                <select id="fs-speed" class="fs-speed">${SPEEDS.map((s) => `<option value="${s}">${s}x</option>`).join('')}</select>
                <button id="fs-enter" type="button" class="fs-btn fs-enter">⛶</button>
                <button id="fs-exit" type="button" class="fs-btn">✕</button>
              </div>
            </div>
            <div id="fs-dock" class="fs-dock" role="toolbar" aria-orientation="vertical">
              <div class="dock-group">
                <button id="dock-chat" type="button" class="dock-btn" aria-expanded="false"></button>
                <button id="dock-react" type="button" class="dock-btn" aria-expanded="false"></button>
                <button id="dock-pin" type="button" class="dock-btn"></button>
                <button id="dock-game" type="button" class="dock-btn" aria-haspopup="true" aria-expanded="false"></button>
                <button id="dock-recap" type="button" class="dock-btn" hidden>✨</button>
                <button id="dock-rate" type="button" class="dock-btn" aria-haspopup="dialog" data-i18n-title="rate.title" hidden>⭐</button>
              </div>
              <div id="dock-voice" class="dock-group" hidden>
                <button id="dock-mic" type="button" class="dock-btn"></button>
                <button id="dock-cam" type="button" class="dock-btn"></button>
                <button id="dock-live" type="button" class="dock-btn"></button>
              </div>
              <div class="dock-group">
                <button id="dock-play" type="button" class="dock-btn" hidden></button>
                <button id="dock-vol" type="button" class="dock-btn" aria-expanded="false" hidden></button>
                <button id="dock-speed" type="button" class="dock-btn dock-text" aria-expanded="false">1×</button>
                <button id="dock-skip" type="button" class="dock-btn"></button>
                <button id="dock-leave" type="button" class="dock-btn" hidden></button>
                <button id="dock-more" type="button" class="dock-btn dock-more" aria-expanded="false"></button>
                <button id="dock-full" type="button" class="dock-btn" hidden></button>
                <button id="dock-exit" type="button" class="dock-btn"></button>
              </div>
              <button id="rail-pin" type="button" class="dock-btn rail-hide" aria-pressed="true"></button>
              <form id="dock-chat-form" class="dock-pop dock-chat" hidden><input id="dock-chat-input" autocomplete="off" data-i18n-placeholder="quickChatPlaceholder" /></form>
              <div id="dock-react-pop" class="dock-pop" hidden><div class="reaction-bar fs-reactions dock-reactions" role="group"></div></div>
              <div id="dock-vol-pop" class="dock-pop dock-vol" hidden><input id="dock-vol-range" type="range" min="0" max="100" step="1" value="100" /></div>
              <div id="dock-more-pop" class="dock-pop dock-more-pop" hidden>
                <button type="button" class="dock-more-item dock-speed-row" id="dock-speed-row" aria-expanded="false" aria-controls="dock-more-picker"><span aria-hidden="true">⏩</span><span data-i18n="speed"></span><span class="dock-speed-now">1×</span></button>
                <div id="dock-more-picker" class="speed-picker" hidden>${speedPicker('dock-speed-opt')}</div>
                <button type="button" class="dock-more-item" data-press="#sync-all"><span aria-hidden="true">🔄</span><span data-i18n="syncAll"></span></button>
                <button type="button" class="dock-more-item" data-press="#skip"><span aria-hidden="true">⏭</span><span data-i18n="skip"></span></button>
                <button type="button" class="dock-more-item" data-press="#side-toggle"><span aria-hidden="true">🎞</span><span id="dock-more-side"></span></button>
                <button type="button" class="dock-more-item desk-only" data-press="#profile-keys"><span aria-hidden="true">⌨️</span><span data-i18n="keys.open"></span></button>
              </div>
              <div id="dock-speed-pop" class="dock-pop dock-speeds speed-picker" hidden>${speedPicker('dock-speed-opt')}</div>
            </div>
            <div id="rail-edge" class="rail-edge" aria-hidden="true"></div>
            <div id="empty" class="empty">
              <div class="theme-mascot" aria-hidden="true"></div>
              <h2 data-i18n="emptyTitle"></h2>
              <ol class="empty-steps">
                <li><span data-i18n="emptyStep1"></span> <button id="empty-invite" type="button" class="btn small-btn primary"></button></li>
                <li><span data-i18n="emptyBody"></span> <button id="empty-sources" type="button" class="btn small-btn primary">🔍 <span data-i18n="phone.searchVideo"></span></button></li>
              </ol>
              <button id="sync-test" type="button" class="btn small-btn">🧪 <span data-i18n="syncTest"></span></button>
              <div class="ph-empty-actions phone-only">
                <button id="empty-search" type="button" class="btn primary">🔍 <span data-i18n="phone.searchVideo"></span></button>
                <button id="empty-invite-ph" type="button" class="btn">🔗 <span data-i18n="phone.more.invite"></span></button>
              </div>
            </div>
            <div id="external" class="overlay external" hidden>
              <p id="external-label" class="muted" data-i18n="externalTitle"></p>
              <p id="external-stray" class="external-stray" data-i18n="strayTitle" hidden></p>
              <h2 id="external-title"></h2>
              <p id="external-host" class="external-host"></p>
              <p id="external-watching" class="external-watching" hidden></p>
              <div id="external-ext" class="stack external-box">
                <p id="external-note" class="external-note" hidden></p>
                <p data-i18n="externalHasExt"></p>
                <button id="external-go" type="button" class="btn primary big" data-i18n="externalGoJoin"></button>
              </div>
              <div id="external-noext" class="stack external-box">
                <p id="external-noext-text" data-i18n="noext.text"></p>
                <a id="external-get" class="btn primary big" href="/extension.html" target="_blank" rel="noopener" data-i18n="noext.get"></a>
                <a id="external-open" class="external-open" target="_blank" rel="noopener noreferrer" data-i18n="noext.open" hidden></a>
              </div>
            </div>
            <!-- Card AP1: the browser started the video muted (it refuses sound before a gesture): one tap unmutes. -->
            <button id="sound-tap" type="button" class="sound-tap" data-i18n-title="soundTapTitle" hidden><span data-i18n="soundTap"></span></button>
            <div id="autoplay" class="overlay" hidden>
              <p data-i18n="autoplayBlocked"></p>
              <button type="button" class="btn primary big" data-i18n="startPlayback"></button>
            </div>
          </div>
          <div id="pin-strip" class="pin-strip" hidden></div>
          <div class="toolbar">
            <div class="reaction-bar tray-bar" role="group"></div>
            <div class="toolbar-right">
              <button id="add-toggle" type="button" class="tool-btn add-toggle" aria-expanded="false" data-i18n-title="addVideo"><span aria-hidden="true">＋</span></button>
              <span id="host-lock" class="host-lock" hidden>🔒 <span data-i18n="hostLock"></span></span>
              <div class="game-menu-wrap">
                <button id="game-btn" type="button" class="tool-btn labeled game-btn" aria-haspopup="true" aria-expanded="false"><span aria-hidden="true">🎮</span><span class="tool-label" data-i18n="tool.game"></span></button>
                <div id="game-menu" class="game-menu" role="dialog" data-i18n-title="tool.game" data-island hidden></div>
              </div>
              <button id="pin-btn" type="button" class="tool-btn labeled" data-i18n-title="pin"><span aria-hidden="true">📌</span><span class="tool-label" data-i18n="tool.pin"></span></button>
              <button id="sync-all" type="button" class="tool-btn labeled" data-i18n-title="syncAll"><span aria-hidden="true">🔄</span><span class="tool-label" data-i18n="tool.sync"></span></button>
              <div class="speed-wrap">
                <button id="speed-btn" type="button" class="tool-btn labeled speed-btn" aria-haspopup="true" aria-expanded="false" data-i18n-title="speed"><span aria-hidden="true">⏩</span><span id="speed-label" class="speed-label">1×</span></button>
                <div id="speed-pop" class="speed-pop" data-island hidden>
                  <span class="speed-pop-title" data-i18n="speedTitle"></span>
                  <div class="speed-picker">${speedPicker('btn small-btn speed-opt')}</div>
                </div>
              </div>
              <button id="side-toggle" type="button" class="icon-btn tool-btn side-toggle"><span id="side-icon" aria-hidden="true">🎞</span><span id="side-badge" class="badge" hidden></span></button>
              <button id="fullscreen" type="button" class="icon-btn tool-btn">⛶</button>
            </div>
          </div>
        </div>
        <div id="shorts-nav" class="shorts-nav shorts-only">
          <button id="shorts-prev" type="button" class="shorts-arrow" data-i18n-title="shorts.prev">▲</button>
          <span id="shorts-left" class="shorts-left"></span>
          <button id="shorts-next" type="button" class="shorts-arrow" data-i18n-title="shorts.next">▼</button>
          <span id="shorts-measure" class="shorts-measure" data-i18n-title="shorts.measureHint" hidden></span>
        </div>
        <div id="seats-r" class="seats seats-r shorts-only"></div>
        <aside id="shorts-chat-panel" class="shorts-chat-panel card" aria-labelledby="shorts-chat-title" hidden>
          <div class="shorts-chat-head"><b id="shorts-chat-title" data-i18n="tab.chat"></b><button id="shorts-chat-close" type="button" class="icon-btn" data-i18n-title="close">✕</button></div>
        </aside>
        <div id="shorts-bar" class="shorts-bar shorts-only">
          <span class="rail-head" data-i18n="shorts.groupTalk"></span>
          <div class="shorts-chat-wrap">
            <button id="shorts-chat-btn" type="button" class="btn small-btn rail-only" aria-expanded="false" aria-controls="shorts-chat-panel" data-i18n-title="shorts.chatHint">💬<span data-i18n="tab.chat"></span><span id="shorts-chat-badge" class="badge" hidden></span></button>
            <form id="shorts-chat" class="shorts-chat">
              <input id="shorts-input" autocomplete="off" maxlength="300" data-i18n-placeholder="chatPlaceholder" data-i18n-title="chat" />
              <button class="btn primary" data-i18n="send"></button>
            </form>
          </div>
          <div class="reaction-bar tray-bar shorts-reactions" role="group"></div>
          <div id="shorts-voice" class="shorts-voice" hidden>
            <button id="shorts-mic" type="button" class="cam-ctl"></button>
            <button id="shorts-cam" type="button" class="cam-ctl"></button>
          </div>
          <span class="rail-head" data-i18n="shorts.groupWatch"></span>
          <div class="shorts-add-wrap">
            <button id="shorts-add" type="button" class="btn small-btn shorts-add" aria-expanded="false" data-i18n-title="shorts.addHint">＋ <span data-i18n="shorts.add"></span></button>
            <form id="shorts-add-form" class="shorts-feed-pop shorts-add-pop card" hidden>
              <div class="feed-head phone-only"><b data-i18n="shorts.addLabel"></b><button id="shorts-add-close" type="button" class="icon-btn" data-i18n-title="close">✕</button></div>
              <label class="small desk-label" for="shorts-add-input" data-i18n="shorts.addLabel"></label>
              <div class="feed-topic-row">
                <input id="shorts-add-input" autocomplete="off" data-i18n-placeholder="shorts.addPlaceholder" />
                <button class="btn primary small-btn" value="enqueue" data-i18n="shorts.addButton"></button>
                <button class="btn small-btn shorts-play-now" value="load" data-i18n="shorts.playNow" data-i18n-title="shorts.playNowHint"></button>
              </div>
              <ol id="shorts-add-results" class="shorts-results" hidden></ol>
              <p class="muted small" data-i18n="shorts.addNote"></p>
              <p class="yt-attrib small">${ytLogoHtml()}<span><span data-i18n="yt.from"></span> · <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener" data-i18n="yt.terms"></a></span></p>
            </form>
          </div>
          <div class="shorts-feed-wrap">
            <button id="shorts-feed" type="button" class="btn small-btn shorts-feed" aria-pressed="false" aria-haspopup="dialog" data-i18n-title="feed.short">♾ <span id="shorts-feed-label" data-i18n="shorts.feed"></span></button>
          </div>
          <button id="shorts-loop" type="button" class="btn small-btn shorts-loop" aria-pressed="false">🔁 <span data-i18n="shorts.loop"></span></button>
          <span class="rail-head" data-i18n="shorts.groupRoom"></span>
          <button id="shorts-recap" type="button" class="btn small-btn" hidden></button>
          <div class="game-menu-wrap shorts-game-wrap">
            <button id="shorts-game" type="button" class="btn small-btn shorts-game" aria-haspopup="true" aria-expanded="false" data-i18n-title="tool.game">🎮 <span data-i18n="tool.game"></span></button>
          </div>
          <button id="shorts-exit" type="button" class="btn small-btn" data-i18n-title="shorts.roomViewHint">↩ <span data-i18n="shorts.roomView"></span></button>
          <button id="shorts-more" type="button" class="btn small-btn rail-more" aria-expanded="false" data-i18n-title="shorts.menu">⋯ <span data-i18n="shorts.moreLabel"></span></button>
        </div>
        <p id="player-error" class="error" hidden></p>
      </div>

      <aside class="side">
        <section class="card together-card" id="together" data-i18n-title="together">
          <div class="together-strip">
            <div id="voice-people" class="voice-people"></div>
          </div>
          <div class="together-actions">
            <div id="voice-card" class="voice-row" hidden>
              <button id="voice-join" type="button" class="btn primary voice-join"><span data-i18n="voice.join"></span></button>
              <div id="voice-on" class="voice-on" hidden>
                <button id="voice-mic" type="button" class="btn small-btn voice-mic"></button>
                <button id="voice-deaf" type="button" class="btn small-btn voice-deaf" aria-pressed="false"></button>
                <button id="voice-cam" type="button" class="btn small-btn voice-cam" hidden></button>
                <button id="voice-sound" type="button" class="btn small-btn voice-sound" data-i18n-title="voice.sound" aria-haspopup="dialog" aria-expanded="false" aria-controls="sound-pop"></button>
                <button id="voice-leave" type="button" class="btn small-btn voice-leave" data-i18n-title="voice.leaveVoice"></button>
              </div>
            </div>
            <div class="live-card" id="live-card" hidden>
              <div class="live-share-wrap" id="live-share-wrap">
                <button id="live-share" type="button" class="btn live-share" data-i18n-title="live.share" aria-haspopup="true" aria-expanded="false"></button>
                <div id="live-menu" class="live-menu" role="menu" hidden>
                  <button id="live-screen" type="button" class="live-menu-item" role="menuitem"><span class="live-menu-icon" aria-hidden="true"></span><b data-i18n="live.screen"></b><span class="muted small" data-i18n="live.screenD"></span></button>
                  <label class="live-menu-check" id="live-with-cam-row"><span class="live-menu-icon" aria-hidden="true"></span><span class="live-check-text" data-i18n="live.withCam"></span><input type="checkbox" class="switch" id="live-with-cam" /></label>
                  <p id="live-menu-note" class="muted small live-menu-note"></p>
                </div>
              </div>
            </div>
          </div>
          <div id="sound-pop" class="sound-pop" role="dialog" data-i18n-title="voice.sound" data-island hidden>
            <div class="sound-pop-head"><h4 data-i18n="voice.sound"></h4><button id="sound-pop-close" type="button" class="icon-btn" data-i18n-title="close">✕</button></div>
            <label class="sound-row voice-ptt"><span data-i18n="voice.ptt"></span><input type="checkbox" class="switch" id="voice-ptt" /></label>
            <div class="sound-row ptt-key-row"><span data-i18n="voice.pttKeyLabel"></span><button id="voice-ptt-key" type="button" class="btn small-btn ptt-key"></button></div>
            <button id="voice-talk-window" type="button" class="btn small-btn talk-window-btn" aria-pressed="false" hidden><span aria-hidden="true">🪟</span> <span data-i18n="voice.talkWin"></span></button>
            <label class="sound-row sound-volume"><span data-i18n="voice.voicesVolume"></span><input type="range" id="voice-out-volume" min="0" max="100" step="5" /></label>
            <button id="voice-devices" type="button" class="btn small-btn sound-devices"><span aria-hidden="true">🎛</span> <span data-i18n="voice.devicesAll"></span></button>
            <p class="muted small sound-note" data-i18n="voice.soundNote"></p>
          </div>
          <div id="voice-cams" class="voice-cams" hidden>
          </div>
          <p id="voice-hint" class="muted small voice-hint" data-i18n="voice.headphones" hidden></p>
          <p id="voice-unreachable" class="small voice-unreachable" role="status" data-i18n="voice.unreachable" hidden></p>
        </section>

        <section class="card tabs-card">
          <nav class="tabs" role="tablist">
            <button type="button" class="tab" role="tab" data-tab="chat">
              <span aria-hidden="true">💬</span><span data-i18n="tab.chat"></span><span id="chat-badge" class="badge" hidden></span>
            </button>
            <button type="button" class="tab" role="tab" data-tab="queue">
              <span aria-hidden="true">🎵</span><span data-i18n="tab.queue"></span><span id="queue-count" class="count"></span>
            </button>
            <button type="button" class="tab" role="tab" data-tab="people">
              <span aria-hidden="true">👥</span><span data-i18n="tab.people"></span><span id="people-count" class="count"></span>
            </button>
          </nav>

          <div class="tab-panel chat-panel" data-panel="chat">
            <button id="chat-events" type="button" class="chat-events" aria-pressed="false"></button>
            <ul id="chat-list" class="chat-list" aria-live="polite" aria-relevant="additions"></ul>
            <form id="chat-form" class="chat-form">
              <button type="button" id="chat-invite" class="chat-tool phone-only" data-i18n-title="phone.more.invite">🔗</button>
              <input id="chat-input" autocomplete="off" data-i18n-placeholder="chatPlaceholder" data-i18n-title="chat" />
              <button type="button" class="chat-attach" id="chat-attach" data-i18n-title="chatImage.add"></button>
              <div id="strip-voice" class="strip-voice phone-only">
                <button id="strip-live" type="button" class="cam-ctl" hidden></button>
                <button id="strip-mic" type="button" class="cam-ctl"></button>
                <button id="strip-cam" type="button" class="cam-ctl"></button>
                <button id="strip-flip" type="button" class="cam-ctl" hidden></button>
              </div>
              <button class="chat-send" id="chat-send" data-i18n-title="send">➤</button>
              <button type="button" id="chat-react" class="chat-tool phone-only" aria-haspopup="dialog" data-i18n-title="reactTray.hint">😀</button>
            </form>
          </div>

          <div class="tab-panel" data-panel="queue" hidden>
            <label class="set-row queue-auto"><span class="set-text"><b data-i18n="autoNext"></b></span><input type="checkbox" role="switch" class="switch" id="opt-autonext" /></label>
            <p class="muted small queue-hint" data-i18n="voteExplain"></p>
            <div id="feed-row" class="feed-qrow"></div>
            <div class="feed-qrow"><button id="both-open" type="button" class="btn small-btn"><span aria-hidden="true">🎟</span> <span data-i18n="both.title"></span></button></div>
            <ol id="queue" class="queue"></ol>
            <p id="queue-empty" class="muted small" data-i18n="queueEmpty"></p>
          </div>

          <div class="tab-panel" data-panel="people" hidden>
            <ul id="members" class="people"></ul>
            <p id="host-hint" class="muted small"></p>
            <div id="bans" class="bans" hidden>
              <h4 data-i18n="bansTitle"></h4>
              <ul id="bans-list" class="people"></ul>
              <p class="muted small" data-i18n="bansHint"></p>
            </div>
          </div>

          <div class="settings profile-panel" id="profile-panel">
            <div class="profile-actions">
              <div class="profile-lang" id="profile-lang" role="group" aria-label="Language">
                <span aria-hidden="true">🌐</span>
                <button type="button" data-set-lang="tr">TR</button>
                <button type="button" data-set-lang="en">EN</button>
              </div>
              <button type="button" class="btn small-btn desk-only" id="profile-keys" data-i18n-title="keys.open" hidden>⌨️ ?</button>
            </div>
            <h4 data-i18n="settings.profile"></h4>
            <label for="rename-input" class="muted small" data-i18n="yourNameLabel"></label>
            <form id="rename-form" class="row">
              <input id="rename-input" maxlength="32" autocomplete="nickname" data-i18n-title="yourName" />
              <button class="btn" data-i18n="saveName"></button>
            </form>
            <div id="settings-avatars" class="avatar-current"></div>
            <p class="muted small" data-i18n="avatarAutoSave"></p>
            <h4 data-i18n="settings.theme"></h4>
            <div id="settings-themes" class="theme-current"></div>
            <button type="button" id="recap-open" class="btn primary recap-open" hidden>✨ <span data-i18n="recap.open"></span></button>
            <h4 class="recap-saved-title" data-i18n="recap.savedTitle"></h4>
            <div id="recap-history" class="recap-history"></div>
            <!-- R9: Help, Feedback and Privacy live only here (the room's own things are in ⋯ More). -->
            <p class="profile-links small">
              <a id="profile-help" href="/help.html" target="_blank" rel="noopener" data-help-link data-i18n="help"></a>
              <span aria-hidden="true">·</span>
              <button type="button" class="link-btn" data-trouble data-i18n="trouble"></button>
              <span aria-hidden="true">·</span>
              <button type="button" class="link-btn" id="profile-feedback" data-i18n="feedback"></button>
              <span aria-hidden="true">·</span>
              <a id="profile-privacy" href="/privacy.html" target="_blank" rel="noopener" data-privacy-link data-i18n="privacy"></a>
              <span aria-hidden="true">·</span>
              <a id="profile-terms" href="/terms.html" target="_blank" rel="noopener" data-terms-link data-i18n="terms"></a>
            </p>
          </div>

        </section>
      </aside>
    </div>

    <div id="ext-reload" class="ext-reload" role="status" hidden>
      <span data-i18n="extReloadText"></span>
      <button type="button" class="btn primary small-btn" data-i18n="extReload"></button>
    </div>

    <dialog id="ext-dialog" class="dialog">
      <h3 data-i18n="extDialog.title"></h3>
      <p data-i18n="extDialog.text"></p>
      <div class="dialog-actions">
        <a class="btn primary" href="/extension.html" target="_blank" rel="noopener" data-i18n="extDialog.install"></a>
        <button type="button" class="btn" id="ext-add" data-i18n="extDialog.add"></button>
        <button type="button" class="btn" id="ext-cancel" data-i18n="extDialog.cancel"></button>
      </div>
    </dialog>

    <div id="settings-dialog" class="dialog-backdrop settings-backdrop" hidden>
      <section class="settings-window" role="dialog" aria-modal="true" aria-labelledby="settings-heading">
        <nav class="settings-nav">
          <h3 id="settings-heading">⚙️ <span data-i18n="tab.settings"></span></h3>
          <button type="button" data-sec="me">👤 <span data-i18n="settings.secMe"></span></button>
          <button type="button" data-sec="view">🖥️ <span data-i18n="settings.secView"></span></button>
          <button type="button" data-sec="room">🏠 <span data-i18n="settings.secRoom"></span></button>
          <button type="button" data-sec="rules">👑 <span data-i18n="settings.secRules"></span></button>
          <button type="button" data-sec="schedule" class="host-only">⏰ <span data-i18n="settings.secSchedule"></span></button>
          <button type="button" data-sec="sound">🔊 <span data-i18n="settings.secSound"></span></button>
          <button type="button" data-sec="about">ℹ️ <span data-i18n="settings.secAbout"></span></button>
        </nav>
        <div class="settings-main">
          <header class="settings-head">
            <h4 id="settings-title"></h4>
            <button type="button" class="icon-btn settings-close" id="settings-close" data-i18n-title="close">✕</button>
          </header>
          <div class="settings-sec" data-sec="me" hidden>
            <p class="muted small" data-i18n="settings.me"></p>
            <div class="set-box">
              <div class="set-row"><span class="set-text"><b data-i18n="settings.profile"></b><span data-i18n="settings.profile.d"></span></span><button type="button" class="btn small-btn" id="settings-profile" data-i18n="settings.profile.btn"></button></div>
              <div class="set-row"><span class="set-text"><b data-i18n="move.open"></b><span data-i18n="settings.move.d"></span></span><button type="button" class="btn small-btn" id="settings-move">📲 <span data-i18n="settings.move.btn"></span></button></div>
            </div>
          </div>
          <div class="settings-sec" data-sec="view">
            <p class="muted small" data-i18n="settings.view"></p>
            <div class="set-box">
              <label class="set-row"><span class="set-text"><b data-i18n="settings.showReactions"></b><span data-i18n="settings.showReactions.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-reactions" /></label>
              <label class="set-row"><span class="set-text"><b data-i18n="invite.auto"></b><span data-i18n="invite.auto.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-autoinvite" /></label>
              <label class="set-row desk-only"><span class="set-text"><b data-i18n="settings.railPin"></b><span data-i18n="settings.railPin.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-railpin" /></label>
              <label class="set-row"><span class="set-text"><b data-i18n="settings.actionNotice"></b><span data-i18n="settings.actionNotice.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-actionnotice" /></label>
              <label class="set-row" id="party-row"><span class="set-text"><b data-i18n="party"></b><span data-i18n="party.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-party" /></label>
              <label class="set-row touch-only rotate-row"><span class="set-text"><b data-i18n="settings.rotateFs"></b><span data-i18n="settings.rotateFs.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-rotatefs" /></label>
              <label class="set-row"><span class="set-text"><b data-i18n="settings.seatSize"></b><span data-i18n="settings.seatSize.d"></span></span><select id="opt-seatsize" class="set-select"><option value="s" data-i18n="settings.seatSize.s"></option><option value="m" data-i18n="settings.seatSize.m"></option><option value="l" data-i18n="settings.seatSize.l"></option></select></label>
              <label class="set-row"><span class="set-text"><b data-i18n="settings.font"></b><span data-i18n="settings.font.d"></span></span><select id="opt-font" class="set-select" data-i18n-title="settings.font"></select></label>
              <label class="set-row shell-only"><span class="set-text"><b data-i18n="settings.closeAds"></b><span data-i18n="settings.closeAds.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-closeads" /></label>
            </div>
          </div>
          <div class="settings-sec" data-sec="room" hidden>
            <p class="settings-room"><b id="settings-room-name"></b> <span id="settings-room-count" class="muted"></span></p>
            <p id="room-host-line" class="muted small" data-i18n="settings.youAreHost" hidden></p>
            <p id="save-status" class="small muted"></p>
            <form id="save-form" class="set-inline">
              <input id="save-name" maxlength="40" autocomplete="off" data-i18n-placeholder="roomNamePlaceholder" />
              <button class="btn" id="save-submit"></button>
            </form>
            <button type="button" id="save-off" class="btn small-btn" data-i18n="saveOff"></button>
          </div>
          <div class="settings-sec host-box" data-sec="rules" hidden>
            <p id="opt-wait-hint" class="muted small"></p>
            <ul id="rules-summary" class="rules-summary"></ul>
            <div class="host-ui">
            <div class="rules-groups" role="group" data-i18n-title="settings.secRules"><button type="button" class="chip" data-rules="play" aria-pressed="true">▶️ <span data-i18n="settings.rulesPlay"></span></button><button type="button" class="chip" data-rules="room" aria-pressed="false">🏠 <span data-i18n="settings.rulesRoom"></span></button></div>
            <p class="muted small guest-only" data-i18n="settings.forEveryone"></p>
            <div class="set-box rules-box" data-show="play">
              <label class="set-row open" data-group="play"><span class="set-text"><b data-i18n="settings.waitForAll"></b><span data-i18n="settings.waitForAll.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-wait" /></label>
              <label class="set-row" data-group="play"><span class="set-text"><b data-i18n="settings.hostOnlyMode"></b><span data-i18n="settings.hostOnlyMode.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-hostonly" /></label>
              <label class="set-row" data-group="play"><span class="set-text"><b data-i18n="settings.lockQueue"></b><span data-i18n="settings.lockQueue.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-lockqueue" /></label>
              <label class="set-row open" data-group="play"><span class="set-text"><b data-i18n="settings.countdown"></b><span data-i18n="settings.countdown.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-countdown" /></label>
              <label class="set-row" data-group="play"><span class="set-text"><b data-i18n="settings.loopAll"></b><span data-i18n="settings.loopAll.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-loopall" /></label>
              <label class="set-row" data-group="room"><span class="set-text"><b data-i18n="settings.knock"></b><span data-i18n="settings.knock.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-knock" /></label>
              <label class="set-row" data-group="room"><span class="set-text"><b data-i18n="settings.noReactions"></b><span data-i18n="settings.noReactions.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-noreactions" /></label>
              <label class="set-row" data-group="room"><span class="set-text"><b data-i18n="settings.liveHostOnly"></b><span data-i18n="settings.liveHostOnly.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-livehost" /></label>
              <label class="set-row" data-group="room"><span class="set-text"><b data-i18n="settings.feedHostOnly"></b><span data-i18n="settings.feedHostOnly.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-feedhost" /></label>
              <div class="set-row" data-group="room"><span class="set-text"><b data-i18n="settings.clearStickers"></b><span data-i18n="settings.clearStickers.d"></span></span><button type="button" class="btn small-btn" id="opt-clear-stickers" data-i18n="settings.clearStickers.btn"></button></div>
              <label class="set-row" data-group="room"><span class="set-text"><b data-i18n="settings.reactionGap"></b><span data-i18n="settings.reactionGap.d"></span></span>
                <select id="opt-reactiongap">${REACTION_GAPS.map((gap) => `<option value="${gap}" data-i18n="settings.reactionGap.${gap}"></option>`).join('')}</select>
              </label>
            </div>
            </div>
          </div>
          <div class="settings-sec" data-sec="schedule" hidden>
            <p class="muted small" data-i18n="settings.youAreHost"></p>
            <p class="schedule-intro" data-i18n="settings.schedule"></p>
            <div class="schedule-now" id="schedule-now" hidden>
              <div class="schedule-now-text"><b id="schedule-now-time"></b><span id="schedule-now-left"></span></div>
              <p class="schedule-warn" id="schedule-warn" data-i18n="schedule.noVideo" hidden></p>
              <div class="schedule-now-actions">
                <button type="button" class="btn small-btn" id="schedule-invite" data-i18n="schedule.invite"></button>
                <button type="button" class="btn small-btn" id="opt-start-clear" data-i18n="settings.scheduleClear"></button>
              </div>
            </div>
            <p class="set-label" data-i18n="schedule.quick"></p>
            <div class="schedule-chips" id="schedule-chips">
              <button type="button" class="chip" data-in="15" data-i18n="schedule.in15"></button>
              <button type="button" class="chip" data-in="30" data-i18n="schedule.in30"></button>
              <button type="button" class="chip" data-in="60" data-i18n="schedule.in60"></button>
              <button type="button" class="chip" data-at="21" data-i18n="schedule.tonight"></button>
            </div>
            <p class="set-label" data-i18n="schedule.custom"></p>
            <div class="set-inline schedule-row">
              <input type="datetime-local" id="opt-start" aria-labelledby="settings-title" />
              <button type="button" class="btn" id="opt-start-set" data-i18n="settings.scheduleSet"></button>
            </div>
          </div>
          <div class="settings-sec" data-sec="sound" hidden>
            <p class="muted small"><span data-i18n="settings.voiceOnPress"></span> <span aria-hidden="true">🔒</span>&nbsp;<a id="settings-who-sees" href="/privacy.html#voice" target="_blank" rel="noopener" data-privacy-link="voice" data-i18n="settings.whoSees"></a></p>
            <div class="set-box">
              <label class="set-row"><span class="set-text"><b data-i18n="settings.sounds"></b><span data-i18n="settings.sounds.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-sounds" /></label>
              <label class="set-row sound-volume-row"><span class="set-text"><b data-i18n="settings.soundVolume"></b><span data-i18n="settings.soundVolume.d"></span></span><input type="range" min="0" max="100" step="5" id="opt-soundvolume" data-i18n-title="settings.soundVolume" /><output id="opt-soundvolume-val" class="sound-volume-val"></output></label>
              <label class="set-row shell-only"><span class="set-text"><b data-i18n="settings.duck"></b><span data-i18n="settings.duck.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-duck" /></label>
              <div class="set-row"><span class="set-text"><b data-i18n="settings.devices"></b><span data-i18n="settings.devices.d"></span></span><button type="button" class="btn small-btn" id="settings-devices">🎛 <span data-i18n="settings.devices.btn"></span></button></div>
              <label class="set-row" id="settings-cammirror-row"><span class="set-text"><b data-i18n="settings.camMirror"></b><span data-i18n="settings.camMirror.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-cammirror" /></label>
              <label class="set-row" id="settings-callpip-row"><span class="set-text"><b data-i18n="settings.callPip"></b><span data-i18n="settings.callPip.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-callpip" /></label>
              <label class="set-row" id="settings-voiceask-row"><span class="set-text"><b data-i18n="settings.voiceAsk"></b><span data-i18n="settings.voiceAsk.d"></span></span><input type="checkbox" role="switch" class="switch" id="opt-voiceask" /></label>
            </div>
          </div>
          <div class="settings-sec" data-sec="about" hidden>
            <p class="settings-about"><b>Moviemigo</b> <span id="settings-version" class="muted"></span></p>
            <p class="muted small" data-i18n="settings.about"></p>
            <ul class="settings-links">
              <li><a id="about-help" href="/help.html" target="_blank" rel="noopener" data-help-link data-i18n="help"></a></li>
              <li><button type="button" class="link-btn" data-trouble data-i18n="trouble"></button></li>
              <li><button type="button" class="link-btn" id="about-feedback" data-i18n="feedback"></button></li>
              <li><a id="about-privacy" href="/privacy.html" target="_blank" rel="noopener" data-privacy-link data-i18n="privacy"></a></li>
              <li><a id="about-terms" href="/terms.html" target="_blank" rel="noopener" data-terms-link data-i18n="terms"></a></li>
              <li><a id="about-extension" href="/extension.html" target="_blank" rel="noopener" data-i18n="extensionNav"></a></li>
              <li><a id="about-thanks" href="/thanks.html" target="_blank" rel="noopener" data-thanks-link data-i18n="thanks"></a></li>
              <li><a id="about-licenses" href="/third-party-notices.txt" target="_blank" rel="noopener" data-i18n="licenses"></a></li>
            </ul>
            <div class="set-box">
              <div class="set-row"><span class="set-text"><b data-i18n="settings.reset"></b><span data-i18n="settings.reset.d"></span></span><button type="button" class="btn small-btn" id="settings-reset">🧹 <span data-i18n="settings.resetBtn"></span></button></div>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div id="knock-wait" class="kicked-screen knock-wait" hidden role="status" aria-live="polite">
      <div class="card">
        <div class="kicked-icon">🚪</div>
        <h2 data-i18n="knock.waitTitle"></h2>
        <p class="muted" data-i18n="knock.waitText"></p>
        <p class="muted small" id="knock-away" data-i18n="knock.hostAway" hidden></p>
        <a class="btn big" href="/" data-i18n="home"></a>
      </div>
    </div>
    <div id="knock-cards" class="knock-cards" aria-live="polite"></div>
    <div id="kicked" class="kicked-screen" hidden>
      <div class="card">
        <div class="kicked-icon">🚪</div>
        <h2 data-i18n="kickedTitle"></h2>
        <p class="muted" data-i18n="kickedText"></p>
        <a class="btn primary big" href="/" data-i18n="home"></a>
      </div>
    </div>
  `;
  translate(app);

  const $ = <T extends HTMLElement>(selector: string) => app.querySelector<T>(selector)!;
  const playerEl = $('#player');
  const emptyEl = $('#empty');
  const externalEl = $('#external');
  const autoplayEl = $('#autoplay');
  /** How long "Start watching" waits before it plays a Twitch video: Twitch must see its frame uncovered first. */
  const TWITCH_UNCOVER_MS = 300;
  const soundTapEl = $('#sound-tap');
  const playerErrorEl = $('#player-error');
  const nowPlayingEl = $('#now-playing');
  const nowTitleEl = $('#now-title');
  const skipEl = $<HTMLButtonElement>('#skip');
  const statusEl = document.querySelector<HTMLElement>('#status')!;
  const reconnectEl = document.querySelector<HTMLButtonElement>('#reconnect')!;

  let myId: string | null = null;
  /** Son oynatma hareketini yapan (kendi açtığım sayfaya beklemeden gidilir, başkasınınkine "Filme git"). */
  let lastBy: Member | null = null;
  let members: Member[] = [];
  /** Bu odanın önceki oturum özetleri (ayarlarda listelenir). */
  let recaps: Recap[] = [];
  let hostId: string | null = null;
  /** Card APP3: the host as the chat last told it (whoever stands in for an away host is not told). */
  let hostTold: string | null = null;
  const kickedIds = new Set<string>();
  /** "Herkes hazır": oda kimleri bekliyor, yönetici özelliği açtı mı. */
  let waitingIds: string[] = [];
  let roomSettings: RoomSettings = { waitForAll: true };
  /** Sunucunun ayarları geldi mi (welcome) ve kaydedilen odalar listesine en son ne yazıldı. */
  let settingsKnown = false;
  /**
   * Card QA3 (3): the room's name as far as it is known. Until the room's settings come, a saved room this browser
   * has in its list shows that name (the auto name "Jolly Couch" flashed in the tab title before); a room not in the
   * list shows no name yet (`null`), never a guess that may be wrong.
   */
  const listedName = (() => {
    const row = savedRooms().find((r) => r.id === roomId);
    return row && row.name !== roomId ? row.name : (joinInfoName.get(roomId) ?? null);
  })();
  function roomNameNow(): string | null {
    if (!settingsKnown) return listedName;
    return roomSettings.saved && roomSettings.name ? roomSettings.name : friendlyRoomName(roomId, lang());
  }
  let savedEntry: string | null = null;
  /** QA4: this browser holds the room's host key (welcome `owner`, then `owner` messages); an acting host does not. */
  let owner = false;
  /** Card HOST1: the server says this saved room's owner is away (members `ownerAway`). */
  let ownerAway = false;
  let status: ConnectionStatus = 'connecting';
  /** QA26: this page has been connected at least once (a later drop is "connection lost", not "network blocks it"). */
  let everOpen = false;
  let errorText: (() => string) | null = null;
  let roomState: PlaybackState | null = null;
  // PWA1: screen wake lock while the video plays; `pwa.state` in the Test Lab reports it with the installed-app checks.
  const wakeLock = createWakeLock();
  /** Card JS1: this room's Test Lab hooks are the lazy lab-hooks-room.ts; `name` is the hook's name there. */
  function labHooksFrom(name: string) {
    return async () => {
      const m = await loadChunk(() => import('./lab-hooks-room.ts'));
      const hooks = m?.ROOM_HOOKS[name];
      return hooks ? () => hooks(labContext()) : null;
    };
  }
  /** What those hooks read (and the one value a hook sets), live: a getter per name. */
  function labContext() {
    return {
      trouble,
      get $() {
        return $;
      },
      get LAB_TRACKS() {
        return LAB_TRACKS;
      },
      get altBlocked() {
        return altBlocked;
      },
      get altClosedFor() {
        return altClosedFor;
      },
      get altFilmFor() {
        return altFilmFor;
      },
      get showFault() {
        return showFault;
      },
      get altFilmOpen() {
        return altFilmOpen;
      },
      get altVoiceLast() {
        return altVoiceLast;
      },
      get altVoiceSent() {
        return altVoiceSent;
      },
      get amHost() {
        return amHost;
      },
      get autoplayEl() {
        return autoplayEl;
      },
      get camsLeaveFrame() {
        return camsLeaveFrame;
      },
      get clock() {
        return clock;
      },
      get current() {
        return current;
      },
      get emptyEl() {
        return emptyEl;
      },
      get engine() {
        return engine;
      },
      get feed() {
        return feed;
      },
      get feedButton() {
        return feedButton;
      },
      get feedLocked() {
        return feedLocked;
      },
      get film() {
        return film;
      },
      get goTrail() {
        return goTrail;
      },
      get isShortItem() {
        return isShortItem;
      },
      get joinCard() {
        return joinCard;
      },
      get labQueueBefore() {
        return labQueueBefore;
      },
      get lastReaction() {
        return lastReaction;
      },
      get listedName() {
        return listedName;
      },
      get loadingNote() {
        return loadingNote;
      },
      get mayLoop() {
        return mayLoop;
      },
      get memberLines() {
        return memberLines;
      },
      get members() {
        return members;
      },
      get motion() {
        return motion;
      },
      get onRoomPage() {
        return onRoomPage;
      },
      get openFeed() {
        return openFeed;
      },
      get owner() {
        return owner;
      },
      get ownerAway() {
        return ownerAway;
      },
      get panelShown() {
        return panelShown;
      },
      get queue() {
        return queue;
      },
      get queuePlaylistItems() {
        return queuePlaylistItems;
      },
      get rateChunk() {
        return rateChunk;
      },
      get rateLab() {
        return rateLab;
      },
      get recapReady() {
        return recapReady;
      },
      get recapSec() {
        return recapSec;
      },
      get recapShowId() {
        return recapShowId;
      },
      get recapStage() {
        return recapStage;
      },
      get recapStatus() {
        return recapStatus;
      },
      get resetChunk() {
        return resetChunk;
      },
      get roomId() {
        return roomId;
      },
      get roomSettings() {
        return roomSettings;
      },
      get roomState() {
        return roomState;
      },
      get send() {
        return send;
      },
      get settingsDialog() {
        return settingsDialog;
      },
      get settingsKnown() {
        return settingsKnown;
      },
      get shellCompat() {
        return shellCompat;
      },
      get shellExtVersion() {
        return shellExtVersion;
      },
      get shellPage() {
        return shellPage;
      },
      get shellStore() {
        return shellStore;
      },
      get shellVia() {
        return shellVia;
      },
      get shortStart() {
        return shortStart;
      },
      get shortsOn() {
        return shortsOn;
      },
      get shortsPanel() {
        return shortsPanel;
      },
      get shortsPanelOpen() {
        return shortsPanelOpen;
      },
      get shortsUnread() {
        return shortsUnread;
      },
      get soundTapEl() {
        return soundTapEl;
      },
      get tableInFrame() {
        return tableInFrame;
      },
      get tipsChunk() {
        return tipsChunk;
      },
      get voice() {
        return voice;
      },
      get wakeLock() {
        return wakeLock;
      },
      get wentFor() {
        return wentFor;
      },
      set labQueueBefore(v: typeof labQueueBefore) {
        labQueueBefore = v;
      },
    };
  }
  lazyLabHooks('pwa', labHooksFrom('pwa'));
  setFilmPlaying(() => !!roomState?.item && !roomState.paused);
  const joinFilter = new JoinFilter();

  const send = (message: ClientMessage) => {
    debugTap('out', message);
    return connection.send(message);
  };
  // Üst çubukta odanın adı (kayıtlı odada adı, değilse kodu) ve kaç kişi olduğu.
  // Odadayken üst çubuk sade: bağlantı durumu oda adının noktasında (basınca yeniden bağlanır), tema/dil/⟳ profil
  // menüsünde (styles.css `in-room`).
  document.documentElement.classList.add('in-room');
  // The room's name is the page's heading (card A11y, S6).
  const roomTitleName = el('h1', { class: 'room-title-name' });
  const roomTitleCount = el('span', { class: 'room-title-count' });
  const roomTitleDot = el('button', { type: 'button', class: 'room-title-dot' });
  const roomTitleStatus = el('span', { class: 'room-title-status' });
  document.querySelector('.topbar .brand')?.after(el('div', { class: 'room-title' }, roomTitleDot, roomTitleStatus, roomTitleName, roomTitleCount));
  // Card A11y (K1): in the room the first Tab stop skips to the video (the top bar, link box and video follow).
  const skipLink = document.querySelector<HTMLAnchorElement>('#skip-link');
  if (skipLink) {
    skipLink.dataset.i18n = 'skipToVideo';
    skipLink.textContent = t('skipToVideo');
    skipLink.href = '#theater';
    skipLink.onclick = (event) => {
      event.preventDefault();
      const target = document.getElementById('theater');
      target?.setAttribute('tabindex', '-1');
      target?.focus();
    };
  }
  function drawRoomTitle(): void {
    // An unsaved room shows its friendly name (0.9.93.2; the same for everyone, worked out from the id).
    roomTitleName.textContent = roomNameNow() ?? friendlyRoomName(roomId, lang());
    // People, not connections: the same person's site tab + film tab count once; two people with the same name and
    // avatar count twice (R11: the server's person key).
    const people = new Set(members.map(personOf)).size;
    roomTitleCount.textContent = people ? `· ${t(people === 1 ? 'peopleOne' : 'peopleCount', { n: people })}` : '';
    // Card SIMP1: the name and the count live in Settings → Room (the top bar keeps them only for screen readers).
    const settingsName = document.getElementById('settings-room-name');
    if (settingsName) settingsName.textContent = roomTitleName.textContent;
    const settingsCount = document.getElementById('settings-room-count');
    if (settingsCount) settingsCount.textContent = people ? `· ${t(people === 1 ? 'peopleOne' : 'peopleCount', { n: people })}` : '';
    tvRoom?.title(roomTitleName.textContent);
  }
  addEventListener('langchange', drawRoomTitle);
  const amHost = () => {
    if (myId === null || hostId === null) return false;
    if (myId === hostId) return true;
    // Tab-model review: my other connection (the room tab, or the film tab's layer) holds the host's place. The
    // server counts the same browser as the host (`isHost`: same key), so the host's buttons show here too. Only by
    // the server's person key (never name + avatar), and never on a TV.
    const me = members.find((m) => m.id === myId);
    const host = members.find((m) => m.id === hostId);
    return !!me?.pk && !me.tv && me.pk === host?.pk;
  };
  const queueCan = {
    play: () => amHost() || !roomSettings.hostOnly,
    edit: () => amHost() || !roomSettings.lockQueue,
  };
  const queue = createQueuePanel(app, send, queueCan);
  // Card MUS3: song lists live in the lazy chunk ui/song-list.ts; the room only hands it its context.
  const songCtx: SongRoom = (songHold.room = { send, queue, state: () => roomState, can: queueCan });
  const songChunk = () => loadChunk(() => import('./ui/song-list.ts'));
  /** The short note under the link box ("✓ Added to the queue"). */
  function doneNote(text: string, ms: number): void {
    const done = $('#media-done');
    done.textContent = text;
    done.hidden = false;
    setTimeout(() => (done.hidden = true), ms);
  }
  const chatBadge = $('#chat-badge');
  // SAFE1: "Block for me" (local, per room); the chat keeps their lines but draws none of them.
  const blocks = createBlocks(roomId, () => {
    chat.render();
    // BLOCK2: voice, cameras and streams let go of them (or take them back).
    renderMembers();
    drawBlocked();
  });
  const drawBlocked = () => void loadChunk(() => import('./ui/blocked-list.ts')).then((m) => m?.drawBlocked(blocks));
  const chat = createChatPanel(app, send, () => myId, (count) => {
    chatBadge.hidden = count === 0;
    chatBadge.textContent = count > 9 ? '9+' : String(count);
  }, (url) => void openExternalLink(url, () => isShell && postToExtension({ type: 'open-ok' })), (by) => blocks.has(by), amHost, (by) => {
    if (by.id === myId) return true;
    // MSG1: my message from before a reload (another member id, the same person key).
    const mine = members.find((m) => m.id === myId)?.pk;
    return !!mine && by.pk === mine;
  }, (text) => toasts.show('', text, true), (by, at) => {
    // BLOCK2: not in the room any more: their name opens what is left to do about them.
    if (members.some((m) => m.id === by.id || personOf(m) === personOf(by))) return false;
    // Below their message, not over it.
    voice.personMenu(by, at.closest('li') ?? at);
    return true;
  });
  if (blocks.list().length) drawBlocked();
  /** Card QA3 (2): where the newest reaction went (Test Lab `reactions.place`). */
  let lastReaction: { beside: boolean; table: boolean } | null = null;
  /** Card QA27a: the member-change lines written so far (Test Lab `members.lines`). */
  const memberLines = { joined: 0, left: 0, host: 0 };
  // Card CH1: the chat kept until the room is deleted, in the Test Lab (and a lab-only fill to try it).
  lazyLabHooks('chat-history', labHooksFrom('chat-history'));
  const blockedId = (id: string) => members.some((m) => m.id === id && blocks.has(m));
  // SAFE1: the same two actions in the People tab / the phone's People sheet and in the person menu.
  const safety = {
    isBlocked: (member: Member) => blocks.has(member),
    toggleBlock: (member: Member) => flashHint($('#chat-input'), t(blocks.toggle(member) ? 'safety.blocked' : 'safety.unblocked', { name: member.name }), 6000),
    report: (member: Member) =>
      void loadChunk(() => import('./ui/report.ts')).then((m) =>
        m?.openReport({
          room: roomId,
          name: member.name,
          lines: (most) => chat.linesBy(member, most),
          ...(blocks.has(member) ? {} : { block: () => blocks.add(member) }),
          ...(amHost() && !member.owner && members.some((m) => m.id === member.id) ? { remove: () => send({ t: 'kick', id: member.id }) } : {}),
          done: (result) => (blocks.lastReport = result),
        }),
      ),
  };
  const people = createPeoplePanel(app, send, (member) => void askMakeHost(member), safety);
  /** Sağ üstteki profil düğmesi (kendi avatarım); kimlik değişince yeniden çizilir. */
  let drawProfileButton = () => {};
  // 👤 Profil sağ üstte (en sağda); basınca ad, avatar, tema ve özet düğmenin altında açılan menüde.
  {
    const profileButton = el('button', { type: 'button', class: 'nav-link profile-btn', 'aria-expanded': 'false', 'aria-haspopup': 'true', 'data-i18n-title': 'tab.profile', title: t('tab.profile') });
    drawProfileButton = () => profileButton.replaceChildren(avatarNode(myAvatar, 'profile-avatar'));
    drawProfileButton();
    document.querySelector('.topbar-right')?.append(profileButton);
    // ⚙️ Settings: the only entry point, right of the profile picture (owner's request, 0.9.87).
    document.querySelector('.topbar-right')?.append(
      el('button', { type: 'button', id: 'settings-open', class: 'nav-link settings-btn', 'data-i18n-title': 'tab.settings', title: t('tab.settings'), 'aria-label': t('tab.settings') }, '⚙️'),
    );
    const pop = el('div', { class: 'profile-pop', role: 'dialog', 'aria-label': t('tab.profile') });
    pop.hidden = true;
    pop.append($('#profile-panel'));
    app.append(pop);
    // Dil, ayarlar ve bağlantıyı yenile: üst çubuktan buraya taşındı.
    const langRow = $('#profile-lang');
    const drawLang = () => {
      for (const button of langRow.querySelectorAll<HTMLButtonElement>('[data-set-lang]')) button.setAttribute('aria-pressed', String(button.dataset.setLang === lang()));
    };
    langRow.addEventListener('click', (event) => {
      const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-set-lang]');
      if (!button) return;
      // Üst çubuktaki (odada gizli) TR/EN düğmesine basılmış gibi: app.ts dili değiştirir ve işaretler.
      document.querySelector<HTMLButtonElement>(`.topbar [data-lang="${button.dataset.setLang}"]`)?.click();
      drawLang();
    });
    drawLang();
    $('#profile-keys').addEventListener('click', () => openShortcuts());
    $('#profile-feedback').addEventListener('click', () => openFeedbackDialog($('#profile-feedback')));
    const setOpen = (open: boolean) => {
      // Right edge under the profile picture (⚙️ sits to its right since 0.9.87).
      if (open) pop.style.right = `${Math.max(12, innerWidth - profileButton.getBoundingClientRect().right)}px`;
      pop.hidden = !open;
      profileButton.setAttribute('aria-expanded', String(open));
    };
    profileButton.addEventListener('click', () => setOpen(pop.hidden === true));
    // Dışarı tıklayınca ya da Esc ile kapanır (menüden açılan avatar/özet pencereleri dışarı sayılmaz).
    document.addEventListener('pointerdown', (event) => {
      const target = event.target as Element | null;
      if (pop.hidden || !target || pop.contains(target) || profileButton.contains(target)) return;
      if (target.closest('.dialog-backdrop, .recap-backdrop, dialog')) return;
      setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !pop.hidden && !document.querySelector('.dialog-backdrop:not([hidden]), .recap-backdrop, dialog[open]')) setOpen(false);
    });
  }
  /** İlk girişte açılacak sekme seçildi mi (önce sekmeler varsayılan sohbetle kurulur; o hatırlanmaz). */
  let tabChosen = false;
  /** Card SH3: the chat tab's panel is lent to the Shorts view's chat panel (it stays shown there whatever the tab). */
  let chatLent = false;
  const tabs = createTabs(
    app,
    (tab, chatShown) => {
      if (chatLent) app.querySelector<HTMLElement>('[data-panel="chat"]')!.hidden = false;
      chat.setVisible(chatShown || chatLent);
    // Aynı sekmede yenileyince kalınan sekme korunur.
      if (tabChosen) sessionSave(`tab:${roomId}`, tab);
    },
    () => document.documentElement.classList.contains('tablet-up'),
  );
  onTabletUpright(() => tabs.refresh());
  // A tab the person picks before the room's first answer is their choice: the first-tab choice below must not take it
  // back (on a slow connection a click on Queue went back to Chat; CI's shorts-tidy lost its Queue tab this way).
  app.addEventListener(
    'click',
    (event) => {
      if ((event.target as Element | null)?.closest?.('[data-tab]')) tabChosen = true;
    },
    true,
  );
  /** İlk girişte açılacak sekme: bu sekmede daha önce açılan, yoksa Sohbet (ayarlar artık ⚙️ penceresinde). */
  function chooseFirstTab(): void {
    if (tabChosen) return;
    tabChosen = true;
    const remembered = sessionLoad(`tab:${roomId}`);
    tabs.show(isTabId(remembered) && true ? remembered : 'chat');
  }
  // ⚙️ Settings (top right, next to the profile picture) opens the centered dialog.
  // Card SIMP1: the categories always show beside the open one; Room and About fill in their facts when shown.
  const settingsDialog = createSettingsDialog(app, amHost, (section) => {
    if (section === 'room') drawRoomTitle();
    // The check window's own "ask me" box writes the same key: read it fresh each time.
    if (section === 'sound') $<HTMLInputElement>('#opt-voiceask').checked = load('opt:voiceCheck') !== 'skip';
    if (section === 'about') $('#settings-version').textContent = document.querySelector('.footer-version')?.textContent?.trim() ?? '';
  });
  // The button lives in the top bar, outside `app`; ⚙️ opens at "My screen", "⋯ More" items at their own category.
  document.getElementById('settings-open')?.addEventListener('click', () => settingsDialog.open('view'));
  // Me: the profile menu (name, picture, theme) and moving my things to another device (card SIMP1; a lazy chunk).
  $('#settings-profile').addEventListener('click', () => {
    settingsDialog.close();
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.profile-btn')?.click());
  });
  $('#settings-move').addEventListener('click', () => {
    settingsDialog.close();
    void loadChunk(() => import('./ui/move-device.ts')).then((m) => m?.openMoveDialog());
  });
  // Card FROM-APP-2: "Is something wrong?" (a lazy chunk), in About and in the profile menu.
  const trouble = (): TroubleRoom => ({ roomId, status, clock, state: roomState, player: current?.player, engine, asks: !autoplayEl.hidden, fault, away, late: !!loadingNote || waitingIds.includes(myId!), connection, reopen, frameOwner });
  app.addEventListener('click', (event) => {
    if (!(event.target as Element).closest('[data-trouble]')) return;
    settingsDialog.close();
    void loadChunk(() => import('./ui/trouble.ts')).then((m) => m?.openTrouble(trouble));
  });
  lazyLabHooks('from-app', labHooksFrom('from-app'));
  // About: the feedback window (the same one as the profile menu's link).
  $('#about-feedback').addEventListener('click', () => {
    settingsDialog.close();
    openFeedbackDialog($('#about-feedback'));
  });
  // Card SET1: "Reset this browser's Moviemigo data" (a lazy chunk): ask, clear what this site keeps here, reload.
  const resetChunk = () => loadChunk(() => import('./ui/browser-reset.ts'));
  const resetButton = $<HTMLButtonElement>('#settings-reset');
  resetButton.addEventListener('click', () => void resetChunk().then((m) => m?.askAndReset(resetButton)));
  lazyLabHooks('browser-data', labHooksFrom('browser-data'));
  // Room rules in two groups (card SIMP1, Planner's pick C: nine switches scrolled on a phone): ▶️ Playback / 🏠 In the room.
  {
    const box = $('.rules-box');
    const chips = [...document.querySelectorAll<HTMLButtonElement>('.rules-groups [data-rules]')];
    for (const chip of chips)
      chip.addEventListener('click', () => {
        box.dataset.show = chip.dataset.rules;
        for (const other of chips) other.setAttribute('aria-pressed', String(other === chip));
      });
  }
  // Test Lab (card SIMP1): open Settings at each category, so a test can check what moved where in two clicks (their
  // titles live in ui/lab-texts.ts, the lab's lazy chunk).
  lazyLabHooks('settings', labHooksFrom('settings'));
  /** Card PARTY1: the room's party lights switch (the computer's ⋯ More, a phone's 😀 sheet). */
  const party = {
    on: () => roomSettings.party === true,
    locked: () => (queueCan.play() ? null : t('hostLock')),
    flip: () => send({ t: 'party', on: !roomSettings.party }),
  };
  /** The lights themselves are the lazy ui/party.ts, loaded when they first go on; `swm-party` redraws the switch. */
  let partyLoaded = false;
  function drawParty(by?: Member): void {
    dispatchEvent(new Event('swm-party'));
    if (!(partyLoaded ||= party.on())) return;
    void loadChunk(() => import('./ui/party.ts')).then((m) => m?.drawParty(party.on(), !!roomState?.item && roomState.paused, by && { by, mine: by.id === myId, log: (text) => addActivity(() => text(displayName(by))) }));
  }
  const moreItems = (desktop: boolean) =>
    roomMoreItems({
      party: isShell ? undefined : party,
      openSettings: (section) => settingsDialog.open(section),
      press: (selector) => requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(selector)?.click()),
      games: () => requestAnimationFrame(() => (desktop ? pressMoreGame() : document.querySelector<HTMLButtonElement>('#game-btn')?.click())),
      isHost: amHost,
      hasItem: () => roomEl.classList.contains('has-item'),
      desktop,
      keys: hasMouse(),
    });
  const settings = createSettingsPanel(app, { name: myName, avatar: myAvatar }, (name, avatar) => {
    myName = name;
    myAvatar = avatar;
    drawProfileButton();
    // Only this room: another room keeps its own name and avatar.
    saveRoomIdentity(roomId, name, avatar);
    connection.setIdentity(name, avatar);
    send({ t: 'rename', name, avatar });
  });
  // Başkası durdurunca/sarınca videonun üstünde kısa not: herkes videonun neden durduğunu görsün (hareketler sohbette
  // varsayılan gizli). Art arda gelenlerde sonuncusu kalır.
  let noticeTimer: ReturnType<typeof setTimeout> | null = null;
  function showActionNotice(by: { name: string; avatar?: Avatar }, text: string): void {
    if (!settings.options.actionNotice) return;
    const box = $('#action-notice');
    box.replaceChildren(avatarNode(by.avatar, 'action-notice-avatar'), el('span', {}, text));
    box.hidden = false;
    box.classList.remove('fade');
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      box.classList.add('fade');
      noticeTimer = setTimeout(() => (box.hidden = true), 400);
    }, 2600);
  }
  // Sesli sohbet (şimdilik sadece sitede; katmanda mikrofon izni film sitesinin adına sorulurdu).
  /** Cameras for the Shorts seats (set once the seats exist; voice may report before that). */
  let showSeatCams: (cams: Map<string, MediaStream>) => void = () => {};
  let seatCams = new Map<string, MediaStream>();
  const voice = createVoice(app, send, () => myId, roomId, isShell, {
    onCams: (cams) => {
      seatCams = cams;
      showSeatCams(cams);
      phoneRoom?.setCams(cams);
    },
    isHost: amHost,
    kick: (member) => {
      void kickDialog(member.name).then((yes) => yes && send({ t: 'kick', id: member.id }));
    },
    makeHost: (member) => void askMakeHost(member),
    messagePrivately: (member) => openPrivate(member),
    note: (text) => chat.note(text),
    // CAM8 (owner, 23 Nov 2026): cameras that come on go into the frame only when it is empty for me (no video loaded,
    // no game or stream); otherwise they open in a free window beside the video and my video keeps playing.
    // CAM9b (owner, 23 Nov 2026): a game I have open counts too, even one in its free window (side games never take
    // the frame): turning a camera on must not fill the frame while I play.
    frameBusy: () => {
      const owner = frameOwner.current();
      return owner === 'game' || owner === 'stream' || (owner === 'video' && !!current) || !!document.querySelector('#game-stage:not([hidden])');
    },
    ...safety,
  }, isShell);
  // Settings → Sound & camera (card SIMP1): the devices window and "check before joining voice" (`opt:voiceCheck`, the
  // same key as the check window's own box). Nothing here opens the microphone before "Join voice" is pressed.
  $('#settings-devices').addEventListener('click', () => {
    settingsDialog.close();
    voice.devices();
  });
  {
    const ask = $<HTMLInputElement>('#opt-voiceask');
    // The film page has no pre-join check (the extension's offscreen page holds the microphone).
    $('#settings-voiceask-row').hidden = isShell;
    ask.addEventListener('change', () => save('opt:voiceCheck', ask.checked ? '' : 'skip'));
    // Card CAM11: "Mirror my video" (my own front camera / webcam picture as a mirror) and card CAM12: "Open the call
    // window when I switch tabs" (Chrome / Edge, the room tab only): on unless turned off in this browser.
    $('#settings-callpip-row').hidden = isShell || !('documentPictureInPicture' in window);
    // Card PARTY1: "Party lights" (off = never on this device) is the same kind of switch.
    for (const [id, key] of [['cammirror', 'camMirror'], ['callpip', 'callPip'], ['party', 'party']]) {
      const box = $<HTMLInputElement>(`#opt-${id}`);
      box.checked = load(`opt:${key}`) !== '0';
      box.addEventListener('change', () => {
        save(`opt:${key}`, box.checked ? '1' : '0');
        dispatchEvent(new Event(`swm-${id}`));
      });
      // CAM-TABS: the cameras' ⋯ "Show cameras on other tabs" is the same switch; it follows.
      addEventListener(`swm-${id}`, () => (box.checked = load(`opt:${key}`) !== '0'));
    }
  }
  /** Hand the host role to someone (0.9.93.2): asked first, it can't be taken back. */
  async function askMakeHost(member: Member): Promise<void> {
    const yes = await confirmDialog({ icon: '👑', title: t('makeHostTitle', { name: member.name }), text: t('makeHostText'), yes: t('makeHost'), danger: true });
    if (yes) send({ t: 'make-host', id: member.id });
  }
  const live = createLive(app, send, () => myId, isShell, () => amHost());
  // The phone layout (0.9.92.3): the same room as an app screen; sheets borrow the room's own panels. Card BUD2: its
  // module is a lazy chunk, loaded when the phone layout first turns on (a computer never downloads it); the hidden 🎮
  // of its Games tab is made here, since games/stage.ts takes its triggers when the room starts.
  let phoneRoom: ReturnType<typeof createPhoneRoom> | null = null;
  const phoneGamesButton = el('button', { type: 'button', id: 'ph-games-open', class: 'ph-games-open', tabindex: '-1', 'aria-hidden': 'true' }) as HTMLButtonElement;
  let phoneLoading = false;
  const startPhoneRoom = () => {
    if (isShell || phoneLoading) return;
    phoneLoading = true;
    void loadChunk(() => import('./ui/phone-room.ts')).then((chunk) => {
      if (!chunk) return void (phoneLoading = false);
      const room = chunk.createPhoneRoom({
        root: app,
        openSettings: (section) => settingsDialog.open(section),
        myId: () => myId,
        settings: { sections: settingsDialog.sections, setInPage: settingsDialog.setInPage },
        // PH1: the Me tab's head is my picture and name; a tap opens the profile menu (name, picture, theme).
        meHead: () => {
          const head = el('button', { type: 'button', class: 'ph-me-head' }, avatarNode(myAvatar, 'ph-me-avatar'), el('b', {}, myName));
          head.addEventListener('click', () => document.querySelector<HTMLButtonElement>('.profile-btn')?.click());
          return head;
        },
        gamesButton: phoneGamesButton,
        party,
      });
      phoneRoom = room;
      settingsDialog.setRedirect((section) => room.openMe(section));
      room.setCams(seatCams);
    });
  };
  if (isPhoneLayout()) startPhoneRoom();
  else onPhoneLayout((phone) => phone && startPhoneRoom());
  // Odanın içindeki oyunlar: 🎮 → oyun seç → oyun videonun yerinde açılır (ayrı oyun odası yok).
  // "⋯ More → Games" on a computer (card 6): the games hall opens next to the 🎮 pressed, so an invisible one waits
  // under ⋯ More (the toolbar's 🎮 is hidden on a computer and the rail is not out in a fresh room).
  const moreGameButton = el('button', { type: 'button', id: 'more-game', class: 'more-game-btn', tabindex: '-1', 'aria-hidden': 'true' });
  const moreGameWrap = el('div', { class: 'game-menu-wrap more-game-wrap' }, moreGameButton);
  document.body.append(moreGameWrap);
  function pressMoreGame(): void {
    const r = document.getElementById('room-more')?.getBoundingClientRect();
    if (r) {
      moreGameWrap.style.top = `${Math.round(r.bottom + 6)}px`;
      moreGameWrap.style.right = `${Math.max(8, Math.round(innerWidth - r.right))}px`;
    }
    moreGameButton.click();
  }
  /**
   * What a solo side game needs (Snack Bar): how many other people are here (by name + avatar, my other tabs and TVs
   * left out) and how many of them are in voice with me.
   */
  let tipJar: { fill: number; size: number; until: number } | null = null;
  /** Where a side-game note points: the games button that shows (the rail's 🎮 on a computer, else the toolbar's / ⋯). */
  const gamesAnchor = (): HTMLElement =>
    ['#dock-game', '#game-btn', '#ph-tab-games', '#ph-shorts-more'].map((sel) => document.querySelector<HTMLElement>(sel)).find((e) => e && e.getBoundingClientRect().width > 0) ?? $('#game-btn');
  function soloContext(): SoloRoom {
    const mine = members.find((m) => m.id === myId);
    const self = mine ? personOf(mine) : personOf({ name: myName, avatar: myAvatar });
    const others = new Map<string, boolean>();
    for (const m of members) {
      const key = personOf(m);
      if (m.tv || m.id === myId || key === self) continue;
      others.set(key, (others.get(key) ?? false) || !!m.voice);
    }
    const names = [...new Set(members.filter((m) => !m.tv && m.id !== myId && personOf(m) !== self).map((m) => m.name))];
    // Side games 2: the tip jar and cuttings for friends (people by member id, my other tabs and TVs left out).
    const people = members.filter((m) => !m.tv && m.id !== myId && personOf(m) !== self).map((m) => ({ id: m.id, name: m.name }));
    return {
      others: others.size,
      voiceOthers: mine?.voice ? [...others.values()].filter(Boolean).length : 0,
      item: roomState?.item ? { duration: current?.player.getDuration() ?? 0, title: roomState.item.title ?? '' } : null,
      names,
      people,
      tipJar: tipJar && { fill: tipJar.fill, size: tipJar.size, boost: tipJar.until > clock.now() },
      tip: () => void send({ t: 'tip' }),
      gift: (to: string, plant: string) => send({ t: 'gift', to, plant }) !== false,
    };
  }
  /** Card GN1: the chat's "opened a table" line (its cover comes with the games hall's chunk). */
  const gameLine = (table: RoomGame) =>
    chat.gameOpened({
      table,
      mine: table.by.id === myId,
      join: () => games.join(table.id),
      cover: () => loadChunk(() => import('./games/gallery.ts')).then((m) => m?.coverOf(table.kind) ?? null),
    });
  const games = createLazyGameStage({
    wrap: $('.player-wrap'),
    button: $<HTMLButtonElement>('#game-btn'),
    menu: $('#game-menu'),
    // The Shorts bar's 🎮 (0.9.91.13): there a game opens as a free window.
    extraButtons: [$<HTMLButtonElement>('#shorts-game'), $<HTMLButtonElement>('#dock-game'), moreGameButton, ...(isShell ? [] : [phoneGamesButton])],
    send,
    me: () => ({ id: myId, name: myName, avatar: myAvatar }),
    amHost,
    members: () => members,
    blocked: blocks.has,
    activity: (text) => addActivity(text),
    // Card ROOM1 R1: at the games button that shows (a hidden #game-btn has no box: its note landed on the logo).
    hint: (text) => flashHint(gamesAnchor(), text),
    room: soloContext,
    // 0.9.97.114: a table in a phone's Games tab pauses the playing video, as a press of ⏸ would (SLOT1: on a computer
    // or tablet the video's place unloads my video instead, games/stage.ts `syncPlaced`).
    pauseVideo: () => {
      const player = current?.player;
      if (!player || !roomState?.item || player.isPaused() || (roomSettings.hostOnly && !amHost())) return false;
      player.pause();
      return true;
    },
  });
  const reactions = createReactions(
    app,
    send,
    amHost,
    () => roomSettings.noReactions !== true,
    () => (roomSettings.reactionGap ?? 0) * 1000,
  );
  chat.link({ members: () => members, content: reactions.content, stickers: reactions.stickerIds });
  // Bir pencere (avatar, tema, özet, onay) açıkken kısayollar arkadaki odaya gitmesin: emoji atılıyor, pin kutusu
  // pencerenin arkasında açılıyordu. Pencerenin kendi tuşları (Esc, düğmede Enter) çalışmaya devam eder.
  window.addEventListener(
    'keydown',
    (event) => {
      if (!document.querySelector('.dialog-backdrop:not([hidden]), .recap-backdrop') || isTyping(event.target)) return;
      // Card UX7: Enter answers our own confirm dialog (ui/confirm.ts takes it and stops it there).
      if (event.key === 'Enter' && document.querySelector('.confirm-backdrop')) return;
      if (isForwardedKey(event.key) || [' ', 'k', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'].includes(event.key)) event.stopImmediatePropagation();
    },
    true,
  );
  // Klavye: normal görünümde Enter sohbet kutusuna götürür (tam ekranda fullscreen.ts halleder).
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || document.fullscreenElement || isTyping(event.target)) return;
    if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) return;
    event.preventDefault();
    if (shortsOn) {
      setShortsChat(true);
      return;
    }
    // Card R2: where the side panel is off screen (cinema mode) the rail's message box is the chat; focusing the hidden
    // chat box did nothing, so a second Enter was needed.
    const input = app.querySelector<HTMLInputElement>('#chat-input');
    const panelShown = !!input && input.getClientRects().length > 0 && !roomEl.classList.contains('cinema');
    if (!panelShown && fullscreen.openChat()) return;
    tabs.show('chat');
    input?.focus();
  });

  /** R13: the person menu's "Message privately": the chat tab, writing to them only. */
  function openPrivate(member: Member): void {
    if (shortsOn) setShortsOff(true);
    tabs.show('chat');
    chat.privateTo(member);
  }

  // ---- Senkron ----
  const clock = new ServerClock();
  const engine = new SyncEngine({
    clock,
    send,
    // A TV is a weak device: calmer drift correction, and it never makes the room wait (ui/tv-room.ts).
    relaxed: tv !== undefined,
    onAutoplayBlocked: () => {
      autoplayEl.hidden = false;
      renderWaiting();
    },
    // Card AP1: the browser refuses to play with sound before a gesture (a reload, a room joined from an invite link
    // the person opened without typing a name, the extension coming back from the film): play muted in step with the
    // room and offer the sound in one tap, instead of stopping everyone's video behind a prompt.
    // The extension's overlay keeps the old behaviour: the film page's own video is not ours to mute.
    mutedFallback: !isShell,
    onAutoplayMuted: (muted) => {
      // With a mouse you click, on a touch screen you tap (asked each time: a mouse can be plugged in meanwhile).
      if (muted) {
        const click = hasMouse();
        const label = soundTapEl.querySelector('span')!;
        label.dataset.i18n = click ? 'soundClick' : 'soundTap';
        label.textContent = t(click ? 'soundClick' : 'soundTap');
        soundTapEl.dataset.i18nTitle = click ? 'soundClickTitle' : 'soundTapTitle';
        soundTapEl.title = t(click ? 'soundClickTitle' : 'soundTapTitle');
      }
      soundTapEl.hidden = !muted;
      renderWaiting();
    },
    // Card SRC3-fix1: the video plays after all (late start, or played from the player's own bar): no prompt over it.
    onAutoplayCleared: () => {
      autoplayEl.hidden = true;
      renderWaiting();
    },
    // Card VS1: the fast start; a player that never showed a frame is built anew once, a second time it says so.
    fastStart: true,
    onStuck: () => rebuildStuck(),
    // ROOM-IDLE: the room's place is past the video's end (left playing for hours): it moves on, or empties.
    pastEnd: true,
    onEnded: (itemId, past) => {
      if (past) return void send({ t: 'next', from: itemId, end: true, past: true });
      // Otomatik devam kapalıysa sıradaki kendiliğinden başlamaz: küçük "Sıradakini başlat" kartı.
      // (İstatistikler video sonunda değil, ayarlardaki oturum özetinde.)
      const item = roomState?.item;
      const loop = roomSettings.loop === true && isShortItem(item);
      // Card FR2: a long film just ended: the host is offered "rate it together?" (before the room moves on).
      checkFilmEnd(true);
      // RC2 (owner): the recap never offers itself; the end-of-queue nudge is gone.
      // QA6 (1): with nothing queued the room is told too (it stops on the last frame and everyone gets "Video ended").
      if (roomSettings.autoNext !== false || loop || !queue.first) send({ t: 'next', from: itemId, end: true });
      // Host mode: a guest cannot start it, so only the host is asked.
      else if (item && item.id === itemId && queueCan.play()) {
        showNextCard($('.player-wrap'), itemTitle(queue.first), mediaUrl(queue.first.media), () => send({ t: 'next', from: itemId }));
      }
    },
  });
  // Hidden test panel (card 12): its live numbers; never names or ids.
  // 🎬 Video & network (card DL4): accidents on this tab's own connection and player, for the lab only.
  const roomLab: RoomLab = {
    drop: (ms) => connection.labDrop(ms),
    flood: (count) => {
      for (let i = 0; i < count; i++) connection.send({ t: 'ping', c: Date.now() });
    },
    labOp: (op) => void connection.send({ t: 'lab', op }),
    hold: (message) => void connection.send(message),
    socketUrl: () => `${location.origin.replace(/^http/, 'ws')}/api/rooms/${encodeURIComponent(roomId)}/ws`,
    restart: () => connection.reconnect(),
    latency: (ms) => connection.labLatency(ms),
    latencyMs: () => connection.labLatencyMs,
    forceHttp: (on) => connection.labForce(on ? 'http' : null),
    forcedHttp: () => connection.labForced === 'http',
    transport: () => connection.transport,
    drift: (seconds) => engine.labDrift(seconds),
    stall: (ms) => {
      if (!roomState?.item) return false;
      engine.labStall(ms);
      return true;
    },
    // Card VS2: plus the spare player of the Shorts view (which Short it holds; built / cued / used / missed counts).
    startTiming: () => JSON.stringify({ ...startTiming?.report(), spare: spareMod?.report() }),
    addLink: (url) => {
      const media = parseMediaInput(url);
      if (!media) throw new Error(`not a link: ${url}`);
      addMedia(media, 'enqueue');
    },
    state: () => roomState,
    playback: () => ({
      item: !!roomState?.item,
      paused: roomState?.paused ?? true,
      // The 12 s sync test: seconds left at the room's time (a scenario needs room to run before its end).
      left: roomState?.item?.media.kind === 'test' && current ? current.player.getDuration() - expectedPosition(roomState, clock.now()) : null,
    }),
    memberId: () => myId,
    members: () => members.map((m) => ({ id: m.id, name: m.name })),
    syncTest: () => $<HTMLButtonElement>('#sync-test').click(),
    isHost: () => amHost(),
    knockOn: () => roomSettings.knock === true,
    knock: (on) => {
      if (!amHost()) return false;
      send({ t: 'settings', knock: on });
      return true;
    },
    privateState: () => chat.privateState(),
    keptState: () => chat.keptState(),
    openPrivate: (id) => {
      const member = members.find((m) => m.id === id);
      if (member) openPrivate(member);
      return !!member;
    },
    write: (text) => {
      const input = $<HTMLInputElement>('#chat-input');
      input.value = text;
      input.closest('form')?.requestSubmit();
    },
  };
  // 🐞 Test Lab (card DL): `facts` = the room's own status lines; the lab chunk words them (ui/lab-texts.ts `roomRows`).
  setDebugRoom(() => ({
    ...engine.syncStats(),
    people: new Set(members.filter((m) => !m.tv).map(personOf)).size,
    kind: roomState?.item?.media.kind ?? null,
    makeHost: (id) => send({ t: 'make-host', id }),
    lab: roomLab,
    facts: { rtt: clock.rtt ?? 0, offsetMs: clock.offsetMs, synced: clock.synced, state: roomState, connections: members.length, host: myId && hostId === myId ? 'me' : hostId ? 'other' : null },
  }));
  /** TV version: the room on a TV (this browser was paired), and this device as my TV's remote (phone / computer). */
  let tvRoom: ReturnType<typeof createTvRoom> | null = null;
  let tvRemote: ReturnType<typeof createTvRemote> | null = null;
  /** My TV is here: my own player stays muted (the TV plays the film's sound). */
  let mutedForTv = false;
  const connection = new RoomConnection({
    serverUrl: location.origin,
    roomId,
    name: myName,
    avatar: myAvatar,
    cid: clientId(),
    // Card EXT9-3: the overlay on a film page says so; the room shows who is on the film page and who is in the room.
    client: isShell ? 'ext' : 'web',
    ...(tv ? { tv } : {}),
    clock,
    onMessage: handleMessage,
    onStatus: (next) => {
      status = next;
      if (next === 'open') {
        everOpen = true;
        chat.opened();
      }
      renderStatus();
    },
    // Birkaç denemede hiç bağlanılamazsa (bazı mobil hatlar/okul ağları oda bağlantısını geçirmiyor) ne olduğunu ve
    // ne yapılabileceğini söyle; bağlanınca kalkar. QA26: once this page was connected, a drop is not the network
    // blocking us: the card says the connection was lost and is coming back (a phone has no top bar to say it).
    onFailures: (count) => {
      netHint.hidden = count < 2;
      if (!netHint.hidden) {
        netHintTitle.textContent = `📶 ${t(everOpen ? 'netHint.lostTitle' : 'netHint.title')}`;
        netHintText.textContent = t(everOpen ? 'netHint.lostText' : 'netHint.text');
      }
    },
    // Networks where WebSockets never open (phone hotspots): the room runs over the HTTP fallback (0.9.92). Nothing
    // changes for the person; the page only notes it (tests, `/connection`).
    onTransport: (transport) => {
      document.documentElement.dataset.swmTransport = transport;
      if (transport === 'http') console.info('[Moviemigo] WebSocket did not open on this network: using the HTTP fallback');
    },
  });
  const retryButton = el('button', { type: 'button', class: 'btn small-btn primary' }, `⟳ ${t('netHint.retry')}`);
  retryButton.addEventListener('click', () => connection.reconnect());
  const netHintTitle = el('b', {}, `📶 ${t('netHint.title')}`);
  const netHintText = el('span', {}, t('netHint.text'));
  const netHint = el(
    'div',
    { class: 'net-hint card', role: 'alert' },
    netHintTitle,
    netHintText,
    // 0.9.92.8 (owner): try again right here, or run the connection test, which links back to this room.
    el(
      'div',
      { class: 'row net-hint-actions' },
      retryButton,
      el('a', { class: 'btn small-btn', href: `/connection?room=${encodeURIComponent(roomId)}` }, t('netHint.test')),
      // Card 7: the help page's connection section, in a new tab so the room keeps trying.
      el('a', { class: 'btn small-btn', href: helpHref('connection'), target: '_blank', rel: 'noopener', id: 'net-hint-help' }, t('netHint.help')),
    ),
  );
  netHint.hidden = true;
  document.body.append(netHint);
  connection.connect();

  // The Moviemigo intro (card 6f) while the room gets ready; not again after a reload. Its own small chunk (loaded right
  // after joining, it starts its sound with the picture), so the room page stays within its size budget.
  // Card R7: it starts with the room's first welcome, so someone who waited at the door (R12) sees it once let in
  // instead of it running out behind the waiting screen. The chunk is fetched now so it starts at once.
  let introPending = introDue;
  const intro = introDue ? import('@swm/shared/intro') : null;
  // BH5: the invite window and the first-time tips wait for the intro to be gone (it is over the video, they would
  // sit on top of it).
  let introOver: Promise<void> = Promise.resolve();
  const playIntro = () => {
    if (!introPending || !intro) return;
    introPending = false;
    // PH1: the sound plays on the shared context (woken by the "Enter room" tap), started on the same frame as the
    // picture; not running within 150 ms (no tap, a phone that refused) = the picture alone, never the sound late.
    introOver = Promise.all([intro, runningAudio()]).then(([{ INTRO_CSS, createIntro }, audio]) => {
      if (!document.getElementById('swm-intro-css')) document.head.append(el('style', { id: 'swm-intro-css' }, INTRO_CSS));
      const node = createIntro(document, t('introText'), audio ?? false);
      $('.player-wrap').append(node);
      return new Promise<void>((done) => {
        const gone = new MutationObserver(() => {
          if (node.isConnected) return;
          gone.disconnect();
          done();
        });
        gone.observe(node.parentElement ?? document.body, { childList: true });
      });
    });
  };
  // R18: everything that belongs to being in the room waits for the first welcome (never while waiting at the door, or
  // for someone refused, kicked or turned away by a full room).
  let joinedOnce = false;
  /** BH5: this tab was removed from the room (kicked or refused at the door). */
  let removedHere = false;
  const firstJoined = () => {
    if (joinedOnce) return;
    joinedOnce = true;
    document.documentElement.dataset.swmJoined = '1';
    dispatchEvent(new Event('swm-joined'));
    // First time in any room: three short tips (invite, add a video, join voice). Not on the film page or a TV.
    if (!resumed && !isShell && !tv) void introOver.then(tipsChunk).then((m) => m?.showFirstTips());
  };
  // QA4: Test Lab `tips.show` (forget "seen" and run the three tips again) and `tips.state`.
  const tipsChunk = () => loadChunk(() => import('./ui/first-tips.ts'));
  lazyLabHooks('first-tips', labHooksFrom('first-tips'));

  /** R12: one card per person waiting at the door (host only): who it is, Let in / Refuse. */
  function drawKnocks(list: KnockEntry[]): void {
    const box = $('#knock-cards');
    const fresh = list.some((k) => !box.querySelector(`[data-knock="${k.id}"]`));
    box.replaceChildren(
      ...list.map((k) => {
        const answer = (allow: boolean) => () => send({ t: 'knock-answer', id: k.id, allow });
        const allow = el('button', { type: 'button', class: 'btn primary small-btn knock-allow' }, t('knock.allow'));
        const refuse = el('button', { type: 'button', class: 'btn small-btn knock-refuse' }, t('knock.refuse'));
        allow.addEventListener('click', answer(true));
        refuse.addEventListener('click', answer(false));
        return el(
          'div',
          { class: 'knock-card card', 'data-knock': k.id, role: 'group', 'aria-label': t('knock.asks', { name: k.name }) },
          avatarNode(k.avatar, 'knock-avatar'),
          el('span', { class: 'knock-text' }, t('knock.asks', { name: k.name }), k.first ? el('small', { class: 'first-here', title: t('first.title') }, t('first.here')) : ''),
          el('span', { class: 'knock-actions' }, allow, refuse),
        );
      }),
    );
    if (fresh) playSound('roomJoin');
  }

  /** LOAD1: `join_busy` answers in a row; the page tries again by itself this many times, ~2 s apart (+ jitter). */
  let joinBusyTries = 0;
  const JOIN_BUSY_TRIES = 5;
  const JOIN_BUSY_MS = 2000;
  const JOIN_BUSY_JITTER_MS = 1000;

  function handleMessage(message: ServerMessage): void {
    debugTap('in', message);
    switch (message.t) {
      case 'welcome':
        myId = message.you;
        owner = message.owner === true;
        blocks.meet([...message.members, ...message.chat.map((m) => m.by)]);
        if (joinBusyTries > 0) {
          joinBusyTries = 0;
          showError(null);
        }
        playIntro();
        firstJoined();
        // R12: let in (or no door at all): the waiting card goes.
        $('#knock-wait').hidden = true;
        // Ayarlar önce: kişi listesi çizilirken kayıt durumu (kaydedilen odalar listesi) doğru bilinsin.
        if (message.settings) roomSettings = message.settings;
        settingsKnown = true;
        voice.welcome(message.voice === true, message.voiceMode ?? 'p2p');
        live.welcome(message.voice === true);
        setMembers(message.members, message.hostId, false);
        maybeAutoInvite(message.members);
        rememberRoom();
        games.setTables(message.tables ?? (message.game ? [message.game] : []), {}, false);
        chat.gameTables((message.tables ?? (message.game ? [message.game] : [])).map((x) => x.id));
        games.rejoined();
        chooseFirstTab();
        waitingIds = message.waiting ?? [];
        renderWaiting();
        queue.set(message.queue);
        feed.set(message.feed ?? null);
        chat.set(message.chat, message.chatMore);
        lastBy = null;
        void applyState(message.state);
        if (message.state.hold) afterAct(null, 'pause');
        countAlong();
        // APP31: a new connection hears of a running round by itself; without one the old one is over.
        if (bothUsed) bothSays(null);
        pins.set(message.pins ?? null);
        // Özel emojiler welcome'dan sonra tek tek gelir. Nothing of mine is uploaded automatically (security review 1).
        reactions.clearStickers();
        recapStatus = message.recapStatus ?? null;
        if (message.recapShow) startRecapShow(message.recapShow);
        else endRecapShow();
        renderRecap();
        filmRate = message.rate ?? null;
        applyRate();
        send({ t: 'recaps' });
        tvRoom?.reportState();
        // Opened from a TV's QR (or a code typed before the room was open): pair it now.
        try {
          const pending = JSON.parse(sessionLoad('tvPair') ?? 'null') as { code: string; at: number } | null;
          sessionSave('tvPair', '');
          if (pending && Date.now() - pending.at < 10 * 60_000) tvRemote?.pairNow(pending.code);
        } catch {
          // Nothing waiting.
        }
        // Ana sayfada "kaydedilen oda" seçilerek kurulduysa: ilk giren (yönetici) adıyla kaydeder.
        {
          const wanted = sessionLoad(`create:${roomId}`);
          if (wanted && message.owner === true && !roomSettings.saved) send({ t: 'settings', saved: true, name: wanted });
          if (wanted) sessionSave(`create:${roomId}`, '');
          // Ana sayfada link yapıştırılarak kurulduysa: oda boşken o video açılır (link kutusunun yolundan geçer:
          // sayfa linkinde eklenti sorusu vb. aynen çalışsın).
          // The home page's "Scroll Shorts together" door: today's popular Shorts start playing in the empty room.
          if (sessionLoad(`shorts:${roomId}`)) {
            sessionSave(`shorts:${roomId}`, '');
            if (!message.state.item && message.queue.length === 0) startDoorFeed();
          }
          const start = sessionLoad(`start:${roomId}`);
          if (start) {
            sessionSave(`start:${roomId}`, '');
            if (!message.state.item) {
              mediaInput.value = start;
              $<HTMLFormElement>('#media-form').requestSubmit();
            }
          }
        }
        break;
      case 'state': {
        lastBy = message.by;
        startedHere = message.action === 'load' && message.by.id === myId;
        const was = roomState;
        void applyState(message.state);
        afterAct(was, message.action, message.by);
        // QUIET-START: the "3, 2, 1" only over the video's place showing the video (or "Join in?"), never over a game, a
        // stream or the cameras (a table with my video docked beside it included), so never in a quiet full screen.
        showCountdown(message.state);
        pins.reset(message.state.item?.id ?? null);
        const { action, by, state } = message;
        // QA6 (1): the video ended with nothing queued: everyone gets "Video ended" (not only the one whose player
        // reported the end first; the others' players stop with the room before they see their own end).
        if (message.ended && state.item && !shortsOn) {
          const ended = state.item;
          endedCardFor = ended.id;
          showNextCard($('.player-wrap'), itemTitle(ended), null, () => send({ t: 'play', position: 0, at: clock.now() }), true);
        } else if (endedCardFor && !state.paused) {
          // Someone pressed "↻ Watch again" (or played on): the card goes for everyone.
          endedCardFor = null;
          closeNextCard();
        }
        if (message.resumed !== undefined) {
          const at = message.resumed;
          addActivity(() => t('resumedAt', { time: formatTime(at) }));
          if (action === 'load' && by.id === myId && state.item) restartNearEnd(state.item.id, at);
        }
        // Card VS2: the room's start after a lead-in (everyone primed) on the start timeline.
        if (by.id === SYSTEM_MEMBER_ID && action === 'play') startTiming?.mark('go', state.item?.id);
        // Otomatik bekleme hareketleri "waiting" mesajıyla ayrıca anlatılıyor.
        if (by.id === SYSTEM_MEMBER_ID) break;
        // The reason for a pause that stands already: its own line says it (ui/after-acts.ts).
        if (state.hold && was?.paused && action === 'pause') break;
        const item = state.item;
        if (by.id !== myId && (action === 'play' || action === 'pause' || action === 'seek' || action === 'rate')) {
          showActionNotice(by, t(`action.${action}`, { name: displayName(by), title: '', time: formatTime(state.position), rate: state.rate.toLocaleString(lang()) }));
        }
        // APP31: "Picked together: …" said it already; nobody alone opened it.
        if (action === 'load' && item?.media.kind === 'youtube' && item.media.id === pickedId) {
          pickedId = '';
          break;
        }
        addActivity(() => {
          const title = item ? itemTitle(item) : '';
          return action === 'next'
            ? t('action.next', { title })
            : t(`action.${action}`, { name: displayName(by), title, time: formatTime(state.position), rate: state.rate.toLocaleString(lang()) });
        });
        break;
      }
      case 'title':
        rememberTitle(message.itemId, message.title);
        if (roomState?.item?.id === message.itemId) $('#external-title').textContent = message.title;
        // Card NX5: a late title shows on the no-extension card too (it hides the title while it is only the address).
        if (externalShown && !externalEl.hidden && externalShown.item.id === message.itemId) showExternal(externalShown.item, externalShown.url, false);
        renderNowPlaying();
        queue.render();
        chat.render();
        break;
      case 'queue': {
        queue.set(message.queue);
        if (message.queue.some((i) => i.song)) void songChunk();
        // Card VS2: a person changed the queue: the spare cues the new next Short. Not on a move to the next one (no
        // `change`): its state comes right after and takes the spare as it is.
        if (message.change) spareMod?.prepare();
        renderFeed();
        renderNowPlaying();
        renderShorts();
        const change = message.change;
        if (!change) break;
        // A playlist or several links (one person's adds, under 3 s apart) make one line that counts up (owner, 15 Dec).
        const now = Date.now();
        if (change.kind === 'add' && addRun?.by === change.by.id && now - addRun.at < 3000) {
          addRun.n++;
          addRun.at = now;
          if (chat.grow(addRun.text)) break;
        }
        const run = { by: change.by.id, n: 1, at: now, text: () => (run.n > 1 ? t('queue.addMany', { name: displayName(change.by), n: run.n }) : t(`queue.${change.kind}`, { name: displayName(change.by), title: itemTitle(change.item) })) };
        addRun = change.kind === 'add' ? run : null;
        addActivity(run.text);
        break;
      }
      case 'members':
        ownerAway = message.ownerAway === true;
        setMembers(message.members, message.hostId, true);
        countAlong();
        games.membersChanged();
        renderRateButton();
        // RC4: the host changed (left, handed over): ✨ shows or asks.
        renderRecap();
        break;
      case 'tv':
        tvRoom?.message(message);
        tvRemote?.message(message);
        break;
      case 'waiting': {
        const before = waitingIds;
        waitingIds = message.ids;
        if (before.length === 0 && waitingIds.length > 0) {
          const names = waitingNames();
          addActivity(() => t('waitStarted', { names }));
        } else if (before.length > 0 && waitingIds.length === 0) {
          addActivity(() => t('waitEnded'));
        }
        // Card FROM-APP-2: the ⏳ on their faces too.
        renderMembers();
        break;
      }
      case 'feed': {
        // Card FD1: "Robin stopped Sam's feed" for everyone (no line when nothing ran).
        const was = feed.info;
        const stopper = message.stopper ? members.find((m) => m.id === message.stopper) : undefined;
        if (!message.feed && was && stopper) {
          const owner = members.find((m) => m.id === was.by);
          addActivity(() => (owner && owner.id !== stopper.id ? t('feed.stoppedBy', { name: displayName(stopper), owner: owner.name }) : t('feed.stoppedBySelf', { name: displayName(stopper) })));
        }
        // Card ROOM2 (4): a feed that starts or is steered reaches everyone as one clear card (a lazy chunk).
        const next = message.feed;
        if (next && (!was || was.label !== next.label || was.kind !== next.kind)) {
          const by = members.find((m) => m.id === next.by);
          void loadChunk(() => import('./ui/feed-notice.ts')).then((m) => m?.showFeedNotice(next, by, was?.kind === next.kind, next.by === myId));
        }
        feed.set(next);
        return;
      }
      case 'feed-played':
        feed.played(message.ids);
        return;
      case 'owner':
        owner = message.value;
        renderWaiting();
        break;
      case 'settings': {
        // "Film time" reached: the server clears the plan when the time comes (a host clearing it early is quiet).
        const planned = roomSettings.startsAt;
        if (planned !== undefined && message.settings.startsAt === undefined && clock.now() >= planned - 2000) playSound('filmTime');
        const lit = roomSettings.party;
        roomSettings = message.settings;
        if (lit !== roomSettings.party) drawParty(message.by);
        renderWaiting();
        break;
      }
      case 'bans':
        people.setBans(message.bans);
        break;
      case 'knock-wait':
        // R12: this room asks first; wait at the door until the host answers.
        $('#knock-wait').hidden = false;
        $('#knock-away').hidden = message.hostHere;
        break;
      case 'knocks':
        drawKnocks(message.list);
        break;
      case 'kicked': {
        const { who, by } = message;
        kickedIds.add(who.id);
        addActivity(() => t('kickedNotice', { who: withAvatar(who), by: withAvatar(by) }));
        break;
      }
      case 'pins':
        pins.set(message.pins);
        break;
      case 'sticker':
        reactions.addSticker(message.sticker, message.mine === true);
        break;
      case 'sticker-removed':
        reactions.removeSticker(message.id);
        break;
      case 'recaps':
        recaps = message.recaps;
        void recapChunk().then((m) => m?.renderRecapHistory($('#recap-history'), recaps, playRecapAlone));
        break;
      case 'recap-status':
        recapStatus = message.status;
        renderRecap();
        break;
      case 'recap-show':
        if (message.show) startRecapShow(message.show);
        else endRecapShow();
        break;
      case 'recap-pose':
      case 'recap-photo':
        recapStage?.on(message);
        break;
      case 'both': {
        const { found } = message;
        if (found) {
          pickedId = found.id;
          addActivity(() => t('both.found', { title: found.title }));
        }
        if (!tv) bothSays(message);
        break;
      }
      case 'touch':
        void handChunk().then((m) => m?.handCame(message, bothRoom));
        break;
      case 'rate':
        filmRate = message.rate;
        applyRate();
        break;
      case 'recap-ask':
        if (amHost()) void recapChunk().then((m) => m?.askToast(message.name, () => send({ t: 'recap-show' })));
        break;
      case 'home':
        // Card ALT3: "I went back to the room" came from the old in-place overlay; the tab model never leaves the film.
        break;
      case 'tipjar':
        // Side games 2 (pick 5): the room's shared tip jar; Snack Bar reads it through `soloContext`.
        tipJar = { fill: message.fill, size: message.size, until: message.until };
        if (message.by) flashHint(gamesAnchor(), t('tipJarFull', { name: message.by.name }), 5000);
        break;
      case 'gift':
        // Side games 2 (pick 8): a cutting for my Window Garden; it waits in this browser until the garden takes it.
        rememberGift(message.plant, message.from.name);
        flashHint(gamesAnchor(), t('giftCame', { name: message.from.name }), 6000);
        break;
      case 'game':
        // Old single-game message: the room now sends `tables` too, which carries everything.
        break;
      case 'tables': {
        games.setTables(message.tables, { ...(message.opened ? { opened: message.opened } : {}), ...(message.closed ? { closed: message.closed } : {}), ...(message.by ? { by: message.by } : {}) });
        // Card GN1: a table opened: a line in the chat with its cover and Join (greyed once the table closes).
        const opened = message.opened ? message.tables.find((x) => x.id === message.opened) : undefined;
        if (opened) gameLine(opened);
        chat.gameTables(message.tables.map((x) => x.id));
        break;
      }
      case 'reaction': {
        // SAFE1: nothing from someone I blocked for me.
        if (!settings.options.showReactions || (message.by.id !== myId && blocks.has(message.by))) break;
        // Shorts görünümünde emoji atanın avatarından yükselir (koltuğu yoksa videonun üstünde).
        // In the Shorts view emojis rise from the seats beside the video, never over it (YouTube's rules, 0.9.91.18).
        if (shortsOn) {
          const shown = reactions.content(message.emoji, message.sticker);
          if (shown) seats.react(message.by, shown);
        }
        // YouTube (card 2a, owner's D): nothing of ours over the player by itself, so the emoji rises from the sender's
        // face beside the video (or the rail's 😀). Video files and film pages keep emojis over the video.
        // Card QA3 (2): a table in the video's place is the same: an emoji flying over the Quiz answers read as another
        // player's pick, so it rises beside the table too.
        else if (($('#theater').classList.contains('yt-rail') || tableInFrame()) && !isShell) {
          reactions.showFrom(reactionAnchor(message.by), message.by, message.emoji, message.sticker);
          lastReaction = { beside: true, table: tableInFrame() };
        } else {
          reactions.show(message.by, message.emoji, message.sticker);
          lastReaction = { beside: false, table: tableInFrame() };
        }
        break;
      }
      case 'chat-image':
        chat.setImage(message.id, message.data);
        break;
      case 'chat-older':
        blocks.meet([...members, ...message.messages.map((m) => m.by)]);
        chat.older(message.messages, message.more);
        break;
      case 'chat-deleted':
        chat.deleted(message.message);
        break;
      case 'chat-reacts':
        chat.reacts(message.list);
        break;
      case 'chat': {
        const { by } = message.message;
        // SAFE1: someone I blocked: kept (an unblock shows it) but no bubble, toast, sound or unread.
        if (by.id !== myId && blocks.has(by)) {
          chat.add(message.message);
          break;
        }
        // Shorts bubbles and corner messages show a picture as 🖼️ (+ its caption).
        const plain = message.message.image ? `🖼️ ${message.message.text}`.trim() : message.message.text;
        const text = message.message.to ? `🔒 ${plain}` : plain;
        chat.add(message.message);
        // Shorts görünümünde mesaj yazanın avatarından baloncukla çıkar.
        if (shortsOn) seats.say(by, text);
        // Tam ekranda (ya da sağ panel gizliyken) sohbet paneli görünmez; mesaj videonun köşesinde belirir.
        // B2 on .132: a game window covering the chat (a side game's free window over the side panel) shows it too.
        const covered = gameCoversChat();
        if (fullscreen.isActive() || roomEl.classList.contains('cinema') || covered) toasts.show(withAvatar(by), text, by.id === myId);
        if (roomEl.classList.contains('cinema') && by.id !== myId) side.unread();
        // A sound only when the message is nowhere on my screen (another tab, or another panel tab is open).
        const seen = !document.hidden && (fullscreen.isActive() || roomEl.classList.contains('cinema') || shortsOn || covered || tabs.chatShown);
        // CHAT1: my @name: its own sound wherever the chat is (on screen or not), and "@" in a hidden tab's title.
        const mention = chat.mentionsMe(message.message);
        if (mention) playSound('mention');
        else if (by.id !== myId && !seen) playSound('chat');
        if (by.id !== myId && document.hidden) {
          hiddenMention ||= mention;
          hiddenUnread++;
          drawTabTitle();
        }
        break;
      }
      case 'rtc':
        voice.rtc(message);
        break;
      case 'signal':
        if (!blockedId(message.from)) voice.signal(message.from, message.data);
        break;
      case 'live-signal':
        if (!blockedId(message.from)) live.signal(message.from, message.data);
        break;
      case 'error':
        if (message.code === 'voice_full' || message.code === 'voice_unavailable') {
          voice.error(message.code);
          break;
        }
        if (message.code === 'game_busy' || message.code === 'tables_full' || message.code === 'table_own') {
          games.refused(message.code);
          break;
        }
        if (message.code === 'cam_full') {
          voice.camFull();
          break;
        }
        if (message.code === 'live_busy' || message.code === 'live_full' || message.code === 'live_host' || message.code === 'live_stopped') {
          live.error(message.code);
          break;
        }
        // Card FROM-APP-2: no seat: a page of its own, as for somebody the host removed (their line broke and the seat went).
        const full = message.code === 'room_full' || message.code === 'room_ip_full' ? message.code : null;
        if (full || message.code === 'kicked') {
          // Oda yöneticisi çıkardı: tekrar bağlanmaya çalışma, bilgilendirme ekranını göster.
          connection.close();
          engine.destroy();
          // Mikrofon da kapansın (ses eklentide çalışıyorsa orada da), yayın da.
          voice.end();
          live.leave();
          // Filmi durdurmak odayı durdururdu (oradaki motor yayardı); sadece bağı kopar.
          if (film) closeCurrent();
          else current?.player.pause();
          // BH5: refused at the door is one screen, never the waiting card behind it; and the home page never offers
          // to continue in a room that removed me (pagehide would remember it again).
          $('#knock-wait').hidden = true;
          if (full) {
            void loadChunk(() => import('./ui/room-full.ts')).then((m) => (m ? m.showRoomFull(app, full) : showError(() => t(`error.${full}`))));
            break;
          }
          removedHere = true;
          if (lastRoom()?.id === roomId) forgetLastRoom();
          $('#kicked').hidden = false;
          break;
        }
        // Card VS2 follow-up: a play / pause / seek the server refused because it came too fast (`rate_limited`) is
        // undone like one refused in host mode. The engine had already moved its own copy of the room to it, so
        // without this it went on following a room that does not exist (CI 23 Nov 2026: a fresh player stayed
        // 12 s behind its friend for good, with no drift correction, because by its own copy it was in sync).
        if ((message.code === 'not_host' || message.code === 'rate_limited') && roomState) {
          // Yönetici modu: yaptığım hareket kabul edilmedi, oynatıcı odanın durumuna döner (film sayfasında hareketi
          // oradaki motor yaptı: durum ona yeniden gider).
          if (film) film.setState(roomState);
          else engine.receive(roomState);
        }
        if (message.code === 'tv_token') {
          // This TV's link ended (unlinked, or expired): back to the pairing screen for a new code.
          connection.close();
          clearTvLink();
          location.replace('/tv');
          break;
        }
        if (message.code === 'tv_code' || (message.code === 'rate_limited' && tvRemote)) {
          tvRemote?.error(t(message.code === 'tv_code' ? 'error.tv_code' : 'error.rate_limited'));
          if (message.code === 'tv_code') break;
        }
        if (message.code === 'recap_empty' || message.code === 'recap_shown' || message.code === 'recap_not_ready') {
          showError(() => t(`error.${message.code as 'recap_empty' | 'recap_shown' | 'recap_not_ready'}`));
          break;
        }
        if (message.code === 'others_watching') {
          // Kim hâlâ filmde, onu söyle: herkes çubuktaki 🏠 ile dönünce yeni video açılabilir.
          showError(() => t('error.others_watching', { names: watchingNames() }));
          break;
        }
        if (message.code === 'join_busy') {
          // LOAD1: a big group opened the link at the same moment; the room has places. Try again by ourselves in
          // ~2 s (with jitter, so the group spreads out), a few times, then ask for a reload.
          connection.close();
          const again = joinBusyTries < JOIN_BUSY_TRIES;
          showError(() => t(again ? 'error.join_busy' : 'error.join_busy_end'));
          if (again) {
            joinBusyTries++;
            setTimeout(() => connection.connect(), JOIN_BUSY_MS + Math.random() * JOIN_BUSY_JITTER_MS);
          }
          break;
        }
        chat.refused(message.code);
        // The bar over the chat box says who has left and that nothing went out.
        if (message.code === 'private_gone') break;
        const why = message.code;
        showError(() => t(`error.${why}`));
        if (why === 'version' || why === 'knock_busy') connection.close();
        break;
      case 'pong':
        countAlong();
        break;
    }
  }

  // ---- Oynatıcı ----
  let currentItemId: string | null = null;
  /** `own`: our bar is this player's remote (the sync test); otherwise the player shows its own controls. */
  let current: { player: PlayerAdapter; slot: HTMLElement; youtube: boolean; own: boolean } | null = null;
  // Card SRC3: Test Lab `player.<kind>` (what a link plays as, what plays here now).
  lazyLabHooks('players', async () => {
    const m = await loadChunk(() => import('./players/lab.ts'));
    return m && (() => m.playerLab(() => ({ media: roomState?.item?.media ?? null, player: current?.player ?? null })));
  });
  let mediaToken = 0;
  /**
   * Card VS1: link → first frame, step by step (Test Lab `video.startTiming`). A small lazy chunk (room page budget):
   * fetched as the room opens, so only a video that is already playing when the room opens can miss its timeline.
   */
  let startTiming: StartTiming | null = null;
  void loadChunk(() => import('./ui/start-timing.ts')).then((chunk) => {
    if (chunk) startTiming = new chunk.StartTiming();
  });
  // YouTube's player wrapper is a lazy chunk too (room page budget), fetched as the room opens: by the time a video
  // starts it is there (YouTube's own player code takes far longer).
  const youtubeChunk = () => loadChunk(() => import('./players/youtube.ts'));
  void youtubeChunk();
  /** When the current item began to wait for its first frame (the loading note). */
  let loadingSince = 0;
  const roomTime = (): number | null => (roomState?.item && !roomState.paused ? expectedPosition(roomState, clock.now()) : null);
  /** Card VS1: the item whose stuck player was rebuilt already (a second stuck says "reload"); the next build is new. */
  let rebuiltFor: string | null = null;
  let freshPlayer = false;
  /** Card VS1: "Loading the video…" in the notes (never over the player) while my video has not moved for a while. */
  let loadingNote: 'loading' | 'retry' | null = null;
  let loadingTimer: ReturnType<typeof setInterval> | null = null;
  const LOADING_NOTE_MS = 1200;
  function watchLoading(itemId: string): void {
    if (loadingTimer !== null) clearInterval(loadingTimer);
    const set = (note: typeof loadingNote) => {
      if (note === loadingNote) return;
      loadingNote = note;
      renderWaiting();
    };
    loadingSince = performance.now();
    loadingTimer = setInterval(() => {
      const s = roomState;
      const waited = performance.now() - loadingSince;
      // QAS-11 (QA-S1, 25 Nov sweep): a film page never loads in the room (it plays on the film page itself), so it
      // never says "Loading the video…".
      if (engine.hasStarted() || s?.item?.id !== itemId || s.item.media.kind === 'page') {
        if (loadingTimer !== null) clearInterval(loadingTimer);
        loadingTimer = null;
        return set(null);
      }
      // Only while the room means to play (a paused room has no frame to wait for); a "3-2-1" shows its own numbers.
      // Card SRC3-fix1: not while "Start watching" shows either: the video is loaded and waits for that click.
      const countdownShown = countdownEl !== null;
      const waitsForClick = engine.isAutoplayBlocked() || !autoplayEl.hidden;
      set(!fault && !s.paused && !countdownShown && !waitsForClick && waited > LOADING_NOTE_MS ? (rebuiltFor === itemId ? 'retry' : 'loading') : null);
    }, 250);
  }
  function rebuildStuck(): void {
    const s = roomState;
    if (!s?.item || film) return;
    if (rebuiltFor === s.item.id) return showFault('stuck');
    rebuiltFor = s.item.id;
    startTiming?.mark('rebuild', s.item.id);
    reopen();
  }
  /** The same video in a new player. */
  function reopen(): void {
    if (!roomState?.item) return;
    freshPlayer = true;
    currentItemId = null;
    void applyState(roomState);
  }

  // ---- Card VIDEO-WHY: why the room's video does not play here, in its place, with what can be done (ui/video-fault.ts).
  // The player behind it is hidden; if it plays after all (Vimeo reports errors and plays on), the card goes. ----
  let fault: Fault | null = null;
  let faultTimer: ReturnType<typeof setInterval> | undefined;
  /** What is not sure waits this long for the video to move. */
  const FAULT_WAIT_MS = 1500;
  function playerFails(code?: number): void {
    const item = roomState?.item;
    if (!item || away) return;
    const { why, sure } = faultOf(item.media.kind, code);
    showFault(why, sure ? 0 : FAULT_WAIT_MS);
  }
  function showFault(why: Fault | null, wait = 0): void {
    clearInterval(faultTimer);
    if (!why) {
      if (fault) {
        fault = null;
        engine.cannotPlay(false);
        showError(null);
      }
      return;
    }
    const show = () => {
      fault = why;
      engine.cannotPlay(true);
      showError(() => t(why === 'file' ? 'playerErrorFile' : 'playerError'), true);
    };
    if (!wait) show();
    const moves = movesOn();
    const since = performance.now();
    faultTimer = setInterval(() => {
      if (current && moves(current.player.getTime())) showFault(null);
      else if (fault !== why && performance.now() - since >= wait) show();
    }, 300);
  }
  lazyLabHooks('video-fault', labHooksFrom('video-fault'));
  /** Puts the reason's own words and its buttons into the line. */
  function drawFault(): void {
    const why = fault;
    const item = roomState?.item;
    if (!why || !item) return;
    void loadChunk(() => import('./ui/video-fault.ts')).then((m) => {
      if (fault === why && roomState?.item?.id === item.id && playerErrorEl.classList.contains('on-player')) m?.draw(playerErrorEl, why, item.media, { again: reopen, next: queue.length > 0 && queueCan.play() ? skip : null });
    });
  }

  // ---- Card SLOT1 (owner, 23 Nov 2026): who owns my frame (ui/frame-owner.ts). A game, the camera stage or a stream I
  // bring into the video's place, or "Leave the video", stops and UNLOADS the room's video for me only: no player, no
  // sound, no sync (so nothing of ours is ever drawn over a playing YouTube player). The room's playback and the others
  // are not touched. Leaving it shows "The room is watching X. Join in?"; Join loads and syncs the room's video again. ----
  /** The room's video is not loaded in my frame (frameOwner is not `video`). */
  let away = false;
  const joinText = el('span', { class: 'frame-join-text' });
  const joinButton = el('button', { type: 'button', id: 'frame-join-btn', class: 'btn primary' }, `▶ ${t('frame.join')}`);
  const joinCard = el('div', { id: 'frame-join', class: 'frame-join', role: 'status', hidden: '' }, el('div', { class: 'theme-mascot', 'aria-hidden': 'true' }), joinText, joinButton);
  $('.player-wrap').append(joinCard);
  joinButton.addEventListener('click', () => frameOwner.join());
  // Card VIDEO-LEAVE (owner, 6 Dec 2026): "Leave the video" is a rail button of its own (it hid in ⋯ before); the frame
  // then offers "Join in?" and is free for my cameras (🖼 / ⛶) until a new item starts (CAM13).
  const closeVideoButton = $<HTMLButtonElement>('#dock-leave');
  setIcon(closeVideoButton, 'leave');
  closeVideoButton.addEventListener('click', () => {
    // Pressed from the keyboard: focus goes on to "Join in" (the button itself hides).
    const keys = closeVideoButton.matches(':focus-visible');
    frameOwner.closeVideo();
    if (keys) joinButton.focus();
  });
  /** What the lazy cards about a stopped or moved video know of the room. */
  const cardRoom = (): CardRoom => ({ wrap: $('.player-wrap'), state: roomState, me: myId, members, may: !roomSettings.hostOnly || amHost(), away, shell: isShell, send, log: addActivity, clock, now: clock.now() });
  /** ROOM-IDLE: "▶ Continue" over the room's own idle pause, where my frame shows the video (ui/idle-card.ts, lazy). */
  let idleShown = false;
  function idleCard(): void {
    // Read again once the chunk is in: the room may have moved on meanwhile (no card left over a playing room).
    if (idleShown || roomState?.idle || roomState?.hold) void loadChunk(() => import('./ui/idle-card.ts')).then((m) => (idleShown = !!m?.show(cardRoom())));
  }
  /** Card FROM-APP: "Tell the others why" and "Undo" right after a pause or a jump (ui/after-acts.ts, lazy). */
  let actsOn = false;
  /** Card TICKET1: once somebody else is here, the evening is written down for the ticket on my home page (ui/evening.ts, lazy). */
  let eveningOn = isShell;
  function afterAct(was: PlaybackState | null, action: PlaybackAction, by?: Member): void {
    const room = cardRoom();
    if ((actsOn ||= action === 'pause' || action === 'seek')) void loadChunk(() => import('./ui/after-acts.ts')).then((m) => m?.told(room, was, action, by));
  }
  function renderFrame(): void {
    idleCard();
    const item = roomState?.item ?? null;
    const owner = frameOwner.current();
    joinCard.hidden = owner !== 'none' || !item;
    // ROOM-POLISH: alone in the room, "the room is watching … Join in?" read oddly: it is my own video, still playing.
    // (A TV and my own other tabs or film page are not other people.) Texts change only when they differ: the card is a
    // status line a screen reader would read again.
    const mine = members.find((m) => m.id === myId);
    const self = mine ? personOf(mine) : null;
    const alone = !members.some((m) => m.id !== myId && !m.tv && personOf(m) !== self);
    const words = item ? t(alone ? 'frame.joinInAlone' : 'frame.joinIn', { title: itemTitle(item) }) : joinText.textContent;
    if (joinText.textContent !== words) joinText.textContent = words;
    const label = `▶ ${t(alone ? 'frame.joinAlone' : 'frame.join')}`;
    if (joinButton.textContent !== label) joinButton.textContent = label;
    // "Leave the video" only while a video of the room plays in my frame (a page on the film page has its own tab).
    closeVideoButton.hidden = owner !== 'video' || !item || item.media.kind === 'page';
    closeVideoButton.setAttribute('aria-label', t('frame.close'));
    closeVideoButton.title = `${t('frame.close')}: ${t('frame.closeHint')}`;
    $('.room').classList.toggle('frame-away', away);
    document.documentElement.dataset.frame = owner;
  }
  /**
   * CAM13: my cameras hold my frame and a video starts: they go to their free window, the video comes back. QUIET-START
   * (owner, 6 Dec 2026) widens it: a new item also takes the frame from a stream (`all`), which goes to its small
   * window. A table keeps the frame (DOCK2 docks my video beside it; GW-BIG: a table has no small window).
   */
  function camsLeaveFrame(all = false): boolean {
    const owner = frameOwner.current();
    // Phones keep their own layout (PH5b): a new item never takes the frame from a stream there.
    if (owner !== 'camera' && !(all && away && !isPhoneLayout() && owner === 'stream')) return false;
    frameOwner.join();
    return true;
  }
  /**
   * QUIET-START: full screen (the browser's, or the room's own on a phone) while a game, a stream or my cameras hold my
   * frame. A video someone else starts then takes nothing and counts nothing down (the chat line tells it); leaving
   * full screen hands the frame back to it: the guest goes to its window and the frame asks "Join in?".
   */
  const quiet = () => !!(document.fullscreenElement || document.querySelector('.fake-fs')) && away && frameOwner.current() !== 'none';
  const html = document.documentElement;
  const quietEnd = () => {
    if (!html.dataset.quiet || document.fullscreenElement || document.querySelector('.fake-fs')) return;
    // A stream or my cameras go to their window and the frame asks "Join in?"; a table keeps the frame (GW-BIG: no
    // window to go to, and an emptied frame is taken back by it at once).
    const owner = frameOwner.current();
    if (roomState?.item?.id === html.dataset.quiet && !roomState.paused && away && (owner === 'stream' || owner === 'camera')) frameOwner.closeVideo();
    delete html.dataset.quiet;
  };
  document.addEventListener('fullscreenchange', quietEnd);
  frameOwner.onChange((owner) => {
    // QUIET-START: back to the video (Join in, 🖼 back), nothing waits for me any more.
    if (owner === 'video') delete html.dataset.quiet;
    // Card QA3 (2): emojis still flying over the video's place would cross a table taking it.
    if (owner === 'game') for (const float of document.querySelectorAll('.player-wrap .reactions-layer > .r-float')) float.remove();
    // DOCK2: a table holding my frame keeps my video playing beside it while it is docked (games/stage.ts).
    const nowAway = owner !== 'video' && !(owner === 'game' && document.querySelector('.video-dock'));
    if (nowAway !== away) {
      away = nowAway;
      if (away) {
        // Unload: the player goes, the engine stops listening, the room is told I'm ready (nobody waits for me). The
        // video's countdown goes with it (QUIET-START: never a "3, 2, 1" over a game, a stream or the cameras).
        runCountdown(() => 0);
        mediaToken++;
        // STREAM-NOTE: what is in my frame now has nothing to do with the room's video.
        showFault(null);
        engine.detach();
        closeCurrent();
        if (loadingTimer !== null) clearInterval(loadingTimer);
        loadingTimer = null;
        if (loadingNote !== null) {
          loadingNote = null;
          renderWaiting();
        }
        wakeLock.set(false);
        send({ t: 'ready', ready: true });
        emptyEl.hidden = true;
        externalEl.hidden = true;
      } else {
        // Card UI6b: with nothing to watch, the classic start view (logo, invite, search a video) comes back at once;
        // applyState below returns early for "no video → no video", so it would stay hidden and the frame dark.
        emptyEl.hidden = !!roomState?.item;
        if (roomState) {
          // Join in: load the room's current video and sync to it (a fresh player, the engine catches up).
          currentItemId = null;
          void applyState(roomState);
        }
      }
    }
    // CAM8: what I brought in left (my cameras went off) while the room has nothing to watch: the frame is the video's
    // again at once (as applyState does), so the next video loads here with no "Join in?". Card UI6b: a game or a
    // stream leaving does the same, and the start view shows (above), never a dark, empty frame.
    if (owner === 'none' && roomState && !roomState.item) {
      queueMicrotask(() => frameOwner.current() === 'none' && frameOwner.join());
      return;
    }
    renderFrame();
  });
  addEventListener('langchange', renderFrame);
  // 🐞 Test Lab: the frame's owner and the two actions (two clients can hold different owners). `cams` (card CAM6): the
  // camera stage is in my frame (`cam.frame` puts drawn cameras there, `cam.frame off` takes them out).
  lazyLabHooks('frame', labHooksFrom('frame'));

  /** Card VS2: the next Short waits cued in a spare player (`ui/shorts-spare.ts`, lazy with the Shorts view). */
  let spareMod: ShortsSpare | null = null;
  /** The YouTube id of the next Short when a spare should hold it (Shorts view; the chunk loads on computers only). */
  function spareNextId(): string | null {
    if (!shortsOn || film || !current?.youtube) return null;
    const next = queue.items[0];
    return next && next.media.kind === 'youtube' && isShortItem(next) ? next.media.id : null;
  }
  /** QA5 (3): the state being applied is a video I started myself (the server's `state` says `load` by me). */
  let startedHere = false;
  /** QA5 (2): the item an offer is on its way for; the room moving on (`movedOn`) cancels one whose chunk still loads. */
  let rateOfferFor: string | null = null;
  /** QA6 (1): the item the end-of-queue "Video ended" card is open for (it closes when the room plays again). */
  let endedCardFor: string | null = null;
  /**
   * The room moved on to another item (or none). Card EC1: a "Video ended" dialog left open closes (someone else started
   * the next one). Card FR2 + QA5 (2): so does the end-of-film rating offer, also for someone whose frame is away (a
   * co-host on "Join in?" kept the old offer two items later).
   */
  /**
   * QA6 (3): a saved room resumed a video within its last minute (stopped in the credits): the one who opened it starts
   * it over once the player knows its length (the server never knows a video's length).
   */
  function restartNearEnd(itemId: string, at: number, tries = 20): void {
    const length = current?.player.getDuration() ?? 0;
    if (roomState?.item?.id !== itemId || tries <= 0) return;
    if (!(length > 0)) return void setTimeout(() => restartNearEnd(itemId, at, tries - 1), 500);
    if (at >= length - RESTART_NEAR_END_S) send({ t: 'seek', position: 0, at: clock.now() });
  }
  function movedOn(): void {
    closeNextCard();
    rateOfferFor = null;
    document.querySelector('.fr-offer')?.remove();
  }
  async function applyState(state: PlaybackState): Promise<void> {
    const before = roomState?.item ?? null;
    const was = roomState;
    roomState = state;
    // PWA1: the screen stays on while the room's video plays (not on the film page: the film site's own tab plays).
    if (!isShell) wakeLock.set(!away && !!state.item && !state.paused);
    showRates(state.rate);
    drawParty();
    idleCard();
    $('#speed-label').textContent = `${state.rate}×`;
    fullscreen.setRate(state.rate);
    renderNowPlaying();
    const itemId = state.item?.id ?? null;
    // SLOT1: with nothing to watch, a closed video comes back by itself (the next video plays for me); a game, camera
    // or stream in my frame keeps it. While away the room's state is kept, the player stays unloaded.
    if (away && !state.item && frameOwner.current() === 'none') frameOwner.join();
    // Card QA5 (3): a video I just started myself ("Start now" on a link) is never offered to me as "The room is
    // watching … join in?": an empty frame (a table closed, the video closed) takes it at once. A game, camera or stream
    // in my frame keeps it.
    const mine = startedHere;
    startedHere = false;
    if (away && mine && state.item && itemId !== currentItemId && frameOwner.current() === 'none') {
      frameOwner.join();
      return;
    }
    // Card CAM13 (owner, 30 Nov 2026): the frame belongs to the video (SLOT1). A video starting (a new one, or the
    // room's paused one played) while my cameras hold my frame moves them to their free window by themselves and the
    // video loads here; they go back only by my own 🖼. `join()` runs their onLost and applies this state again.
    // QUIET-START (owner, 6 Dec 2026): in full screen with something else in my frame, someone else's new video or play
    // waits quietly (`data-quiet`, until I leave full screen); otherwise a new item takes the frame from a game or a
    // stream too, not only from the cameras.
    const fresh = state.item?.id !== before?.id;
    if (was && state.item && (fresh || (was.paused && !state.paused))) {
      // Quiet only where the frame would have been taken (a new item from a stream; any start from the cameras, CAM13).
      if (!mine && quiet()) {
        const owner = frameOwner.current();
        if (owner === 'camera' || (fresh && owner === 'stream')) html.dataset.quiet = state.item.id;
      } else if (camsLeaveFrame(fresh)) return;
    }
    renderFrame();
    if (away) {
      if (itemId !== currentItemId) {
        currentItemId = itemId;
        movedOn();
        renderShorts();
      }
      renderFrame();
      return;
    }
    if (itemId === currentItemId) {
      engine.receive(state);
      film?.setState(state);
      return;
    }

    // Video değişti: eskisini kapat, yenisini aç.
    currentItemId = itemId;
    // Card SET1b: a video started: an empty search box gives the focus up, so Space and the arrows work at once.
    if (itemId) releaseReadyBox();
    movedOn();
    renderShorts();
    if (state.item && isShortItem(state.item)) {
      // Shorts'tan Shorts'a: yeni video aşağıdan (daha önce oynayansa yukarıdan) kayarak gelir.
      if (shortsOn && isShortItem(before)) motion?.swipe(seenShorts.includes(state.item.id) ? 'down' : 'up', before?.media.kind === 'youtube' ? before.media.id : null);
      if (!seenShorts.includes(state.item.id)) seenShorts.push(state.item.id);
    }
    const token = ++mediaToken;
    if (state.item && !freshPlayer) startTiming?.begin(state.item.id, state.item.media.kind, members.length);
    if (state.item) watchLoading(state.item.id);
    // Card VS2: once this video has its first frame (not before: it would share the line), the spare cues the next.
    spareMod?.afterStart();
    const rebuild = freshPlayer;
    freshPlayer = false;
    // YouTube → YouTube (every scroll in Shorts): the same player opens the next video, no new iframe. Since
    // 0.9.91.18 every YouTube video (Shorts too) shows YouTube's own bar, so any YouTube player can be reused.
    const next = state.item?.media;
    engine.detach();
    if (current?.youtube && next?.kind === 'youtube' && current.player.load && !film && !rebuild) {
      // Card VS2: the spare already holds this Short (cued): it is shown and the old player becomes the next spare.
      const taken = spareMod?.take(next.id, current);
      if (taken) current = { ...current, ...taken };
      const { player } = current;
      autoplayEl.hidden = true;
      showFault(null);
      showError(null);
      engine.receive(state);
      emptyEl.hidden = true;
      externalEl.hidden = true;
      if (!taken) {
        await player.load!(next.id);
        if (token !== mediaToken || current?.player !== player) return;
      }
      startTiming?.mark('ready', state.item?.id);
      if (state.item) startTiming?.watch(state.item.id, player, roomTime);
      engine.attach(player);
      startTiming?.mark('attach', state.item?.id);
      measureSwitch(state, player, token);
      reportLayout();
      return;
    }
    engine.detach();
    closeCurrent();
    autoplayEl.hidden = true;
    showFault(null);
    showError(null);
    engine.receive(state);
    emptyEl.hidden = state.item !== null;
    tvRoom?.empty(state.item === null ? t('tv.emptyNone') : state.item.media.kind === 'page' ? t('tv.emptyPage') : null);
    // Phones hide the link box while something plays (the toolbar's ＋ brings it back).
    $('.room').classList.toggle('has-item', state.item !== null);
    // Card 6 (owner's pick D): until the room's first video plays, only add a video, invite, chat and join voice show.
    if (state.item !== null) $('.room').classList.remove('fresh');
    externalEl.hidden = state.item?.media.kind !== 'page';
    if (state.item === null) return;

    const media = state.item.media;
    if (media.kind === 'page') {
      // Kabukta ve film sekmesi bu sayfadaysa video katmanın deliğinde; değilse "Filme git" kartı
      // (kendim açtıysam beklemeden gidilir).
      if (isShell && shellPage !== null && onRoomPage(shellPage, shellVia, media.url)) startFilm(state.item);
      else if (altFilm() && altFilmOpen) {
        // Card ALT1: the film's window / tab is open: it follows the room to this film page by itself.
        if (altFilmFor !== state.item.id) {
          altFilmFor = state.item.id;
          postToExtension({ type: 'go', roomId, url: media.url });
        }
        startFilm(state.item);
      } else showExternal(state.item, media.url, lastBy !== null && lastBy.id === myId);
      reportLayout();
      return;
    }
    const slot = el('div', { class: 'slot' });
    playerEl.append(slot);
    // YouTube's player stays for the next video (another token); any other one that is no longer wanted is not heard.
    const onError = (code?: number) => (media.kind === 'youtube' || token === mediaToken) && playerFails(code);
    let player: PlayerAdapter;
    const itemId0 = state.item.id;
    try {
      const youtube = media.kind === 'youtube' ? await youtubeChunk() : null;
      if (media.kind === 'youtube') {
        if (!youtube) throw new Error('YouTube chunk missing');
        await youtube.loadYouTubeApi();
        startTiming?.mark('api', itemId0);
      }
      player =
        media.kind === 'youtube'
          ? await youtube!.createYouTubePlayer(slot, media.id, onError)
          : // Card SZ: the TikTok, Vimeo and sync-test players are lazy chunks (most rooms never play one).
            media.kind === 'tiktok'
            ? await (await import('./players/tiktok.ts')).createTikTokPlayer(slot, media.id, onError)
            : media.kind === 'vimeo'
              ? await (await import('./players/vimeo.ts')).createVimeoPlayer(slot, media.id, media.hash, onError)
              : media.kind === 'soundcloud'
                ? await (await import('./players/soundcloud.ts')).createSoundCloudPlayer(slot, media, onError)
              : media.kind === 'radio'
                ? await (await import('./players/radio.ts')).createRadioPlayer(slot, media.url, onError)
              : media.kind === 'twitch' || media.kind === 'live'
                ? await (await import('./players/twitch.ts')).createStreamPlayer(slot, media, onError)
              : media.kind === 'test' || media.kind === 'song'
                ? (await import('./players/test.ts')).createTestPlayer(slot)
                : createHtml5Player(slot, media.url, onError, media.poster);
    } catch {
      // Its code or its page did not load.
      slot.remove();
      if (token === mediaToken) showFault('stuck');
      return;
    }
    if (token !== mediaToken) {
      player.destroy();
      slot.remove();
      return;
    }
    // Our bar is the remote of the sync test only. YouTube (Shorts too, 0.9.91.18) keeps its own bar: YouTube's rules
    // forbid anything of ours in front of its player (owner: "in Shorts too, its player; our menu is at the bottom").
    startTiming?.mark('ready', itemId0);
    player = startTiming?.watch(itemId0, player, roomTime) ?? player;
    current = { player, slot, youtube: media.kind === 'youtube', own: media.kind === 'test' };
    // YouTube: our rail sits beside the video, never on it (0.9.92.8, YouTube's rule, owner's pick 2A / 4A).
    $('#theater').classList.toggle('yt-rail', media.kind === 'youtube');
    engine.attach(player);
    startTiming?.mark('attach', itemId0);
    watchAspect(player);
    if (mutedForTv) player.setMuted?.(true);
    measureSwitch(state, player, token);
    reportLayout();
  }

  /**
   * "Does everyone land on the next Short together?" (0.9.91.18, ROADMAP; measured in the owner's Chrome, the cloud
   * can't play YouTube): with `?measure=1` (or the old `?olcum=1`) once in this tab, the Shorts view shows how long after the room switched
   * (server time) this video really started moving. Two people compare their numbers; the difference is how far
   * apart they landed. Nothing is sent anywhere.
   */
  const measureOn = (() => {
    try {
      // The tab's storage key stays `olcum` (kept on purpose: nothing saved may break).
      const query = new URLSearchParams(location.search);
      if (query.has('measure') || query.has('olcum')) sessionStorage.setItem('olcum', '1');
      return sessionStorage.getItem('olcum') === '1';
    } catch {
      return false;
    }
  })();
  const measured: number[] = [];
  /** Card SH1 (2): the playing Short and where its player started moving (seconds), for Test Lab `shorts.state`. */
  let shortStart: { item: string; offset: number | null } | null = null;
  function measureSwitch(state: PlaybackState, player: PlayerAdapter, token: number): void {
    const item = state.item;
    // Card SH1 (2): a Short always records where it started moving (Test Lab `shorts.state` → `start`); the ⏱ badge
    // stays behind `?measure=1`.
    const short = isShortItem(item);
    if ((!measureOn && !short) || !item || state.paused) return;
    if (short) shortStart = { item: item.id, offset: null };
    const from = player.getTime();
    const started = Date.now();
    const look = () => {
      if (token !== mediaToken) return;
      if (!player.isPaused() && player.getTime() > from + 0.05) {
        if (short && shortStart?.item === item.id) shortStart.offset = Math.round(from * 100) / 100;
        if (!measureOn) return;
        const lag = Math.max(0, Math.round(clock.now() - state.updatedAt));
        measured.push(lag);
        if (measured.length > 5) measured.shift();
        const average = Math.round(measured.reduce((a, b) => a + b, 0) / measured.length);
        const badge = $('#shorts-measure');
        badge.hidden = false;
        badge.textContent = `⏱ ${lag} ms · ø ${average}`;
        return;
      }
      if (Date.now() - started < 15_000) setTimeout(look, 40);
    };
    look();
  }

  // ---- Film (kabuk): film kendi sekmesinde oynar, video bu katmanın deliğinde ----
  /** Film sayfasındaki video (kabukta, odadaki sayfa açık sekmenin sayfasıysa). */
  let film: ShellPlayer | null = null;
  /**
   * Card ALT1 (the experimental Alt 1 / Alt 2 extensions): the room stays in this tab and the film plays in its own
   * window / tab, which the extension opened. `altFilmOpen`: that window / tab is open; `altFilmFor`: the item it was
   * sent to; `altClosedFor`: the item whose film window was closed ("Open the film again").
   */
  const altFilm = (): boolean => !isShell && extKind() !== 'overlay';
  let altFilmOpen = false;
  /** Card EXT-FIX2: the film tab is open but Chrome keeps Moviemigo off its page (no room layer there): why. */
  let altBlocked: FilmBlocked | null = null;
  let altFilmFor: string | null = null;
  let altClosedFor: string | null = null;
  /** Kabukta: film sekmesinin adresi. */
  let shellPage: string | null = null;
  /**
   * Card EXT9-1: the address the extension sent this film tab to, when the tab is still on the page it redirected to
   * (a film site that moved to a new address). That page is the room's page too. Older extensions never send it.
   */
  let shellVia: string | null = null;
  /** Kabukta: film sayfasında delik açıldı mı (sitenin zeminleri ancak o zaman saydam olur). */
  let holeReady = false;
  /** Kabukta: film sayfasında senkronlanacak video bulundu mu (bulunmazsa "Sayfayı göster" önerilir). */
  let videoFound = false;
  /**
   * Oda görünümü üstte ince şeride çekilir, film sayfası olduğu gibi görünür. `page`: "Sayfayı göster" (reklam/pencere
   * kapatmak için); `pick`: elle video seçimi (film sayfasındaki videoların üstünde "Bunu senkronla" düğmeleri).
   */
  let peek: '' | 'page' | 'pick' = '';
  /** Kabukta: film sayfası reklam yönlendirmesiyle başka bir siteye gitti (eklenti söyler): "Filme geri dön". */
  let pageStrayed = false;
  /** Card NIGHT1: the film page's own HTTP error (404, 500 …; 0 = none): the first step says so. */
  let pageStatus = 0;
  /** The add line that is counting up (a playlist), by member id. */
  let addRun: { by: string; n: number; at: number; text: () => string } | null = null;
  /** Kabukta: film sayfasında reklam oynuyor (eklenti bildirdi; kapanırken işaret kaldırılır). */
  let filmAd = false;
  /** Kabukta: film sayfasında video seçildi (seçim şeridini kapatır). */
  let onPicked: (() => void) | null = null;
  /**
   * Card RC4: on the film page, leaves "👁 Show the page" / "🎯 Pick the video" (the room view is a thin strip then, so a
   * recap show in the video's place had no size: the owner's friend missed it) and the film's own fullscreen with it.
   * True when it had to.
   */
  let leavePeek: () => boolean = () => false;

  /** Oynatıcı alanındaki videoyu/sayfayı kapatır. */
  /**
   * Card SRC3-fix1 part 3 (owner: a 4:3 video had bars beside it): the video's box takes the picture's own ratio on a
   * computer (room.css `.theater.has-ar`, `--video-ar`; phones keep their layout). The player knows its size once the
   * video has loaded, so it is asked a few times a second for up to 20 s; unknown or 16:9 keeps today's box.
   */
  let aspectTimer: ReturnType<typeof setInterval> | undefined;
  function setAspect(ratio: number | null): void {
    const theater = $('#theater');
    theater.classList.toggle('has-ar', !!ratio);
    theater.style.setProperty('--video-ar', ratio ? String(ratio) : '');
  }
  function watchAspect(player: PlayerAdapter): void {
    clearInterval(aspectTimer);
    setAspect(null);
    const until = performance.now() + 20_000;
    aspectTimer = setInterval(() => {
      const raw = current?.player === player ? player.getAspect?.() : undefined;
      if (raw) setAspect(boxAspect(raw, 1));
      if (raw !== null || performance.now() > until) clearInterval(aspectTimer);
    }, 300);
  }

  function closeCurrent(): void {
    spareMod?.drop();
    if (current !== null) {
      current.player.destroy();
      current.slot.remove();
      current = null;
      $('#theater').classList.remove('yt-rail');
    }
    clearInterval(aspectTimer);
    setAspect(null);
    // Film sayfasındaki motor dursun (video orada kendiliğinden durur; odaya "durdur" gitmez).
    if (film) postToExtension({ type: 'embed', request: { type: 'detach' } });
    // Film reklamdayken kapandı: "reklamda" işareti kalmasın.
    if (film && filmAd) send({ t: 'ready', ready: true, ad: false });
    filmAd = false;
    film = null;
    $('.player-wrap').classList.remove('filming');
    renderNowPlaying();
  }

  /** Film sekmesindeki videoyu oynatıcı yapar: komutlar oraya gider, oradaki motorun mesajlarını odaya yollarız. */
  function startFilm(item: QueueItem): void {
    externalEl.hidden = true;
    $('.player-wrap').classList.add('filming');
    const slot = el('div', { class: 'slot film-slot' });
    playerEl.append(slot);
    const player = createShellPlayer({
      onSend: (message) => {
        if (film !== player || !isRelayable(message)) return;
        if (message.t === 'ready') filmAd = message.ad ?? (message.ready ? false : filmAd);
        // Otomatik devam kapalıysa film bitince sıradakine geçilmez: "Sıradakini başlat" kartı.
        // QA6 (3): with nothing queued the room is still told, so it stops on the last frame (it used to "play" on past
        // the end, and a saved room reopened the finished film there).
        if (message.t === 'next' && roomSettings.autoNext === false && queue.first) {
          const upNext = queue.first;
          if (queueCan.play()) showNextCard($('.player-wrap'), itemTitle(upNext), mediaUrl(upNext.media), () => send(message));
          return;
        }
        send(fromFilm(message));
      },
      // Film sayfasında basılan kısayol: sitedeki kısayol dinleyicileri (emoji, Enter, P) aynen işlesin.
      onKey: (key, up, code) => document.dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { key, ...(code ? { code } : {}), bubbles: true, cancelable: true })),
      // EXT1: the film's own ⛶ opens and closes the room's fullscreen, like ours.
      onFullscreen: () => fullscreen.toggle(),
      onActivity: (edge) => fullscreen.poke(edge),
    });
    current = { player, slot, youtube: false, own: false };
    $('#theater').classList.remove('yt-rail');
    film = player;
    if (altFilm()) {
      // Card ALT1: the film plays in its own window / tab; here a card says so, with "Show the film" / "Close the film".
      const show = el('button', { type: 'button', class: 'btn primary', id: 'alt-film-show' }, t('altShowFilm'));
      const close = el('button', { type: 'button', class: 'btn', id: 'alt-film-close' }, t('altCloseFilm'));
      show.addEventListener('click', () => {
        // Card ALT4: the click also puts the friends' cameras on top of the film (it needs this click).
        void openFaces();
        postToExtension({ type: 'film-show' });
      });
      close.addEventListener('click', () => postToExtension({ type: 'film-close' }));
      // Card ALT4: under the note, where the cameras are (only while a friend's camera is on).
      const camsText = el('span', { class: 'alt-cams-text' });
      const camsOpen = el('button', { type: 'button', class: 'btn small-btn', id: 'alt-cams-open', title: t('altFacesTip') }, t('altFacesOpen'));
      camsOpen.addEventListener('click', () => {
        void openFaces().then((ok) => {
          // Asked from the film tab: back to the film once the window is open.
          if (ok && facesAsked) postToExtension({ type: 'film-show' });
          facesAsked = false;
          renderAltCams();
        });
      });
      slot.append(
        el(
          'div',
          { class: 'alt-film', role: 'status' },
          el('p', { id: 'alt-film-text' }, t('altFilmTab')),
          el('p', { class: 'alt-blocked', id: 'alt-blocked', role: 'alert', hidden: '' }),
          el('p', { class: 'alt-cams', id: 'alt-cams', hidden: '' }, camsText, camsOpen),
          el('h2', {}, itemTitle(item)),
          el('div', { class: 'alt-film-buttons' }, show, close),
        ),
      );
      renderAltCams();
      renderAltBlocked();
    }
    if (roomState) player.setState(roomState);
    player.setClock(clock.now() - Date.now(), clock.synced);
    renderNowPlaying();
  }
  // Film çerçevesindeki motor sunucu saatini sitenin ölçümünden alır.
  setInterval(() => film?.setClock(clock.now() - Date.now(), clock.synced), 2000);

  /**
   * Card ALT4: the floating camera window (picture-in-picture over every tab) while the film plays in its own tab.
   * Only this tab has the cameras (one voice connection), and Chrome opens the window only on a click here: "Go to the
   * film", "Show the film" or the note's "Faces on top" (the film tab's button brings this tab up to take that click).
   */
  let facesAsked = false;
  async function openFaces(): Promise<boolean> {
    if (isShell || !altFilm() || !voice.faces.supported || voice.faces.friends() === 0) return false;
    return voice.faces.isOpen() || voice.faces.open();
  }
  function renderAltCams(): void {
    const line = document.getElementById('alt-cams');
    if (!line) return;
    const friends = voice.faces.friends();
    const open = voice.faces.isOpen();
    line.hidden = friends === 0;
    line.querySelector('.alt-cams-text')!.textContent = t(open ? 'altCamsFloating' : facesAsked ? 'altFacesHint' : 'altCamsOn');
    const button = line.querySelector<HTMLButtonElement>('#alt-cams-open')!;
    button.hidden = open || !voice.faces.supported;
    button.classList.toggle('primary', facesAsked);
  }
  /** The film tab's "Faces on top": this tab came up; its button takes the click Chrome needs. */
  function facesFromFilm(): void {
    facesAsked = true;
    renderAltCams();
    document.getElementById('alt-cams-open')?.focus();
  }

  /** Card ALT4 (film tab): my voice as the room tab last sent it; "📷 Faces on top" follows it. */
  let shellVoice: AltVoice | null = null;
  function renderShellFaces(): void {
    const faces = document.getElementById('shell-faces');
    // While a friend's camera is on and the floating window is closed (the state can come before the button exists).
    if (faces) faces.hidden = !shellVoice?.active || !shellVoice.faces || shellVoice.facesOpen === true;
  }

  /** Cards ALT2 / ALT3: "🏠 Show room" on the film page: the room's own tab comes up (nothing navigates). */
  function returnToRoom(): void {
    postToExtension({ type: 'room-show' });
  }

  /**
   * Film sayfasının açtığı reklam sekmesi kapatıldı: videonun üstünde küçük not, "Geri aç" (bilerek açılmışsa) ve
   * oturumda bir kez reklam engelleyici önerisi. 8 sn sonra kendisi kalkar.
   */
  let tabNoteTimer = 0;
  function showTabClosed(url: string): void {
    document.getElementById('tab-closed')?.remove();
    const reopen = el('button', { type: 'button', class: 'btn small-btn' }, t('tabClosedReopen'));
    const close = el('button', { type: 'button', class: 'icon-btn', 'aria-label': t('close') }, '✕');
    const text = el('span', {}, `🛡️ ${t('tabClosed', { host: hostOf(url) })}`);
    const card = el('div', { id: 'tab-closed', class: 'home-ask tab-closed', role: 'status' }, text, reopen, close);
    let tipShown = false;
    try {
      tipShown = sessionStorage.getItem('adTipShown') === '1';
      sessionStorage.setItem('adTipShown', '1');
    } catch {
      // Depo kapalı: öneri yine bir kez (bu sayfada) görünür.
    }
    if (!tipShown) {
      const link = el('a', { href: 'https://github.com/uBlockOrigin/uBOL-home', target: '_blank', rel: 'noopener', class: 'small' }, t('tabClosedTip'));
      card.append(link);
    }
    reopen.addEventListener('click', () => {
      postToExtension({ type: 'reopen', url });
      card.remove();
    });
    close.addEventListener('click', () => card.remove());
    $('.player-wrap').append(card);
    clearTimeout(tabNoteTimer);
    tabNoteTimer = window.setTimeout(() => card.remove(), tipShown ? 8000 : 14_000);
  }

  // ---- Kabuk yerleşimi: katmanın hâli ve videonun deliği eklentiye bildirilir ----
  let sentLayout = '';
  /** "Sayfayı göster" şeridinin yüksekliği (px). */
  const PEEK_HEIGHT = 48;
  let filmSince = 0;
  function reportLayout(): void {
    if (!isShell) return;
    // Film sayfasında oda görünümü hemen gelir: video henüz başlamadıysa eklenti oynatıcının olası yerini
    // deliğe oturtur, kullanıcı ▶'a deliğin içinden basar.
    let layout: ShellLayout;
    if (film === null) {
      layout = { mode: 'open' };
      // Film kapandı (odada başka bir şey açıldı): "Sayfayı göster" de biter.
      if (peek) {
        if (peek === 'pick') postToExtension({ type: 'pick', on: false });
        peek = '';
        document.documentElement.classList.remove('shell-peek');
        document.querySelector<HTMLElement>('.peek-strip')?.setAttribute('hidden', '');
      }
    } else if (peek) layout = { mode: 'bar', height: PEEK_HEIGHT };
    else {
      const wrap = $('.player-wrap');
      // Card 2: the rail is a column beside the film, so the film is fitted into the player's box left of it (never
      // under the rail); islands are clipped to that box too (the rail outside it is part of the overlay anyway).
      const box = $('#theater').classList.contains('side-rail') ? $('#player').getBoundingClientRect() : wrap.getBoundingClientRect();
      // Option A (0.9.91.1): the film always fills the hole with its own player bar; in fullscreen our dock on the
      // right is an island, nothing of ours covers the bottom of the film.
      const bottom = box.bottom;
      const islands: Rect[] = [];
      const floats: Rect[] = [];
      // Adacıklar deliğin içine kırpılır: deliğin dışı zaten katman; dışarı taşan parça evenodd'da iki kez
      // sayılıp katmandan kesilirdi (tam ekranda kontrol çubuğu görünmez oluyordu).
      const add = (list: Rect[], left: number, top: number, right: number, under: number) => {
        const x = Math.max(left, box.left);
        const y = Math.max(top, box.top);
        const w = Math.min(right, box.right) - x;
        const h = Math.min(under, bottom) - y;
        if (w > 1 && h > 1) list.push({ x: Math.floor(x), y: Math.floor(y), w: Math.ceil(w), h: Math.ceil(h) });
      };
      // Deliğin içinde yine görünmesi gerekenler: kartlar, tam ekran kontrolleri, uçuşan emojiler…
      for (const child of wrap.children) {
        if (child.id === 'player') continue;
        // Free camera tiles (0.9.90.5): their box covers the video and lets clicks through; each tile and the pill is
        // its own island.
        if (child.classList.contains('free')) {
          for (const node of child.querySelectorAll<HTMLElement>('[data-island]')) {
            const r = node.getBoundingClientRect();
            if (r.width > 0) add(islands, r.left, r.top, r.right, r.bottom);
          }
          continue;
        }
        // The film player is clicked through the hole: our catcher and bar belong to the site's own players only.
        if (child.id === 'fs-catcher' || child.id === 'fs-controls' || child.id === 'rail-edge') continue;
        // The dock and its open window (message box, emojis, speed) to its left.
        if (child.id === 'fs-dock') {
          // Hidden with the film's own bar (0.9.91.5): then the film takes the clicks there, and a mouse move on the
          // film brings the dock back (the film page reports it).
          // EXT1: the games hall opens next to the rail's 🎮, so it lives in the dock: an island too, even while the rail rests.
          const pops = [...child.querySelectorAll<HTMLElement>('.dock-pop:not([hidden]), [data-island]:not([hidden])')];
          for (const node of $('#theater').classList.contains('dock-idle') ? pops.filter((n) => n.matches('[data-island]')) : [child, ...pops]) {
            const r = node.getBoundingClientRect();
            if (r.width > 0) add(islands, r.left, r.top, r.right, r.bottom);
          }
          continue;
        }
        if (child.id === 'reactions-layer') {
          // Uçuşan emoji yükselirken de görünsün: bütün yolu (yukarı ~240 px, yana biraz) tek adacık.
          for (const node of child.children) {
            const r = node.getBoundingClientRect();
            add(floats, r.left - 45, r.top - 270, r.right + 45, r.bottom + 30);
          }
          continue;
        }
        const r = child.getBoundingClientRect();
        add(islands, r.left, r.top, r.right, r.bottom);
      }
      // Deliğin dışından deliğin üstüne açılan küçük pencereler (emoji tepsisi, hız, oyun menüsü, kamera pencereleri).
      for (const node of document.querySelectorAll<HTMLElement>('[data-island]')) {
        if (wrap.contains(node) || node.closest('[hidden]')) continue;
        const r = node.getBoundingClientRect();
        if (r.width > 0) add(islands, r.left, r.top, r.right, r.bottom);
      }
      // Emojilerin yolları tek alanda birleşir (üst üste binen adacıklar çift-tek kuralında birbirini silerdi);
      // sonra bütün adacıklar çakışmasız hâle getirilir. Sınır 12.
      islands.push(...mergeRects(floats));
      const merged = mergeRects(islands);
      islands.length = 0;
      islands.push(...merged);
      const hole = { x: Math.round(box.left), y: Math.round(box.top), w: Math.round(box.width), h: Math.round(Math.max(0, bottom - box.top)) };
      // Sitenin zeminleri deliği boyamasın (styles.css "shell-film"): yollar ekran ve sahne kartına göre.
      const root = document.documentElement;
      root.style.setProperty('--hole-cut', holePath(innerWidth, innerHeight, hole, []));
      const card = $('#theater').getBoundingClientRect();
      root.style.setProperty('--theater-cut', holePath(card.width, card.height, { ...hole, x: hole.x - card.left, y: hole.y - card.top }, []));
      // Sitenin bir penceresi açıksa (avatar, tema, özet, onay) delik tamamen kapanır: pencere videonun önünde görünsün.
      // RC4: the recap's stage fills the video's place: the hole closes whole, like for a window (no seam at its edge).
      const modal = document.querySelector('.dialog-backdrop:not([hidden]), .recap-backdrop, dialog[open], .profile-pop:not([hidden]), .rc-stage') !== null;
      const ptt = pttLayoutCode();
      layout = { mode: 'full', hole, islands: modal ? [hole] : islands.slice(0, 12), ...(ptt ? { ptt } : {}) };
    }
    // Deliğin içi (sitenin zeminleri) ancak eklenti "delik açıldı" deyince saydam olur: film sayfası o an gizlenmiş olur.
    if (layout.mode !== 'full') holeReady = false;
    document.documentElement.classList.toggle('shell-film', layout.mode === 'full' && holeReady);
    const json = JSON.stringify(layout);
    if (json === sentLayout) return;
    sentLayout = json;
    postToExtension({ type: 'layout', layout });
  }

  /**
   * Odada bir web sayfası açık: video o sayfada, herkesin kendi sekmesinde oynar.
   * Kimseyi habersiz yönlendirmeyiz; ne olacağını anlatıp tek tuşla göndeririz.
   * Eklenti kuruluysa sekmeyi o götürür (oda orada devam eder); değilse kurulum
   * adımları gösterilir.
   */
  /** The film card on screen, so it can be drawn again when the extension arrives (see below). */
  let externalShown: { item: QueueItem; url: string } | null = null;
  // Installed while this room was open (0.9.91.20): the extension's bridge comes into this tab by itself, and the card
  // turns into "Go to the film" without a reload.
  new MutationObserver(() => {
    if (!hasExtension() || !externalShown || externalEl.hidden) return;
    showExternal(externalShown.item, externalShown.url, false);
    flashHint($('#external-go'), t('extensionArrived'), 5000);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-swm-extension'] });
  // Card EXT9-1: the version check found the extension out of date: the card says so (no hint bubble, the top bar has it).
  new MutationObserver(() => {
    if (externalShown && !externalEl.hidden) showExternal(externalShown.item, externalShown.url, false);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-swm-ext-old', 'data-swm-ext-many'] });

  function showExternal(item: QueueItem, url: string, auto: boolean): void {
    externalShown = { item, url };
    const ext = hasExtension();
    const shellOk = extensionSupportsShell();
    const title = itemTitle(item);
    const host = hostOf(url);
    $('#external-title').textContent = title;
    $('#external-host').textContent = ext ? host : `🌐 ${host}`;
    renderWatching();
    $('#external-ext').hidden = !ext;
    $('#external-noext').hidden = ext;
    // Card NX5: without the extension the card says one thing: the site once (a page's own title only when it has one),
    // one line and one button; where the extension can't be installed (a phone, Firefox, Safari), a plain line and a
    // small "Open the site" link instead (no sync is promised there).
    const installable = canInstallExtension();
    $('#external-title').hidden = !ext && (title === url || title === host);
    externalEl.classList.toggle('noext', !ext);
    const noextText = $('#external-noext-text');
    const noextKey: I18nKey = installable ? 'noext.text' : 'noext.cant';
    noextText.dataset.i18n = noextKey;
    noextText.textContent = t(noextKey);
    $('#external-get').hidden = !installable;
    const open = $<HTMLAnchorElement>('#external-open');
    open.hidden = installable;
    open.href = /^https?:/.test(url) ? url : '#';
    // Eski sürüm eklenti film sayfasında odayı açamaz: güncellemesi gerekir.
    const note = $('#external-note');
    // Card EXT9-1: in the overlay I already pressed "Go to the film" for this film and the tab still isn't on it: the
    // film site sent the tab on to another address, which an extension older than EXT9-1 (no version in `caps`)
    // can't follow. Say so plainly instead of offering the same button forever.
    const cantFollow = isShell && shellOk && shellCompat < EXT_COMPAT && wentFor === item.id;
    // …and before going: an extension older than the site's (in the overlay: one without a version) is told to update.
    const old = shellOk && !cantFollow && (isShell ? shellCompat < EXT_COMPAT : extensionIsOld());
    // Card ALT3: an extension from before the tab model (it would take this tab to the film, which the site no longer
    // drives) is told to update, with the way to do it; "Go to the film" waits for that.
    // (By kind, not by contract number: a tab build from before EXT_COMPAT 2 still opens the film in its own tab.)
    const inPlace = !isShell && shellOk && extKind() !== 'tab';
    // SEC8-4: a tab build from before the bound overlay (EXT_COMPAT 3) opens a film tab whose room layer can't start any
    // more: told to update, and "Go to the film" waits, the same as an in-place build.
    const unbound = !isShell && shellOk && !inPlace && extensionCompat() < EXT_COMPAT;
    // Card EXT-FIX: two Moviemigo extensions answer here (an old in-place one left on): "go" would reach both and the
    // old one would take this room's tab to the film. Nothing is sent until only one is left.
    const many = !isShell && extensionsMany();
    // EXT9-1b: a store install can't be updated on demand: say Chrome updates it by itself.
    const store = isShell ? shellStore : document.documentElement.dataset.swmStore === '1';
    note.hidden = shellOk && !cantFollow && !old;
    note.textContent = !shellOk ? t('extensionOutdated') : cantFollow ? t(store ? 'extensionFollowStore' : 'extensionFollow') : old ? t(store ? 'extensionOldStore' : 'extensionOld') : '';
    if (many) {
      note.hidden = false;
      note.replaceChildren(`${t('extensionMany')} `, el('a', { href: '/extension.html', target: '_blank', rel: 'noopener' }, t('extensionManyLink')));
    } else if (inPlace) {
      note.hidden = false;
      note.replaceChildren(`${t('extensionOldTab')} `, el('a', { href: '/extension.html' }, t('extensionOldTabLink')));
    } else if (unbound) {
      note.hidden = false;
      note.replaceChildren(`${t('extensionOutdated')} `, el('a', { href: '/extension.html' }, t('extensionOldTabLink')));
    }
    const go = $<HTMLButtonElement>('#external-go');
    // Film sayfası (reklam yönlendirmesiyle) başka bir siteye gitti: oda hâlâ aynı filmde.
    const strayed = isShell && pageStrayed;
    $('#external-label').hidden = strayed || !ext;
    $('#external-stray').hidden = !strayed;
    go.hidden = !shellOk || inPlace || unbound || many;
    go.disabled = false;
    go.textContent = t(strayed ? 'strayBack' : altFilm() && altClosedFor === item.id ? 'altOpenAgain' : 'externalGoJoin');
    const send = () => {
      if (!isShell && extensionsMany()) return trail('held: two extensions');
      trail(isShell ? 'navigate' : 'go sent');
      go.disabled = true;
      go.textContent = t('externalGoing');
      // Sekme film sayfasına gider; eklenti orada odanın görünümünü videonun etrafına kurar.
      if (isShell) {
        wentFor = item.id;
        postToExtension({ type: 'navigate', url });
      }
      else {
        // Card ALT1: the Alt extensions open the film in a separate window / tab (the room's name goes to its bar).
        if (altFilm()) altFilmFor = item.id;
        postToExtension({ type: 'go', roomId, url });
        // An extension that was updated/reloaded while this tab was open leaves a dead bridge behind that never
        // answers; without this the button would stay on "Taking you to the film…" forever.
        if (goTimer !== null) clearTimeout(goTimer);
        goTimer = setTimeout(() => {
          goTimer = null;
          if (go.disabled) {
            trail('no answer in 4 s');
            extensionStale();
          }
        }, 4000);
      }
    };
    // Card ALT3: the Alt extensions ask before they open the film's window / tab (never a redirect without asking);
    // "Don't ask again" is kept per room.
    go.onclick = () => {
      trail(`click (${isShell ? 'overlay' : extKind()})`);
      if (isShell || !altFilm()) return send();
      go.disabled = true;
      void askAltOpen().then((yes) => {
        trail(yes ? 'asked: open' : 'asked: cancel');
        go.disabled = false;
        if (!yes) return;
        // Card ALT4: this click (or the question's) opens the floating camera window first, while Chrome allows it.
        void openFaces();
        send();
      });
    };
    // Kendim açtıysam beklemeden gideriz; başkası açtıysa herkes "Filme git" ile kendisi gider.
    // Card ALT1: not when I just closed the film's window / tab myself (it would open again at once).
    if (auto && shellOk && !inPlace && !unbound && !many && !(altFilm() && altClosedFor === item.id)) go.click();
  }

  let goTimer: ReturnType<typeof setTimeout> | null = null;
  /** Card EXT-FIX: the last steps "Go to the film" took here (Test Lab `ext.follow` → `trail`), for a hand test's report. */
  const goTrail: string[] = [];
  const trail = (step: string): void => {
    goTrail.push(`${new Date().toISOString().slice(11, 19)} ${step}`);
    if (goTrail.length > 12) goTrail.shift();
  };
  /** Card EXT9-1: the film (item id) this overlay last sent the tab to, and the extension's version (`caps`). */
  let wentFor: string | null = null;
  let shellExtVersion: string | null = null;
  /** EXT9-1b: the overlay's extension: its contract number (none = 0) and whether it came from the Web Store. */
  let shellCompat = 0;
  let shellStore = false;
  // 🐞 Test Lab (card NX5): the film page card without the extension: shown, which line, the button and the link.
  // 🐞 Test Lab (card EXT9-1): where the film tab is, the address the extension sent it to (`via`), whether that is the
  // room's film page, and the extension's version in the overlay (none = older than EXT9-1, can't follow a moved film).
  lazyLabHooks('film-follow', labHooksFrom('film-follow'));

  /** Card ALT1: the film's window / tab opened or closed: the room shows the film card or "Open the film again". */
  /** Card EXT-FIX2: why the film tab has no room layer, and what to do (a lazy chunk; nothing to load while all is well). */
  function renderAltBlocked(): void {
    if (altBlocked) void loadChunk(() => import('./ui/film-blocked.ts')).then((m) => m?.renderBlocked(altBlocked));
    else for (const id of ['alt-blocked', 'alt-film-text']) document.getElementById(id)?.toggleAttribute('hidden', id === 'alt-blocked');
  }
  function altFilmChanged(open: boolean): void {
    if (open === altFilmOpen) return;
    altFilmOpen = open;
    const item = roomState?.item;
    if (!open) altClosedFor = altFilmFor;
    else if (item) altFilmFor ??= item.id;
    if (open) altClosedFor = null;
    sendAltVoice();
    if (item?.media.kind !== 'page' || !roomState) return;
    currentItemId = null;
    void applyState(roomState);
  }
  // ---- Card ALT2: the voice controls of the film's own window (Alt 1 / Alt 2) ----
  // Voice is ONE connection, here: the film window's overlay shows my voice as this tab has it and its voice card's
  // buttons come back as `voice-cmd`. Leaving, joining, muting or deafening in either place shows in both at once. Closing the
  // film's window never touches voice.
  let altVoiceSent = '';
  let altVoiceLast: { cmd: AltVoiceCommand; at: number; ok: boolean } | null = null;
  function sendAltVoice(): void {
    if (!altFilm()) return;
    const state = voice.remoteState();
    const key = JSON.stringify(state);
    if (key === altVoiceSent) return;
    altVoiceSent = key;
    postToExtension({ type: 'voice-state', voice: state });
  }
  // The bridge may mark the extension's kind a moment after this runs: every render asks again.
  voice.onRemote(sendAltVoice);
  voice.faces.onChange(() => {
    if (voice.faces.isOpen() || voice.faces.friends() === 0) facesAsked = false;
    renderAltCams();
  });
  sendAltVoice();
  function altVoiceCommand(cmd: AltVoiceCommand): void {
    void voice.remote(cmd).then((ok) => {
      altVoiceLast = { cmd, at: Date.now(), ok };
      // A join that needs a question (microphone permission, voice full): this tab comes up and asks with its own
      // join button (its check window), like a join pressed here.
      if (!ok && cmd === 'join') {
        postToExtension({ type: 'room-show' });
        voice.toggleJoin();
      }
      // Card ALT4: the floating camera window needs a click in this tab.
      if (!ok && cmd === 'faces' && voice.faces.friends() > 0) {
        postToExtension({ type: 'room-show' });
        facesFromFilm();
      }
      sendAltVoice();
    });
  }
  // 🐞 Test Lab (card ALT2): what the film window's overlay shows of my voice and the last command it sent here.
  lazyLabHooks('ext-alt-layer', labHooksFrom('ext-alt-layer'));
  // Card ALT3: the "open the film?" question and the Test Lab's `ext.firstSteps` (a small chunk; fails closed: no
  // question, no film window).
  const firstSteps = () => loadChunk(() => import('./ui/first-steps.ts'));
  if (hasExtension()) void firstSteps().then((m) => m?.registerFirstSteps(roomId, { faces: voice.faces, open: openFaces, asked: () => facesAsked }));
  const askAltOpen = (): Promise<boolean> => firstSteps().then((m) => (m ? m.askAltOpen(roomId) : false));
  // 🐞 Test Lab (card ALT1): which extension is here (overlay / Alt 1 window / Alt 2 tab) and whether the film's own
  // window / tab is open.
  lazyLabHooks('ext-kind', labHooksFrom('ext-kind'));

  /**
   * The extension couldn't take this tab to the film. Almost always the extension was updated or reloaded while
   * this page was open (Chrome cuts the old page off from it), so reloading the page is the fix — not reinstalling.
   */
  function extensionStale(): void {
    const note = $('#external-note');
    note.hidden = false;
    note.textContent = t('extensionStale');
    const go = $<HTMLButtonElement>('#external-go');
    go.hidden = false;
    go.disabled = false;
    go.textContent = `⟳ ${t('reloadPage')}`;
    go.onclick = () => location.reload();
  }

  function hostOf(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  }

  // Eklentiden gelenler. Ana sitede: film sayfasına gidilemediyse (eklenti eski/kapalı) düğme geri gelsin.
  // Kabukta: film sekmesinin adresi, orada video bulundu mu, tam ekrandan çıkıldı mı.
  onExtensionMessage((message) => {
    if (message.type === 'going') {
      if (goTimer !== null) clearTimeout(goTimer);
      goTimer = null;
      trail(`going ${message.ok ? 'ok' : 'failed'}`);
      if (!message.ok) extensionStale();
      else if (altFilm()) altFilmChanged(true);
    } else if (message.type === 'film' && altFilm()) {
      const blocked = (message.open && message.blocked) || null;
      trail(`film tab ${message.open ? 'open' : 'closed'}${blocked ? ` (blocked: ${blocked})` : ''}`);
      if (blocked !== altBlocked) {
        altBlocked = blocked;
        renderAltBlocked();
      }
      altFilmChanged(message.open === true);
    } else if (message.type === 'voice-cmd' && altFilm() && ALT_VOICE_COMMANDS.includes(message.cmd)) {
      altVoiceCommand(message.cmd);
    } else if (message.type === 'voice-state' && isShell) {
      // Card ALT2: the overlay in the film's window shows my voice as the room tab has it.
      const state = cleanAltVoice(message.voice);
      if (state) voice.mirror(state);
      if (state) {
        shellVoice = state;
        renderShellFaces();
      }
    } else if (message.type === 'page' && isShell) {
      // Sadece "odadaki sayfa bu mu" sonucu değiştiyse yeniden kur: film sitesi oynarken adresine sorgu/zaman
      // eklese (replaceState) film kapanıp video durmasın.
      const item = roomState?.item;
      const was = shellPage !== null && item?.media.kind === 'page' && onRoomPage(shellPage, shellVia, item.media.url);
      const now = item?.media.kind === 'page' && onRoomPage(message.url, typeof message.via === 'string' ? message.via : null, item.media.url);
      const changed = shellPage === null || (was !== now && !(film !== null && samePath(message.url, shellPage)));
      shellPage = message.url;
      shellVia = typeof message.via === 'string' ? message.via : null;
      pageStrayed = message.strayed === true;
      pageStatus = Number(message.status) || 0;
      // Odadaki sayfa bu mu? Yeniden bak: film başlar ya da "Filme git" kartı çıkar.
      if (changed && roomState?.item?.media.kind === 'page') {
        currentItemId = null;
        void applyState(roomState);
      }
    } else if (message.type === 'hole' && isShell) {
      holeReady = true;
      if (sentLayout.startsWith('{"mode":"full"')) document.documentElement.classList.add('shell-film');
    } else if (message.type === 'video' && isShell) {
      videoFound = message.found;
    } else if (message.type === 'caps' && isShell) {
      shellExtVersion = typeof message.version === 'string' ? message.version : null;
      shellCompat = typeof message.compat === 'number' ? message.compat : 0;
      shellStore = message.store === true;
      if (externalShown && !externalEl.hidden) showExternal(externalShown.item, externalShown.url, false);
    } else if (message.type === 'tab-closed' && isShell) {
      showTabClosed(message.url);
    } else if (message.type === 'picked' && isShell) {
      // Kullanıcı film sayfasında videoyu seçti: oda görünümüne dönülür, video deliğe oturur.
      onPicked?.();
    } else if (message.type === 'fullscreen' && isShell) {
      fullscreen.syncShell(message.on);
    } else if (message.type === 'top-layer' && isShell) {
      // SEC8-7: read by ui/shell-visible.ts (a lazy chunk, only in the layer).
      document.documentElement.toggleAttribute('data-swm-page-top', message.on === true);
    }
  });
  // Tab-model review: a reloaded room tab asks whether its film tab is open (the first answer came before we listened).
  if (altFilm()) postToExtension({ type: 'film-ask' });
  if (isShell) {
    postToExtension({ type: 'shell-ready' });
    // SEC8-7: Join voice, camera, mic and play / pause do nothing while something of the film page covers them.
    void loadChunk(() => import('./ui/shell-visible.ts')).then((m) => m?.guardHiddenClicks((button) => flashHint(button, t('shellCovered'), 6000)));
    // Yerleşim değişince (pencere, tam ekran, kartlar) deliği yeniden bildir.
    const wrap = $('.player-wrap');
    new ResizeObserver(() => reportLayout()).observe(wrap);
    // Card 2b: the film's box narrows and widens with the rail (a CSS transition): report every step, so the film follows.
    new ResizeObserver(() => reportLayout()).observe($('#player'));
    // …and once more when the slide ends, so the last step is never lost.
    $('#player').addEventListener('transitionend', () => reportLayout());
    // Tam ekran kontrolleri bekleyince kaybolur (theater.idle): adacıkları da kalksın, video tıklanabilsin.
    new MutationObserver(() => reportLayout()).observe($('#theater'), { attributes: true, attributeFilter: ['class'] });
    // Araç çubuğundan açılan pencereler (tepsi, hız, oyun menüsü) deliğin üstüne biner: açılınca hemen bildir.
    new MutationObserver(() => reportLayout()).observe($('.toolbar'), { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(() => reportLayout()).observe($('#fs-dock'), { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
    // Lower the film while someone in voice is really talking (off by default since 0.9.83, owner's decision:
    // a click used to lower it too). Back to normal 1 s after they stop. New key so the old default doesn't stick.
    const duckBox = $<HTMLInputElement>('#opt-duck');
    duckBox.checked = load('opt:duck2') === '1';
    duckBox.addEventListener('change', () => save('opt:duck2', duckBox.checked ? '1' : '0'));
    let ducking = false;
    let quietSince = 0;
    setInterval(() => {
      const talk = film !== null && duckBox.checked && voice.speaking();
      if (talk) quietSince = 0;
      else quietSince ||= Date.now();
      const want = talk || (ducking && Date.now() - quietSince < 1000);
      if (want === ducking) return;
      ducking = want;
      postToExtension({ type: 'embed', request: { type: 'control', control: { action: 'duck', on: want } } });
    }, 250);
    // Film sayfasının açtığı reklam sekmeleri kapatılsın mı (eklenti ayarı okur; varsayılan açık).
    const closeAds = $<HTMLInputElement>('#opt-closeads');
    closeAds.checked = load('opt:closeAds') !== '0';
    closeAds.addEventListener('change', () => save('opt:closeAds', closeAds.checked ? '1' : '0'));
    // Sitede bilerek yeni sekmede açılan bağlantılar (sohbetteki link, eklenti sayfası) reklam sayılıp kapatılmasın.
    document.addEventListener(
      'click',
      (event) => {
        const link = (event.target as Element | null)?.closest?.('a[href]');
        if (link instanceof HTMLAnchorElement && (link.target === '_blank' || event.ctrlKey || event.metaKey || event.shiftKey)) {
          postToExtension({ type: 'open-ok' });
        }
      },
      true,
    );
    document.addEventListener('auxclick', (event) => {
      if ((event.target as Element | null)?.closest?.('a[href]')) postToExtension({ type: 'open-ok' });
    }, true);
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        reportLayout();
      });
    }).observe(wrap, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    addEventListener('resize', reportLayout);
    // If the room view scrolls anyway (very small window), the hole moves: follow it every frame while scrolling.
    // The layout below is sized so that it normally fits the window and never scrolls (the film video can only
    // follow the hole a few frames late, which looked like the video sliding out of its frame).
    let scrollFrame = 0;
    addEventListener(
      'scroll',
      () => {
        if (scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          reportLayout();
        });
      },
      { passive: true },
    );
    // Yüzen kamera penceresi sürüklenirken/boyutlanırken (cam-float.ts) adacık hemen yer değiştirsin.
    addEventListener('swm-layout', reportLayout);
    setInterval(reportLayout, 1000);
    // 🏠 Show room: the room's own tab comes up (cards ALT2 / ALT3; no question: nothing is left).
    const goHome = () => returnToRoom();
    // Sol üstteki logo da odaya dönüş (ana sayfaya değil).
    document.querySelector('.brand')?.addEventListener('click', (event) => {
      event.preventDefault();
      goHome();
    });
    // Sitenin pencereleri (avatar, tema, özet, onay) açılınca da bildirilsin: videonun arkasında kalmasınlar.
    new MutationObserver(() => reportLayout()).observe(document.body, { childList: true });
    // Windows that stay in the page and only lose `hidden` (⚙️ settings, the person menu…) too, at once: otherwise the
    // once-a-second check found them and the film covered the window for up to a second (owner's report).
    const MODAL = '.dialog-backdrop, .recap-backdrop, dialog, .profile-pop';
    new MutationObserver((mutations) => {
      if (mutations.some((m) => m.target instanceof Element && m.target.matches(MODAL))) reportLayout();
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
    /** Icon + label (the label hides on phones). */
    const toolLabel = (button: HTMLElement, icon: string, text: string) =>
      button.replaceChildren(el('span', { 'aria-hidden': 'true' }, icon), el('span', { class: 'shell-tool-text' }, text));
    const homeButton = el('button', { type: 'button', class: 'nav-link shell-home' });
    const homeText = () => t('altShowRoom');
    toolLabel(homeButton, '🏠', homeText());
    homeButton.title = homeText();
    homeButton.addEventListener('click', goHome);
    // Card ALT4: the friends' cameras over the film. The room tab owns them and Chrome opens the floating window only
    // on a click there: it comes up with its "Faces on top" ready.
    const facesButton = el('button', { type: 'button', class: 'nav-link shell-faces', id: 'shell-faces', hidden: '' });
    const facesText = () => t('altFacesOpen').replace(/^📷\s*/, '');
    toolLabel(facesButton, '📷', facesText());
    facesButton.title = t('altFacesTip');
    facesButton.addEventListener('click', () => postToExtension({ type: 'voice-cmd', cmd: 'faces' }));
    // The film-page tools sit together in the middle of the top bar (owner: easier to notice than among the buttons
    // on the right). The group takes the free space between the room title and the right-hand buttons.
    const shellTools = el('div', { class: 'shell-tools', role: 'toolbar' }, homeButton, facesButton);
    document.querySelector('.topbar-right')?.before(shellTools);
    renderShellFaces();
    // 👁 Sayfayı göster: geçiş reklamı, açılır pencere ya da videonun önünü kapatan bir şey varsa film sayfası olduğu
    // gibi görünür (üstte ince şerit kalır), kullanıcı kapatır, "Oda görünümü" ile geri gelir.
    const peekButton = el('button', { type: 'button', class: 'nav-link shell-peek' });
    const peekBack = el('button', { type: 'button', class: 'btn small-btn primary' }, t('peekBack'));
    const peekText = el('span', { class: 'peek-text' }, t('peekStrip'));
    const peekStrip = el('div', { class: 'peek-strip' }, peekText, peekBack);
    peekStrip.hidden = true;
    document.body.append(peekStrip);
    // 🎯 Video seç: otomatik seçim yanlış videoyu (fragman, önizleme, reklam) tuttuysa film sayfası açılır, her videonun
    // üstünde "Bunu senkronla" düğmesi çıkar; seçilince oda görünümüne dönülür.
    const pickButton = el('button', { type: 'button', class: 'nav-link shell-pick' });
    const setPeek = (mode: typeof peek) => {
      if (peek === 'pick' && mode !== 'pick') postToExtension({ type: 'pick', on: false });
      peek = mode;
      peekStrip.hidden = !mode;
      peekText.textContent = t(mode === 'pick' ? 'pickStrip' : 'peekStrip');
      peekBack.textContent = t(mode === 'pick' ? 'pickCancel' : 'peekBack');
      document.documentElement.classList.toggle('shell-peek', !!mode);
      reportLayout();
      if (mode === 'pick') postToExtension({ type: 'pick', on: true });
    };
    leavePeek = () => {
      if (!peek) return false;
      setPeek('');
      // In the strip the film page may have gone to its own fullscreen (only the video): out of it, so the room shows.
      postToExtension({ type: 'fullscreen', on: false });
      return true;
    };
    onPicked = () => {
      if (peek !== 'pick') return;
      setPeek('');
      flashHint(pickButton, t('picked'));
    };
    peekButton.addEventListener('click', () => setPeek('page'));
    pickButton.addEventListener('click', () => setPeek('pick'));
    peekBack.addEventListener('click', () => setPeek(''));
    // Esc seçimden/sayfa görünümünden de çıkar.
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && peek) setPeek('');
    });
    shellTools.append(peekButton, pickButton);
    const labelPeek = () => {
      toolLabel(peekButton, '👁', t('peek'));
      peekButton.title = t('peekTitle');
      toolLabel(pickButton, '🎯', t('pick'));
      pickButton.title = t('pickTitle');
      peekBack.textContent = t(peek === 'pick' ? 'pickCancel' : 'peekBack');
      peekText.textContent = t(peek === 'pick' ? 'pickStrip' : 'peekStrip');
    };
    labelPeek();
    window.addEventListener('langchange', () => {
      toolLabel(homeButton, '🏠', homeText());
      homeButton.title = homeText();
      toolLabel(facesButton, '📷', facesText());
      facesButton.title = t('altFacesTip');
      labelPeek();
    });
    // Card EXT9-2: "Not the film?" over the film's corner (ui/film-help.ts, a chunk only the film page loads).
    let helpTick: (() => void) | null = null;
    void loadChunk(() => import('./ui/film-help.ts')).then((m) => {
      helpTick = m?.createFilmHelp($('.player-wrap'), {
        pick: () => setPeek('pick'),
        page: () => setPeek('page'),
        topButtons: [pickButton, peekButton],
        itemId: () => roomState?.item?.id ?? null,
        busy: () => !!peek,
        film: () => film !== null,
        since: () => filmSince,
        videoFound: () => videoFound,
        pageStatus: () => pageStatus,
        layout: () => reportLayout(),
      }) ?? null;
    });
    setInterval(() => {
      // Video seçimi sadece film açıkken anlamlı.
      pickButton.hidden = film === null;
      if (film === null) filmSince = 0;
      else filmSince ||= Date.now();
      helpTick?.();
    }, 500);
  }

  function renderNowPlaying(): void {
    const item = roomState?.item ?? null;
    nowPlayingEl.hidden = item === null;
    if (item) {
      nowTitleEl.textContent = itemTitle(item);
      nowTitleEl.title = itemTitle(item);
      if (item.song) void songChunk();
      // Son odalarda oda adı yerine en son oynayan görünsün.
    }
    skipEl.disabled = queue.length === 0;
    fullscreen.setSkipEnabled(queue.length > 0);
    drawFault();
    songCtx.now?.(item);
  }

  function skip(): void {
    const id = roomState?.item?.id;
    if (id) send({ t: 'next', from: id });
  }
  skipEl.addEventListener('click', skip);

  // ---- Shorts görünümü ("Oturma odası"): dikey video ortada, arkadaşlar iki yanında, altta mesaj + emoji.
  // Sıra, sohbet geçmişi ve ayarlar oda görünümünde kalır. ↑/↓ (▲▼, fare tekerleği) önceki/sonraki Shorts. ----
  const roomEl = $('.room');
  // ---- The room's feeds (0.9.91 ♾ Shorts; card SH2: ▶ videos, shared on the room object, steerable from the Queue). ----
  const feedButton = $<HTMLButtonElement>('#shorts-feed');
  const feed = createLazyFeed({
    queueItems: () => queue.items,
    current: () => roomState?.item ?? null,
    myId: () => myId,
    // APP3: an away person's page never takes a feed over (the server hands it to someone present).
    memberIds: () => members.filter((m) => !m.away).map((m) => m.id),
    canAdd: () => !(roomSettings.lockQueue && !amHost()),
    send,
    note: (text) => flashHint(shortsOn ? feedButton : mediaInput, text, 5000),
    changed: () => renderFeed(),
  });
  // Card 10 (owner's pick A): Discover / Popular show the viewer's country by default ("🌍 Auto": the server uses the
  // connection's country, never stored), or a chosen one, or the whole world. Remembered in this browser.
  const savedRegion = load('opt:poolRegion');
  let poolRegion: PoolRegionChoice = isPoolRegionChoice(savedRegion) ? savedRegion : 'auto';
  /** The home door's feed: 🎲 Discover "Popular" in the region chosen for Discover (the viewer's own by default). */
  function startDoorFeed(): void {
    feed.start('shorts', t('pool.popular'), { kind: 'pool', pool: 'popular', region: poolRegion });
  }
  /** Card SH2: the ♾ / ▶ window (a lazy chunk). */
  let feedWindowRefresh: (() => void) | null = null;
  function openFeed(kind: FeedKind): void {
    void loadChunk(() => import('./ui/feed-window.ts')).then((m) => {
      if (!m) return;
      feedWindowRefresh = m.refreshFeedWindow;
      m.openFeedWindow({
        kind,
        feed,
        playing: () => roomState?.item ?? null,
        region: () => poolRegion,
        setRegion: (region) => {
          poolRegion = region;
          save('opt:poolRegion', poolRegion);
        },
        who: (id) => members.find((m) => m.id === id)?.name ?? null,
        locked: feedLocked,
      });
    });
  }
  // Card APP31: "Pick together" and a held hand, as in the phone app. Both are lazy chunks (ui/both.ts, ui/hand.ts).
  /** The video everybody just agreed on: its start needs no line of its own. */
  let pickedId = '';
  let bothUsed = false;
  const bothChunk = () => loadChunk(() => import('./ui/both.ts'));
  const bothRoom: BothRoom = {
    send,
    me: () => myId,
    members: () => members,
    queue: () => queue.items,
    may: () => !roomSettings.hostOnly || amHost(),
    playing: () => roomState?.item ?? null,
    leaveFull: () => fullscreen.isActive() && fullscreen.toggle(),
    ring: () => playSound('gameInvite'),
    now: () => clock.now(),
    blocked: blocks.has,
  };
  function bothSays(message: Parameters<typeof import('./ui/both.ts').bothCame>[0]): void {
    bothUsed = true;
    void bothChunk().then((m) => m?.bothCame(message, bothRoom));
  }
  const pickTogether = () => void bothChunk().then((m) => m?.openBoth(bothRoom));
  $('#both-open').addEventListener('click', pickTogether);
  lazyLabHooks('both', async () => { const m = await bothChunk(); return m && (() => m.bothLab(bothRoom)); });
  const handChunk = () => loadChunk(() => import('./ui/hand.ts'));
  // It listens to the faces itself.
  whenIdle(() => void handChunk().then((m) => m?.startHands(bothRoom)));
  lazyLabHooks('hand', async () => { const m = await handChunk(); return m && (() => m.handLab(bothRoom)); });
  /** Card FD1: "Only the host can start a feed" is on and I am not the host (pausing stays open). */
  const feedLocked = () => roomSettings.feedHostOnly === true && !amHost();
  // Card FD1: Test Lab `feed.start` opens the drawer, picks ▶ Videos · 🔥 Popular (or the kind / pool given) and starts
  // it through the drawer's own button; `feed.drawer` writes the open drawer's state.
  lazyLabHooks('feedStart', labHooksFrom('feedStart'));
  const feedRow = createFeedRow($('#feed-row'), feed, openFeed, { locked: feedLocked });
  function renderFeed(): void {
    const info = feed.info;
    const shortsOnNow = info?.kind === 'shorts';
    feedButton.classList.toggle('on', shortsOnNow);
    feedButton.setAttribute('aria-pressed', String(shortsOnNow));
    // Card FD1b (first look): the rail's name says what the button is; what runs is in the pill and the title. QA7: one
    // name, "Feed", whether a feed runs or not (it opens the feed drawer for Shorts and videos alike).
    $('#shorts-feed-label').textContent = t('shorts.feed');
    feedButton.title = shortsOnNow ? t('feed.stopHint', { topic: info.label }) : t('feed.hint');
    feedRow.render();
    feedWindowRefresh?.();
  }
  feedButton.addEventListener('click', () => openFeed(feed.info?.kind ?? 'shorts'));
  // The Shorts bar's "＋ Add" box: a lazy chunk (card ROOM2, the room's JS budget), made on its first press.
  $('#shorts-add').addEventListener('click', () => void loadChunk(() => import('./ui/shorts-add.ts')).then((m) => m?.shortsAddBox({ addMedia, addMany, resolveTikTok }).toggle()));
  addEventListener('langchange', renderFeed);
  renderFeed();

  const seats = createSeats($('#seats-l'), $('#seats-r'));
  showSeatCams = (cams) => seats.setCams(cams, myId);
  showSeatCams(seatCams);
  /** Shorts açıkken oda görünümünü seçtim (bu sekmede hatırlanır; "Shorts görünümü" ile geri dönülür). */
  let shortsOff = sessionLoad(`shortsOff:${roomId}`) === '1';
  /** Shorts görünümü açık mı (geçiş animasyonu sürerken bile yeni değer). */
  let shortsOn = false;
  /** Bu sekmede oynayan Shorts'lar: yeni video bunlardan biriyse (↑ ile dönüldü) yukarıdan kayarak gelir. */
  const seenShorts: string[] = [];

  voice.onSpeak((speak) => seats.speak(speak));
  // Card GR1: a chunk that is gone after a deploy shows "Moviemigo was updated · ↻ Refresh" (main.ts), never a reload.
  // Card SH1: the Shorts view in the Test Lab (the start of the latest Short comes with SH1 2).
  lazyLabHooks('shorts', labHooksFrom('shorts'));

  /** Upright videos open the Shorts view: YouTube Shorts and every TikTok (0.9.91.18). */
  function isShortItem(item: QueueItem | null | undefined): boolean {
    return (item?.media.kind === 'youtube' && item.media.short === true) || item?.media.kind === 'tiktok';
  }

  /** Thumbnails of the next short already fetched (0.9.90.7): the cued player shows it at once after a scroll. */
  const warmed = new Set<string>();
  function warmNextShort(): void {
    const next = queue.first?.media;
    if (next?.kind !== 'youtube' || warmed.has(next.id)) return;
    warmed.add(next.id);
    new Image().src = `https://i.ytimg.com/vi/${encodeURIComponent(next.id)}/hqdefault.jpg`;
  }

  let shortsCssReady = false;
  let shortsCss: Promise<void> | null = null;
  const loadShortsCss = () =>
    (shortsCss ??= Promise.all([
      import('./shorts.css'),
      // Card SHW1: the wheel, swipe and slide come with the view.
      loadChunk(() => import('./ui/shorts-motion.ts')).then((chunk) => {
        motion = chunk?.createShortsMotion({
          wrap: $('.player-wrap'),
          catcher: $('#player'),
          on: () => shortsOn,
          busy: () => games.isOpen(),
          next: () => shortsNext($('#shorts-next')),
          prev: () => shortsPrev($('#shorts-prev')),
        }) ?? null;
      }),
      // Card VS2: the spare player for the next Short (computer only: a second YouTube player costs memory).
      isPhone()
        ? null
        : loadChunk(() => import('./ui/shorts-spare.ts')).then((chunk) => {
            spareMod =
              chunk?.createShortsSpare({
                playerEl,
                nextId: spareNextId,
                player: () => current?.player ?? null,
                token: () => mediaToken,
                youtube: youtubeChunk,
                onError: (player, code) => current?.player === player && playerFails(code),
              }) ?? null;
            // The Short playing as the view opens gets its spare too.
            spareMod?.afterStart();
          }),
    ]).then(
      () => void (shortsCssReady = true),
      () => void (shortsCssReady = true),
    ));
  function renderShorts(): void {
    const short = isShortItem(roomState?.item);
    if (short) {
      warmNextShort();
      void loadShortsCss();
    }
    feed.tick();
    // Card RC1: the recap plays in the normal view's video place; the Shorts view comes back after it.
    const want = short && !shortsOff && !recapStage;
    $('#shorts-enter').hidden = !short || want;
    const left = queue.length;
    const leftEl = $('#shorts-left');
    // Card FD1b: "12 left" under ▲ instead of a bare number; the full sentence in the tooltip.
    leftEl.textContent = left > 0 ? t('shorts.leftShort', { n: left }) : '';
    leftEl.title = t('shorts.left', { n: left });
    const loop = $('#shorts-loop');
    loop.setAttribute('aria-pressed', String(roomSettings.loop === true));
    loop.title = mayLoop() ? t('shorts.loopHint') : t('shorts.loopHost');
    if (want === shortsOn) return;
    shortsOn = want;
    // Card VS2: the spare player lives only in the Shorts view.
    if (!shortsOn) spareMod?.drop();
    // Card FD1b: the Shorts view's own styles are a lazy stylesheet (the room's CSS budget is full): the view switches
    // only once it is in, so nothing shows unstyled. A failed load still switches (the room's base styles hold).
    if (shortsOn && !shortsCssReady) {
      void loadShortsCss().then(renderShorts);
      shortsOn = false;
      return;
    }
    // Owner (30 Oct 2026): someone opened a Short while I watched in fullscreen; the Short played in fullscreen and
    // I never noticed the Shorts view. Leave fullscreen so the view switches (the TV keeps its pinned fullscreen).
    if (shortsOn && fullscreen.isActive() && !document.documentElement.classList.contains('tv-mode')) fullscreen.toggle();
    // Sınıflar o anki değere göre: art arda iki değişiklikte geç kalan geçiş eski hâli geri getirmesin.
    const apply = () => {
      roomEl.classList.toggle('shorts', shortsOn);
      document.documentElement.classList.toggle('shorts-view', shortsOn);
      // QA-A3 (25 Nov sweep): in the Shorts view `#player` is a scrolling box (the wheel catcher): it takes keyboard
      // focus and has a name, so Tab reaches it (↑ / ↓ already work through the key router).
      const box = $('#player');
      if (shortsOn) {
        box.tabIndex = 0;
        box.setAttribute('role', 'region');
        box.setAttribute('aria-label', t('shorts.view'));
      } else {
        box.removeAttribute('tabindex');
        box.removeAttribute('role');
        box.removeAttribute('aria-label');
      }
      if (!shortsOn) document.documentElement.classList.remove('topbar-peek');
      // SLOT1 (rule 4): in the Shorts view games are free frames and I watch while I play: no "Join in?" there.
      if (shortsOn && !frameOwner.watching()) frameOwner.join();
      drawShortsPanel();
      // Card SHW1: the wheel catcher around the player starts in its middle.
      requestAnimationFrame(() => motion?.rest());
    };
    // Görünümler arasında yumuşak geçiş (tarayıcı destekliyorsa): video yerinden süzülerek büyür/küçülür.
    // Sayfa çizilmiyorsa (arka plandaki sekme) geçiş hiç başlamayabilir: en geç 0,6 sn'de yine değişir.
    if (!('startViewTransition' in document) || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    let done = false;
    const run = () => {
      if (done) return;
      done = true;
      apply();
    };
    const transition = document.startViewTransition(run);
    // Atlanan geçiş söz (promise) hatası verir; bizim için önemsiz.
    for (const step of [transition.ready, transition.finished, transition.updateCallbackDone]) step.catch(() => {});
    setTimeout(() => {
      if (done) return;
      transition.skipTransition();
      run();
    }, 600);
  }

  /** Card SHW1: wheel / swipe gestures and the slide (`ui/shorts-motion.ts`, lazy with the Shorts view). */
  let motion: ShortsMotion | null = null;

  function shortsNext(anchor: HTMLElement): void {
    const id = roomState?.item?.id;
    if (!id) return;
    if (!queueCan.play()) return flashHint(anchor, t('hostLock'));
    // Sıra boşken "sıradaki" videoyu durdururdu: geçilecek bir şey yok, kısa not.
    if (queue.length === 0) return flashHint(anchor, t('shorts.noNext'));
    startTiming?.linkSent();
    send({ t: 'next', from: id });
  }

  function shortsPrev(anchor: HTMLElement): void {
    const id = roomState?.item?.id;
    if (!id) return;
    if (!queueCan.play()) return flashHint(anchor, t('hostLock'));
    startTiming?.linkSent();
    send({ t: 'prev', from: id });
    // Sunucu bir önceki videoyu hatırlamıyorsa hiçbir şey olmaz: kısa not.
    setTimeout(() => {
      if (shortsOn && roomState?.item?.id === id) flashHint(anchor, t('shorts.noPrev'));
    }, 1500);
  }

  $('#shorts-next').addEventListener('click', (event) => shortsNext(event.currentTarget as HTMLElement));
  $('#shorts-prev').addEventListener('click', (event) => shortsPrev(event.currentTarget as HTMLElement));
  // Keys: ↑ / ↓ (Shorts), ← / → (seek), Space / K and T are the room's keys in the key router (ui/keys.ts, card KB1),
  // registered with the others after the fullscreen view is made.
  // Fare tekerleği videonun çevresinde (card SHW1: videonun üstündeki teker `#player` yakalayıcısından gelir): bir
  // hareket bir video.
  $('.stage').addEventListener(
    'wheel',
    (event) => {
      if (!shortsOn || games.isOpen() || (event.target as Element).closest('.reaction-bar, .shorts-chat')) return;
      event.preventDefault();
      // Lines (an old mouse) or pages count as a full notch.
      motion?.step(event.deltaMode === 0 ? event.deltaY : Math.sign(event.deltaY) * 100);
    },
    { passive: false },
  );
  // Phones: swipe up = next short, swipe down = previous (on the video or around it; not on the chat or emoji bar).
  let touchStart: { x: number; y: number; at: number } | null = null;
  $('.stage').addEventListener(
    'touchstart',
    (event) => {
      const touch = event.touches[0];
      touchStart =
        shortsOn && !games.isOpen() && event.touches.length === 1 && touch && !(event.target as Element).closest('.reaction-bar, .shorts-chat, input, button')
          ? { x: touch.clientX, y: touch.clientY, at: Date.now() }
          : null;
    },
    { passive: true },
  );
  $('.stage').addEventListener(
    'touchend',
    (event) => {
      const start = touchStart;
      touchStart = null;
      const touch = event.changedTouches[0];
      if (!start || !touch || Date.now() - start.at > 800) return;
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      // A real vertical swipe: long enough and more up/down than sideways.
      if (Math.abs(dy) < 60 || Math.abs(dy) < Math.abs(dx) * 1.5) return;
      if (dy < 0) shortsNext($('#shorts-next'));
      else shortsPrev($('#shorts-prev'));
    },
    { passive: true },
  );
  // ROOM2 (5): loop is everyone's unless the host turned "Everyone can use loop" off.
  function mayLoop(): boolean {
    return amHost() || guestMay(roomSettings, 'loop');
  }
  $('#shorts-loop').addEventListener('click', (event) => {
    if (!mayLoop()) return flashHint(event.currentTarget as HTMLElement, t('shorts.loopHost'));
    send({ t: 'settings', loop: roomSettings.loop !== true });
  });
  const setShortsOff = (off: boolean) => {
    shortsOff = off;
    sessionSave(`shortsOff:${roomId}`, off ? '1' : '');
    renderShorts();
  };
  $('#shorts-exit').addEventListener('click', () => setShortsOff(true));
  $('#shorts-enter').addEventListener('click', () => setShortsOff(false));
  // ---- Shorts rail (0.9.92.2, owner chose C): on wide screens the bar is a column right of the video, and on short
  // screens the top bar folds away (⋯ brings it back). ----
  // Card SH3: there 💬 (or Enter) opens the room's chat as a panel right of the Shorts view, in the free space beside
  // the right seats: the side panel's own chat (list, box, 😀 and pictures), lent and put back, never over the video.
  // Open / closed is kept per room; while closed 💬 counts the messages that came in. Narrow windows keep the message
  // box in the bottom bar, phones their 💬 sheet (PH1).
  const chatTabPanel = $('[data-panel="chat"]');
  const shortsPanel = $('#shorts-chat-panel');
  const shortsChatBtn = $('#shorts-chat-btn');
  const shortsBadge = $('#shorts-chat-badge');
  const wideShorts = matchMedia('(min-width: 861px)');
  let shortsPanelOpen = load(`shortsChat:${roomId}`) === '1';
  let chatHome: { parent: Node; next: Node | null } | null = null;
  let shortsUnread = 0;
  const panelFits = () => shortsOn && wideShorts.matches && !document.documentElement.classList.contains('ph-room');
  const panelShown = () => shortsPanelOpen && panelFits();
  function drawShortsPanel(): void {
    const show = panelShown();
    roomEl.classList.toggle('shorts-chat-open', show);
    shortsPanel.hidden = !show;
    shortsChatBtn.setAttribute('aria-expanded', String(show));
    if (show && !chatHome) {
      chatHome = { parent: chatTabPanel.parentNode!, next: chatTabPanel.nextSibling };
      chatLent = true;
      shortsPanel.append(chatTabPanel);
      chatTabPanel.hidden = false;
      chat.setVisible(true);
    } else if (!show && chatHome) {
      chatHome.parent.insertBefore(chatTabPanel, chatHome.next);
      chatHome = null;
      chatLent = false;
      tabs.refresh();
    }
    if (show) shortsUnread = 0;
    shortsBadge.hidden = shortsUnread === 0;
    shortsBadge.textContent = shortsUnread > 9 ? '9+' : String(shortsUnread);
  }
  function setShortsChat(open: boolean): void {
    if (!panelFits()) {
      if (open) $('#shorts-input').focus();
      return;
    }
    shortsPanelOpen = open;
    save(`shortsChat:${roomId}`, open ? '1' : '0');
    drawShortsPanel();
    if (open) $('#chat-input').focus();
  }
  shortsChatBtn.addEventListener('click', () => setShortsChat(!panelShown()));
  $('#shorts-chat-close').addEventListener('click', () => {
    setShortsChat(false);
    shortsChatBtn.focus();
  });
  wideShorts.addEventListener('change', drawShortsPanel);
  // A message from someone else while the panel is closed: 💬 shows the count (a full redraw adds many lines at once
  // and is not counted, as on the phone).
  new MutationObserver((records) => {
    if (!shortsOn || panelShown() || records.length !== 1 || records[0]!.addedNodes.length !== 1) return;
    const line = records[0]!.addedNodes[0];
    if (!(line instanceof HTMLElement) || !line.classList.contains('chat-line') || line.classList.contains('me')) return;
    shortsUnread++;
    drawShortsPanel();
  }).observe($('#chat-list'), { childList: true });
  lazyLabHooks('shorts-chat', labHooksFrom('shorts-chat'));
  // Card FD1b: Test Lab `shorts.tidy` writes the Shorts view's layout (rail groups, labels, "N left", no feed pill (UI4),
  // anything overlapping); `shorts.note` flashes a sample note from ♾ the way a feed's note shows.
  lazyLabHooks('shorts-tidy', labHooksFrom('shorts-tidy'));
  $('#shorts-input').addEventListener('keydown', (event) => {
    if (event.key === 'Escape') $('#shorts-input').blur();
  });
  const rootEl = document.documentElement;
  const foldedTop = matchMedia('(min-width: 861px) and (max-height: 899px)');
  const peekTop = (on: boolean) => {
    rootEl.classList.toggle('topbar-peek', on);
  };
  // UI4 (owner: "Other does nothing"): the rail's ⋯ More opens the room's More menu beside the rail, with Invite and
  // Settings first (the top bar that holds them folds away on a short screen; the mouse at the top edge still peeks it).
  const railMoreItems = (): MoreItem[] => [
    { icon: '🔗', label: 'inviteButton', run: () => requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('#invite-btn')?.click()) },
    ...moreItems(true),
    { icon: '⚙️', label: 'tab.settings', run: () => settingsDialog.open('view') },
  ];
  createRoomMoreMenu($('#shorts-more') as HTMLButtonElement, railMoreItems, 'beside');
  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Element | null;
    if (!target) return;
    if (rootEl.classList.contains('topbar-peek') && !target.closest('.topbar, #shorts-more, .profile-pop, .dialog-backdrop, .recap-backdrop, dialog')) {
      peekTop(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && rootEl.classList.contains('topbar-peek') && !document.querySelector('.profile-pop:not([hidden]), .dialog-backdrop:not([hidden])')) peekTop(false);
  });
  // The mouse at the very top of a folded screen shows the top bar too (as a fullscreen video's bar does).
  document.addEventListener('pointermove', (event) => {
    if (event.clientY <= 2 && shortsOn && foldedTop.matches && !rootEl.classList.contains('topbar-peek')) peekTop(true);
  });
  // A window opened from the rail (emojis, add, feed, games, the message box) stays on screen: it opens right of the
  // rail and slides back in when the window is too small for it.
  const shortsBar = $('#shorts-bar');
  const RAIL_POPS = '.react-tray, .shorts-feed-pop, .game-menu';
  let fitting = 0;
  const fitRailPops = () => {
    cancelAnimationFrame(fitting);
    fitting = requestAnimationFrame(() => {
      for (const pop of shortsBar.querySelectorAll<HTMLElement>(RAIL_POPS)) {
        pop.style.translate = '';
        if (!shortsOn || pop.offsetParent === null || getComputedStyle(pop).position !== 'absolute') continue;
        const box = pop.getBoundingClientRect();
        const dx = Math.min(0, innerWidth - 8 - box.right);
        const dy = box.bottom > innerHeight - 8 ? Math.max(8 - box.top, innerHeight - 8 - box.bottom) : box.top < 8 ? 8 - box.top : 0;
        if (dx || dy) pop.style.translate = `${dx}px ${dy}px`;
      }
    });
  };
  // childList too: search results arrive after the window opened and make it taller.
  new MutationObserver(fitRailPops).observe(shortsBar, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  addEventListener('resize', fitRailPops);
  $<HTMLFormElement>('#shorts-chat').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $<HTMLInputElement>('#shorts-input');
    const text = input.value.trim();
    if (!text) return;
    if (chat.say(text, input)) input.value = '';
  });

  autoplayEl.querySelector('button')!.addEventListener('click', () => {
    autoplayEl.hidden = true;
    // Twitch takes a play only once nothing lies over its frame, and its look lags the page by a frame or more (it
    // ignored the play while this card still covered it): let it see the card gone first. Other players keep the play
    // inside the click (iPhones need that for a video file).
    const media = roomState?.item?.media;
    if (media && (media.kind === 'twitch' || (media.kind === 'live' && media.site === 'twitch'))) setTimeout(() => engine.resume(), TWITCH_UNCOVER_MS);
    else engine.resume();
  });
  /**
   * Card AP1: the browser only lets a page play with sound once the person has done something in it. Every click, tap
   * and key in the room is that something, so the gesture we already get (the name step, "Join", a button, a chat
   * line, a key) brings the sound or starts a refused video: nobody has to press a card of ours. A video the room
   * started muted gets its sound here; while my TV plays the film, the muted player stays muted (only the pill goes).
   */
  const sawGesture = (): void => {
    if (!engine.gesture(!mutedForTv)) return;
    soundTapEl.hidden = true;
    autoplayEl.hidden = true;
    renderWaiting();
  };
  for (const type of ['pointerdown', 'keydown'] as const)
    addEventListener(
      type,
      (event) => {
        // A press on the pill or on the "Start watching" card waits for that button's own click: hiding it under the
        // finger would drop the release on the video behind it, whose own bar would then pause the film for everyone.
        if (event.target instanceof Node && (soundTapEl.contains(event.target) || autoplayEl.contains(event.target))) return;
        sawGesture();
      },
      { capture: true, passive: true },
    );
  soundTapEl.addEventListener('click', sawGesture);
  // 🐞 Test Lab (card SRC3-fix1): the "Start watching" prompt. No argument: reads it; "block": acts as if the browser
  // had refused to play (the prompt shows, the "Loading the video" note must not); one click on it must play for good.
  lazyLabHooks('autoplay', labHooksFrom('autoplay'));

  // Filmde motor film çerçevesinde çalışır: hız isteği oraya gider.
  // YouTube 2x'ten hızlı oynatmıyor: orada en fazla 2x istenir.
  // Card UI2: a speed fits what this video can play (0.25×–3×, YouTube's own speeds, TikTok / Vimeo 1×).
  const requestRate = (wanted: number) => {
    const rate = fitRate(roomState?.item?.media, wanted);
    if (film) film.control({ action: 'rate', rate });
    else engine.requestRate(rate);
  };
  // Every speed picker: a ready speed (outside the rail, which handles its own and closes its pop) or a − / + step.
  document.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest?.<HTMLButtonElement>('.speed-picker button');
    if (!button || button.disabled) return;
    if (button.dataset.step) requestRate(stepRateFor(roomState?.item?.media, roomState?.rate ?? 1, Number(button.dataset.step) > 0 ? 1 : -1));
    else if (button.dataset.rate && !button.closest('#fs-dock')) requestRate(Number(button.dataset.rate));
  });
  // The rail's ⋯: one "⏩ Speed · 1×" row opens the picker in place (the menu stays short).
  {
    const row = $<HTMLButtonElement>('#dock-speed-row');
    const picker = $('#dock-more-picker');
    const menu = $('#dock-more-pop');
    // Open, the picker takes the menu's place (its other rows step aside), so the menu never outgrows a short video.
    const setPicking = (on: boolean) => {
      picker.hidden = !on;
      row.setAttribute('aria-expanded', String(on));
      menu.classList.toggle('picking', on);
    };
    row.addEventListener('click', () => setPicking(picker.hidden === true));
    // Closed again each time the ⋯ menu closes.
    new MutationObserver(() => {
      if (menu.hidden && !picker.hidden) setPicking(false);
    }).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  }
  // Hız düğmesi "⏩ 1×": basınca küçük pencere (hazır hızlar + ince ayar). Dışarı tıklayınca / Esc ile kapanır.
  {
    const button = $<HTMLButtonElement>('#speed-btn');
    const pop = $('#speed-pop');
    const setOpen = (open: boolean) => {
      pop.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    };
    button.addEventListener('click', () => setOpen(pop.hidden === true));
    document.addEventListener('pointerdown', (event) => {
      const target = event.target as Element | null;
      if (!pop.hidden && target && !pop.contains(target) && !button.contains(target)) setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !pop.hidden) setOpen(false);
    });
  }

  // ---- Tam ekran: sadece video kalır, fare oynayınca kontroller ve hızlı mesaj belirir. ----
  /** Card SYNC4: play / pause from our own controls: through the engine, so a press counts while the video still loads. */
  const press = (play: boolean) => {
    if (engine.requestPlay(play)) return;
    if (play) void current?.player.play();
    else current?.player.pause();
  };
  const fullscreen = createFullscreen({
    shell: isShell,
    theater: $('#theater'),
    getPlayer: () => current?.player ?? null,
    press,
    // Our bar is the remote only for Shorts and the sync test; everything else keeps its own controls (option A) and
    // gets the dock in fullscreen.
    ownControls: () => current?.own === true,
    onActive: () => {
      reportLayout();
      quietEnd();
    },
    landscape: () => !isShortItem(roomState?.item),
    say: chat.say,
    onSkip: skip,
    onRate: requestRate,
  });
  const toasts = createToasts($('#toasts'), $('#fs-chat'), $('#fs-dock'));
  // Card KB1: the room's video keys, asked by the key router (ui/keys.ts) after typing, dialogs and the open game. A
  // game takes only the keys it uses (Five Frames' letters, Sea Battle's R), so Space and the arrows work beside one.
  addRoomKey({
    id: 'play',
    // Everywhere the room shows a video: the room view, fullscreen, the Shorts view, with a side game or chat open.
    run: (event) => {
      if ((event.key !== ' ' && event.key.toLowerCase() !== 'k') || !plainKey(event) || tv || !current) return false;
      if (!event.repeat) fullscreen.playPause();
      return true;
    },
  });
  // Card YTK: ← / → move the room's video 5 s back / ahead (a normal seek: host rules apply on the server). Not in the
  // Shorts view (↑ ↓ are next / previous there), on the film page (the film site has its own keys), on a TV, or on a
  // focused <video> (its own keys seek).
  addRoomKey({
    id: 'seek',
    run: (event) => {
      if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || !plainKey(event) || shortsOn || isShell || tv) return false;
      if (event.target instanceof HTMLVideoElement) return false;
      const kind = roomState?.item?.media.kind;
      if (kind !== 'youtube' && kind !== 'html5' && kind !== 'vimeo' && kind !== 'soundcloud' && kind !== 'twitch' && kind !== 'test') return false;
      return engine.requestSeek(event.key === 'ArrowRight' ? SEEK_STEP : -SEEK_STEP);
    },
  });
  setKeyInfo(() => ({
    playerPaused: current ? current.player.isPaused() : null,
    time: current ? Math.round(current.player.getTime()) : null,
    shorts: shortsOn,
    cinema: document.documentElement.classList.contains('cinema-on'),
  }));
  // The Shorts view: ↓ / Page Down the next Short, ↑ / Page Up the previous one (card SHW1 adds the slide here).
  addRoomKey({
    id: 'shorts',
    run: (event) => {
      if (!shortsOn || !plainKey(event)) return false;
      const next = event.key === 'ArrowDown' || event.key === 'PageDown';
      if (!next && event.key !== 'ArrowUp' && event.key !== 'PageUp') return false;
      if (!event.repeat) {
        if (next) shortsNext($('#shorts-next'));
        else shortsPrev($('#shorts-prev'));
      }
      return true;
    },
  });
  // Card TG1: the Together card gets compact while a game window lies over the side panel.
  lazyLabHooks('together', () => loadChunk(() => import('./ui/together-compact.ts')).then((m) => m && (() => m.togetherLab($('#together')))));
  /**
   * B2 on .132: on a computer an open game window can sit over the side panel's chat (a side game's free window lines
   * up with it), so a new message would show nowhere. While it covers most of the visible chat lines, messages also
   * come as toasts (`.room.game-over-chat` lets them show outside cinema / fullscreen), placed clear of the window.
   */
  function gameCoversChat(): boolean {
    const stage = document.getElementById('game-stage');
    const list = document.getElementById('chat-list');
    let covered = false;
    if (stage && list && !stage.hidden && !document.documentElement.classList.contains('phone') && !roomEl.classList.contains('side-hidden')) {
      const g = stage.getBoundingClientRect();
      const c = list.getBoundingClientRect();
      const w = Math.min(g.right, c.right) - Math.max(g.left, c.left);
      const h = Math.min(g.bottom, c.bottom) - Math.max(g.top, c.top);
      covered = c.width > 0 && c.height > 0 && w > c.width * 0.5 && h > c.height * 0.5;
    }
    // Card QA3 (1): the video's place itself stretched over the chat (a browser add-on's "in-window fullscreen" sizes
    // the theater to the whole tab) hides it too. The theater's own box only: a game window inside it is the check above.
    if (!covered && list && !shortsOn && !roomEl.classList.contains('side-hidden') && !roomEl.classList.contains('cinema') && !document.documentElement.classList.contains('phone')) {
      const c = list.getBoundingClientRect();
      const t = $('#theater').getBoundingClientRect();
      const x = c.left + c.width / 2;
      const y = c.top + c.height / 2;
      covered = c.width > 0 && c.height > 0 && x > t.left && x < t.right && y > t.top && y < t.bottom;
    }
    roomEl.classList.toggle('game-over-chat', covered);
    return covered;
  }
  if (tv) {
    // The room on a TV: always "fullscreen", the remote's basics only (see ui/tv-room.ts).
    fullscreen.pin();
    tvRoom = tvModules!.room.createTvRoom({
      theater: $('#theater'),
      togglePlay: () => {
        const player = current?.player;
        if (player) press(player.isPaused());
      },
      react: (emoji) => send({ t: 'react', emoji }),
      tell: (op, value) => send(value === undefined ? { t: 'tv', op } : { t: 'tv', op, value }),
      voice,
      myId: () => myId,
      syncStats: () => engine.syncStats(),
      leave: () => {
        connection.close(LEFT_CLOSE_CODE);
        voice.leave();
        clearTvLink();
        location.replace('/tv');
      },
    });
  } else if (!isShell && tvModules) {
    // This device as my TV's remote: "📺" pairs a TV, the card appears while my TV is in the room.
    tvRemote = tvModules!.remote.createTvRemote({
      send,
      voice,
      onPresent: (present) => {
        mutedForTv = present;
        current?.player.setMuted?.(present);
      },
    });
    $('.side').prepend(tvRemote.card);
    const tvButton = el('button', { type: 'button', id: 'tv-btn', class: 'btn small-btn tv-pair-btn' }, el('span', { 'aria-hidden': 'true' }, '📺'), el('span', { class: 'invite-text' }));
    const labelTv = () => {
      (tvButton.lastElementChild as HTMLElement).textContent = t('tv.button');
      tvButton.title = t('tv.buttonTitle');
    };
    labelTv();
    addEventListener('langchange', labelTv);
    tvButton.addEventListener('click', () => tvRemote?.open());
    // Pairing a TV is a phone's job (it becomes the remote, owner's feedback): no TV button on a computer.
    if (isTouch()) document.querySelector('.topbar-right')?.prepend(tvButton);
  }
  // 5B (0.9.92.9, owner's pick): with YouTube the room's notes and cards (everyone-ready wait, sync badge, game
  // invite, "start the next one") sit in the chat panel just above the message box (next to the newest lines), or
  // above the video while the side panel is hidden, never over the player. Fullscreen, the Shorts view, video files and film pages keep them on the video.
  const noticeChat = el('div', { class: 'yt-notices' });
  $('#chat-list').after(noticeChat);
  const noticeTop = el('div', { class: 'yt-notices yt-notices-top' });
  $('.player-wrap').before(noticeTop);
  // Card BH12: the Shorts view plays in YouTube's or TikTok's own player too, so its notes (the everyone-ready wait
  // above all, or a game invite) wait beside the video: in the empty bottom left corner on a computer, in the slim
  // bar's message slot on a phone. They used to sit on the video, over the player.
  const noticeShorts = el('div', { class: 'yt-notices yt-notices-shorts' });
  const NOTICES = '#waiting-banner, #sync-badge, #game-invite, #both-invite, #after-act, .end-card, .countdown';
  function placeNotices(): void {
    const wrap = $('.player-wrap');
    const html = document.documentElement;
    const shortsView = html.classList.contains('shorts-view') && !fullscreen.isActive();
    // (Twitch stops its video while anything lies over it: beside it too.)
    const youtube = ($('#theater').classList.contains('yt-rail') || wrap.classList.contains('twitch-on')) && !isShell && !html.classList.contains('shorts-view');
    if (shortsView) {
      const bar = html.classList.contains('ph-shorts') ? document.querySelector<HTMLElement>('.ph-shorts-bar') : null;
      const home = bar ?? roomEl;
      if (noticeShorts.parentElement !== home) home.append(noticeShorts);
    }
    // Card R15 (owner): in fullscreen the notes sit on the video, YouTube too, as for video files.
    const target = shortsView ? noticeShorts : !youtube || fullscreen.isActive() ? wrap : roomEl.classList.contains('side-hidden') ? noticeTop : noticeChat;
    for (const box of [wrap, noticeChat, noticeTop, noticeShorts]) {
      for (const node of box.querySelectorAll<HTMLElement>(`:scope > :is(${NOTICES})`)) {
        // FROM-APP: an upright phone's video is small: the line after a pause or a jump stands by the chat there too.
        const home = node.id === 'after-act' && target === wrap && isPhoneLayout() && !isSideways() && !fullscreen.isActive() ? noticeChat : target;
        if (home !== box) home.append(node);
      }
    }
    // Card A11y / sweep (Planner-approved): on a computer with the side panel the "can't be played" line sits above
    // the message box too; under the video it made the room scroll by its height.
    const errInChat = !isShell && !isPhoneLayout() && innerWidth > 860 && !roomEl.classList.contains('side-hidden') && !fullscreen.isActive() && !shortsOn;
    // In the Shorts view on a computer the "can't be played" card shares the bottom left corner with the notes.
    // QA4: a failed player's line sits on that player (a card over its black picture: no room scroll).
    const errOnPlayer = playerErrorEl.classList.contains('on-player') && !playerErrorEl.hidden;
    const errInShorts = shortsView && !html.classList.contains('ph-shorts') && !errOnPlayer;
    if (errInShorts && playerErrorEl.parentElement !== noticeShorts) noticeShorts.append(playerErrorEl);
    else if (errInShorts) return;
    else if (errOnPlayer && playerErrorEl.parentElement !== wrap) wrap.append(playerErrorEl);
    else if (errOnPlayer) return;
    else if (errInChat && playerErrorEl.parentElement !== noticeChat) noticeChat.append(playerErrorEl);
    else if (!errInChat && playerErrorEl.parentElement !== errHome) errHome.insertBefore(playerErrorEl, errNext);
  }
  const errHome = playerErrorEl.parentElement!;
  const errNext = playerErrorEl.nextSibling;
  addEventListener('resize', placeNotices);
  const watchNotices = new MutationObserver(placeNotices);
  watchNotices.observe($('.player-wrap'), { childList: true, attributes: true, attributeFilter: ['class'] });
  watchNotices.observe($('#theater'), { attributes: true, attributeFilter: ['class'] });
  watchNotices.observe(roomEl, { attributes: true, attributeFilter: ['class'] });
  watchNotices.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  // QA4: the error line moves on the player when a player fails, and back when it clears.
  watchNotices.observe(playerErrorEl, { attributes: true, attributeFilter: ['class', 'hidden'] });
  document.addEventListener('fullscreenchange', placeNotices);


  /**
   * Where a YouTube emoji rises from (card 2a): the sender's face when the faces are on screen; in fullscreen or with
   * the side panel hidden, the rail's 😀 (the rail shows for a moment); otherwise the faces row itself.
   */
  /** A game in the video's place (a table there; not a free window over the page). */
  function tableInFrame(): boolean {
    return !!document.querySelector('#game-stage:not([hidden]):not(.float)');
  }
  lazyLabHooks('reaction-place', labHooksFrom('reaction-place'));
  function reactionAnchor(by: Member): HTMLElement {
    const visible = (node: HTMLElement | null) => (node && node.getBoundingClientRect().width > 0 ? node : null);
    if (fullscreen.isActive() || roomEl.classList.contains('cinema')) {
      fullscreen.showRail();
      const react = visible($('#dock-react'));
      if (react) return react;
    }
    const face = visible(document.querySelector<HTMLElement>(`#voice-people .voice-face[data-voice-id="${CSS.escape(by.id)}"]`));
    return face ?? visible($('#voice-people')) ?? visible($('#dock-react')) ?? $('.together-card');
  }

  // Cinema mode (card 14, Design's notes `docs/internal/design/cinema-mode.md`): the old ⇥ "hide the side panel". The
  // page around the video goes dark, the video takes the largest 16:9 beside the rail, the top bar waits at the top
  // edge, chat comes as a strip under the video with a count on 💬. Rail ⋯ / T toggle it, Esc leaves; this tab only;
  // computers only (phones already watch edge to edge), not on the film page or in the Shorts view.
  const cinemaKey = `cinema:${roomId}`;
  const cinemaOk = () => !isShell && !isPhoneLayout() && hasMouse() && !shortsOn;
  let sideHidden = !isShell && sessionLoad(cinemaKey) === '1';
  const side = (() => {
    const button = $<HTMLButtonElement>('#side-toggle');
    const badge = el('span', { class: 'badge cinema-badge' });
    $('#dock-chat').append(badge);
    const edge = el('div', { id: 'cinema-edge', class: 'cinema-edge', 'aria-hidden': 'true' });
    // YT5 batch: a visible way out for a mouse or a touch, besides T / Esc (only shown in cinema mode, `room.css`).
    const exit = el('button', { id: 'cinema-exit', class: 'cinema-exit', type: 'button', hidden: '' });
    const topbar = document.querySelector<HTMLElement>('.topbar');
    document.body.append(edge, exit);
    let unread = 0;
    let peekTimer = 0;
    button.hidden = isShell;
    const render = () => {
      const on = sideHidden && cinemaOk();
      roomEl.classList.toggle('side-hidden', on);
      roomEl.classList.toggle('cinema', on);
      document.documentElement.classList.toggle('cinema-on', on);
      if (!on) document.documentElement.classList.remove('cinema-peek');
      $('#side-icon').textContent = '🎞';
      const label = t(on ? 'sideShow' : 'sideHide');
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(on));
      badge.hidden = !on || unread === 0;
      badge.textContent = unread > 9 ? '9+' : String(unread);
      $('#dock-more-side').textContent = label;
      exit.textContent = `✕ ${t('sideShow')}`;
      exit.hidden = !on;
      // Card MB: cinema mode needs a mouse (its edges): a touch-only tablet doesn't offer it.
      $('#dock-more-side').closest<HTMLElement>('.dock-more-item')!.hidden = !cinemaOk() && !on;
    };
    const set = (on: boolean) => {
      if (on && !cinemaOk()) return;
      // Card R4: cinema mode is a view of the page, so from fullscreen it first leaves fullscreen (it used to switch on
      // unseen behind the fullscreen video).
      if (on && fullscreen.isActive()) fullscreen.toggle();
      sideHidden = on;
      unread = 0;
      sessionSave(cinemaKey, on ? '1' : '0');
      // QA2-A (Planner): one way-out hint only, the "✕ Leave cinema mode · T" pill (the 1.8 s flash said the same).
      render();
    };
    button.addEventListener('click', () => set(!sideHidden));
    exit.addEventListener('click', () => set(false));
    $('#dock-chat').addEventListener('click', () => {
      unread = 0;
      render();
    });
    const busy = () => document.querySelector('.dialog-backdrop:not([hidden]), .dock-pop:not([hidden]), .profile-pop:not([hidden]), .room-more-pop:not([hidden]), .react-tray:not([hidden]), .game-menu:not([hidden])') !== null;
    // Capture phase: Esc leaves only when nothing else is open (a window's own Esc runs after and closes it first).
    // Card KB1: T is one of the room's keys in the key router (a game that types T, Five Frames, gets it first).
    addRoomKey({
      id: 'cinema',
      run: (event) => {
        if (event.key.toLowerCase() !== 't' || event.ctrlKey || event.metaKey || event.altKey || !cinemaOk() || busy()) return false;
        // In fullscreen T always means "cinema mode" (out of fullscreen into it).
        if (!event.repeat) set(fullscreen.isActive() ? true : !sideHidden);
        return true;
      },
    });
    addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target) || fullscreen.isActive()) return;
      if (event.key === 'Escape' && sideHidden && roomEl.classList.contains('cinema') && !busy()) {
        event.preventDefault();
        set(false);
      }
    }, true);
    const peek = (on: boolean) => {
      clearTimeout(peekTimer);
      if (on && sideHidden) {
        // Owner, 15 Dec 2026 (NIGHT1 pick): the link row (⠿, the link box) comes too, right under the top bar.
        document.documentElement.style.setProperty('--peek-top', `${topbar?.offsetHeight ?? 60}px`);
        document.documentElement.classList.add('cinema-peek');
      } else
        peekTimer = window.setTimeout(() => {
          if (topbar?.matches(':hover') || linkRow.matches(':hover, :focus-within') || document.querySelector('.profile-pop:not([hidden]), .room-more-pop:not([hidden]), #sources-pop:not([hidden]), .search-results:not([hidden])')) peek(false);
          else document.documentElement.classList.remove('cinema-peek');
        }, 400);
    };
    edge.addEventListener('mouseenter', () => peek(true));
    topbar?.addEventListener('mouseenter', () => peek(true));
    topbar?.addEventListener('mouseleave', () => peek(false));
    edge.addEventListener('mouseleave', () => peek(false));
    const linkRow = $<HTMLFormElement>('#media-form');
    linkRow.addEventListener('mouseenter', () => sideHidden && peek(true));
    linkRow.addEventListener('mouseleave', () => peek(false));
    linkRow.addEventListener('focusout', () => peek(false));
    addEventListener('langchange', render);
    addEventListener('resize', render);
    render();
    return {
      unread(): void {
        unread++;
        render();
      },
      render,
    };
  })();
  // Önemli anları pinleme: video altında ve tam ekranda ilerleme çubuğunun üstünde işaretler.
  const pins = createPins({
    strips: [$('#pin-strip'), $('#fs-pins')],
    buttons: [$('#pin-btn'), $('#fs-pin'), $('#dock-pin')],
    form: $<HTMLFormElement>('#pin-form'),
    getDuration: () => current?.player.getDuration() ?? 0,
    onSeek: (seconds) => {
      if (!current?.player.place?.(seconds)) current?.player.seek(seconds);
    },
    myId: () => myId,
    isHost: amHost,
    send,
  });
  $('#pin-btn').addEventListener('click', () => pins.open());
  // Senkron testi: boş odada 12 sn'lik sayaç açar; oynarken "aynı yerdesiniz" rozeti fark gösterir.
  $('#sync-test').addEventListener('click', (event) => {
    // Tek başınayken: senkronlanacak kimse yok, kısa uyarı.
    if (isAlone()) return flashHint(event.currentTarget as HTMLElement, t('syncAlone'));
    send({ t: 'load', media: { kind: 'test' } });
  });
  setInterval(() => {
    const badge = $('#sync-badge');
    const testing = roomState?.item?.media.kind === 'test' && current !== null && clock.synced;
    badge.hidden = !testing;
    if (!testing || !roomState || !current) return;
    const diff = Math.abs(current.player.getTime() - expectedPosition(roomState, clock.now())) * 1000;
    badge.classList.toggle('bad', diff > 300);
    badge.textContent = diff <= 300 ? t('syncGood', { ms: Math.round(diff) }) : t('syncBad', { ms: Math.round(diff) });
  }, 500);
  $('#fs-pin').addEventListener('click', () => pins.open());
  $('#dock-pin').addEventListener('click', () => pins.open());
  // Süre video yüklenince belli olur; arada bir yeniden çiz.
  setInterval(() => pins.render(), 2000);
  const fullscreenEl = $<HTMLButtonElement>('#fullscreen');
  fullscreenEl.hidden = !document.fullscreenEnabled && !isShell;
  fullscreenEl.addEventListener('click', () => fullscreen.toggle());

  // ---- Video linki ----
  const mediaInput = $<HTMLInputElement>('#media-input');
  const extDialog = $<HTMLDialogElement>('#ext-dialog');
  let pendingAdd: (() => void) | null = null;

  // Eklentiyi kurmaya gidip dönen: eklenti kurulunca açık sekmeleri kendisi yeniler; olmadıysa
  // (ör. sekme başka pencerede kaldıysa) üstte "kurduysan yenile" bandı çıkar. Yenileyince
  // isim sormadan odaya dönülür ve uyarı kalkar.
  let wentToInstall = false;
  // Every extension link opens in a new tab (the top bar's too), so the room tab never leaves the room.
  document.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('a[href="/extension.html"]')) wentToInstall = true;
  });
  const extReload = $('#ext-reload');
  extReload.querySelector('button')!.addEventListener('click', () => location.reload());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wentToInstall && !hasExtension()) {
      if (extDialog.open) extDialog.close();
      extReload.hidden = false;
    }
  });
  // Card NX5: "Add anyway": the film page goes into the room; the frame shows the "get the extension" card.
  $('#ext-add').addEventListener('click', () => {
    extDialog.close();
    pendingAdd?.();
    pendingAdd = null;
  });
  $('#ext-cancel').addEventListener('click', () => {
    extDialog.close();
    pendingAdd = null;
  });

  const mediaForm = $<HTMLFormElement>('#media-form');
  mediaForm.querySelector('.media-search[value="search"]')?.append(icon('search'));
  // Words instead of a link: search YouTube (the results open under the box).
  const search = createSearch(
    mediaForm,
    mediaInput,
    (id, _title, mode, short) => addMedia(short ? { kind: 'youtube', id, short: true } : { kind: 'youtube', id }, mode, undefined, mode === 'enqueue'),
    // "📱 Shorts akışı" on the results: the feed fills the queue with Shorts about these words.
    (query) => feed.startTopic(query),
    // A Vimeo video or a radio station from the results (any media with a title).
    (media, title, mode) => addMedia(media, mode, title, mode === 'enqueue'),
  );
  // Card FROM-APP-2: a press into the empty box while nothing is on: first ideas. Never by itself when the room opens.
  mediaInput.addEventListener('click', () => !mediaInput.value && sources.source === 'youtube' && !roomState?.item && !queue.length && void search.ideas());
  // Card SRC1: ⠿ picks what typed words search (YouTube, Vimeo or the web).
  // Card SRC2: ⠿ and the empty room's "🔍 Search a video" open "What are we watching?" (big tiles, category chips).
  const sources = createSources(mediaForm, mediaInput, $<HTMLButtonElement>('#media-sources'), {
    feed: (kind) => openFeed(kind),
    both: pickTogether,
    games: () =>
      requestAnimationFrame(() => {
        const tab = document.documentElement.classList.contains('ph-room') ? document.querySelector<HTMLButtonElement>('#ph-tab-games') : null;
        if (tab) tab.click();
        else pressMoreGame();
      }),
    // Card SRC-DOCK: a loaded video moves to the side panel while the picker takes its place (a film page in the
    // extension's overlay keeps the side panel's place: the film is not ours to move).
    placement: () => (document.documentElement.classList.contains('ph-room') ? 'sheet' : !roomState?.item ? 'video' : isShell ? 'side' : 'dock'),
  });
  // Card SET1: when the room opens, YouTube search is ready (sources.ts `ready`). Right when I'm in, never later: a
  // late focus would take the keys from someone who already clicked the video. Card SET1b: only in a room with nothing
  // playing or queued; otherwise the room's keys work at once.
  addEventListener('swm-joined', () => requestAnimationFrame(() => sources.ready(isShell || !!tv || !!roomState?.item || queue.items.length > 0)), { once: true });
  $('#empty-sources').addEventListener('click', (event) => void sources.open(event.currentTarget as HTMLElement));
  // The phone's "🔍 Search a video" first shows the Search tab (phone-room.ts), then the sheet.
  $('#empty-search').addEventListener('click', (event) => {
    const opener = event.currentTarget as HTMLElement;
    requestAnimationFrame(() => void sources.open(opener));
  });
  /** Words in the link box: searched where ⠿ points. */
  function searchWords(raw: string): void {
    if (sources.source === 'web') {
      search.close();
      sources.web(raw);
    } else if (sources.source === 'radio') {
      sources.note('radio', raw.trim(), 'searched');
      void search.radio(raw);
    } else if (sources.source === 'vimeo') {
      void search.vimeo(raw, (result) => {
        sources.note('vimeo', raw.trim(), result);
        if (result === 'off') sources.vimeoOff();
      });
    } else {
      sources.note('youtube', raw.trim(), 'searched');
      void search.search(raw);
    }
  }
  // Phones (0.9.91.2): while something plays the link box folds into ＋ under the video, the video and chat get the room.
  const addToggle = $<HTMLButtonElement>('#add-toggle');
  const setAdding = (on: boolean) => {
    roomEl.classList.toggle('adding', on);
    addToggle.setAttribute('aria-expanded', String(on));
    if (on) mediaInput.focus();
  };
  addToggle.addEventListener('click', () => setAdding(!roomEl.classList.contains('adding')));
  mediaForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const mode = (event.submitter as HTMLButtonElement | null)?.value === 'load' ? 'load' : 'enqueue';
    // Many links at once (0.9.90.7): all of them go to the queue (with "Şimdi aç" the first one opens now).
    const list = parseMediaList(mediaInput.value);
    if (list.items.length >= 2) {
      search.close();
      addMany(list.items, list.skipped, mode);
      return;
    }
    // Card MUS2: a Spotify / Apple Music / TIDAL list link: the card with the ways that work (screenshot, names).
    const service = musicList(mediaInput.value);
    if (service) {
      search.close();
      void loadChunk(() => import('./ui/music-link.ts')).then((m) => m?.showAddBoxCard(service, mediaForm));
      return;
    }
    // Card CR2: a YouTube Music (or YouTube) playlist or album link fills the queue with its songs.
    const playlist = parsePlaylist(mediaInput.value);
    if (playlist) {
      search.close();
      void addPlaylist(playlist, mode);
      return;
    }
    // TikTok app share links (vm.tiktok.com/…): the server follows them to the video first (0.9.91.18).
    if (isTikTokShortLink(mediaInput.value)) {
      void resolveTikTok(mediaInput.value, mediaInput).then((media) => {
        if (!media) return;
        search.close();
        mediaInput.value = '';
        addMedia(media, mode);
      });
      return;
    }
    const media = parseMediaInput(mediaInput.value);
    if (media === null) {
      if (mediaInput.value.trim()) searchWords(mediaInput.value);
      // 🔍 with an empty box (0.9.92.8): it says what to type.
      else mediaInput.focus();
      return;
    }
    search.close();
    // Enter counts as the first button (🔍): words search, a link goes to the queue; the playing video never changes by
    // accident (only "Şimdi aç" loads it).
    void addLink(media, mode);
  });

  /**
   * A link pasted anywhere in the room (Ctrl+V outside a text box) or dropped on the page goes to the queue the same
   * way as through the link box (0.9.93.1): no need to find the box first. A dropped link used to navigate the tab
   * away from the room. Not on the film page (no link box there).
   */
  /** Card MUS3: several pasted lines without links may be a song list: the song chunk's `takeSongs` decides. */
  function takeSongs(text: string): boolean {
    if (isShell || !/\S\s*\n\s*\S/.test(text) || parseMediaList(text).items.length) return false;
    void songChunk().then((m) => m?.takeSongs(text));
    return true;
  }
  mediaInput.addEventListener('paste', (event) => {
    if (takeSongs(event.clipboardData?.getData('text/plain') ?? '')) event.preventDefault();
  });
  function takeLink(text: string): boolean {
    if (takeSongs(text)) return true;
    if (isShell || (!parseMediaInput(text) && !parsePlaylist(text) && parseMediaList(text).items.length < 2 && !isTikTokShortLink(text))) return false;
    mediaInput.value = text.trim();
    mediaForm.requestSubmit(mediaForm.querySelector<HTMLButtonElement>('button[value=enqueue]'));
    return true;
  }
  // Cards MUS5 / MUS6: the source menu's "📷 Songs from a screenshot" (#shot-pick), or a picture pasted or dropped into
  // the link box, goes to the lazy reader (ui/shot-list.ts), loaded only now. Its lines go to MUS3's song list. Nothing
  // else starts the reader (a picture pasted in chat or elsewhere on the room does nothing new).
  const shotPick = $<HTMLInputElement>('#shot-pick');
  shotPick.onchange = () => void loadChunk(() => import('./ui/shot-list.ts')).then((m) => m?.pickFrom(shotPick));
  const shotIn = (data: DataTransfer | null, event: Event) => {
    const file = [...(data?.files ?? [])].find((f) => f.type.startsWith('image/'));
    if (isShell || !file) return;
    event.preventDefault();
    void loadChunk(() => import('./ui/shot-list.ts')).then((m) => m?.openShotList(file));
  };
  mediaInput.addEventListener('paste', (event) => shotIn(event.clipboardData, event));
  mediaInput.addEventListener('drop', (event) => shotIn(event.dataTransfer, event));
  mediaInput.addEventListener('dragover', (event) => event.dataTransfer?.types.includes('Files') && event.preventDefault());
  document.addEventListener('paste', (event) => {
    if (isTyping(event.target) || document.querySelector('.dialog-backdrop:not([hidden])')) return;
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (text && takeLink(text)) event.preventDefault();
  });
  const draggingLink = (event: DragEvent) => {
    const types = event.dataTransfer?.types ?? [];
    return types.includes('text/uri-list') && !types.includes('Files');
  };
  document.addEventListener('dragover', (event) => {
    if (!isShell && draggingLink(event) && !isTyping(event.target)) event.preventDefault();
  });
  document.addEventListener('drop', (event) => {
    if (isShell || !draggingLink(event) || isTyping(event.target)) return;
    const text = event.dataTransfer?.getData('text/uri-list').split('\n').find((line) => line && !line.startsWith('#')) ?? '';
    event.preventDefault();
    takeLink(text);
  });

  /**
   * Messages that came while this tab was in the background show in its title, "(3) …" (0.9.93.1), so a friend's
   * message is noticed from another tab; back on the tab the count goes.
   */
  let hiddenUnread = 0;
  let hiddenMention = false;
  function drawTabTitle(): void {
    const name = roomNameNow();
    const baseTitle = name ? `${name} · Moviemigo` : 'Moviemigo';
    document.title = hiddenUnread ? `(${hiddenMention ? '@ ' : ''}${hiddenUnread}) ${baseTitle}` : baseTitle;
  }
  drawTabTitle();
  addEventListener('langchange', drawTabTitle);
  // Card QA3 (3): the tab's title, where its name came from (the saved list before the room answered, or the room).
  lazyLabHooks('tab-title', labHooksFrom('tab-title'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !hiddenUnread) return;
    hiddenUnread = 0;
    hiddenMention = false;
    drawTabTitle();
  });

  /**
   * "3-2-1, together" (0.9.93.2): the server started this video a few seconds ahead (`updatedAt` in the future); the
   * engine holds the player at the start meanwhile and this shows the seconds over the video, then "Together!".
   */
  let countdownEl: HTMLElement | null = null;
  let countdownTimer: ReturnType<typeof setInterval> | null = null;
  function showCountdown(state: PlaybackState): void {
    // Card SH1 (2): a Short's short lead-in is silent (nothing of ours over the YouTube player); only a countdown
    // video shows the numbers.
    // Card VS1: alone the hold is a silent lead-in (my player loads), not a "3-2-1".
    // Only over the video: a table or cameras that take its place meanwhile take the numbers away too.
    // Only on the server's time: until its first answer this computer's own clock may be hours off (`countAlong` then).
    const inPlace = () => ['video', 'none'].includes(frameOwner.current());
    const people = () => members.filter((m) => !m.tv && !m.away).length;
    runCountdown(() => (!clock.synced || state.paused || !state.item || !countdownMedia(state.item.media) || roomSettings.countdown === false || people() < 2 || !inPlace() ? -Infinity : state.updatedAt - clock.now()));
  }
  /** Card APP16: somebody came in or back while the room is about to start: whoever learns of the start, of them or of the server's time only now counts too. */
  function countAlong(): void {
    if (roomState && !countdownEl && roomState.updatedAt > clock.now()) showCountdown(roomState);
  }
  /** The 3-2-1 over the video's place until `left()` (ms) reaches 0, then "Together!" for a moment; `-Infinity`: gone at once. */
  function runCountdown(left: () => number): void {
    const stop = () => {
      if (countdownTimer !== null) clearInterval(countdownTimer);
      countdownTimer = null;
    };
    if (left() <= 0) {
      stop();
      countdownEl?.remove();
      countdownEl = null;
      return;
    }
    stop();
    countdownEl?.remove();
    const number = el('b', { class: 'countdown-n' });
    const box = el('div', { class: 'countdown', role: 'status', 'aria-live': 'polite' }, number, el('span', { class: 'countdown-sub' }, t('countdown.sub')));
    countdownEl = box;
    $('.player-wrap').append(box);
    let shown = '';
    const draw = () => {
      const ms = left();
      // APP16: a longer hold (a friend's player still loads) counts only its last three seconds.
      const text = ms > COUNTDOWN_MS ? '…' : ms > 0 ? String(Math.ceil(ms / 1000)) : t('countdown.go');
      if (text !== shown) {
        shown = text;
        number.textContent = text;
        number.classList.remove('pop');
        void number.offsetWidth;
        number.classList.add('pop');
        box.classList.toggle('go', ms <= 0);
      }
      if (ms <= -900) {
        stop();
        box.remove();
        if (countdownEl === box) countdownEl = null;
      }
    };
    draw();
    countdownTimer = setInterval(draw, 100);
  }

  /** "Continue where you left off" on the home page (0.9.93.2): this room, with its saved name if it has one. */
  function rememberRoom(): void {
    if (!tv && !removedHere) saveLastRoom(roomId, roomSettings.saved && roomSettings.name ? roomSettings.name : null);
  }

  /** A TikTok short share link → the video, through the server (`/api/tiktok/resolve`); null if not. */
  async function lookupTikTok(link: string): Promise<Media | null> {
    try {
      const response = await fetch(`/api/tiktok/resolve?u=${encodeURIComponent(link.trim())}`);
      const body = (response.ok ? await response.json() : null) as { media?: unknown } | null;
      if (body && isValidMedia(body.media)) return body.media;
    } catch {
      // network: null
    }
    return null;
  }
  /** `lookupTikTok` with a note on the anchor when the link can't be followed. */
  async function resolveTikTok(link: string, anchor: HTMLElement): Promise<Media | null> {
    const media = await lookupTikTok(link);
    if (!media) flashHint(anchor, t('tiktokResolveFailed'), 5000);
    return media;
  }

  /**
   * Sends the links one by one, a little apart (the server allows about 4 commands a second), in paste order. A TikTok
   * short share link (card SH1 item 4) is looked up through the server first; one that fails is left out with a note.
   */
  function addMany(list: (Media | string)[], skipped: number, mode: 'load' | 'enqueue', anchor: HTMLElement = mediaInput): void {
    mediaInput.value = '';
    setAdding(false);
    doneNote(t(skipped ? 'queuedManySkipped' : 'queuedMany', { n: list.length, skipped }), 4000);
    void (async () => {
      let sent = 0;
      let failed = 0;
      for (const entry of list) {
        const media = typeof entry === 'string' ? await lookupTikTok(entry) : entry;
        if (!media) {
          failed++;
          continue;
        }
        if (sent > 0) await new Promise((resolve) => setTimeout(resolve, 300));
        send({ t: sent === 0 && mode === 'load' ? 'load' : 'enqueue', media });
        sent++;
      }
      if (failed) flashHint(anchor, t('tiktokResolveFailed'), 5000);
    })();
  }

  /**
   * Card CR2: a playlist / album link → its first 50 songs and videos (`/api/youtube/playlist`, 2 units, cached for the
   * day), in the playlist's order and only as many as the queue has room for. With "Play now" the first one opens.
   */
  async function addPlaylist(list: string, mode: 'load' | 'enqueue'): Promise<void> {
    const anchor = mediaInput;
    let answer: { items?: { id: string; title?: string }[]; error?: string } | null = null;
    try {
      const response = await fetch(`/api/youtube/playlist?list=${encodeURIComponent(list)}&hl=${lang()}`);
      answer = response.ok ? await response.json() : { error: 'failed' };
    } catch {
      answer = { error: 'failed' };
    }
    if (answer?.error || !Array.isArray(answer?.items)) {
      flashHint(anchor, t(answer?.error === 'quota' ? 'playlist.quota' : 'playlist.failed'), 6000);
      return;
    }
    queuePlaylistItems(answer.items, mode);
  }
  /** CR2: the playlist's videos into the queue (also the Test Lab's fixture), a short gap between them. */
  function queuePlaylistItems(items: { id: string; title?: string }[], mode: 'load' | 'enqueue'): number {
    const room = Math.max(0, QUEUE_MAX_LENGTH - queue.length + (mode === 'load' ? 1 : 0));
    const take = items.filter((item) => isValidMedia({ kind: 'youtube', id: item.id })).slice(0, room);
    if (!take.length) {
      flashHint(mediaInput, t(items.length ? 'playlist.full' : 'playlist.empty', { n: 0 }), 6000);
      return 0;
    }
    mediaInput.value = '';
    setAdding(false);
    doneNote(t(take.length < items.length ? 'playlist.full' : 'playlist.adding', { n: take.length }), 5000);
    void (async () => {
      for (const [i, item] of take.entries()) {
        if (i > 0) await new Promise((resolve) => setTimeout(resolve, 300));
        const media: Media = { kind: 'youtube', id: item.id };
        const kind = i === 0 && mode === 'load' ? 'load' : 'enqueue';
        send(item.title ? { t: kind, media, title: item.title } : { t: kind, media });
      }
    })();
    return take.length;
  }
  // Card CR2: three fixture songs as if a YouTube Music album link had been pasted (no YouTube call).
  const LAB_TRACKS = ['aqz-KE-bpKQ', 'dQw4w9WgXcQ', 'jNQXAC9IVRw'];
  let labQueueBefore = new Set<string>();
  lazyLabHooks('playlist', labHooksFrom('playlist'));

  /** `fromList`: "＋ Queue" on a results list (card SR2): the box keeps its words and the list stays open. */
  function addMedia(media: Media, mode: 'load' | 'enqueue', title?: string, fromList = false): void {
    const add = () => {
      if (mode === 'load' || !roomState?.item) startTiming?.linkSent();
      const message: ClientMessage = title ? { t: mode, media, title } : { t: mode, media };
      // CI5: a link sent before the room's connection first opens was dropped without a word (`send` returns false);
      // it goes out with the first welcome instead.
      if (!send(message) && !joinedOnce) addEventListener('swm-joined', () => send(message), { once: true });
      // Card VS2: I just put a YouTube video in the room: fetch YouTube's player code now, while the room answers.
      if (media.kind === 'youtube') void youtubeChunk().then((yt) => yt?.loadYouTubeApi().catch(() => {}));
      if (!fromList) {
        mediaInput.value = '';
        setAdding(false);
      }
      // Sıraya eklendiyse (video oynarken) sessiz kalmasın: kısa bir onay.
      if (mode === 'enqueue' && roomState?.item) {
        doneNote(t('queuedNote'), 2500);
      }
    };
    // YouTube ya da video dosyası değil, bir web sayfası: eklentisi yoksa önce ne gerektiğini anlat.
    if (media.kind === 'page' && !hasExtension()) {
      pendingAdd = add;
      // Card SRC4: a Kick past broadcast / clip says why it is not in the room's own player.
      const extText = extDialog.querySelector('p')!;
      // Card NX5 first look: where the extension can't be installed the dialog says so and offers no install.
      const installable = canInstallExtension();
      const extKey: I18nKey = !installable ? 'noext.cant' : isKickPage(media.url) ? 'extDialog.kickText' : 'extDialog.text';
      extText.dataset.i18n = extKey;
      extText.textContent = t(extKey);
      extDialog.querySelector<HTMLElement>('a[href="/extension.html"]')!.hidden = !installable;
      $('#ext-add').classList.toggle('primary', !installable);
      extDialog.showModal();
      return;
    }
    add();
  }

  /** Card VIDEO-WHY: a pasted link is asked about before it goes to everybody (ui/link-ask.ts). */
  async function addLink(media: Media, mode: 'load' | 'enqueue'): Promise<void> {
    if (media.kind !== 'youtube' && media.kind !== 'vimeo') return addMedia(media, mode);
    // The box is free for the next link at once; what is typed there meanwhile stays.
    const said = mediaInput.value;
    mediaInput.value = '';
    const add = () => {
      const typed = mediaInput.value;
      addMedia(media, mode);
      mediaInput.value = typed === said ? '' : typed;
    };
    const ask = await loadChunk(() => import('./ui/link-ask.ts'));
    const asked = ask?.askLink(media);
    // Two links one after the other keep their order.
    await (linkTurn = Promise.all([asked, linkTurn]));
    const answer = await asked;
    if (ask && (answer === 'gone' || answer === 'locked')) {
      mediaInput.value ||= said;
      ask.showLinkCard(mediaForm, media, answer, add);
    } else add();
  }
  let linkTurn: Promise<unknown> = Promise.resolve();

  // ---- Herkesi bana eşitle: kendi konumumu odaya yayar (biri kaydıysa tek tıkla düzelir). ----
  const syncAllEl = $<HTMLButtonElement>('#sync-all');
  syncAllEl.addEventListener('click', () => {
    if (isAlone()) return flashHint(syncAllEl, t('syncAlone'));
    if (film) film.control({ action: 'sync-all' });
    else engine.syncEveryoneToMe();
    syncAllEl.disabled = true;
    setTimeout(() => (syncAllEl.disabled = false), 1500);
  });

  /** Tek kişiyken senkron düğmeleri soluk; basınca "tek başınasın" uyarısı çıkar, üstüne gelince nedeni yazar. */
  function renderAlone(): void {
    const alone = isAlone();
    const all = $<HTMLButtonElement>('#sync-all');
    const test = $<HTMLButtonElement>('#sync-test');
    all.classList.toggle('alone', alone);
    test.classList.toggle('alone', alone);
    const hint = alone ? t('syncAlone') : t('syncAllHint');
    all.title = hint;
    all.setAttribute('aria-label', hint);
    test.title = alone ? t('syncAlone') : '';
  }

  // ---- Davet linki: üst çubukta "🔗 Davet et" (basınca link kopyalanır; telefonda paylaşım menüsü) ----
  // Card OG1: a link copied in Turkish says so (`?lang=tr`): its preview in WhatsApp and the like is then Turkish too.
  const inviteUrl = () => `${location.origin}/r/${roomId}${lang() === 'tr' ? '?lang=tr' : ''}`;
  // Telefonda (dokunmatik + paylaşım menüsü varsa) "Paylaş": WhatsApp vb. doğrudan açılır.
  const canShare = canShareSheet();
  /** Card FROM-APP: the link goes to a friend: alone here, the next video waits for them (`EXPECT_MS`). */
  const invited = () => void send({ t: 'expect' });
  async function shareInvite(button: HTMLButtonElement, idleText: () => string, text: HTMLElement = button): Promise<void> {
    if (canShare) {
      try {
        invited();
        await navigator.share({ title: 'Moviemigo', text: t('inviteShareText'), url: inviteUrl() });
        return;
      } catch (error) {
        // Closed, or shared and then the phone came back here (Android reports that as an abort too): nothing else
        // should pop up (0.9.92.6: the grey "Davet linki" box used to follow the share sheet).
        if ((error as DOMException)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(inviteUrl());
    } catch {
      // No clipboard: on a computer the link is shown to copy by hand; a phone already had its share sheet.
      if (!canShare) void copyTextDialog(t('invite'), inviteUrl());
      return;
    }
    invited();
    text.textContent = t('copied');
    button.classList.add('done');
    setTimeout(() => {
      text.textContent = idleText();
      button.classList.remove('done');
    }, 1500);
  }
  const inviteLabel = () => t('inviteButton');
  const emptyInviteLabel = () => t(canShare ? 'share' : 'copyInvite');
  const inviteText = el('span', { class: 'invite-text' }, inviteLabel());
  const copyEl = el('button', { type: 'button', id: 'invite-btn', class: 'btn primary small-btn invite-btn', title: inviteUrl() }, icon('link'), inviteText);
  document.querySelector('.topbar-right')?.prepend(copyEl);
  // Card 6 (owner's pick C): "⋯ More" right of Invite holds the room's less-used things (the phone's ⋯ has the same).
  if (!tv) {
    const moreButton = el('button', { type: 'button', id: 'room-more', class: 'nav-link room-more-btn', 'aria-haspopup': 'true', 'aria-expanded': 'false', title: t('more.button'), 'aria-label': t('more.button') }, '⋯');
    copyEl.after(moreButton);
    createRoomMoreMenu(moreButton, () => moreItems(true));
  }
  // ? opens the keyboard shortcuts card (0.9.93.2; not on a TV, whose remote has its own keys).
  if (!tv) {
    document.addEventListener('keydown', (event) => {
      if (event.key !== '?' || event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      if (document.querySelector('.dialog-backdrop:not([hidden])')) return;
      event.preventDefault();
      openShortcuts();
    });
  }
  // 0.9.93.1: 🔗 Invite opens the invite window (link, copy, share, WhatsApp, QR); ⋯ → Invite on a phone presses it too.
  // R12: the host also gets "Ask before letting people in" in the invite window.
  const door = () => (amHost() ? { on: roomSettings.knock === true, set: (on: boolean) => send({ t: 'settings', knock: on }) } : undefined);
  copyEl.addEventListener('click', () => openInvite(inviteUrl(), door(), invited));
  /**
   * Alone in the room on entering it (not after a reload, the film page or a TV): the invite window opens by itself
   * once the opening animation is over (owner: "like other watch sites, even a QR code"). "Show this when I'm alone in
   * a room" in the window turns it off.
   */
  let invitedOnce = false;
  function maybeAutoInvite(present: Member[]): void {
    if (invitedOnce) return;
    invitedOnce = true;
    if (resumed || isShell || tv || !autoInviteOn()) return;
    if (present.some((m) => m.id !== myId && !m.tv)) return;
    // The first-time tips wait for it (they start with "invite" too).
    document.documentElement.classList.add('invite-pending');
    const soonest = new Promise((done) => setTimeout(done, 1700));
    void Promise.all([soonest, introOver]).then(() => {
      document.documentElement.classList.remove('invite-pending');
      // Someone came in meanwhile, or another window is already open (name, avatar, a confirm): not now.
      if (members.some((m) => m.id !== myId && !m.tv) || document.querySelector('.dialog-backdrop:not([hidden])')) return;
      openInvite(inviteUrl(), door(), invited);
    });
  }
  const emptyInviteEl = $<HTMLButtonElement>('#empty-invite');
  emptyInviteEl.textContent = emptyInviteLabel();
  emptyInviteEl.addEventListener('click', () => void shareInvite(emptyInviteEl, emptyInviteLabel));
  window.addEventListener('langchange', () => {
    inviteText.textContent = inviteLabel();
    voice.relabel();
    live.relabel();
    emptyInviteEl.textContent = emptyInviteLabel();
  });

  // ---- Arayüz parçaları ----
  function displayName(member: Member): string {
    // A paired TV is its person on another screen: marked so it doesn't read as a second person.
    const name = `${withAvatar(member)}${member.tv ? ' 📺' : ''}`;
    return member.id === myId ? `${name} (${t('you')})` : name;
  }

  function setMembers(next: Member[], nextHost: string | null, announce: boolean): void {
    // APP3: a host's phone that locks and unlocks moves the role for a while; the chat tells it only once they are gone.
    // An away stand-in keeps it only until the owner is back.
    const host = next.find((m) => m.away && (m.owner || (ownerAway && m.id === hostTold)))?.id ?? nextHost;
    if (!announce) joinFilter.seed(next);
    else {
      membersSounds(next);
      const before = new Set(members.map((m) => m.id));
      const after = new Set(next.map((m) => m.id));
      for (const m of next) if (!before.has(m.id) && m.id !== myId) memberLines.joined++, addActivity(() => t('joined', { name: withAvatar(m) }));
      // Atılan kişi için ayrıca "ayrıldı" yazma ("çıkardı" satırı zaten var).
      for (const m of members) if (!after.has(m.id) && !kickedIds.has(m.id)) memberLines.left++, addActivity(() => t('left', { name: withAvatar(m) }));
      if (host !== hostTold && host === myId) memberLines.host++, addActivity(() => t('youAreHostNow'));
      else if (host !== hostTold && hostTold !== null) {
        const who = next.find((m) => m.id === host);
        if (who) memberLines.host++, addActivity(() => t('hostChanged', { name: withAvatar(who) }));
      }
      // Voice join / leave go into the room activity like play / pause (owner's feedback, 0.9.88). Someone who leaves
      // the room while in voice only gets the "left" line.
      const wasInVoice = new Set(members.filter((m) => m.voice).map((m) => m.id));
      for (const m of next) {
        if (blocks.has(m)) continue;
        if (m.voice && !wasInVoice.has(m.id) && before.has(m.id)) addActivity(() => t('voiceJoined', { name: displayName(m) }));
        if (!m.voice && wasInVoice.has(m.id)) addActivity(() => t('voiceLeft', { name: displayName(m) }));
      }
    }
    members = next;
    blocks.meet(next);
    if (!eveningOn && next.some((m) => m.id !== myId && !m.tv)) {
      eveningOn = true;
      void loadChunk(() => import('./ui/evening.ts')).then((m) => m?.start(roomId, cardRoom, { here: () => status === 'open' && !removedHere, blocked: (m) => blocks.has(m), settings: () => roomSettings, title: foundTitle }));
    }
    hostId = nextHost;
    hostTold = host;
    renderMembers();
    if (!joinCard.hidden) renderFrame();
    // QA6 (5): a friend renamed while I write to them privately: the bar and the box say the new name.
    chat.privateMembers(members);
    tvRoom?.members(members);
    tvRemote?.voiceChanged();
  }

  /**
   * Sounds of member changes (CLAUDE.md "Sound effects"): someone really new in the room; voice join / leave of others
   * only while I'm in voice; someone else's stream starting, and the end of the stream I'm watching. My other tab
   * (same name + avatar) never counts as someone else.
   */
  /** People in voice whose connection just dropped (their reconnect keeps the id): coming back is no "join". */
  const voiceAway = new Map<string, number>();
  function membersSounds(next: Member[]): void {
    if (joinFilter.update(next, myId, Date.now()) > 0) playSound('roomJoin');
    const now = Date.now();
    for (const old of members) if (old.voice && !next.some((m) => m.id === old.id)) voiceAway.set(old.id, now);
    const meNow = next.find((m) => m.id === myId);
    const meBefore = members.find((m) => m.id === myId);
    const mine = meNow ? personKey(meNow) : null;
    const before = new Map(members.map((m) => [m.id, m]));
    for (const m of next) {
      const old = before.get(m.id);
      if (!old || m.id === myId || personKey(m) === mine || blocks.has(m)) continue;
      if (meNow?.voice && meBefore?.voice) {
        if (m.voice && !old.voice && now - (voiceAway.get(m.id) ?? 0) > 30_000) playSound('voiceJoin');
        if (!m.voice && old.voice) playSound('voiceLeave');
      }
      if (m.live && !old.live) playSound('streamStart');
    }
    for (const old of members) {
      if (!old.live || old.id === myId || !meBefore?.watching) continue;
      if (!next.find((m) => m.id === old.id)?.live) playSound('streamStop');
    }
  }

  /** Odada benden başka kimse yok: senkron düğmeleri (herkesi eşitle, senkron testi) 2+ kişiyle anlamlı. */
  function isAlone(): boolean {
    return onePerPerson().filter((m) => !m.away).length < 2;
  }

  /**
   * People, not connections (card ALT2): one person's two connections (the room tab and the Alt extensions' film
   * window, or an old site tab + film tab) are one row in People and count once; the row keeps my own (or the host's)
   * connection, else the first, with voice / stream from either.
   */
  /**
   * One People row per person (their room tab and film tab are two connections). Night 17 Dec 2026: the row is my own
   * connection when it is mine (else the host's), and someone with a film tab open counts as on the film page (the
   * merge dropped `client: 'ext'`, so no "🎬 Film page" ever showed; and the film tab's People kept the room tab's
   * connection, so the host there was not "(you)" and had no host buttons).
   */
  function onePerPerson(): Member[] {
    const byPerson = new Map<string, Member>();
    const rank = (m: Member) => (m.id === myId ? 2 : m.id === hostId ? 1 : 0);
    for (const m of members) {
      const key = personOf(m);
      const seen = byPerson.get(key);
      if (!seen) byPerson.set(key, m);
      else {
        const [keep, other] = rank(m) > rank(seen) ? [m, seen] : [seen, m];
        const client = keep.client === 'ext' || other.client === 'ext' ? 'ext' : keep.client;
        const { away, ...row } = keep;
        byPerson.set(key, { ...row, voice: keep.voice ?? other.voice, live: keep.live ?? other.live, client, ...(away && other.away ? { away } : {}) });
      }
    }
    return [...byPerson.values()];
  }

  function renderMembers(): void {
    loading.clear();
    for (const m of members) if (waitingIds.includes(m.id)) loading.add(personOf(m));
    const persons = onePerPerson();
    // The host's row may be the host's other connection (my film tab when I host from the room tab): name that row.
    const host = members.find((m) => m.id === hostId);
    const hostRow = host ? persons.find((p) => personOf(p) === personOf(host))?.id ?? hostId : hostId;
    people.set(persons, hostRow, myId);
    seats.setMembers(members, myId);
    const heard = blocks.quiet(members);
    voice.members(heard);
    live.members(heard);
    $('#people-count').textContent = String(persons.length);
    drawRoomTitle();
    renderAlone();
    renderWaiting();
    renderWatching();
  }

  /** Eklentiyle hâlâ odadaki sayfada (filmde) olanlar. */
  function watchingNames(): string {
    return members.filter((m) => m.client === 'ext' && m.id !== myId).map(withAvatar).join(', ');
  }

  /** Film kartında: "🎬 Hâlâ filmde: …" (herkes odaya dönünce yeni video açılabilir). */
  function renderWatching(): void {
    const line = $('#external-watching');
    const names = watchingNames();
    line.hidden = !names || roomState?.item?.media.kind !== 'page';
    line.textContent = names ? t('stillWatching', { names }) : '';
  }

  function waitingNames(): string {
    return waitingIds.map((id) => members.find((m) => m.id === id)).filter((m): m is Member => !!m).map(withAvatar).join(', ');
  }

  /** Bekleme bandı (video üstünde) ve ayarlardaki "yüklenen birini bekle" anahtarı. */
  function renderWaiting(): void {
    const banner = $('#waiting-banner');
    const names = waitingNames();
    // Card VS1 first look: on a computer "Loading the video…" sits in the "Now playing" row right above the video (in
    // the chat panel's notes it was easy to miss); phones, the Shorts view and fullscreen keep it in the notes.
    const loadingOnly = waitingIds.length === 0 && loadingNote !== null;
    const nearVideo = loadingOnly && !isPhoneLayout() && !shortsOn && !fullscreen.isActive() && !nowPlayingEl.hidden;
    const nowLoading = $('#now-loading');
    nowLoading.hidden = !nearVideo;
    nowLoading.textContent = nearVideo ? t(loadingNote === 'retry' ? 'videoRetry' : 'videoLoading') : '';
    banner.hidden = (waitingIds.length === 0 && loadingNote === null) || nearVideo;
    banner.textContent =
      waitingIds.length === 0
        ? t(loadingNote === 'retry' ? 'videoRetry' : 'videoLoading')
        : waitingIds.includes(myId ?? '')
          ? t('waitingForYou')
          : t('waitingFor', { names: names || '…' });
    const toggle = $<HTMLInputElement>('#opt-wait');
    toggle.checked = roomSettings.waitForAll;
    // Oda kuralları: yöneticiye "senin ayarların" + anahtarlar, diğerlerine "yönetici belirliyor" + kısa özet (soluk,
    // basılamayan anahtar kalabalığı yerine). ROOM2: guests also get the switches that are everyone's (`.open`).
    const host = amHost();
    toggle.disabled = !host && !guestMay(roomSettings, 'waitForAll');
    const hostName = members.find((m) => m.id === hostId)?.name ?? '';
    $('#opt-wait-hint').textContent = host ? t('settings.youAreHost') : t('settings.rulesBy', { name: hostName || '👑' });
    $('.host-box').classList.toggle('mine', host);
    $('#rules-summary').hidden = host;
    settingsDialog.render();
    renderModes();
  }

  /**
   * Kayıt durumu: yöneticiye ad kutusu + kaydet/kaldır, diğerlerine sadece durum. Kayıtlı oda
   * herkesin "kaydedilen odalar" listesine kendiliğinden girer (kendisi çıkarmadıysa).
   */
  function renderSaved(host: boolean): void {
    const saved = roomSettings.saved === true;
    const name = roomSettings.name ?? '';
    $('#save-status').textContent = saved ? t('savedStatus', { name: name || roomId }) : t('notSavedStatus');
    // QA4: saving, naming and 👑 "your room" are the real host's (`owner`), not a guest's acting for an away host.
    $('#save-form').hidden = !owner;
    $('#save-off').hidden = !owner || !saved;
    $('#save-submit').textContent = saved ? t('rename') : t('saveRoom');
    const input = $<HTMLInputElement>('#save-name');
    if (document.activeElement !== input) input.value = name;
    // QA4 (QA-11): a fixed example, not the room's own generated name (shown as the title right above, it read as a name
    // already set).
    input.placeholder = t('roomNameExample');
    $('#room-host-line').hidden = !host;
    drawRoomTitle();
    drawTabTitle();
    // Ana sayfadaki "Kaydedilen odalar" listesi: sadece sunucudan ayarlar geldikten sonra (önce varsayılan ayarla
    // "kayıtlı değil" sanılıp liste siliniyordu; bağlantı hiç kurulmazsa oda listeden kayboluyordu) ve sadece değişince
    // (her kişi değişiminde depoya yazıp eklentiye yolluyordu).
    if (!settingsKnown) return;
    const entry = saved ? `${name}|${owner}` : '';
    if (entry === savedEntry) return;
    savedEntry = entry;
    if (saved) rememberSaved({ id: roomId, name: name || roomId, at: Date.now(), mine: owner });
    else forgetSaved(roomId);
  }


  /** Yönetici modları ve planlı başlangıç: ayar anahtarları, kilit notu, sıra butonları. */
  function renderModes(): void {
    const host = amHost();
    const hostOnly = $<HTMLInputElement>('#opt-hostonly');
    const lockQueue = $<HTMLInputElement>('#opt-lockqueue');
    hostOnly.checked = roomSettings.hostOnly === true;
    lockQueue.checked = roomSettings.lockQueue === true;
    renderSaved(host);
    $<HTMLInputElement>('#opt-noreactions').checked = roomSettings.noReactions === true;
    const countdown = $<HTMLInputElement>('#opt-countdown');
    countdown.checked = roomSettings.countdown !== false;
    $<HTMLInputElement>('#opt-loopall').checked = roomSettings.loopHostOnly !== true;
    $<HTMLInputElement>('#opt-knock').checked = roomSettings.knock === true;
    $<HTMLInputElement>('#opt-livehost').checked = roomSettings.liveHostOnly === true;
    live.settings(roomSettings.liveHostOnly === true);
    $<HTMLInputElement>('#opt-feedhost').checked = roomSettings.feedHostOnly === true;
    renderFeed();
    $<HTMLSelectElement>('#opt-reactiongap').value = String(roomSettings.reactionGap ?? 0);
    app.classList.toggle('no-reactions', roomSettings.noReactions === true);
    for (const id of ['#opt-hostonly', '#opt-lockqueue', '#opt-loopall', '#opt-knock', '#opt-noreactions', '#opt-livehost', '#opt-feedhost', '#opt-clear-stickers', '#opt-reactiongap', '#opt-start', '#opt-start-set', '#opt-start-clear']) {
      $<HTMLInputElement>(id).disabled = !host;
    }
    countdown.disabled = !host && !guestMay(roomSettings, 'countdown');
    // Yönetici olmayana kuralların kısa özeti.
    const rule = (on: boolean, key: I18nKey) =>
      el('li', { class: on ? 'on' : '', 'aria-label': `${t(key)}: ${t(on ? 'settings.on' : 'settings.off')}` }, el('span', { 'aria-hidden': 'true' }, on ? '✓' : '–'), t(key));
    const gap = roomSettings.reactionGap ?? 0;
    $('#rules-summary').replaceChildren(
      rule(roomSettings.hostOnly === true, 'settings.hostOnlyMode'),
      rule(roomSettings.knock === true, 'settings.knock'),
      rule(roomSettings.lockQueue === true, 'settings.lockQueue'),
      rule(roomSettings.loopHostOnly !== true, 'settings.loopAll'),
      rule(roomSettings.noReactions === true, 'settings.noReactions'),
      rule(roomSettings.liveHostOnly === true, 'settings.liveHostOnly'),
      rule(roomSettings.feedHostOnly === true, 'settings.feedHostOnly'),
      el('li', { class: gap ? 'on' : '' }, el('span', { 'aria-hidden': 'true' }, '⏱'), `${t('settings.reactionGap')}: ${t(`settings.reactionGap.${gap}` as I18nKey)}`),
    );
    $('#host-lock').hidden = host || !roomSettings.hostOnly;
    queue.render();
    renderSchedule();
    renderShorts();
    const autoNext = $<HTMLInputElement>('#opt-autonext');
    autoNext.checked = roomSettings.autoNext !== false;
    autoNext.disabled = !host && !guestMay(roomSettings, 'autoNext');
    autoNext.parentElement!.title = autoNext.disabled ? t('settings.hostOnly') : '';
  }

  /** Planlı başlangıç bandı: "⏰ 21:00'de başlıyor · 2 sa 13 dk". Saniyede bir yenilenir. */
  let scheduleWasSet = false;
  function renderSchedule(): void {
    const banner = $('#schedule-banner');
    const at = roomSettings.startsAt;
    if (at === undefined) {
      if (scheduleWasSet && roomState?.item && !roomState.paused) addActivity(() => t('scheduleStarted'));
      scheduleWasSet = false;
      banner.hidden = true;
      $('#schedule-now').hidden = true;
      return;
    }
    scheduleWasSet = true;
    const left = Math.max(0, at - clock.now());
    const time = scheduleTime(at);
    banner.hidden = false;
    banner.textContent = roomState?.item ? t('scheduleBanner', { time, left: formatLeft(left) }) : t('scheduleBannerEmpty', { time, left: formatLeft(left) });
    // The settings section shows the same plan as a card (with "copy invite with the time" and "clear").
    $('#schedule-now').hidden = false;
    $('#schedule-now-time').textContent = t('schedule.at', { time });
    $('#schedule-now-left').textContent = t('schedule.left', { left: formatLeft(left) });
    $('#schedule-warn').hidden = !!roomState?.item;
  }
  /** Server time → the person's local clock, e.g. "Sat 21:00". */
  function scheduleTime(at: number): string {
    return new Date(toMinute(at - (clock.now() - Date.now()))).toLocaleString(document.documentElement.lang || undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  }
  /** Plan a start at a local time (ms); converted to server time. */
  function scheduleAt(local: number): void {
    if (!Number.isFinite(local) || local <= Date.now()) {
      showError(() => t('scheduleInvalid'));
      return;
    }
    send({ t: 'settings', startsAt: local + (clock.now() - Date.now()) });
  }
  setInterval(() => roomSettings.startsAt !== undefined && renderSchedule(), 1000);

  $<HTMLInputElement>('#opt-hostonly').addEventListener('change', (event) => {
    send({ t: 'settings', hostOnly: (event.target as HTMLInputElement).checked });
  });
  // ---- Card RC1: the session recap (owner's picks A: night stage, host shows / guests ask, ✨ on the rail, our music) ----
  let recapStatus: RecapStatus | null = null;
  let recapStage: import('./ui/recap.ts').Stage | null = null;
  let recapShowId: string | null = null;
  /** The gold dot on ✨ until someone here opened it this session. */
  let recapOpenedFor: number | null = null;
  // Card FR1: "⭐ Rate the film": on the film page's rail (the extension's shell), for the host only. Everyone gets the
  // questions and the results card (`ui/film-rate.ts`, a lazy chunk); Test Lab `film.rate` starts it anywhere.
  let filmRate: FilmRate | null = null;
  let rateLoaded = false;
  const rateChunk = () => loadChunk(() => import('./ui/film-rate.ts'));
  function renderRateButton(): void {
    $('#dock-rate').hidden = !(isShell && amHost());
  }
  function applyRate(): void {
    renderRateButton();
    if (!filmRate && !rateLoaded) return;
    rateLoaded = true;
    // The latest poll when the chunk is in (messages may arrive while it loads).
    void rateChunk().then((m) =>
      m?.showRate(filmRate, {
        myId: () => myId,
        host: amHost,
        send,
        showNow: () => send({ t: 'rate-end' }),
        closeAll: () => send({ t: 'rate-end' }),
        toChat: () => {
          document.querySelector<HTMLElement>('.tab[data-tab="chat"]')?.click();
          const input = $<HTMLInputElement>('#chat-input');
          if (input.getBoundingClientRect().width > 0) input.focus();
          else $('#dock-chat').click();
        },
      }),
    );
  }
  $('#dock-rate').addEventListener('click', () => send({ t: 'rate-start' }));
  // Card FR2: when a long film ends, the host is offered the poll (`filmEnded` in the chunk decides; only a video
  // file, a film page in the shell or Vimeo loads it).
  function checkFilmEnd(ended = false): void {
    const item = roomState?.item;
    const kind = item?.media.kind;
    if (!item || !amHost() || (filmRate && !filmRate.results) || !(kind === 'page' ? isShell : kind === 'html5' || kind === 'vimeo')) return;
    const player = isShell ? film : current?.player;
    if (player) void rateChunk().then((m) => m?.filmEnded(`${roomId}:${item.id}`, player, ended || roomState?.paused === true, ended, offerFilmRate));
  }
  function offerFilmRate(): void {
    const id = (rateOfferFor = roomState?.item?.id ?? null);
    void rateChunk().then((m) => id === rateOfferFor && m?.offerRate(() => send({ t: 'rate-start' })));
  }
  setInterval(() => checkFilmEnd(), 5000);
  // Test Lab `film.rate`, `rate.filmEnded`, `rate.fill`, `rate.tie`, `film.rate.state`: run in the chunk (`labRun`).
  const rateLab = (id: string) => async (arg?: string) => (await rateChunk())?.labRun(id, { host: amHost(), start: () => send({ t: 'rate-start' }), offer: offerFilmRate, button: !$('#dock-rate').hidden }, arg) ?? 'no chunk';
  // QA4: Test Lab `room.owner`: the real host (host key) against the acting host, and this room's saved-list row.
  // HOST1: `ownerAway` (a saved room's owner is away: the acting host only stands in for them).
  lazyLabHooks('room-owner', labHooksFrom('room-owner'));
  lazyLabHooks('film-rate', labHooksFrom('film-rate'));
  const recapChunk = () => loadChunk(() => import('./ui/recap.ts'));
  /** Seconds watched together, with the time since the server's last word while the room plays with two or more. */
  const recapSec = () => {
    if (!recapStatus) return 0;
    const s = roomState;
    const extra = s?.item && !s.paused && members.filter((m) => !m.away).length >= 2 ? Math.max(0, (clock.now() - recapStatus.at) / 1000) : 0;
    return recapStatus.sec + extra;
  };
  const recapReady = () => !!recapStatus && !recapStatus.shown && !recapStage && recapSec() >= RECAP_READY_MS / 1000;
  function renderRecap(): void {
    const ready = recapReady();
    const fresh = ready && recapOpenedFor !== recapStatus?.since;
    for (const sel of ['#dock-recap', '#shorts-recap']) {
      const b = $(sel);
      b.hidden = !ready;
      b.classList.toggle('rc-new', fresh);
    }
    // Card RC4 (owner, 23 Nov 2026): the host shows the recap to everyone; a guest's button asks the host instead (the
    // chunk is in by the time the button shows: the welcome's recap list loads it).
    void recapChunk().then((m) => (recapAsked = m?.labelButtons(amHost()) ?? ''));
  }
  /** RC4: the hint a guest gets after asking the host (from the chunk). */
  let recapAsked = '';
  setInterval(renderRecap, 20_000);
  // Card RC2 (owner, 21 Nov 2026): no nudges (late, end of queue, last time) any more: the recap never appears by
  // itself; ✨ shows after 2 h together. Card RC4 (owner, 23 Nov 2026): only the host starts it, for the whole room at
  // once; a guest's press asks the host (🙋); nobody watches this session's recap alone (earlier ones in the Profile
  // list still replay alone).
  function openRecapFlow(anchor: HTMLElement): void {
    recapOpenedFor = recapStatus?.since ?? null;
    renderRecap();
    // Pressed from ⋯ More / the phone (the Profile button itself is hidden): the hint goes to the error line.
    const hint = (text: string) => (anchor.getBoundingClientRect().width ? flashHint(anchor, text, 4000) : showError(() => text));
    if (recapStatus?.shown) return hint(t('error.recap_shown'));
    if (!recapReady()) return hint(t('error.recap_not_ready'));
    if (amHost()) {
      send({ t: 'recap-show' });
      return;
    }
    send({ t: 'recap-ask' });
    hint(recapAsked);
  }
  for (const sel of ['#dock-recap', '#shorts-recap', '#recap-open']) $(sel).addEventListener('click', (event) => openRecapFlow(event.currentTarget as HTMLElement));
  function playRecapAlone(recap: Recap): void {
    if (recapShowId) return;
    void recapChunk().then((m) => {
      if (!m || recapShowId) return;
      recapStage = m.playAlone($('.player-wrap'), recap, () => {
        recapStage = null;
        renderShorts();
      });
      renderShorts();
    });
  }
  /**
   * Card RC4: the show must reach everyone, whatever view they are in. The stage lives in the video's place, so that
   * place must be on screen: the film page leaves "Show the page" (and the film's own fullscreen), a game over the
   * video steps aside while it plays (`html.rc-showing`, recap.css), the Shorts view gives way (`renderShorts`).
   */
  function keepRecapInView(): void {
    if (!recapShowId) return;
    if (isShell) leavePeek();
    renderShorts();
  }
  function startRecapShow(show: RecapShow): void {
    if (recapShowId === show.id) return;
    recapShowId = show.id;
    renderRecap();
    void recapChunk().then((m) => {
      if (!m || recapShowId !== show.id) return;
      const by = members.find((x) => x.id === show.by);
      // RC4: the chunk keeps the stage on screen (`keep`) and plays from the server's time while `clock` is not synced.
      recapStage = m.playRecap($('.player-wrap'), {
        mode: 'room',
        show,
        now: () => clock.now(),
        synced: () => clock.synced,
        keep: keepRecapInView,
        host: amHost,
        byName: by ? displayName(by) : null,
        onBack: () => send({ t: 'recap-end' }),
        onClose: () => {
          recapStage = null;
          renderShorts();
          renderRecap();
        },
        // Card RC3: the group photo after the poster, drawn from the cameras this browser shows.
        photo: { room: () => roomSettings.name, people: () => members, me: () => myId, cams: () => seatCams, shell: isShell, send },
      });
      keepRecapInView();
    });
  }
  function endRecapShow(): void {
    if (!recapShowId) return;
    recapShowId = null;
    recapStage?.close();
  }
  // Card RC1: Test Lab `recap.show` (the host shows a recap now: the lab server skips the 30 min together and two
  // people) and `recap.state` (status, readiness, the stage's scene).
  lazyLabHooks('recap', labHooksFrom('recap'));
  $<HTMLInputElement>('#opt-loopall').addEventListener('change', (event) => {
    send({ t: 'settings', loopHostOnly: !(event.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('#opt-countdown').addEventListener('change', (event) => {
    send({ t: 'settings', countdown: (event.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('#opt-knock').addEventListener('change', (event) => {
    send({ t: 'settings', knock: (event.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('#opt-noreactions').addEventListener('change', (event) => {
    send({ t: 'settings', noReactions: (event.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('#opt-livehost').addEventListener('change', (event) => {
    send({ t: 'settings', liveHostOnly: (event.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('#opt-feedhost').addEventListener('change', (event) => {
    send({ t: 'settings', feedHostOnly: (event.target as HTMLInputElement).checked });
  });
  $('#opt-clear-stickers').addEventListener('click', () => {
    void confirmDialog({ icon: '🖼️', title: t('settings.clearStickers'), text: t('settings.clearStickers.confirm'), yes: t('settings.clearStickers.btn'), danger: true, destructive: true }).then((yes) => {
      if (yes) send({ t: 'sticker-clear' });
    });
  });
  $<HTMLSelectElement>('#opt-reactiongap').addEventListener('change', (event) => {
    const gap = Number((event.target as HTMLSelectElement).value);
    if ((REACTION_GAPS as readonly number[]).includes(gap)) send({ t: 'settings', reactionGap: gap as ReactionGap });
  });
  // Odayı kaydet: isim zorunlu. Kayıtlıyken aynı kutu adı değiştirir.
  $<HTMLFormElement>('#save-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = cleanRoomName($<HTMLInputElement>('#save-name').value);
    if (!name) {
      $<HTMLInputElement>('#save-name').focus();
      return;
    }
    send({ t: 'settings', saved: true, name });
  });
  $('#save-off').addEventListener('click', () => {
    void confirmDialog({ icon: '🗑️', title: t('saveOffTitle'), text: t('saveOffConfirm'), yes: t('saveOffYes'), danger: true, destructive: true }).then((yes) => yes && send({ t: 'settings', saved: false }));
  });
  $<HTMLInputElement>('#opt-autonext').addEventListener('change', (event) => {
    send({ t: 'settings', autoNext: (event.target as HTMLInputElement).checked });
  });
  $<HTMLInputElement>('#opt-lockqueue').addEventListener('change', (event) => {
    send({ t: 'settings', lockQueue: (event.target as HTMLInputElement).checked });
  });
  $('#opt-start-set').addEventListener('click', () => {
    const value = $<HTMLInputElement>('#opt-start').value;
    scheduleAt(value ? new Date(value).getTime() : NaN);
  });
  // Quick choices: in 15 / 30 / 60 minutes (rounded to the next 5 minutes) or tonight at 21:00 (tomorrow if past).
  $('#schedule-chips').addEventListener('click', (event) => {
    const chip = (event.target as Element).closest<HTMLButtonElement>('.chip');
    if (!chip) return;
    const step = 5 * 60_000;
    if (chip.dataset.in) {
      scheduleAt(Math.ceil((Date.now() + Number(chip.dataset.in) * 60_000) / step) * step);
      return;
    }
    const at = new Date();
    at.setHours(Number(chip.dataset.at), 0, 0, 0);
    if (at.getTime() <= Date.now() + 60_000) at.setDate(at.getDate() + 1);
    scheduleAt(at.getTime());
  });
  $('#opt-start-clear').addEventListener('click', () => {
    send({ t: 'settings', startsAt: null });
    $('#schedule-now').hidden = true;
  });
  // Copies an invite that says when the film starts (the slogan the owner chose + the time + the link).
  $('#schedule-invite').addEventListener('click', async () => {
    const at = roomSettings.startsAt;
    if (at === undefined) return;
    const text = t('schedule.inviteText', { time: scheduleTime(at), url: inviteUrl() });
    const button = $<HTMLButtonElement>('#schedule-invite');
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = t('copied');
      setTimeout(() => (button.textContent = t('schedule.invite')), 1500);
    } catch {
      void copyTextDialog(t('invite'), text);
    }
  });
  $<HTMLInputElement>('#opt-wait').addEventListener('change', (event) => {
    send({ t: 'settings', waitForAll: (event.target as HTMLInputElement).checked });
  });

  /** Oda hareketlerini sohbete gri satır olarak yazar (varsayılan gizli; sohbetteki düğmeyle görünür). */
  function addActivity(text: () => string): void {
    chat.system(text);
  }

  function renderStatus(): void {
    statusEl.hidden = false;
    statusEl.dataset.status = status;
    statusEl.textContent = t(`status.${status}`);
    // Bağlantı koptuysa yenile düğmesi dikkat çeksin.
    reconnectEl.hidden = false;
    reconnectEl.classList.toggle('attention', status === 'reconnecting' || status === 'closed');
    // Odada üst çubukta sadece oda adının noktası: yeşil bağlı, sarı bağlanıyor, kırmızı koptu; bağlı değilken yanında
    // kısa yazı. Noktaya basınca yeniden bağlanır.
    const text = t(`status.${status}`);
    roomTitleDot.dataset.status = status;
    roomTitleDot.title = `${text} · ${t('reconnect')}`;
    roomTitleDot.setAttribute('aria-label', roomTitleDot.title);
    roomTitleStatus.textContent = status === 'open' ? '' : text;
  }

  // Sayfadan çıkarken (film sayfasına gidiş, odaya dönüş) bağlantıyı hemen kapat: tarayıcı sayfayı
  // önbellekte açık tutarsa kişi odada bir süre iki kez görünüyordu. Geri gelinirse sayfa yenilenir.
  addEventListener('pagehide', () => {
    // R18: only a room I was really in becomes "Continue where you left off".
    if (joinedOnce) rememberRoom();
    wakeLock.release();
    voice.leave();
    live.leave();
    connection.close();
  });

  // ---- Bağlantıyı yenile (sağ üst ⟳): kopma ya da takılma için, sayfayı yenilemeden. ----
  function reconnectNow(): void {
    if (!$('#kicked').hidden) return;
    reconnectEl.classList.add('spin');
    roomTitleDot.classList.add('spin');
    setTimeout(() => {
      reconnectEl.classList.remove('spin');
      roomTitleDot.classList.remove('spin');
    }, 700);
    connection.reconnect();
  }
  reconnectEl.onclick = reconnectNow;
  roomTitleDot.addEventListener('click', reconnectNow);

  /** `onPlayer` (QA4): the player itself failed, so the line shows on the player (not in the chat column). */
  function showError(text: (() => string) | null, onPlayer = playerErrorEl.classList.contains('on-player') && text !== null && text === errorText): void {
    errorText = text;
    playerErrorEl.hidden = text === null;
    playerErrorEl.textContent = text?.() ?? '';
    playerErrorEl.classList.toggle('on-player', text !== null && onPlayer);
    if (text && onPlayer) drawFault();
  }

  function renderLabels(): void {
    const label = (element: HTMLElement, text: string) => {
      element.title = text;
      element.setAttribute('aria-label', text);
    };
    label(fullscreenEl, t('fullscreen'));
    label($('#fs-play'), t('playPause'));
    label($('#fs-skip'), t('skip'));
    label($('#fs-pin'), t('pinHint'));
    label($('#pin-btn'), t('pinHint'));
    label($('#fs-exit'), t('exitFullscreen'));
    label($('#fs-speed'), t('speed'));
    label($('#chat-send'), t('send'));
  }

  window.addEventListener('langchange', () => {
    renderStatus();
    renderMembers();
    renderLabels();
    queue.render();
    chat.render();
    reactions.relabel();
    seats.render();
    renderShorts();
    showError(errorText);
    // Davet düğmesinin yazısı ("Kopyala" / telefonda "Paylaş") kendi dinleyicisinde yenilenir.
  });

  renderStatus();
  renderMembers();
  renderLabels();
  queue.set([]);
  chat.set([]);

  // Sadece geliştirme modunda: tarayıcı konsolundan senkronu incelemek için.
  if (import.meta.env.DEV) {
    Object.assign(window, { __swm: { engine, clock, player: () => current?.player ?? null, film: () => film } });
  }
}
