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
import { ALT_VOICE_COMMANDS, cleanAltVoice, cleanLayout, FILM_BLOCKED, type AltVoice, type FilmBlocked, type ShellLayout } from '@swm/shared/shell';
import { cleanFilmCamSignal } from '@swm/shared/film-cam';
import { isSiteOrigin, sitePatterns } from './config.ts';
import { COVER_MARK_PATTERN, LIVE_KEY, siteKey, type Live } from './cover-key.ts';
import { mergeStore, readStore, readValue } from './store.ts';
import {
  BRIDGE_PORT_NAME,
  PORT_NAME,
  PROBE,
  SESSIONS_KEY,
  SHELL_PORT_NAME,
  TRAIL_KEY,
  type BackgroundMessage,
  type BridgeWorld,
  type FrameMessage,
  type ShellPortMessage,
  type ShellPortReply,
  type SiteGoMessage,
  type StoreMessage,
} from './messages.ts';

// Sayfalardaki betikler "bir odada mıyım" diye buraya bakabilsin
// (sonradan yüklenen oynatıcı iframe'leri kendiliğinden bağlansın diye).
// SEC8-11 (review 8): the session area (room ids, film addresses, room tabs) is for the extension's own pages only. The
// frames learn "is there a room, and on my site?" from `LIVE_KEY` in the local area, which holds nothing else.
void chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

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
  /** Card EXT-REVIEW (B4): when the last hop of a stray chain came (a hop long after it is the person's own going). */
  strayedAt: number;
  /**
   * Card EXT9-1: the address we sent this tab to (`site-go` / `navigate`) and, until this time, every address change
   * is that address still arriving (a film site that moved to a new address redirects, often to another site). The
   * overlay follows it instead of closing, and the site hears `via` so it knows this page is the room's page.
   */
  target: string | null;
  arrivingUntil: number;
  /**
   * Where `target` landed (path compared, so the film site's own query / fragment changes keep it). SEC7-1: null until
   * the first commit; after it, inside the arrival window a hop to another site without a click is the page's own
   * scripted redirect (an ad): the strayed note, not a silent follow.
   */
  landed: string | null;
  /**
   * Cards ALT1 / ALT3: the room's own tab on our site (its site bridge is `bridges.get(roomTab)`); this shell's tab is
   * the film's own tab, with the room's layer (`port` = its shell.html).
   */
  roomTab: number | null;
  /**
   * SEC8-4 (review 8 R8-7): the nonce sent with the last `shell-open` to the top frame; the shell.html port that says
   * it first gets the room, once. Memory only: after a restart the top frame reconnects and gets a new one.
   */
  nonce: string | null;
  /**
   * Card EXT-FIX2: the film tab is open but its page never got our page script, so it has no room layer (a managed
   * browser's policy, Moviemigo's site access, …). The room tab says what to do; cleared once the top frame connects.
   */
  blocked: FilmBlocked | null;
  /**
   * Card EXT-REVIEW (C4): restored after a background restart, so `layout` is only the start value, not what the site
   * last said. Until the overlay says it again nothing is pushed (the hole closed and the video jumped out and back).
   */
  layoutLost: boolean;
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
    strayedAt: 0,
    target: null,
    arrivingUntil: 0,
    landed: null,
    roomTab: null,
    nonce: null,
    blocked: null,
    layoutLost: false,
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
  const saved = [...shells.values()].map(({ tabId, roomId, site, target, landed, roomTab, blocked }) => ({ tabId, roomId, site, target, landed, roomTab, blocked }));
  const live: Live = { on: saved.length > 0, sites: [...new Set(saved.map((entry) => siteKey(entry.site)))] };
  await Promise.all([chrome.storage.session.set({ [SESSIONS_KEY]: saved }), chrome.storage.local.set({ [LIVE_KEY]: live })]);
}
// A browser start: no tab has a layer (the session area is empty again), whatever the local flag says from last time.
chrome.runtime.onStartup.addListener(() => void chrome.storage.local.set({ [LIVE_KEY]: { on: false, sites: [] } satisfies Live }));

// ---- Card EXT-FIX2: the trail (the popup shows it for a bug report; no Test Lab code needed) ----

const TRAIL_MAX = 24;
const trailLines: string[] = [];
/** Tabs that had our site's room bridge (kept after it disconnects, to see where such a tab went next). */
const roomTabs = new Set<number>();
/** Tab → when this background last sent it to an address itself (`tabs.update` / `tabs.create`). */
const sentAt = new Map<number, number>();

