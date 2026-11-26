// Sadece Seatlit sitesinin kendi sayfasında (üst çerçeve) çalışır.
// 1) Siteye "eklenti kurulu, kabuğu biliyor" der (data-swm-extension / data-swm-shell).
// 2) Sitenin ayarlarını eklentinin deposuyla eşitler (isim, avatar, tema, dil, kalıcı kimlik,
//    kayıtlı odalar…): film sitesinin üstündeki katmanda da aynı ayarlar geçerli olsun.
// 3) Site "bu sekme odadaki film sayfasına gitsin" derse arka plana iletir; arka plan sekmeyi
//    götürür ve film sayfasında odanın katmanını (kabuk) açar.

import { ALT_VOICE_COMMANDS, cleanAltVoice, EXT_COMPAT, EXT_SOURCE, SHELL_VERSION, SITE_SOURCE, type ExtToSite, type StoreEntries } from '@swm/shared/shell';
import { ALT, EXT_KIND } from './config.ts';
import { BRIDGE_PORT_NAME, type ShellPortMessage, type ShellPortReply, type SiteGoMessage } from './messages.ts';
import { fromStore, mergeStore, readStore } from './store.ts';

document.documentElement.dataset.swmExtension = chrome.runtime.getManifest().version;
document.documentElement.dataset.swmShell = SHELL_VERSION;
// Card EXT9-1b: the contract number and where it was installed from (the site words "update" by them).
document.documentElement.dataset.swmCompat = String(EXT_COMPAT);
if (fromStore()) document.documentElement.dataset.swmStore = '1';
// Card ALT1: which kind of extension this is ('overlay' = the normal one; 'window' / 'tab' = the Alt 1 / Alt 2 builds).
document.documentElement.dataset.swmKind = EXT_KIND;

function toSite(message: ExtToSite | { type: 'going'; ok: boolean }): void {
  window.postMessage({ source: EXT_SOURCE, ...message }, location.origin);
}

// ---- Card ALT1: the room tab talks to the film's window / tab (Alt 1 / Alt 2 builds only) ----
// The room page plays the film like the overlay does (players/shell.ts): its state and clock go to the film's frames
// through the background, the film's engine messages and status come back here. Reconnects if Chrome stops the
// background; the last state and clock are sent again.
let altPort: chrome.runtime.Port | null = null;
const altLast: { state?: ShellPortMessage; clock?: ShellPortMessage; voice?: ShellPortMessage } = {};

function altConnect(): void {
  if (!ALT || altPort) return;
  try {
    altPort = chrome.runtime.connect({ name: BRIDGE_PORT_NAME });
  } catch {
    return;
  }
  altPort.onMessage.addListener((message: ShellPortReply) => {
    if (message.type === 'reply' || message.type === 'video' || message.type === 'film') toSite(message);
    // Card ALT2: a voice button in the film window: the room's voice (here) does it.
    else if (message.type === 'voice-cmd' && ALT_VOICE_COMMANDS.includes(message.cmd)) toSite({ type: 'voice-cmd', cmd: message.cmd });
  });
  altPort.onDisconnect.addListener(() => {
    altPort = null;
    setTimeout(altConnect, 500);
  });
  for (const message of [{ type: 'hello' } as ShellPortMessage, altLast.state, altLast.clock, altLast.voice]) if (message) altPort.postMessage(message);
}

function altSend(message: ShellPortMessage): void {
  if (message.type === 'embed' && message.request.type === 'state') altLast.state = message;
  if (message.type === 'embed' && message.request.type === 'clock') altLast.clock = message;
  if (message.type === 'alt-voice') altLast.voice = message;
  altConnect();
  try {
    altPort?.postMessage(message);
  } catch {
    altPort = null;
  }
}
altConnect();

addEventListener('message', (event: MessageEvent) => {
  // Sadece sitenin kendi sayfasından gelen mesajlar.
  if (event.source !== window || event.origin !== location.origin) return;
  const data = event.data as {
    source?: string;
    type?: string;
    entries?: StoreEntries;
    roomId?: unknown;
    url?: unknown;
    name?: unknown;
    request?: { type?: unknown };
    voice?: unknown;
  } | null;
  if (data?.source !== SITE_SOURCE) return;
  switch (data.type) {
    case 'store-hello':
      void readStore().then((entries) => toSite({ type: 'store', entries }));
      break;
    case 'store-push':
      if (data.entries) void mergeStore(data.entries);
      break;
    case 'go': {
      if (typeof data.roomId !== 'string' || typeof data.url !== 'string') return;
      const message: SiteGoMessage = { type: 'site-go', roomId: data.roomId, url: data.url };
      if (ALT && typeof data.name === 'string') message.name = data.name.slice(0, 60);
      // After the extension is updated/reloaded this script keeps running but is cut off from it:
      // sendMessage then throws synchronously. Always answer, so the site can ask for a page reload.
      try {
        void chrome.runtime
          .sendMessage(message)
          .then((reply: { ok?: boolean } | undefined) => toSite({ type: 'going', ok: reply?.ok === true }))
          .catch(() => toSite({ type: 'going', ok: false }));
      } catch {
        toSite({ type: 'going', ok: false });
      }
      break;
    }
    case 'embed':
      if (ALT && typeof data.request?.type === 'string' && ['state', 'clock', 'control', 'detach'].includes(data.request.type)) {
        altSend({ type: 'embed', request: data.request as never });
      }
      break;
    case 'film-show':
    case 'film-close':
    case 'room-show':
      if (ALT) altSend({ type: data.type });
      break;
    case 'voice-state': {
      // Card ALT2: my voice changed here: the film window's overlay shows it.
      const voice = ALT ? cleanAltVoice(data.voice) : null;
      if (voice) altSend({ type: 'alt-voice', voice });
      break;
    }
  }
});
