// Sadece Moviemigo sitesinin kendi sayfasında (üst çerçeve) çalışır.
// 1) Siteye "eklenti kurulu, kabuğu biliyor" der (data-swm-extension / data-swm-shell).
// 2) Sitenin ayarlarını eklentinin deposuyla eşitler (isim, avatar, tema, dil, kalıcı kimlik,
//    kayıtlı odalar…): film sitesinin üstündeki katmanda da aynı ayarlar geçerli olsun.
// 3) When the site says "go to the room's film page", passes it to the background, which opens the film in a new tab
//    beside the room's tab with the room's layer (shell) over it (the tab model, cards ALT1 / ALT3).

import { coverMark } from './cover-key.ts';
import { ALT_VOICE_COMMANDS, cleanAltVoice, EXT_COMPAT, EXT_SOURCE, SHELL_VERSION, SITE_SOURCE, type ExtToSite, type StoreEntries } from '@swm/shared/shell';
import { cleanFilmCamSignal } from '@swm/shared/film-cam';
import { EXT_KIND } from './config.ts';
import { BRIDGE_PORT_NAME, type BridgeWorld, type ShellPortMessage, type ShellPortReply, type SiteGoMessage } from './messages.ts';
import { fromStore, mergeStore, readStore } from './store-client.ts';

// Card EXT-FIX3: the background asks this before it adds the bridge to an open tab: a second one in the same page would
// answer the site twice, and the room says "Two Moviemigo extensions are on". False once this copy is cut off from its
// extension (removed and installed again).
(globalThis as BridgeWorld).swmBridge = () => !!chrome.runtime?.id;

document.documentElement.dataset.swmExtension = chrome.runtime.getManifest().version;
document.documentElement.dataset.swmShell = SHELL_VERSION;
// Card EXT9-1b: the contract number and where it was installed from (the site words "update" by them).
document.documentElement.dataset.swmCompat = String(EXT_COMPAT);
if (fromStore()) document.documentElement.dataset.swmStore = '1';
// Cards ALT1 / ALT3: which kind of extension this is ('tab': the film opens in its own tab; older builds said 'overlay'
// or nothing).
document.documentElement.dataset.swmKind = EXT_KIND;

function toSite(message: ExtToSite | { type: 'going'; ok: boolean }): void {
  window.postMessage({ source: EXT_SOURCE, ...message }, location.origin);
}

// ---- Cards ALT1 / ALT3: the room tab talks to the film's tab ----
// Since ALT2 the film tab's own layer plays the film; this port only carries the film tab's open / closed state,
// "show / close" and voice. Reconnects if Chrome stops the background; the last voice state is sent again. (Tab-model
// review: the room page's film state and clock were still sent here and dropped by the background; no longer sent.)
let altPort: chrome.runtime.Port | null = null;
const altLast: { voice?: ShellPortMessage } = {};
/** The film tab's last open / closed state, said again when the room page asks (`film-ask`). */
let lastFilm: ExtToSite | null = null;

function altConnect(): void {
  if (altPort) return;
  try {
    altPort = chrome.runtime.connect({ name: BRIDGE_PORT_NAME });
  } catch {
    return;
  }
  altPort.onMessage.addListener((message: ShellPortReply) => {
    if (message.type === 'film') {
      lastFilm = message;
      toSite(message);
    }
    // Card ALT2: a voice button in the film window: the room's voice (here) does it.
    else if (message.type === 'voice-cmd' && ALT_VOICE_COMMANDS.includes(message.cmd)) toSite({ type: 'voice-cmd', cmd: message.cmd });
    // Card CAM-FILM: the film tab's overlay answers the cameras link.
    else if (message.type === 'cam-film') {
      const signal = cleanFilmCamSignal(message.signal);
      if (signal) toSite({ type: 'cam-film', signal });
    }
  });
  altPort.onDisconnect.addListener(() => {
    altPort = null;
    setTimeout(altConnect, 500);
  });
  for (const message of [{ type: 'hello' } as ShellPortMessage, altLast.voice]) if (message) altPort.postMessage(message);
}

function altSend(message: ShellPortMessage): void {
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
    voice?: unknown;
    signal?: unknown;
  } | null;
  if (data?.source !== SITE_SOURCE) return;
  switch (data.type) {
    case 'store-hello':
      void readStore().then((entries) => entries && toSite({ type: 'store', entries }));
      break;
    case 'store-push':
      if (data.entries) void mergeStore(data.entries);
      break;
    case 'go': {
      if (typeof data.roomId !== 'string' || typeof data.url !== 'string') return;
      let cover: string | undefined;
      try {
        cover = coverMark(new URL(data.url).origin);
      } catch {
        // Not an address: the background refuses it anyway.
      }
      const message: SiteGoMessage = { type: 'site-go', roomId: data.roomId, url: data.url, ...(cover ? { cover } : {}) };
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
    case 'film-ask':
      if (lastFilm) toSite(lastFilm);
      else altConnect();
      break;
    case 'film-show':
    case 'film-close':
    case 'room-show':
      altSend({ type: data.type });
      break;
    case 'voice-state': {
      // Card ALT2: my voice changed here: the film window's overlay shows it.
      const voice = cleanAltVoice(data.voice);
      if (voice) altSend({ type: 'alt-voice', voice });
      break;
    }
    case 'cam-film': {
      // Card CAM-FILM: the friends' cameras link, for the film tab's overlay (never kept: each side starts it again).
      const signal = cleanFilmCamSignal(data.signal);
      if (signal) altSend({ type: 'cam-film', signal });
      break;
    }
  }
});
