// Eklentinin arka planı (service worker). Eklentinin kendi oda bağlantısı yok: odayı her
// zaman site tutar. Odada bir web sayfası (film) açılınca site sekmeyi o sayfaya göndertir;
// film sayfasında eklenti sitenin oda sayfasını tam ekran bir katman (kabuk) olarak açar ve
// videoyu katmandaki deliğe yerleştirir. Arka plan burada sadece aracıdır:
//
//   site (kabukta) ⇄ shell.html ⇄ arka plan ⇄ film sekmesindeki çerçeveler
//
// Chrome bu betiği boştayken kapatabilir; hangi sekmenin kabuklu olduğu chrome.storage.session'da
// saklanır, bağlantılar (shell.html ve çerçeveler) kopunca kendileri yeniden bağlanır.

import { cleanPttCode, isForwardedKey, isRelayable, type EmbedReply } from '@swm/shared/embed';
import { ROOM_ID_PATTERN, type PlaybackState } from '@swm/shared/protocol';
import { ALT_VOICE_COMMANDS, cleanAltVoice, cleanLayout, type AltVoice, type ShellLayout } from '@swm/shared/shell';
import { ALT, isSiteOrigin, sitePatterns } from './config.ts';
import { readValue } from './store.ts';
import {
  BRIDGE_PORT_NAME,
  MIC_RESULT,
  PORT_NAME,
  PROBE,
  SESSIONS_KEY,
  SHELL_PORT_NAME,
  VOICE_PORT_NAME,
  type BackgroundMessage,
  type FrameMessage,
  type OffscreenIn,
  type OffscreenOut,
  type ShellPortMessage,
  type ShellPortReply,
  type SiteGoMessage,
} from './messages.ts';

// Sayfalardaki betikler "bir odada mıyım" diye buraya bakabilsin
// (sonradan yüklenen oynatıcı iframe'leri kendiliğinden bağlansın diye).
void chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' });

const SHELL_PAGE = chrome.runtime.getURL('shell.html');

interface Frame {
  port: chrome.runtime.Port;
  score: number;
  size?: string;
}

/** Kabuklu bir film sekmesi. */
interface Shell {
  tabId: number;
  roomId: string;
  /** shell.html ile bağlantı (sayfa yüklenirken ya da arka plan yeniden başlayınca bir süre yok). */
  port: chrome.runtime.Port | null;
  state: PlaybackState | null;
  offset: number;
  synced: boolean;
  /** Senkronun çalıştığı çerçeve (en iyi videolu). */
  activeFrame: number | null;
  activated: boolean;
  /** Sitenin son bildirdiği yerleşim (video bulunana kadar şerit). */
  layout: ShellLayout;
  /** Siteye en son "video var/yok" diye ne söylendi. */
  videoSent: boolean | null;
  /** Film sitesinin alan adı (ör. ornek.com): sekme başka bir siteye giderse katman kalkar. */
  site: string;
  /** Elle video seçimi açık: sonradan yüklenen çerçeveler de düğmelerini çizsin. */
  picking: boolean;
  /** Film sayfasına (oda görünümünde) en son tıklanan an: hemen ardından gelen başka site yönlendirmesi reklamdır. */
  lastClick: number;
  /** Bu ana kadar film sekmesinden açılan sekmeler kapatılmaz (site "bağlantı açıyorum" dedi, ya da "Geri aç"). */
  allowTabsUntil: number;
  /** Kapatılan reklam sekmelerinin adresleri ("Geri aç" sadece bunları açar). */
  closed: string[];
  /** Film sayfası reklam yönlendirmesiyle başka bir siteye gitti (film sitesine dönünce biter). */
  strayed: boolean;
  /**
   * Card EXT9-1: the address we sent this tab to (`site-go` / `navigate`) and, until this time, every address change
   * is that address still arriving (a film site that moved to a new address redirects, often to another site). The
   * overlay follows it instead of closing, and the site hears `via` so it knows this page is the room's page.
   */
  target: string | null;
  arrivingUntil: number;
  /**
   * Card STORE3 / SEC6-1 (R6-1): the page we arrived at finished loading (0 = not yet). From then on a hop to another
   * site is no longer "arriving" (a film site that moved redirects before it loads), and inside the arrival window a
   * hop without a click is the page's own scripted redirect (an ad): the strayed note, not a silent follow.
   */
  loadedAt: number;
  /** Where `target` landed (path compared, so the film site's own query / fragment changes keep it). */
  landed: string | null;
  /**
   * Card ALT1 (Alt 1 / Alt 2 builds): the room's own tab on our site. `port` is then that tab's site bridge, not a
   * shell.html; this shell's tab is the film's separate window / tab. `room` = the room's name for the film's bar.
   */
  roomTab: number | null;
  room: string;
  /** Card ALT2: the film's last play state (the layer's ▶ / ❚❚); null until its video is found. */
  altPaused: boolean | null;
}

/** Card EXT9-1: how long after we send a tab to an address its redirects still count as arriving there. */
const ARRIVE_MS = 15_000;

// Katman açılır açılmaz sayfanın tamamını kaplar (oda görünümü hemen gelsin); site deliği sonra bildirir.
const START: ShellLayout = { mode: 'open' };

/** Sekme → çerçeve → bağlantı ve video puanı. */
const frames = new Map<number, Map<number, Frame>>();
const shells = new Map<number, Shell>();