function hostOf(url: string | undefined): string {
  try {
    return url ? new URL(url).host : '?';
  } catch {
    return '?';
  }
}

function note(line: string): void {
  trailLines.push(`${new Date().toTimeString().slice(0, 8)} ${line}`);
  while (trailLines.length > TRAIL_MAX) trailLines.shift();
  void chrome.storage.session.set({ [TRAIL_KEY]: trailLines }).catch(() => {});
}

async function restore(): Promise<void> {
  const { [SESSIONS_KEY]: saved, [TRAIL_KEY]: trail } = await chrome.storage.session.get([SESSIONS_KEY, TRAIL_KEY]);
  if (Array.isArray(trail)) trailLines.unshift(...trail.filter((line): line is string => typeof line === 'string').slice(-TRAIL_MAX));
  note(`background start v${chrome.runtime.getManifest().version} (${Array.isArray(saved) ? saved.length : 0} film tabs saved)`);
  if (!Array.isArray(saved)) return;
  for (const entry of saved as { tabId?: unknown; roomId?: unknown; site?: unknown; target?: unknown; landed?: unknown; roomTab?: unknown; blocked?: unknown }[]) {
    // SEC8-11: a room id from storage is checked like one from a message.
    if (typeof entry.tabId !== 'number' || typeof entry.roomId !== 'string' || !ROOM_ID_PATTERN.test(entry.roomId)) continue;
    const tab = await chrome.tabs.get(entry.tabId).catch(() => null);
    if (!tab) continue;
    // Card EXT-REVIEW (B2): a film tab that went to our site while the worker was stopped is a room page now, never a
    // film tab (its popup, "Close the film" and the frames' live flag would all point at a room).
    if (isSiteOrigin(originOf(tab.pendingUrl || tab.url || ''))) {
      note(`film tab ${entry.tabId} shows our site now: dropped`);
      continue;
    }
    const shell = newShell(entry.tabId, entry.roomId, typeof entry.site === 'string' ? entry.site : siteOf(tab.url ?? ''));
    if (typeof entry.target === 'string') shell.target = entry.target;
    if (typeof entry.landed === 'string') shell.landed = entry.landed;
    if (typeof entry.roomTab === 'number') {
      // Card EXT-REVIEW (C1 B): the room tab was closed while the worker was stopped: the film tab keeps no layer.
      if (!(await chrome.tabs.get(entry.roomTab).catch(() => null))) {
        note(`room tab ${entry.roomTab} of film tab ${entry.tabId} is gone: dropped`);
        continue;
      }
      shell.roomTab = entry.roomTab;
    }
    shell.layoutLost = true;
    if (FILM_BLOCKED.includes(entry.blocked as FilmBlocked)) shell.blocked = entry.blocked as FilmBlocked;
    shells.set(entry.tabId, shell);
  }
  // Always: the frames' flag (`LIVE_KEY`) may be left over from before a restart.
  await persist();
}

