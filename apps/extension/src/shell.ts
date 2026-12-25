// Kabuk sayfası (shell.html): film sayfasının içine eklentinin açtığı katman. İçinde sitenin
// oda sayfasını açar (sitemiz/r/ODA?shell=1) ve iki yöne mesaj taşır:
//   site ⇄ (postMessage, köken kontrollü) ⇄ bu sayfa ⇄ (port) ⇄ arka plan ⇄ film çerçeveleri
// Ayrıca sitenin ayarlarını (isim, avatar, tema, kayıtlı odalar…) eklentinin deposundan verir ve
// değişenleri oraya yazar: film sitesinin içindeki sitemizin kendi deposu ana siteden ayrıdır.
//
// Film sitesinin kendi betikleri bu sayfanın içine erişemez (eklenti kökeni).

import { ROOM_ID_PATTERN } from '@swm/shared/protocol';
import { ALT_VOICE_COMMANDS, EXT_COMPAT, EXT_SOURCE, SITE_SOURCE, type ExtToSite, type SiteToExt, type StoreEntries } from '@swm/shared/shell';
import { cleanFilmCamSignal } from '@swm/shared/film-cam';
import { SITE_URL } from './config.ts';
import { SHELL_KEY_SOURCE, SHELL_PORT_NAME, type ShellPortMessage, type ShellPortReply } from './messages.ts';
import { fromStore, mergeStore, readStore } from './store-client.ts';

const SITE_ORIGIN = new URL(SITE_URL).origin;

/**
 * Sitemiz sadece arka plan "bu sekme şu odada" deyince açılır. Oda kimliği adreste durmaz: başka bir sayfa
 * shell.html'i gizlice gömerse kullanıcı onun odasına isim/avatarıyla girmesin; film sitesi de kimliği okuyamasın.
 */
let frame: HTMLIFrameElement | null = null;
/**
 * SEC8-4 (review 8 R8-4): the room this overlay was opened for and its one-time token. A top page may navigate any
 * frame nested in it, this overlay's inner frame too: the film page could load another room of our site in it
 * (`/r/<theirs>?shell=1`) and get the person's settings. The token travels in the fragment (no other page can read it,
 * it is never sent to a server); the site sends it and its room with every message, and anything else makes us drop
 * the frame and open a fresh one. The site in shell mode refuses to run without a token and connects only after our
 * `store` answer (`apps/web/src/storage.ts`).
 */
let siteRoom = '';
let token = '';
/** A message with the right token came from the frame's current document (reset at each load, see `watch`). */
let bound = false;
let watchTimer: ReturnType<typeof setTimeout> | undefined;
/** How long a newly loaded document in the frame has to answer `ping` before the frame is opened again. */
const PONG_MS = 4000;

function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function openSite(roomId: string): void {
  if (frame || !ROOM_ID_PATTERN.test(roomId)) return;
  siteRoom = roomId;
  token = newToken();
  bound = false;
  const next = document.createElement('iframe');
  frame = next;
  // Cards ALT2 / ALT3: the room also stays in its own tab: `alt=1` tells the site (voice is that tab's, "🏠 Show room"
  // instead of "Back to the room", the side panel without games).
  next.src = `${SITE_URL}/r/${roomId}?shell=1&alt=1#swm=${token}`;
  next.allow = 'autoplay; clipboard-write';
  next.title = chrome.runtime.getManifest().short_name ?? 'Moviemigo';
  // Every load is a new document: it must prove it is ours (a `pong` with the token) or the frame is opened again.
  next.addEventListener('load', () => {
    if (frame !== next) return;
    bound = false;
    toSite({ type: 'ping' });
    clearTimeout(watchTimer);
    watchTimer = setTimeout(() => {
      if (frame === next && !bound) reopenSite();
    }, PONG_MS);
  });
  document.body.append(next);
}

/** SEC8-4: the frame holds something that isn't our room page with our token: a new frame, a new token. */
function reopenSite(): void {
  clearTimeout(watchTimer);
  const room = siteRoom;
  frame?.remove();
  frame = null;
  document.documentElement.classList.remove('ready');
  if (room) openSite(room);
}

function toSite(message: ExtToSite): void {
  // Before the current document proved itself only the `ping` and the `store` answer go (both are safe to lose).
  if (!bound && message.type !== 'ping' && message.type !== 'store') return;
  frame?.contentWindow?.postMessage({ source: EXT_SOURCE, ...message }, SITE_ORIGIN);
}

// ---- Arka planla bağlantı (kopunca yeniden kurulur, son durum tekrar yollanır) ----
let port: chrome.runtime.Port | null = null;
/** SEC8-4 (review 8 R8-7): the nonce the content script that made this overlay gave us; no nonce, no port. */
let nonce = '';
/** Card EXT-REVIEW (C3): the nonce the last port was opened with (each works once; a used one is never tried again). */
let usedNonce = '';
const last: { state?: ShellPortMessage; clock?: ShellPortMessage; layout?: ShellPortMessage } = {};
/** Arka plandan gelen son sayfa adresi / video durumu: site hazır olmadan geldiyse sonra tekrar verilir. */
const latest: Partial<Record<'page' | 'video' | 'fullscreen' | 'voice-state', Exclude<ShellPortReply, { type: 'room' }>>> = {};