function newShell(tabId: number, roomId: string, site: string): Shell {
  return {
    tabId,
    roomId,
    port: null,
    state: null,
    offset: 0,
    synced: false,
    activeFrame: null,
    activated: false,
    layout: START,
    videoSent: null,
    site,
    picking: false,
    lastClick: 0,
    allowTabsUntil: 0,
    closed: [],
    strayed: false,
    target: null,
    arrivingUntil: 0,
    loadedAt: 0,
    landed: null,
    roomTab: null,
    room: '',
    altPaused: null,
  };
}

/** Same origin and path (query and fragment ignored). */
function samePathOf(a: string, b: string): boolean {
  try {
    const x = new URL(a);
    const y = new URL(b);
    return x.origin === y.origin && x.pathname === y.pathname;
  } catch {
    return false;
  }
}

/** Card EXT9-1: this tab is on its way to `url` (we sent it there): redirects that follow are part of arriving. */
function sendTo(shell: Shell, url: string): void {
  shell.target = url;
  shell.landed = null;
  shell.loadedAt = 0;
  shell.arrivingUntil = Date.now() + ARRIVE_MS;
}

/** Adresin "sitesi": alan adının son iki parçası (www.ornek.com ve izle.ornek.com aynı site). */
function siteOf(url: string): string {
  try {
    return new URL(url).hostname.split('.').slice(-2).join('.');
  } catch {
    return '';
  }
}

// ---- Kalıcılık ----

async function persist(): Promise<void> {
  const saved = [...shells.values()].map(({ tabId, roomId, site, target, landed, roomTab, room }) => ({ tabId, roomId, site, target, landed, roomTab, room }));
  await chrome.storage.session.set({ [SESSIONS_KEY]: saved });
}

async function restore(): Promise<void> {
  const { [SESSIONS_KEY]: saved } = await chrome.storage.session.get(SESSIONS_KEY);
  if (!Array.isArray(saved)) return;
  for (const entry of saved as { tabId?: unknown; roomId?: unknown; site?: unknown; target?: unknown; landed?: unknown; roomTab?: unknown; room?: unknown }[]) {
    if (typeof entry.tabId !== 'number' || typeof entry.roomId !== 'string') continue;
    const tab = await chrome.tabs.get(entry.tabId).catch(() => null);
    if (!tab) continue;
    const shell = newShell(entry.tabId, entry.roomId, typeof entry.site === 'string' ? entry.site : siteOf(tab.url ?? ''));
    if (typeof entry.target === 'string') shell.target = entry.target;
    if (typeof entry.landed === 'string') shell.landed = entry.landed;
    if (typeof entry.roomTab === 'number') shell.roomTab = entry.roomTab;
    if (typeof entry.room === 'string') shell.room = entry.room;
    shells.set(entry.tabId, shell);
  }
  if (shells.size !== saved.length) await persist();
}

const ready = restore();

// ---- Yardımcılar ----

function post(port: chrome.runtime.Port | null | undefined, message: BackgroundMessage | ShellPortReply): void {
  try {
    port?.postMessage(message);
  } catch {
    // Bağlantı kapanmış; kopma dinleyicisi temizler.
  }
}

function reply(shell: Shell, message: EmbedReply): void {
  post(shell.port, { type: 'reply', reply: message });
}

function probe(tabId: number): void {
  chrome.tabs.sendMessage(tabId, { type: PROBE }).catch(() => {});
}

function endShell(tabId: number): void {
  const ended = shells.get(tabId);
  if (!shells.delete(tabId)) return;
  // Card ALT1: the room tab hears that the film's window / tab is gone ("Open the film again").
  if (ALT && ended) post(ended.port, { type: 'film', open: false });
  // Sesli sohbet bu sekmedeyse biter (sitedeki odaya dönüldüyse site kendi sesini açar).
  toVoice({ type: 'end', tabId });
  // Film sayfasındaki çerçeveler uyusun (video aramayı, senkronu bıraksın, katman kalksın).
  for (const frame of frames.get(tabId)?.values() ?? []) post(frame.port, { type: 'idle' });
  void persist();
}

/** Çerçeveler arasından en iyi videoyu seçer; değişirse eskisini durdurup yenisini etkinleştirir. */
function chooseActive(shell: Shell): void {
  let best: number | null = null;
  let bestScore = 0;
  for (const [frameId, frame] of frames.get(shell.tabId) ?? []) {
    if (frame.score > bestScore) {
      best = frameId;
      bestScore = frame.score;
    }
  }
  if (best !== shell.activeFrame) {
    if (shell.activeFrame !== null) post(frames.get(shell.tabId)?.get(shell.activeFrame)?.port, { type: 'deactivate' });
    shell.activeFrame = best;
    shell.activated = false;
    pushState(shell);
    pushLayout(shell);
  }
  pushVideo(shell);
}

function pushState(shell: Shell): void {
  if (!shell.state || shell.activeFrame === null) return;
  const port = frames.get(shell.tabId)?.get(shell.activeFrame)?.port;
  if (!port) return;
  if (shell.activated) {
    post(port, { type: 'state', state: shell.state });
    return;
  }
  post(port, { type: 'activate', state: shell.state, offset: shell.offset, synced: shell.synced });
  shell.activated = true;
}

function activePort(shell: Shell): chrome.runtime.Port | null {
  if (shell.activeFrame === null || !shell.activated) return null;
  return frames.get(shell.tabId)?.get(shell.activeFrame)?.port ?? null;
}

/** Siteye "film sayfasında video var mı" (yoksa üstte şerit kalır, kullanıcı oynat'a basar). */
function pushVideo(shell: Shell): void {
  const found = shell.activeFrame !== null;
  if (shell.videoSent === found || !shell.port) return;
  shell.videoSent = found;
  post(shell.port, { type: 'video', found });
}