// Card EXT-REVIEW (S1): a failed restore (storage full, …) must not stop every listener that waits for it.
const ready = restore().catch(() => {});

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
  note(`film tab ${tabId} ended (room tab ${ended?.roomTab ?? '-'})`);
  // Card ALT1: the room tab hears that the film's tab is gone ("Open the film again").
  if (ended?.roomTab != null) {
    post(bridges.get(ended.roomTab), { type: 'film', open: false });
    // SEC7-4: the room tab may be discarded again (Memory Saver) once it has no film tab.
    if (!shellOfRoom(ended.roomTab)) void chrome.tabs.update(ended.roomTab, { autoDiscardable: true }).catch(() => {});
  }
  // Sesli sohbet bu sekmedeyse biter (sitedeki odaya dönüldüyse site kendi sesini açar).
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
  if (shell.layoutLost) return;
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
  // Card NIGHT1: the page's own HTTP answer (a 404 / 500 page has no film: the overlay says so instead of "press play").
  const status = await chrome.scripting
    .executeScript({
      target: { tabId: shell.tabId, frameIds: [0] },
      func: () => (performance.getEntriesByType('navigation')[0] as (PerformanceEntry & { responseStatus?: number }) | undefined)?.responseStatus ?? 0,
    })
    .then((results) => Number(results[0]?.result) || 0)
    .catch(() => 0);
  post(shell.port, { type: 'page', url: tab.url, ...(shell.strayed ? { strayed: true } : {}), ...(via ? { via } : {}), ...(status >= 400 && status < 600 ? { status } : {}) });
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
      if (shell.activeFrame === frameId) reply(shell, { type: 'status', status: message.status });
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
    case 'shell-again':
      // SEC8-7: each nonce works once; the re-inserted overlay is a new shell.html document and needs its own.
      if (frameId === 0) {
        shell.nonce = crypto.randomUUID();
        post(frames.get(shell.tabId)?.get(0)?.port, { type: 'shell-open', roomId: shell.roomId, nonce: shell.nonce });
      }
      break;
    case 'fullscreen-changed':
      if (frameId === 0) post(shell.port, { type: 'fullscreen', on: message.on });
      break;
    case 'top-layer':
      if (frameId === 0) post(shell.port, { type: 'top-layer', on: message.on === true });
      break;
    case 'picked':
      // Kullanıcı bu çerçevedeki videoyu seçti: başka çerçevedeki eski seçim düşer, düğmeler kalkar. Çerçeve seçilen
      // videoyu çok yüksek puanla bildirir (hemen ardından gelen `candidate`), etkin çerçeve o olur.
      if (!shell.picking) break;
      shell.picking = false;
      for (const [id, other] of frames.get(tabId) ?? []) post(other.port, id === frameId ? { type: 'pick', on: false } : { type: 'unpick' });
      post(shell.port, { type: 'picked' });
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
    // Card EXT-REVIEW (S5): unless the new page's top frame already connected (its disconnect came late).
    if (shell && frameId === 0 && !frames.get(tabId)?.has(0)) shell.layout = START;
    if (shell && shell.activeFrame === frameId) {
      shell.activeFrame = null;
      chooseActive(shell);
    }
  });

  void ready.then(() => {
    const shell = shells.get(tabId);
    // E9-5: said at once: the frame waits for a word before it looks for videos.
    if (!shell) return post(port, { type: 'idle' });
    // Card EXT-FIX2: the page script runs here after all (site access granted, the tab reloaded): the note goes.
    // Card EXT-REVIEW (C5): after `ready`, or a connect that woke the worker never cleared it.
    if (frameId === 0 && shell.blocked) {
      shell.blocked = null;
      void persist();
      filmState(shell);
    }
    guardFrame(tabId, frameId);
    // Üst çerçeve odanın katmanını açar; her çerçeve yerleşimi bilsin.
    if (frameId === 0) {
      shell.nonce = crypto.randomUUID();
      post(port, { type: 'shell-open', roomId: shell.roomId, nonce: shell.nonce });
    }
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

async function handleShell(shell: Shell, port: chrome.runtime.Port, message: ShellPortMessage): Promise<void> {
  if (shell.port !== port) return;
  switch (message.type) {
    case 'hello': {
      shell.videoSent = null;
      pushVideo(shell);
      await pushPage(shell);
      // Card ALT2: the overlay in the film window shows my voice as the room tab has it.
      const voice = shell.roomTab !== null ? roomVoice.get(shell.roomTab) : undefined;
      if (voice) post(port, { type: 'voice-state', voice });
      break;
    }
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
      shell.layoutLost = false;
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
      // Card EXT-REVIEW (B7): back to the room on our site: the layer goes and the room's own tab comes up. The film tab
      // is never sent to our site (that made a second room page for the same person beside the room tab).
      if (isSiteOrigin(url.origin)) {
        const roomTab = shell.roomTab;
        endShell(shell.tabId);
        if (roomTab !== null) await focusTab(roomTab);
        break;
      }
      // Odadaki başka bir film sayfası (başka bir site olabilir): katman oraya da gelsin.
      shell.site = siteOf(url.href);
      shell.strayed = false;
      sendTo(shell, url.href);
      void persist();
      if (await isRoomTab(shell.tabId)) {
        note(`navigate refused: tab ${shell.tabId} shows our site`);
        break;
      }
      note(`navigate film tab ${shell.tabId} → ${url.host}`);
      sentAt.set(shell.tabId, Date.now());
      await chrome.tabs.update(shell.tabId, { url: url.href }).catch(() => {});
      break;
    }
    case 'fullscreen':
      post(frames.get(shell.tabId)?.get(0)?.port, { type: 'shell-fullscreen', on: message.on });
      break;
    case 'pick':
      shell.picking = message.on;
      for (const frame of frames.get(shell.tabId)?.values() ?? []) post(frame.port, { type: 'pick', on: message.on });
      break;
    case 'room-show':
      // Card ALT2: the overlay's "🏠 Show room" (Alt builds): the room's own tab / window comes up, nothing changes.
      if (shell.roomTab !== null) await focusTab(shell.roomTab);
      break;
    case 'voice-cmd':
      // Card ALT2: a voice button in the film window's overlay: the room tab's one voice connection does it.
      if (shell.roomTab !== null && ALT_VOICE_COMMANDS.includes(message.cmd)) post(bridges.get(shell.roomTab), { type: 'voice-cmd', cmd: message.cmd });
      break;
    case 'cam-film': {
      // Card CAM-FILM: the overlay's side of the friends' cameras link, to the room tab (only this shell's own room tab).
      const signal = cleanFilmCamSignal(message.signal);
      if (signal && shell.roomTab !== null) post(bridges.get(shell.roomTab), { type: 'cam-film', signal });
      break;
    }
    case 'open-ok':
      shell.allowTabsUntil = Date.now() + 3000;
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
  if (tabId === undefined || !isShellPage(port.sender?.url) || port.sender?.frameId === 0) {
    port.disconnect();
    return;
  }
  // SEC8-4 (review 8 R8-7): the film page can read the overlay's address and frame its own copy of shell.html, whose
  // styles it controls. A port gets the room only after its first message is `hello` with this tab's nonce (which only
  // the content script's own overlay was given), and each nonce works once: a second port never takes over.
  let bound = false;
  let queue: Promise<unknown> = ready;
  port.onMessage.addListener((message: ShellPortMessage) => {
    queue = queue
      .then(() => {
        const shell = shells.get(tabId);
        if (!shell) {
          port.disconnect();
          return;
        }
        if (!bound) {
          if (message.type !== 'hello' || !shell.nonce || message.nonce !== shell.nonce) {
            port.disconnect();
            return;
          }
          bound = true;
          shell.nonce = null;
          if (shell.port && shell.port !== port) shell.port.disconnect();
          shell.port = port;
          // Odanın kimliği sadece buradan gider: adres çubuğunda/çerçeve öğesinde yok (film sitesi okuyamasın).
          post(port, { type: 'room', roomId: shell.roomId });
          // SEC9-2: the top frame waits for this after every load of its overlay; without it the frame is not ours.
          post(frames.get(tabId)?.get(0)?.port, { type: 'shell-bound' });
        }
        return handleShell(shell, port, message);
      })
      .catch(() => {});
  });
  port.onDisconnect.addListener(() => {
    const shell = shells.get(tabId);
    if (shell?.port !== port) return;
    shell.port = null;
    // Card EXT-REVIEW (C3): the overlay's port dropped while the background stayed up (its nonce is used): the top frame
    // gives the same overlay a new one, so it can connect again. (After a restart the top frame reconnects by itself.)
    reissueNonce(shell);
  });
});

function reissueNonce(shell: Shell): void {
  const top = frames.get(shell.tabId)?.get(0);
  if (!top) return;
  shell.nonce = crypto.randomUUID();
  post(top.port, { type: 'shell-open', roomId: shell.roomId, nonce: shell.nonce });
}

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
  // Cards ALT1 / ALT3: the film opens in a new tab beside the room's tab (the room asked first).
  const cover = typeof go.cover === 'string' && COVER_MARK_PATTERN.test(go.cover) ? go.cover : null;
  note(`go from room tab ${tabId} → ${url.host}`);
  void altGo(tabId, go.roomId, url.href, cover).then((ok) => sendResponse({ ok }));
  return true;
});

