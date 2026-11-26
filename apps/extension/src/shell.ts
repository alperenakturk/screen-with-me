// Kabuk sayfası (shell.html): film sayfasının içine eklentinin açtığı katman. İçinde sitenin
// oda sayfasını açar (sitemiz/r/ODA?shell=1) ve iki yöne mesaj taşır:
//   site ⇄ (postMessage, köken kontrollü) ⇄ bu sayfa ⇄ (port) ⇄ arka plan ⇄ film çerçeveleri
// Ayrıca sitenin ayarlarını (isim, avatar, tema, kayıtlı odalar…) eklentinin deposundan verir ve
// değişenleri oraya yazar: film sitesinin içindeki sitemizin kendi deposu ana siteden ayrıdır.
//
// Film sitesinin kendi betikleri bu sayfanın içine erişemez (eklenti kökeni).

import { ROOM_ID_PATTERN } from '@swm/shared/protocol';
import { ALT_VOICE_COMMANDS, EXT_COMPAT, EXT_SOURCE, SITE_SOURCE, type ExtToSite, type SiteToExt, type StoreEntries } from '@swm/shared/shell';
import { ALT, SITE_URL } from './config.ts';
import { SHELL_PORT_NAME, type ShellPortMessage, type ShellPortReply } from './messages.ts';
import { fromStore, mergeStore, readStore } from './store.ts';

const SITE_ORIGIN = new URL(SITE_URL).origin;

/**
 * Sitemiz sadece arka plan "bu sekme şu odada" deyince açılır. Oda kimliği adreste durmaz: başka bir sayfa
 * shell.html'i gizlice gömerse kullanıcı onun odasına isim/avatarıyla girmesin; film sitesi de kimliği okuyamasın.
 */
let frame: HTMLIFrameElement | null = null;
function openSite(roomId: string): void {
  if (frame || !ROOM_ID_PATTERN.test(roomId)) return;
  frame = document.createElement('iframe');
  // Card ALT2: in the Alt builds the room also stays in its own tab: `alt=1` tells the site (voice is that tab's,
  // "🏠 Show room" instead of "Back to the room").
  frame.src = `${SITE_URL}/r/${roomId}?shell=1${ALT ? '&alt=1' : ''}`;
  frame.allow = 'autoplay; clipboard-write';
  frame.title = 'Seatlit';
  document.body.append(frame);
}

function toSite(message: ExtToSite): void {
  frame?.contentWindow?.postMessage({ source: EXT_SOURCE, ...message }, SITE_ORIGIN);
}

// ---- Arka planla bağlantı (kopunca yeniden kurulur, son durum tekrar yollanır) ----
let port: chrome.runtime.Port | null = null;
const last: { state?: ShellPortMessage; clock?: ShellPortMessage; layout?: ShellPortMessage } = {};
/** Arka plandan gelen son sayfa adresi / video durumu: site hazır olmadan geldiyse sonra tekrar verilir. */
const latest: Partial<Record<'page' | 'video' | 'fullscreen' | 'voice-state', Exclude<ShellPortReply, { type: 'room' }>>> = {};

function connect(): void {
  if (port) return;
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
  port.onDisconnect.addListener(() => {
    port = null;
    setTimeout(connect, 500);
  });
  for (const message of [{ type: 'hello' } as ShellPortMessage, last.state, last.clock, last.layout]) if (message) port.postMessage(message);
}

function toBackground(message: ShellPortMessage): void {
  if (message.type === 'embed') {
    if (message.request.type === 'state') last.state = message;
    else if (message.request.type === 'clock') last.clock = message;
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
  if (!frame || event.source !== frame.contentWindow || event.origin !== SITE_ORIGIN) return;
  const data = event.data as (SiteToExt & { source?: string }) | null;
  if (data?.source !== SITE_SOURCE || typeof data.type !== 'string') return;
  switch (data.type) {
    case 'store-hello':
      void readStore().then((entries) => toSite({ type: 'store', entries }));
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
    case 'voice':
      if (data.msg && typeof data.msg === 'object' && typeof (data.msg as { op?: unknown }).op === 'string') toBackground({ type: 'voice', msg: data.msg });
      break;
    case 'reopen':
      if (typeof data.url === 'string') toBackground({ type: 'reopen', url: data.url });
      break;
    case 'room-show':
      if (ALT) toBackground({ type: 'room-show' });
      break;
    case 'voice-cmd':
      if (ALT && ALT_VOICE_COMMANDS.includes(data.cmd)) toBackground({ type: 'voice-cmd', cmd: data.cmd });
      break;
  }
});

// Arka plana hemen bağlan: oda kimliği oradan gelir (sayfa adresi ve "video var mı" da; site hazır olunca
// `shell-ready` ile tekrar verilir).
connect();