/** Yerleşimi tüm çerçevelere duyurur (üst çerçeve katmanı ve videoyu yerleştirir). */
function pushLayout(shell: Shell, only?: number): void {
  // Card ALT1: no overlay in the Alt builds, so no layout (the film page stays as it is).
  if (ALT) return;
  for (const [frameId, frame] of frames.get(shell.tabId) ?? []) {
    if (only !== undefined && frameId !== only) continue;
    post(frame.port, { type: 'shell-layout', layout: shell.layout, active: frameId === shell.activeFrame, fromSite: shell.layout !== START });
  }
}

async function pushPage(shell: Shell): Promise<void> {
  const tab = await chrome.tabs.get(shell.tabId).catch(() => null);
  if (!tab?.url) return;
  // Card EXT9-1: `via` = the address we sent the tab to, while it is still on the page that address landed on.
  const via = shell.target && shell.landed && samePathOf(tab.url, shell.landed) ? shell.target : null;
  post(shell.port, { type: 'page', url: tab.url, ...(shell.strayed ? { strayed: true } : {}), ...(via ? { via } : {}) });
}

// ---- Film çerçeveleri ----

async function handleFrame(tabId: number, frameId: number, port: chrome.runtime.Port, message: FrameMessage): Promise<void> {
  await ready;
  const frame = frames.get(tabId)?.get(frameId);
  if (!frame || frame.port !== port) return;
  const shell = shells.get(tabId);
  if (!shell) {
    // Bu sekmede oda yok: çerçeve boşuna video aramasın.
    post(port, { type: 'idle' });
    return;
  }
  switch (message.type) {
    case 'candidate':
      frame.score = message.score;
      frame.size = message.size;
      chooseActive(shell);
      break;
    case 'send':
      // Senkron motorunun mesajları (oynat/durdur/sar/hız/sıradaki/hazır): site kendi bağlantısından yollar.
      if (shell.activeFrame === frameId && isRelayable(message.message)) reply(shell, { type: 'send', message: message.message });
      break;
    case 'status':
      if (shell.activeFrame === frameId) {
        reply(shell, { type: 'status', status: message.status });
        if (ALT) {
          shell.altPaused = message.status.paused === true;
          post(frames.get(tabId)?.get(0)?.port, { type: 'alt-status', paused: shell.altPaused });
        }
      }
      break;
    case 'alt-home':
      if (ALT && frameId === 0) void altShowRoom(shell);
      break;
    case 'alt-close':
      if (ALT && frameId === 0) void chrome.tabs.remove(tabId).catch(() => {});
      break;
    case 'alt-toggle': {
      // Card ALT2: the layer's ▶ / ❚❚: the film's engine plays / pauses it like the person did, the room follows.
      if (!ALT || frameId !== 0) break;
      const film = activePort(shell);
      if (film) post(film, { type: 'control', control: { action: shell.altPaused === false ? 'pause' : 'play' } });
      break;
    }
    case 'alt-pick':
      // Card ALT2: the layer's 🎯 Pick the video: today's picker in every frame of the film's page.
      if (ALT && frameId === 0) setPicking(shell, message.on === true);
      break;
    case 'alt-voice-cmd':
      // Card ALT2: a voice button in the film window: the room tab's voice does it (one voice connection).
      if (ALT && frameId === 0 && ALT_VOICE_COMMANDS.includes(message.cmd)) post(shell.port, { type: 'voice-cmd', cmd: message.cmd });
      break;
    case 'key':
      // Odak film sayfasındayken basılan kısayollar (1–8 emoji, Enter mesaj, P pin) sitede işlensin.
      // Card PTT1: the push-to-talk key comes with its `code` (any key the site's layout named).
      if (typeof message.key !== 'string' || message.key.length > 32) break;
      if (message.ptt) {
        const code = cleanPttCode(message.code);
        if (code) reply(shell, { type: 'key', key: message.key, code, ...(message.up ? { up: true } : {}) });
      } else if (isForwardedKey(message.key)) reply(shell, { type: 'key', key: message.key, ...(message.up ? { up: true } : {}) });
      break;
    case 'fullscreen':
      reply(shell, { type: 'fullscreen' });
      break;
    case 'activity':
      if (message.click) shell.lastClick = Date.now();
      reply(shell, message.edge === undefined ? { type: 'activity' } : { type: 'activity', edge: message.edge });
      break;
    case 'hole':
      if (frameId === 0) post(shell.port, { type: 'hole' });
      break;
    case 'fullscreen-changed':
      if (frameId === 0) post(shell.port, { type: 'fullscreen', on: message.on });
      break;
    case 'picked':
      // Kullanıcı bu çerçevedeki videoyu seçti: başka çerçevedeki eski seçim düşer, düğmeler kalkar. Çerçeve seçilen
      // videoyu çok yüksek puanla bildirir (hemen ardından gelen `candidate`), etkin çerçeve o olur.
      if (!shell.picking) break;
      shell.picking = false;
      for (const [id, other] of frames.get(tabId) ?? []) post(other.port, id === frameId ? { type: 'pick', on: false } : { type: 'unpick' });
      post(shell.port, { type: 'picked' });
      if (ALT) post(frames.get(tabId)?.get(0)?.port, { type: 'alt-picking', on: false });
      break;
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== PORT_NAME) return;
  const tabId = port.sender?.tab?.id;
  const frameId = port.sender?.frameId ?? 0;
  if (tabId === undefined) {
    port.disconnect();
    return;
  }
  let tabFrames = frames.get(tabId);
  if (!tabFrames) frames.set(tabId, (tabFrames = new Map()));
  tabFrames.set(frameId, { port, score: 0 });

  // Bir çerçevenin mesajları sırayla işlenir.
  let queue = Promise.resolve();
  port.onMessage.addListener((message: FrameMessage) => {
    queue = queue.then(() => handleFrame(tabId, frameId, port, message)).catch(() => {});
  });
  port.onDisconnect.addListener(() => {
    const tabFrames = frames.get(tabId);
    if (tabFrames?.get(frameId)?.port === port) tabFrames.delete(frameId);
    const shell = shells.get(tabId);
    // Üst çerçeve gitti (sayfa değişti): yeni sayfada katman yine tam ekran başlar, video baştan aranır.
    if (shell && frameId === 0) shell.layout = START;
    if (shell && shell.activeFrame === frameId) {
      shell.activeFrame = null;
      chooseActive(shell);
    }
  });

  void ready.then(() => {
    const shell = shells.get(tabId);
    if (!shell) return;
    // Card ALT1: the film plays in its own window / tab, as the film site made it: no overlay, no fullscreen guard,
    // only the small bar in the top frame.
    if (ALT) {
      if (frameId === 0) {
        post(port, { type: 'alt-bar', room: shell.room, kind: ALT });
        const voice = shell.roomTab !== null ? roomVoice.get(shell.roomTab) : undefined;
        if (voice) post(port, { type: 'alt-voice', voice });
        if (shell.picking) post(port, { type: 'alt-picking', on: true });
        if (shell.altPaused !== null) post(port, { type: 'alt-status', paused: shell.altPaused });
      }
      return;
    }
    guardFrame(tabId, frameId);
    // Üst çerçeve odanın katmanını açar; her çerçeve yerleşimi bilsin.
    if (frameId === 0) post(port, { type: 'shell-open', roomId: shell.roomId });
    pushLayout(shell, frameId);
    if (shell.picking) post(port, { type: 'pick', on: true });
  });
});