/**
 * Card E9-9 (review 9): the site's settings go only to our own site's page (its site bridge) and to the overlay of a
 * room's film tab; Chrome itself says who sent the message, so no other page's content script can pass for them.
 */
function mayUseSettings(sender: chrome.runtime.MessageSender): boolean {
  if (isSiteOrigin(sender.origin)) return true;
  return isShellPage(sender.url) && sender.tab?.id !== undefined && shells.has(sender.tab.id);
}

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  const ask = message as Partial<StoreMessage> | null;
  if (ask?.type !== 'store-get' && ask?.type !== 'store-put') return;
  void ready
    .then(async () => {
      if (!mayUseSettings(sender)) return sendResponse();
      if (ask.type === 'store-put') await mergeStore(ask.entries);
      sendResponse(ask.type === 'store-get' ? { entries: await readStore() } : {});
    })
    // The settings can't be read now (a full or broken disk): no answer, the site goes on with its own copy.
    .catch(() => sendResponse());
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

// Card EXT-REVIEW (B1): a tab event can be the one that wakes the worker; until `restore()` is done `shells` is empty and
// the event would be lost (a film tab that went to our site kept its entry; a closed room tab left its film tab's
// layer). Every tab listener waits for `ready`; `.then` on one promise keeps the events in order.
chrome.tabs.onUpdated.addListener((tabId, info) => void ready.then(() => tabUpdated(tabId, info)));