function connect(): void {
  if (port || !nonce || nonce === usedNonce) return;
  usedNonce = nonce;
  try {
    port = chrome.runtime.connect({ name: SHELL_PORT_NAME });
  } catch {
    // Eklenti güncellendi/kaldırıldı.
    return;
  }
  port.onMessage.addListener((message: ShellPortReply) => {
    if (message.type === 'room') {
      openSite(message.roomId);
      return;
    }
    // Card ALT2: `voice-state` too (it can come before the site listens).
    if (message.type === 'page' || message.type === 'video' || message.type === 'fullscreen' || message.type === 'voice-state') latest[message.type] = message;
    toSite(message);
  });
  const mine = port;
  // Card EXT-REVIEW (C3): each nonce works once, so a retry with the same one is always refused (it looped every 500 ms,
  // waking the background each time). The content script gives a new nonce when the background asks it to: after a
  // restart (its top frame reconnects) or when this port dropped while the background stayed up.
  port.onDisconnect.addListener(() => {
    if (port !== mine) return;
    port = null;
    // A newer nonce came meanwhile: connect with it now.
    connect();
  });
  for (const message of [{ type: 'hello', nonce } as ShellPortMessage, last.state, last.clock, last.layout]) if (message) port.postMessage(message);
}

// SEC8-4: the nonce comes only from the page that holds this overlay (our content script there; it sends again after the
// background restarted). A page that framed its own copy of shell.html doesn't know it, so its copy never connects.
addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window.parent || window.parent === window) return;
  const data = event.data as { source?: unknown; nonce?: unknown } | null;
  if (data?.source !== SHELL_KEY_SOURCE || typeof data.nonce !== 'string' || data.nonce.length < 16 || data.nonce.length > 64) return;
  if (data.nonce === nonce) return;
  nonce = data.nonce;
  // Card EXT-REVIEW (C3): a live port stays (a new nonce comes after a restart or a dropped port, when there is none);
  // if the old port is still closing, its disconnect connects with this nonce.
  connect();
});

function toBackground(message: ShellPortMessage): void {
  if (message.type === 'embed') {
    if (message.request.type === 'state') last.state = message;
    else if (message.request.type === 'clock') last.clock = message;
    // Card EXT-REVIEW (C2): the room left the film: a reconnect must not send its old state again (the film played on
    // in the film tab while the room watched something else).
    else if (message.request.type === 'detach') {
      delete last.state;
      delete last.clock;
    }
  } else if (message.type === 'layout') {
    last.layout = message;
  }
  try {
    port?.postMessage(message);
  } catch {
    port = null;
  }
}

addEventListener('message', (event: MessageEvent) => {
  // Sadece içimizdeki sitemizden gelenler.
  if (!frame || event.source !== frame.contentWindow) return;
  const data = event.data as (SiteToExt & { source?: string; token?: unknown; room?: unknown }) | null;
  // SEC8-4: our room page with our token and our room, or the frame was taken somewhere else: open it again.
  if (event.origin !== SITE_ORIGIN || data?.source !== SITE_SOURCE || data.token !== token || data.room !== siteRoom) {
    if (event.origin !== SITE_ORIGIN || data?.source === SITE_SOURCE) reopenSite();
    return;
  }
  if (typeof data.type !== 'string') return;
  if (!bound) {
    bound = true;
    clearTimeout(watchTimer);
  }
  switch (data.type) {
    case 'pong':
      break;
    case 'store-hello':
      void readStore().then((entries) => entries && toSite({ type: 'store', entries }));
      break;
    case 'shell-ready':
      // Site çizildi: yüklenirken film sayfasını örten zemin kalkar (deliğin içindeki mesajlar saydam görünsün).
      document.documentElement.classList.add('ready');
      // Bu eklenti katmanda neleri destekliyor (eski eklentide bu mesaj yok: site sesi kapalı tutar).
      toSite({ type: 'caps', voice: true, cam: true, version: chrome.runtime.getManifest().version, compat: EXT_COMPAT, store: fromStore() });
      for (const message of [latest.page, latest.video, latest.fullscreen, latest['voice-state']]) if (message) toSite(message);
      break;
    case 'store-push':
      void mergeStore(data.entries as StoreEntries);
      break;
    case 'embed':
      if (data.request && ['state', 'clock', 'control', 'detach'].includes(data.request.type)) toBackground({ type: 'embed', request: data.request });
      break;
    case 'layout':
      toBackground({ type: 'layout', layout: data.layout });
      break;
    case 'navigate':
      if (typeof data.url === 'string') toBackground({ type: 'navigate', url: data.url });
      break;
    case 'fullscreen':
      toBackground({ type: 'fullscreen', on: data.on === true });
      break;
    case 'pick':
      toBackground({ type: 'pick', on: data.on === true });
      break;
    case 'open-ok':
      toBackground({ type: 'open-ok' });
      break;
    case 'reopen':
      if (typeof data.url === 'string') toBackground({ type: 'reopen', url: data.url });
      break;
    case 'room-show':
      toBackground({ type: 'room-show' });
      break;
    case 'voice-cmd':
      if (ALT_VOICE_COMMANDS.includes(data.cmd)) toBackground({ type: 'voice-cmd', cmd: data.cmd });
      break;
    case 'cam-film': {
      // Card CAM-FILM: the overlay's side of the friends' cameras link, for the room tab.
      const signal = cleanFilmCamSignal(data.signal);
      if (signal) toBackground({ type: 'cam-film', signal });
      break;
    }
  }
});

// Arka plana bağlan (SEC8-4: as soon as the content script gave the nonce): oda kimliği oradan gelir (sayfa adresi ve
// "video var mı" da; site hazır olunca `shell-ready` ile tekrar verilir).
connect();