/**
 * Card STORE3 / SEC6-3: the film site's own fullscreen button opens the room's fullscreen. The page-world helper
 * that does this goes only into the frames of a tab with a room layer, when each frame connects (every page load),
 * never into other tabs or sites. A frame that navigated away meanwhile just fails; its next page connects again.
 */
function guardFrame(tabId: number, frameId: number): void {
  void chrome.scripting
    .executeScript({ target: { tabId, frameIds: [frameId] }, files: ['fullscreen-guard.js'], world: 'MAIN', injectImmediately: true })
    .catch(() => {});
}

// ---- Kabuk (shell.html) ----

/** Picking the video on / off in every frame of the film's page (card ALT2: the layer hears it too). */
function setPicking(shell: Shell, on: boolean): void {
  shell.picking = on;
  for (const frame of frames.get(shell.tabId)?.values() ?? []) post(frame.port, { type: 'pick', on });
  if (ALT) post(frames.get(shell.tabId)?.get(0)?.port, { type: 'alt-picking', on });
}

async function handleShell(shell: Shell, port: chrome.runtime.Port, message: ShellPortMessage): Promise<void> {
  if (shell.port !== port) return;
  switch (message.type) {
    case 'hello':
      shell.videoSent = null;
      pushVideo(shell);
      await pushPage(shell);
      break;
    case 'embed': {
      const request = message.request;
      if (request.type === 'state') {
        shell.state = request.state;
        pushState(shell);
      } else if (request.type === 'clock') {
        shell.offset = request.offset;
        shell.synced = request.synced;
        post(activePort(shell), { type: 'clock', offset: request.offset, synced: request.synced });
      } else if (request.type === 'control') {
        post(activePort(shell), { type: 'control', control: request.control });
      } else if (request.type === 'detach') {
        // Odada başka bir şey açıldı: film sayfasındaki motor durur, video orada durur.
        shell.state = null;
        post(activePort(shell), { type: 'deactivate', pause: true });
        shell.activated = false;
      }
      break;
    }
    case 'layout': {
      const layout = cleanLayout(message.layout);
      if (!layout) break;
      shell.layout = layout;
      pushLayout(shell);
      break;
    }
    case 'navigate': {
      let url: URL;
      try {
        url = new URL(message.url);
      } catch {
        break;
      }
      if (url.protocol !== 'https:' && url.protocol !== 'http:') break;
      // Sitedeki odaya dönülüyorsa katman kalkar (site kendi sayfasında devralır).
      if (isSiteOrigin(url.origin)) endShell(shell.tabId);
      // Odadaki başka bir film sayfası (başka bir site olabilir): katman oraya da gelsin.
      else {
        shell.site = siteOf(url.href);
        shell.strayed = false;
        sendTo(shell, url.href);
      }
      void persist();
      await chrome.tabs.update(shell.tabId, { url: url.href }).catch(() => {});
      break;
    }
    case 'fullscreen':
      post(frames.get(shell.tabId)?.get(0)?.port, { type: 'shell-fullscreen', on: message.on });
      break;
    case 'pick':
      setPicking(shell, message.on);
      break;
    case 'open-ok':
      shell.allowTabsUntil = Date.now() + 3000;
      break;
    case 'voice':
      toVoice({ type: 'voice', tabId: shell.tabId, roomId: shell.roomId, msg: message.msg });
      break;
    case 'reopen': {
      if (!shell.closed.includes(message.url)) break;
      shell.closed = shell.closed.filter((url) => url !== message.url);
      shell.allowTabsUntil = Date.now() + 3000;
      await chrome.tabs.create({ url: message.url, openerTabId: shell.tabId }).catch(() => {});
      break;
    }
  }
}