function tabUpdated(tabId: number, info: chrome.tabs.OnUpdatedInfo): void {
  // Card EXT-FIX2: a room tab (it had our site's bridge) left our site: by us (we sent it there just now) or not.
  if (info.url && roomTabs.has(tabId) && /^https?:/.test(info.url) && !isSiteOrigin(originOf(info.url))) {
    roomTabs.delete(tabId);
    note(`ROOM TAB ${tabId} went to ${hostOf(info.url)} (${Date.now() - (sentAt.get(tabId) ?? 0) < 5000 ? 'sent by Moviemigo' : 'not sent by Moviemigo'})`);
  }
  if (info.url && opened.has(tabId)) void checkOpened(tabId, info.url);
  const shell = shells.get(tabId);
  if (!shell) return;
  // Sekme sitemize döndüyse (🏠, geri tuşu): katman kalkar, site kendi sayfasında devralır.
  if (info.url && isSiteOrigin(originOf(info.url))) {
    endShell(tabId);
    return;
  }
  // Film sitesinden başka bir siteye gidildi. Oda görünümündeyken deliğe tıklamanın hemen ardındaysa bu bir reklam
  // yönlendirmesidir: katman kalkmaz, site "Bu sayfa seni başka siteye götürdü · Filme geri dön" der.
  // Değilse (adres çubuğu, bilerek gidilen link) katman kalkar.
  // Card EXT9-1: still arriving at the address we sent the tab to: a redirect, even to another site (a film site
  // that moved), is that address. The overlay follows it to the new site.
  // A click on the film page ends arriving: what follows a click is the page's own doing (an ad redirect, a link).
  const arriving = Date.now() < shell.arrivingUntil;
  // SEC7-1 (review 7 R7-1): only before the first commit. An HTTP redirect (a film site that really moved) never commits
  // the old page, so the first address we hear is already the new one; a script or meta-refresh redirect always comes
  // after a commit (even while a slow resource keeps the page loading) and is the page's own doing.
  if (info.url && /^https?:/.test(info.url) && arriving && shell.landed === null && shell.lastClick < shell.arrivingUntil - ARRIVE_MS) {
    shell.landed = info.url;
    if (siteOf(info.url) !== shell.site) {
      shell.site = siteOf(info.url);
      void persist();
    }
    shell.strayed = false;
    void pushPage(shell);
    if (info.status === 'complete') loaded(shell);
    return;
  }
  if (info.url && /^https?:/.test(info.url) && shell.site && siteOf(info.url) !== shell.site) {
    // R6-1: right after arriving, a hop the person didn't click is the film page's own scripted redirect.
    const redirected = (shell.layout.mode === 'full' && Date.now() - shell.lastClick < REDIRECT_MS) || (arriving && shell.landed !== null);
    // Card EXT-REVIEW (B4): a strayed tab kept the layer on every later site; only a hop soon after the last one is still
    // the ad's chain.
    const chain = shell.strayed && Date.now() - shell.strayedAt < REDIRECT_MS;
    if (!redirected && !chain) {
      endShell(tabId);
      return;
    }
    shell.strayed = true;
    shell.strayedAt = Date.now();
  } else if (info.url && /^https?:/.test(info.url)) {
    shell.strayed = false;
  }
  // Adres değişti (başka bölüm, sayfa içi geçiş): site odadaki sayfayla karşılaştırsın.
  if (info.url) void pushPage(shell);
  if (info.status === 'complete') loaded(shell);
}

chrome.tabs.onRemoved.addListener((tabId) => void ready.then(() => tabRemoved(tabId)));

/**
 * Card EXT-REVIEW (B8): Chrome swapped a tab for another one (a prerendered page, a page restored from the back /
 * forward cache in some builds): the film tab's entry and its frames move to the new id instead of being lost.
 */