/**
 * The sender is our own shell.html. With `use_dynamic_url` (card STORE3) the page runs under a per-session
 * chrome-extension:// host, not the extension id, so the path is compared, not the whole address. Only this
 * extension's own contexts reach onConnect; a content script's sender URL is the web page's.
 */
function isShellPage(url: string | undefined): boolean {
  if (!url) return false;
  if (url.startsWith(SHELL_PAGE)) return true;
  try {
    const page = new URL(url);
    return page.protocol === 'chrome-extension:' && page.pathname === '/shell.html';
  } catch {
    return false;
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== SHELL_PORT_NAME) return;
  const tabId = port.sender?.tab?.id;
  // Sadece eklentinin kendi shell.html sayfası (film sayfasının içinde açtığımız katman).
  if (tabId === undefined || !isShellPage(port.sender?.url)) {
    port.disconnect();
    return;
  }
  let queue = ready.then(() => {
    const shell = shells.get(tabId);
    if (!shell) {
      port.disconnect();
      return;
    }
    shell.port = port;
    // Odanın kimliği sadece buradan gider: adres çubuğunda/çerçeve öğesinde yok (film sitesi okuyamasın).
    post(port, { type: 'room', roomId: shell.roomId });
  });
  port.onMessage.addListener((message: ShellPortMessage) => {
    queue = queue
      .then(() => {
        const shell = shells.get(tabId);
        if (shell) return handleShell(shell, port, message);
      })
      .catch(() => {});
  });
  port.onDisconnect.addListener(() => {
    const shell = shells.get(tabId);
    if (shell?.port === port) shell.port = null;
  });
});

// ---- Sesli sohbet (film sayfasındaki katmanda) ----
// Ses eklentinin görünmeyen sayfasında (offscreen.html) çalışır: izin eklentinin adına, film sayfası değişse de kopmaz.
// Arka plan site (shell.html üzerinden) ile o sayfa arasında mesaj taşır; ilk seferde izin sekmesini (mic.html) açar.

const OFFSCREEN_PAGE = chrome.runtime.getURL('offscreen.html');
const MIC_PAGE = chrome.runtime.getURL('mic.html');
let voicePort: chrome.runtime.Port | null = null;
/** Ses sayfası açılırken gelen mesajlar (bağlanınca sırayla gider). */
const voiceQueue: OffscreenIn[] = [];
let creatingOffscreen: Promise<void> | null = null;
/** Açık izin sekmesi ve izni isteyen film sekmesi. */
let micTab: { id: number; filmTab: number | null; windowId: number | null } | null = null;

function toVoice(message: OffscreenIn): void {
  if (voicePort) {
    post(voicePort, message as never);
    return;
  }
  // Oda bitti ama ses sayfası hiç açılmamış: açmaya gerek yok.
  if (message.type === 'end') return;
  voiceQueue.push(message);
  void ensureOffscreen();
}

async function ensureOffscreen(): Promise<void> {
  creatingOffscreen ??= (async () => {
    const exists = await chrome.offscreen.hasDocument().catch(() => false);
    if (!exists) {
      await chrome.offscreen
        .createDocument({
          url: 'offscreen.html',
          reasons: [chrome.offscreen.Reason.USER_MEDIA],
          justification: 'Voice chat in the watch room while the video plays on another site',
        })
        .catch(() => {});
    }
  })().finally(() => {
    creatingOffscreen = null;
  });
  return creatingOffscreen;
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== VOICE_PORT_NAME) return;
  if (!port.sender?.url?.startsWith(OFFSCREEN_PAGE)) {
    port.disconnect();
    return;
  }
  voicePort = port;
  for (const message of voiceQueue.splice(0)) post(port, message as never);
  port.onMessage.addListener((message: OffscreenOut) => {
    if ('type' in message) {
      void openMicPage(message.cam === true);
      return;
    }
    const shell = shells.get(message.tabId);
    post(shell?.port, { type: 'voice', msg: message.msg });
  });
  port.onDisconnect.addListener(() => {
    if (voicePort === port) voicePort = null;
  });
});

/**
 * İlk sefer: mikrofon (ya da kamera) izni (offscreen izin isteyemez). The permission must belong to the extension:
 * asked from the overlay on the film page, Chrome would ask on behalf of the film site (again on every site) and the
 * offscreen page could not use it. Since 0.9.91.5 (owner: "don't send me to another page") it is a small window in
 * the middle of the film's window instead of a new tab; it asks at once and closes itself when allowed. Only once
 * per browser: Chrome remembers the extension's permission.
 */
async function openMicPage(cam: boolean): Promise<void> {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => [] as chrome.tabs.Tab[]);
  if (micTab) {
    if (micTab.windowId !== null) await chrome.windows.update(micTab.windowId, { focused: true }).catch(() => {});
    else await chrome.tabs.update(micTab.id, { active: true }).catch(() => {});
    return;
  }
  const url = cam ? `${MIC_PAGE}?cam=1` : MIC_PAGE;
  const base = active?.windowId !== undefined ? await chrome.windows.get(active.windowId).catch(() => null) : null;
  // Wide: Chrome's question opens at the top left, our explanation sits on the right (they used to overlap).
  const width = 820;
  const height = 470;
  const place =
    base?.left !== undefined && base.top !== undefined && base.width && base.height
      ? { left: Math.round(base.left + (base.width - width) / 2), top: Math.round(base.top + (base.height - height) / 3) }
      : {};
  const win = await chrome.windows.create({ url, type: 'popup', width, height, focused: true, ...place }).catch(() => null);
  const tabId = win?.tabs?.[0]?.id;
  if (win?.id !== undefined && tabId !== undefined) {
    micTab = { id: tabId, filmTab: active?.id ?? null, windowId: win.id };
    return;
  }
  // No popup windows (rare): a tab next to the film, as before.
  const tab = await chrome.tabs.create({ url, ...(active?.id !== undefined ? { openerTabId: active.id } : {}) }).catch(() => null);
  if (tab?.id !== undefined) micTab = { id: tab.id, filmTab: active?.id ?? null, windowId: null };
}

function micDone(granted: boolean): void {
  const done = micTab;
  micTab = null;
  toVoice({ type: 'permission', granted });
  if (!done) return;
  if (granted) {
    if (done.windowId !== null) void chrome.windows.remove(done.windowId).catch(() => {});
    else void chrome.tabs.remove(done.id).catch(() => {});
  }
  if (done.filmTab !== null) {
    void chrome.tabs.update(done.filmTab, { active: true }).catch(() => {});
    void chrome.tabs.get(done.filmTab).then((tab) => chrome.windows.update(tab.windowId, { focused: true })).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((message: unknown, sender) => {
  if ((message as { type?: unknown } | null)?.type !== MIC_RESULT || !sender.url?.startsWith(MIC_PAGE)) return;
  micDone((message as { granted?: unknown }).granted === true);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  // İzin verilmeden kapatıldı.
  if (micTab?.id === tabId) micDone(false);
});

// ---- Ana site ----

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  const go = message as Partial<SiteGoMessage> | null;
  if (go?.type !== 'site-go') return;
  // Sadece sitenin kendi sayfası (üst çerçeve) sekmeyi film sayfasına göndertebilir.
  const tabId = sender.tab?.id;
  if (tabId === undefined || !isSiteOrigin(sender.origin) || sender.frameId !== 0) return;
  if (typeof go.roomId !== 'string' || !ROOM_ID_PATTERN.test(go.roomId) || typeof go.url !== 'string') return;
  let url: URL;
  try {
    url = new URL(go.url);
  } catch {
    return;
  }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || isSiteOrigin(url.origin)) return;
  const roomId = go.roomId;
  if (ALT) {
    void altGo(tabId, roomId, url.href, typeof go.name === 'string' ? go.name.slice(0, 60) : '').then((ok) => sendResponse({ ok }));
    return true;
  }
  void (async () => {
    await ready;
    const shell = newShell(tabId, roomId, siteOf(url.href));
    sendTo(shell, url.href);
    shells.set(tabId, shell);
    // Çerçeveler bağlanmadan önce "oda var" yazılmış olsun.
    await persist();
    sendResponse({ ok: true });
    // Lets the content script cover the page synchronously at document_start (see content.ts COVER_HASH).
    // Skipped when the address already has a fragment (sites that route with it).
    if (!url.hash) url.hash = 'swm-cover';
    await chrome.tabs.update(tabId, { url: url.href }).catch(() => {});
  })();
  return true;
});

// ---- Sekmeler ----

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.url && opened.has(tabId)) void checkOpened(tabId, info.url);
  const shell = shells.get(tabId);
  if (!shell) return;
  // Sekme sitemize döndüyse (🏠, geri tuşu): katman kalkar, site kendi sayfasında devralır.
  if (info.url && isSiteOrigin(originOf(info.url))) {
    endShell(tabId);
    return;
  }
  // Card ALT1: the film's own window / tab may go anywhere (the person sees it); the frames are just asked again.
  if (ALT) {
    if (info.url) void pushPage(shell);
    if (info.status === 'complete') probe(tabId);
    return;
  }
  // Film sitesinden başka bir siteye gidildi. Oda görünümündeyken deliğe tıklamanın hemen ardındaysa bu bir reklam
  // yönlendirmesidir: katman kalkmaz, site "Bu sayfa seni başka siteye götürdü · Filme geri dön" der.
  // Değilse (adres çubuğu, bilerek gidilen link) katman kalkar.
  // Card EXT9-1: still arriving at the address we sent the tab to: a redirect, even to another site (a film site
  // that moved), is that address. The overlay follows it to the new site.
  // A click on the film page ends arriving: what follows a click is the page's own doing (an ad redirect, a link).
  const arriving = Date.now() < shell.arrivingUntil;
  if (info.url && /^https?:/.test(info.url) && arriving && !shell.loadedAt && shell.lastClick < shell.arrivingUntil - ARRIVE_MS) {
    shell.landed = info.url;
    if (siteOf(info.url) !== shell.site) {
      shell.site = siteOf(info.url);
      void persist();
    }
    shell.strayed = false;
    void pushPage(shell);
    if (info.status === 'complete') {
      shell.loadedAt = Date.now();
      probe(tabId);
    }
    return;
  }
  // Card STORE3 / SEC6-1 (R6-1): arriving ends when the page we arrived at has finished loading.
  if (info.status === 'complete' && arriving && shell.landed && !shell.loadedAt) shell.loadedAt = Date.now();
  if (info.url && /^https?:/.test(info.url) && shell.site && siteOf(info.url) !== shell.site) {
    // R6-1: right after arriving, a hop the person didn't click is the film page's own scripted redirect.
    const redirected = (shell.layout.mode === 'full' && Date.now() - shell.lastClick < REDIRECT_MS) || (arriving && shell.loadedAt > 0);
    if (!redirected && !shell.strayed) {
      endShell(tabId);
      return;
    }
    shell.strayed = true;
  } else if (info.url && /^https?:/.test(info.url)) {
    shell.strayed = false;
  }
  // Adres değişti (başka bölüm, sayfa içi geçiş): site odadaki sayfayla karşılaştırsın.
  if (info.url) void pushPage(shell);
  if (info.status === 'complete') probe(tabId);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  endShell(tabId);
  frames.delete(tabId);
  opened.delete(tabId);
  // Card ALT1: the room tab was closed: its film window / tab stays open as a plain page (the bar goes).
  if (ALT) {
    bridges.delete(tabId);
    roomVoice.delete(tabId);
    for (const shell of [...shells.values()]) if (shell.roomTab === tabId) endShell(shell.tabId);
  }
});