chrome.tabs.onReplaced.addListener((added, removed) =>
  void ready.then(() => {
    const shell = shells.get(removed);
    if (shell) {
      shells.delete(removed);
      shell.tabId = added;
      shells.set(added, shell);
      note(`film tab ${removed} replaced by ${added}`);
    }
    for (const entry of shells.values()) if (entry.roomTab === removed) entry.roomTab = added;
    frames.delete(removed);
    if (roomTabs.delete(removed)) roomTabs.add(added);
    void persist();
    probe(added);
  }),
);

function tabRemoved(tabId: number): void {
  endShell(tabId);
  frames.delete(tabId);
  opened.delete(tabId);
  // Card ALT1: the room tab was closed: its film tab stays open as a plain page (the layer goes).
  bridges.delete(tabId);
  roomTabs.delete(tabId);
  sentAt.delete(tabId);
  roomVoice.delete(tabId);
  for (const shell of [...shells.values()]) if (shell.roomTab === tabId) endShell(shell.tabId);
}

// ---- Cards ALT1 / ALT3: the film in its own tab (the tab model, the one build since ALT3) ----
// The room stays in its own tab on our site (voice, cameras, chat and games never reload). "Go to the film" (after the
// room asked) opens the film in a new tab right after the room's tab, with today's overlay over it (shell.html).

/** Room tab → its site bridge's port. */
const bridges = new Map<number, chrome.runtime.Port>();
/** Card ALT2: room tab → my voice there, as it last told (the film window's overlay shows it, even one opened later). */
const roomVoice = new Map<number, AltVoice>();

/**
 * Card EXT-FIX: a tab whose page is our site's room (its site bridge is connected). Our own code never sends such a tab
 * to a film address: the room must never leave its tab (owner, 30 Nov 2026). EXT-FIX2: or any tab that shows our site
 * now (a bridge that hasn't reconnected yet after a background restart, an orphaned one after an update): the guard
 * holds whatever the cause.
 */
async function isRoomTab(tabId: number): Promise<boolean> {
  if (bridges.has(tabId)) return true;
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  return isSiteOrigin(originOf(tab?.pendingUrl || tab?.url || ''));
}

/** Card ALT1: tells the room tab its film tab is open (EXT-FIX2: and whether Chrome keeps Moviemigo off its page). */
function filmState(shell: Shell): void {
  if (shell.roomTab === null) return;
  post(bridges.get(shell.roomTab), { type: 'film', open: true, ...(shell.blocked ? { blocked: shell.blocked } : {}) });
}

/** How long after the film page loaded its top frame must have connected (it connects at document_start). */
const REACH_MS = 1500;

/** The film tab's page finished loading: wake its frames, then check that our page script really runs there. */
function loaded(shell: Shell): void {
  probe(shell.tabId);
  if (shell.roomTab === null) return;
  setTimeout(() => void checkReach(shell.tabId), REACH_MS);
}

/**
 * Card EXT-FIX2 (owner, 1 Dec 2026): on a managed Chrome ("Your browser is managed by your organization") a policy
 * (`ExtensionSettings` → `runtime_blocked_hosts`) can keep every extension off a site; Chrome's own site access ("on
 * click", "on specific sites") does the same. The film tab then opened without a room layer while the room tab said the
 * film was playing there. Here the top frame's missing connection is noticed, Chrome is asked why (its error for a
 * test script names the policy), and the room tab is told so it can say what to do.
 */
async function checkReach(tabId: number): Promise<void> {
  const shell = shells.get(tabId);
  if (!shell || shell.roomTab === null || frames.get(tabId)?.has(0)) return;
  let blocked: FilmBlocked = 'none';
  let why = '';
  try {
    await chrome.scripting.executeScript({ target: { tabId }, func: () => true });
  } catch (error) {
    why = String((error as Error | undefined)?.message ?? error);
    // "This page cannot be scripted due to an ExtensionsSettings policy." / "Cannot access contents of the page…" /
    // card NIGHT1: "Frame with ID 0 is showing error page" (the film's site is down or the link is wrong).
    blocked = /polic/i.test(why) ? 'policy' : /error page/i.test(why) ? 'error' : /cannot access|permission/i.test(why) ? 'access' : 'none';
  }
  // Connected meanwhile, or the tab moved on: nothing to say.
  if (shells.get(tabId) !== shell || frames.get(tabId)?.has(0) || shell.blocked === blocked) return;
  shell.blocked = blocked;
  note(`film tab ${tabId}: no page script (${blocked})${why ? ` · ${why.slice(0, 80)}` : ''}`);
  await persist();
  filmState(shell);
}