// ---- Card ALT1: the film in a separate window (Alt 1) or tab (Alt 2) ----
// The room stays in its own tab on our site (voice, cameras, chat and games never reload). "Go to the film" opens the
// film beside it: a new window placed next to the room's window, or a new tab next to the room's tab. The room tab's
// site bridge takes the place of shell.html: state and clock come from it, the film's engine messages go back to it.

/** Room tab → its site bridge's port. */
const bridges = new Map<number, chrome.runtime.Port>();
/** Card ALT2: room tab → my voice there, as it last told (the film window's layer shows it, even opened later). */
const roomVoice = new Map<number, AltVoice>();

function shellOfRoom(roomTab: number): Shell | undefined {
  for (const shell of shells.values()) if (shell.roomTab === roomTab) return shell;
  return undefined;
}

async function altGo(roomTab: number, roomId: string, url: string, room: string): Promise<boolean> {
  await ready;
  // The room tab must stay alive in the background (Alt 2 especially): Chrome's Memory Saver may not discard it.
  void chrome.tabs.update(roomTab, { autoDiscardable: false }).catch(() => {});
  const old = shellOfRoom(roomTab);
  if (old && (await chrome.tabs.get(old.tabId).catch(() => null))) {
    // The film's window / tab is already open: it goes to the room's new film page and comes to the front.
    old.roomId = roomId;
    old.room = room;
    old.site = siteOf(url);
    old.activeFrame = null;
    old.activated = false;
    old.videoSent = null;
    await persist();
    // Already on that page (the room tab was reloaded and asked again): left as it is, not reloaded or brought up.
    const now = await chrome.tabs.get(old.tabId).catch(() => null);
    if (now?.url && samePathOf(now.url, url)) {
      probe(old.tabId);
      return true;
    }
    await chrome.tabs.update(old.tabId, { url, active: true }).catch(() => {});
    await focusTab(old.tabId);
    return true;
  }
  if (old) endShell(old.tabId);
  const roomTabInfo = await chrome.tabs.get(roomTab).catch(() => null);
  if (!roomTabInfo) return false;
  let filmTab: number | undefined;
  if (ALT === 'tab') {
    const tab = await chrome.tabs
      .create({ url, windowId: roomTabInfo.windowId, index: roomTabInfo.index + 1, openerTabId: roomTab, active: true })
      .catch(() => null);
    filmTab = tab?.id;
  } else {
    filmTab = await openFilmWindow(roomTabInfo.windowId, url);
  }
  if (filmTab === undefined) return false;
  const shell = newShell(filmTab, roomId, siteOf(url));
  shell.roomTab = roomTab;
  shell.room = room;
  shell.port = bridges.get(roomTab) ?? null;
  shells.set(filmTab, shell);
  await persist();
  probe(filmTab);
  post(shell.port, { type: 'film', open: true });
  return true;
}

/** Alt 1: the room's window takes the left half of its place, the film's new window the right half. */
async function openFilmWindow(roomWindow: number, url: string): Promise<number | undefined> {
  const win = await chrome.windows.get(roomWindow).catch(() => null);
  const box =
    win && win.left !== undefined && win.top !== undefined && win.width && win.height
      ? { left: win.left, top: win.top, width: win.width, height: win.height }
      : null;
  if (!box || box.width < 900) {
    // Too narrow to share (or unknown): the film's window opens at its normal size.
    const film = await chrome.windows.create({ url, type: 'normal', focused: true }).catch(() => null);
    return film?.tabs?.[0]?.id;
  }
  const half = Math.round(box.width / 2);
  // A maximized or fullscreen window can't be resized: make it normal first.
  if (win?.state && win.state !== 'normal') await chrome.windows.update(roomWindow, { state: 'normal' }).catch(() => {});
  await chrome.windows.update(roomWindow, { left: box.left, top: box.top, width: half, height: box.height }).catch(() => {});
  const film =
    (await chrome.windows
      .create({ url, type: 'normal', focused: true, left: box.left + half, top: box.top, width: box.width - half, height: box.height })
      .catch(() => null)) ??
    // Chrome refuses bounds mostly off the screen (a window that spans two screens, a small screen): normal size then.
    (await chrome.windows.create({ url, type: 'normal', focused: true }).catch(() => null));
  return film?.tabs?.[0]?.id;
}

async function focusTab(tabId: number): Promise<void> {
  const tab = await chrome.tabs.update(tabId, { active: true }).catch(() => null);
  if (tab?.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
}

async function altShowRoom(shell: Shell): Promise<void> {
  if (shell.roomTab !== null) await focusTab(shell.roomTab);
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== BRIDGE_PORT_NAME) return;
  const roomTab = port.sender?.tab?.id;
  // Only our site's own page (top frame), and only in the Alt builds.
  if (!ALT || roomTab === undefined || !isSiteOrigin(port.sender?.origin) || port.sender?.frameId !== 0) {
    port.disconnect();
    return;
  }
  bridges.set(roomTab, port);
  let queue = ready.then(() => {
    const shell = shellOfRoom(roomTab);
    if (shell) shell.port = port;
  });
  port.onMessage.addListener((message: ShellPortMessage) => {
    queue = queue
      .then(async () => {
        const shell = shellOfRoom(roomTab);
        if (message.type === 'alt-voice') {
          // Card ALT2: my voice changed in the room tab: the film window's layer follows at once.
          const voice = cleanAltVoice(message.voice);
          if (!voice) return;
          roomVoice.set(roomTab, voice);
          if (shell) post(frames.get(shell.tabId)?.get(0)?.port, { type: 'alt-voice', voice });
          return;
        }
        if (!shell) {
          if (message.type === 'hello') post(port, { type: 'film', open: false });
          return;
        }
        if (message.type === 'room-show') return focusTab(roomTab);
        if (message.type === 'film-show') return focusTab(shell.tabId);
        if (message.type === 'film-close') return void (await chrome.tabs.remove(shell.tabId).catch(() => {}));
        if (message.type === 'hello') post(port, { type: 'film', open: true });
        if (message.type === 'hello' || message.type === 'embed') return handleShell(shell, port, message);
      })
      .catch(() => {});
  });
  port.onDisconnect.addListener(() => {
    if (bridges.get(roomTab) === port) bridges.delete(roomTab);
    const shell = shellOfRoom(roomTab);
    if (shell?.port === port) shell.port = null;
  });
});

// ---- Reklam sekmeleri ve yönlendirmeleri ----
// Film sayfasındaki ilk tıklamada reklam betikleri yeni sekme açar ya da sekmeyi başka siteye götürür. Oda görünümünde
// (kişi film sayfasının kendisini görmüyorken) film sayfasına tıklandıktan hemen sonra film sekmesinden açılıp ilk
// saniyelerde başka bir siteye giden sekme reklam sayılır: kapatılır, film sekmesi öne gelir, sitede "kapatıldı · Geri
// aç" notu çıkar. Kişinin kendi açtığı sekmeler (Ctrl+T: yeni sekme sayfasıyla başlar, tıklama yok) dokunulmaz.
// Ayarlardan kapatılabilir.
// Sayfanın betikleri bunu atlatamaz; hiçbir şey engellenmez, sadece açılan sekme kapanır.

/** Tıklamadan sonra bu süre içinde başka siteye giden film sekmesi reklamla yönlendirilmiş sayılır. */
const REDIRECT_MS = 4000;
/** Açılan sekme bu süre izlenir (ilk adres about:blank olabilir, reklam sonra yüklenir). */
const OPENED_WATCH_MS = 5000;
/** Sekme film sayfasına tıklamadan en fazla bu kadar sonra açıldıysa reklam sayılabilir. */
const CLICK_MS = 3000;
const opened = new Map<number, { opener: number; at: number }>();

chrome.tabs.onCreated.addListener((tab) => {
  void (async () => {
    await ready;
    const opener = tab.openerTabId;
    if (opener === undefined || tab.id === undefined) return;
    const shell = shells.get(opener);
    // Sadece oda görünümündeyken (👁 Sayfayı göster / video seçimi açıkken kişi sayfayı görüyor, bilerek tıklıyor).
    if (!shell || shell.layout.mode !== 'full' || Date.now() < shell.allowTabsUntil) return;
    // Sayfa betiğinin açtığı sekme bir adresle ya da boş (about:blank) başlar; yeni sekme sayfası (chrome://newtab)
    // kişinin kendisidir.
    const first = tab.pendingUrl || tab.url || '';
    if (first && !/^(https?:|about:blank)/.test(first)) return;
    opened.set(tab.id, { opener, at: Date.now() });
    await checkOpened(tab.id, first);
  })();
});

async function checkOpened(tabId: number, url: string): Promise<void> {
  const entry = opened.get(tabId);
  if (!entry) return;
  if (Date.now() - entry.at > OPENED_WATCH_MS) {
    opened.delete(tabId);
    return;
  }
  // Henüz adres yok (about:blank): asıl adres gelince yine bakılır.
  if (!/^https?:/.test(url)) return;
  opened.delete(tabId);
  const shell = shells.get(entry.opener);
  if (!shell || isSiteOrigin(originOf(url)) || siteOf(url) === shell.site) return;
  // Film sayfasına (deliğe) tıklanmadan açılan sekmeye dokunulmaz.
  if (entry.at - shell.lastClick > CLICK_MS) return;
  // Kullanıcı ayarlardan kapattıysa dokunma.
  if ((await readValue('opt:closeAds').catch(() => null)) === '0') return;
  await chrome.tabs.remove(tabId).catch(() => {});
  await chrome.tabs.update(entry.opener, { active: true }).catch(() => {});
  shell.closed = [...shell.closed.slice(-9), url];
  post(shell.port, { type: 'tab-closed', url });
}

// A fresh install (0.9.91.20, PDF item 1 "first-time path"): the room tab that sent the person to install learns at
// once that the extension is here, without "reload this page": the site bridge goes into our site's open tabs. Only
// on "install": after an update the old bridge may still be alive in those tabs.
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason !== 'install') return;
  void chrome.tabs.query({ url: sitePatterns() }).then((tabs) => {
    for (const tab of tabs) {
      if (tab.id !== undefined) void chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['site-bridge.js'] }).catch(() => {});
    }
  });
});