function shellOfRoom(roomTab: number): Shell | undefined {
  for (const shell of shells.values()) if (shell.roomTab === roomTab) return shell;
  return undefined;
}

/**
 * Lets the content script cover the film page synchronously at document_start (content.ts `COVER_HASH`), so the film
 * site never shows for a frame before the room's layer (the in-place overlay did this; ALT3 review: the tab model
 * lost it). Skipped when the address already has a fragment (sites that route with it). SEC8-7 (review 8 R8-9): the
 * mark is the film origin's `coverMark` (made by the site bridge), so a page that puts a mark in its own address
 * outside a room gets no reaction.
 */
function withCover(url: string, cover: string | null): string {
  if (!cover) return url;
  try {
    const next = new URL(url);
    if (!next.hash) next.hash = `swm-cover=${cover}`;
    return next.href;
  } catch {
    return url;
  }
}

/** Card EXT-REVIEW (B5): room tab → its last `go`; the next one waits for it (two at once opened two film tabs). */
const goQueue = new Map<number, Promise<unknown>>();

function altGo(roomTab: number, roomId: string, url: string, cover: string | null): Promise<boolean> {
  const run = (goQueue.get(roomTab) ?? ready).then(() => altGoNow(roomTab, roomId, url, cover)).catch(() => false);
  goQueue.set(roomTab, run);
  void run.then(() => {
    if (goQueue.get(roomTab) === run) goQueue.delete(roomTab);
  });
  return run;
}

/**
 * Card EXT-REVIEW: the window the film tab opens in: the room tab's own window when it is a normal browser window;
 * otherwise (the site installed as an app, a popup window) the last normal window, or a new one. Chrome refuses a new
 * tab in an app window, and the film would never open.
 */
async function filmWindow(roomTabInfo: chrome.tabs.Tab): Promise<number | null> {
  const own = await chrome.windows.get(roomTabInfo.windowId).catch(() => null);
  if (own?.type === 'normal') return own.id ?? null;
  const normal = await chrome.windows.getLastFocused({ windowTypes: ['normal'] }).catch(() => null);
  note(`room window ${roomTabInfo.windowId} is ${own?.type ?? 'gone'}: film in ${normal?.id ?? 'a new window'}`);
  return normal?.type === 'normal' && normal.id !== undefined ? normal.id : null;
}

async function altGoNow(roomTab: number, roomId: string, url: string, cover: string | null): Promise<boolean> {
  // The room tab must stay alive in the background (Alt 2 especially): Chrome's Memory Saver may not discard it.
  void chrome.tabs.update(roomTab, { autoDiscardable: false }).catch(() => {});
  const old = shellOfRoom(roomTab);
  if (old && (await chrome.tabs.get(old.tabId).catch(() => null))) {
    // The film's window / tab is already open: it goes to the room's new film page and comes to the front.
    // Card EXT-REVIEW (C8): the room tab is in another room now: the overlay opens that room (a new nonce rebuilds it).
    const roomChanged = old.roomId !== roomId;
    old.roomId = roomId;
    if (roomChanged) {
      old.port?.disconnect();
      old.port = null;
      reissueNonce(old);
    }
    old.site = siteOf(url);
    old.activeFrame = null;
    old.activated = false;
    old.videoSent = null;
    sendTo(old, url);
    await persist();
    // Already on that page (the room tab was reloaded and asked again): left as it is, not reloaded or brought up.
    const now = await chrome.tabs.get(old.tabId).catch(() => null);
    if (now?.url && samePathOf(now.url, url)) {
      probe(old.tabId);
      return true;
    }
    // Card EXT-FIX: never the room's own tab (a stale entry): the film opens in a new tab instead.
    if (!(await isRoomTab(old.tabId))) {
      note(`film tab ${old.tabId} reused → ${hostOf(url)}`);
      sentAt.set(old.tabId, Date.now());
      await chrome.tabs.update(old.tabId, { url: withCover(url, cover), active: true }).catch(() => {});
      await focusTab(old.tabId);
      return true;
    }
    note(`stale film tab ${old.tabId} is a room tab: not reused`);
  }
  if (old) endShell(old.tabId);
  const roomTabInfo = await chrome.tabs.get(roomTab).catch(() => null);
  if (!roomTabInfo) {
    note(`room tab ${roomTab} not found`);
    return false;
  }
  let failure = '';
  const windowId = await filmWindow(roomTabInfo);
  const fail = (error: unknown) => {
    failure = String((error as Error | undefined)?.message ?? error);
    return null;
  };
  const tab =
    windowId === roomTabInfo.windowId
      ? await chrome.tabs.create({ url: withCover(url, cover), windowId, index: roomTabInfo.index + 1, openerTabId: roomTab, active: true }).catch(fail)
      : windowId !== null
        ? await chrome.tabs.create({ url: withCover(url, cover), windowId, active: true }).catch(fail)
        : ((await chrome.windows.create({ url: withCover(url, cover), type: 'normal', focused: true }).catch(fail))?.tabs?.[0] ?? null);
  if (tab?.windowId !== undefined && tab.windowId !== roomTabInfo.windowId) await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
  const filmTab = tab?.id;
  if (filmTab === undefined) {
    note(`new tab failed: ${failure.slice(0, 120)}`);
    return false;
  }
  note(`new film tab ${filmTab} (window ${tab?.windowId}, room window ${roomTabInfo.windowId}) → ${hostOf(url)}`);
  sentAt.set(filmTab, Date.now());
  const shell = newShell(filmTab, roomId, siteOf(url));
  shell.roomTab = roomTab;
  sendTo(shell, url);
  shells.set(filmTab, shell);
  await persist();
  probe(filmTab);
  filmState(shell);
  // Card EXT-REVIEW: a film page that never finishes loading (a stalled resource) never runs `loaded`; the reach check
  // still runs once its top frame should long have connected.
  setTimeout(() => void checkReach(filmTab), REACH_LATE_MS);
  return true;
}

/** Card EXT-REVIEW: how long after the film tab opened the reach check runs even if its page never finished loading. */
const REACH_LATE_MS = 8000;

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
  if (roomTab === undefined || !isSiteOrigin(port.sender?.origin) || port.sender?.frameId !== 0) {
    port.disconnect();
    return;
  }
  bridges.set(roomTab, port);
  roomTabs.add(roomTab);
  let queue = ready;
  port.onMessage.addListener((message: ShellPortMessage) => {
    queue = queue
      .then(async () => {
        const shell = shellOfRoom(roomTab);
        if (message.type === 'alt-voice') {
          // Card ALT2: my voice changed in the room tab (kept for an overlay that connects later).
          const voice = cleanAltVoice(message.voice);
          if (!voice) return;
          roomVoice.set(roomTab, voice);
          // Card ALT2: the film window's overlay shows it at once.
          if (shell) post(shell.port, { type: 'voice-state', voice });
          return;
        }
        if (message.type === 'cam-film') {
          // Card CAM-FILM: the room tab's side of the friends' cameras link, to its film tab's overlay (none: dropped).
          const signal = cleanFilmCamSignal(message.signal);
          if (signal && shell) post(shell.port, { type: 'cam-film', signal });
          return;
        }
        if (!shell) {
          if (message.type === 'hello') post(port, { type: 'film', open: false });
          return;
        }
        if (message.type === 'room-show') return focusTab(roomTab);
        // Card EXT-REVIEW (B3): never show or close a tab that is a room page (a stale entry): the entry goes instead.
        if ((message.type === 'film-show' || message.type === 'film-close') && (await isRoomTab(shell.tabId))) {
          note(`${message.type} refused: tab ${shell.tabId} shows our site`);
          endShell(shell.tabId);
          return;
        }
        if (message.type === 'film-show') return focusTab(shell.tabId);
        if (message.type === 'film-close') return void (await chrome.tabs.remove(shell.tabId).catch(() => {}));
        // Card ALT2: the film window's overlay plays the film (as in the normal extension); the room tab only hears
        // whether that window is open.
        if (message.type === 'hello') filmState(shell);
      })
      .catch(() => {});
  });
  port.onDisconnect.addListener(() => {
    if (bridges.get(roomTab) === port) bridges.delete(roomTab);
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
    for (const tab of tabs) if (tab.id !== undefined) void addBridge(tab.id).catch(() => {});
  });
});

/** Card EXT-FIX3: a page that was loading while the extension went in has its bridge already (the manifest's own). */
async function addBridge(tabId: number): Promise<void> {
  const [page] = await chrome.scripting.executeScript({ target: { tabId }, func: () => (globalThis as BridgeWorld).swmBridge?.() === true });
  // The same document as asked: a page loaded since then brings its own.
  if (page?.result === false) await chrome.scripting.executeScript({ target: { tabId, documentIds: [page.documentId] }, files: ['site-bridge.js'] });
}
