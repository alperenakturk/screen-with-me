// Ayarlar (isim, avatar, tema, dil, kalıcı kimlik, kayıtlı odalar…) tarayıcının deposunda durur.
// Eklenti kuruluysa aynı ayarlar eklentinin deposunda da tutulur: film sitesinin üstündeki oda
// katmanında (kabuk) çalışan sitemizin kendi deposu ana siteden ayrıdır (tarayıcı böler, bazen hiç
// izin vermez), ayarlar oraya eklentiden gelir. Her kaydın yazılma zamanı tutulur; iki tarafta
// farklıysa yeni olan geçerli.
//
// localStorage gizli sekmede veya engellenmiş çerezlerde hata verebilir; o durumda site yine
// çalışsın (bu sayfa açık kaldıkça bellekte tutulur).

import { CLIENT_ID, randomAvatar, replaceRemovedAvatar, type Avatar } from '@swm/shared/protocol';
import { EXT_SOURCE, SITE_SOURCE, type ExtKind, type ExtToSite, type SiteToExt, type StoreEntries } from '@swm/shared/shell';

/**
 * Kabuk modu: film sayfasının üstünde, eklentinin katmanının içinde açıldık (sitemiz/r/ODA?shell=1).
 * Sadece üstümüzdeki çerçeve gerçekten bir eklenti sayfasıysa (başka bir site bizi ?shell ile açıp
 * ayarlarımızı okuyamasın).
 */
const parentOrigin = location.ancestorOrigins?.[0] ?? '';
/**
 * SEC8-4 (review 8 R8-4): the overlay's one-time token (`#swm=<token>`, made by shell.html for this room). Without it
 * this is not shell mode: a film page can navigate the overlay's inner frame to any room address of ours, but it can't
 * know the token, and shell.html answers nothing (no settings, no browser id) to a page that sends the wrong one.
 */
const shellToken = /^#swm=([A-Za-z0-9_-]{16,64})$/.exec(location.hash)?.[1] ?? '';
/** The room this overlay page is for (its address); shell.html checks it against the room it opened. */
const shellRoom = /^\/r\/([^/?#]+)/.exec(location.pathname)?.[1] ?? '';
export const isShell =
  window.parent !== window && new URLSearchParams(location.search).has('shell') && parentOrigin.startsWith('chrome-extension://') && shellToken !== '' && shellRoom !== '';
/** Eklenti kurulu mu (ana sitede site-bridge sayfa açılırken yazar; kabukta zaten eklentinin içindeyiz)? */
export function hasExtension(): boolean {
  return isShell || document.documentElement.dataset.swmExtension !== undefined;
}

/** Eklenti kabuğu biliyor mu (eski sürümler bilmez: "eklentiyi güncelle")? */
export function extensionSupportsShell(): boolean {
  return isShell || document.documentElement.dataset.swmShell !== undefined;
}

/**
 * Cards ALT1 / ALT3: which extension the site bridge belongs to: 'tab' = the tab model (the one build since ALT3; an
 * old Alt 1 install says 'window' and is treated the same)
 * (the film opens in a separate window / tab, the room stays here); anything else (or none said) = the overlay.
 */
export function extKind(): ExtKind {
  const kind = document.documentElement.dataset.swmKind;
  return !isShell && (kind === 'window' || kind === 'tab') ? 'tab' : 'overlay';
}

export function postToExtension(message: SiteToExt | { type: 'go'; roomId: string; url: string }): void {
  if (isShell) window.parent.postMessage({ source: SITE_SOURCE, ...message, token: shellToken, room: shellRoom }, parentOrigin);
  else window.postMessage({ source: SITE_SOURCE, ...message }, location.origin);
}

type FromExtension = ExtToSite | { type: 'going'; ok: boolean };

/** Eklentiden gelen mesajları dinler (ana sitede köprü, kabukta üstümüzdeki eklenti sayfası). */
export function onExtensionMessage(handler: (message: FromExtension) => void): () => void {
  const listener = (event: MessageEvent) => {
    const fromBridge = !isShell && event.source === window && event.origin === location.origin;
    const fromShell = isShell && event.source === window.parent && event.origin === parentOrigin;
    if (!fromBridge && !fromShell) return;
    const data = event.data as (FromExtension & { source?: string }) | null;
    if (data?.source === EXT_SOURCE && typeof data.type === 'string') handler(data);
  };
  window.addEventListener('message', listener);
  return () => window.removeEventListener('message', listener);
}

// SEC8-4: shell.html checks each newly loaded document in its frame with `ping`; ours answers with the token.
if (isShell) {
  onExtensionMessage((message) => {
    if (message.type === 'ping') postToExtension({ type: 'pong' });
  });
}

const memory = new Map<string, string>();
/**
 * SEC8-4: in the overlay the settings (the browser id `cid` among them) live in memory only. The overlay's own storage
 * belongs to the film site's partition, where any later document in that frame could read it; the extension's store
 * gives them back on every open. Copies an older version left there are wiped.
 */
const memoryOnly = isShell;
if (memoryOnly) {
  try {
    localStorage.clear();
  } catch {
    // Storage closed: nothing there.
  }
}
const AT_KEY = '__at';
/** Card SET1: set by `freezeStore`; until the page reloads nothing is written again (e.g. on `pagehide`). */
let wiped = false;

function rawGet(key: string): string | null {
  try {
    const value = memoryOnly ? null : localStorage.getItem(key);
    if (value !== null) return value;
  } catch {
    // Depo kapalı: bellekteki.
  }
  return memory.get(key) ?? null;
}

function rawSet(key: string, value: string): void {
  if (wiped) return;
  memory.set(key, value);
  if (memoryOnly) return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Kaydedilemezse sorun değil (bellekte kalır).
  }
}

/** Her ayarın ne zaman yazıldığı (eklentiyle eşitlerken hangisi yeni?). */
let at: Record<string, number> = (() => {
  try {
    const parsed = JSON.parse(rawGet(AT_KEY) ?? '{}') as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
})();

function saveAt(): void {
  rawSet(AT_KEY, JSON.stringify(at));
}

export function load(key: string): string | null {
  return rawGet(key);
}

export function save(key: string, value: string): void {
  if (wiped) return;
  rawSet(key, value);
  at[key] = Date.now();
  saveAt();
  if (hasExtension()) postToExtension({ type: 'store-push', entries: { [key]: { v: value, at: at[key]! } } });
}

/**
 * Açılışta eklentiyle eşitle (site çizilmeden önce: dil, tema, isim doğru gelsin). Eklentide daha yeni
 * olanlar buraya yazılır, burada daha yeni (ya da eklentide hiç olmayan) olanlar eklentiye gider.
 * Eklenti yoksa ya da cevap vermezse hemen devam edilir.
 */
/** Asks the extension for its copy of the settings (null: no answer in time). */
export function askStore(wait: number): Promise<StoreEntries | null> {
  return new Promise<StoreEntries | null>((resolve) => {
    const timer = setTimeout(() => {
      off();
      resolve(null);
    }, wait);
    const off = onExtensionMessage((message) => {
      if (message.type !== 'store') return;
      clearTimeout(timer);
      off();
      resolve(message.entries && typeof message.entries === 'object' ? message.entries : {});
    });
    postToExtension({ type: 'store-hello' });
  });
}

function rawRemove(key: string): void {
  memory.delete(key);
  if (memoryOnly) return;
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage closed: only the memory copy was there.
  }
}

/**
 * Card EXT-FIX: more than one Moviemigo extension answers in this tab (e.g. an old in-place build left on beside the
 * tab-model one: each site bridge hears "go", and the old one takes this room's own tab to the film). Every bridge
 * since long before the tab model answers `store-hello` with one `store`, so the startup hello's replies are counted;
 * a second one marks `<html data-swm-ext-many>` (the site's own attribute, never a bridge's) and the room refuses to
 * send "go" until only one is left.
 */
export function extensionsMany(): boolean {
  return document.documentElement.dataset.swmExtMany === '1';
}
/** How long after the startup hello further `store` replies are counted (a second bridge answers within a few ms). */
const MANY_WINDOW_MS = 2500;

function countBridges(): void {
  if (isShell) return;
  let replies = 0;
  const off = onExtensionMessage((message) => {
    if (message.type !== 'store') return;
    replies++;
    if (replies > 1) {
      document.documentElement.dataset.swmExtMany = '1';
      off();
    }
  });
  setTimeout(off, MANY_WINDOW_MS);
}

/**
 * Returns false only in the overlay when shell.html never answered (SEC8-4: a wrong token or another room): the page
 * must not start, it would join a room as nobody (or as whoever the frame's storage remembers).
 */
export async function syncStore(): Promise<boolean> {
  if (!hasExtension()) return true;
  countBridges();
  let remote = await askStore(isShell ? 3000 : 700);
  // The overlay waits longer for a background that is still waking up (it never starts without the extension's copy).
  for (let i = 0; isShell && !remote && i < 2; i++) remote = await askStore(3000);
  if (!remote) return !isShell;
  // Eski kayıtlar (zamanı bilinmeyen): eklentide varsa onunki geçerli olsun.
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key !== AT_KEY && !(key in at)) at[key] = 1;
    }
  } catch {
    // Depo kapalı.
  }
  for (const [key, entry] of Object.entries(remote)) {
    if (key === AT_KEY || typeof entry?.v !== 'string' || typeof entry.at !== 'number') continue;
    if (entry.at > (at[key] ?? 0)) {
      // An empty value is a removed setting (`save(key, '')`, card SET1's reset): gone here too, not kept as ''.
      if (entry.v === '') rawRemove(key);
      else rawSet(key, entry.v);
      at[key] = entry.at;
    }
  }
  const push: StoreEntries = {};
  for (const [key, when] of Object.entries(at)) {
    if (when <= (remote[key]?.at ?? 0)) continue;
    const value = rawGet(key);
    if (value !== null) push[key] = { v: value, at: when };
  }
  saveAt();
  if (Object.keys(push).length) postToExtension({ type: 'store-push', entries: push });
  return true;
}

/**
 * Card SET1: "Reset this browser's Moviemigo data" (the lazy chunk `ui/browser-reset.ts` does the rest). From now on this
 * page writes nothing (a `pagehide` save would bring a setting back); returns every key this page knows of.
 */
export function freezeStore(): string[] {
  wiped = true;
  const keys = new Set<string>([...Object.keys(at), ...memory.keys()]);
  memory.clear();
  at = {};
  return [...keys].filter((key) => key !== AT_KEY);
}

/** Sadece bu sekmeye ait, sayfa yenilense de kalan kayıt (sessionStorage). */
export function sessionLoad(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function sessionSave(key: string, value: string): void {
  if (wiped) return;
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Kaydedilemezse sorun değil.
  }
}

/**
 * Card R20: a saved avatar that was removed (`REMOVED_AVATARS`) is replaced once with a random themed one: the default
 * (`avatar`, shared with the extension as `site:avatar` through `save`) and every room's own record (`me:<room>` in this
 * browser's local storage and this tab's session storage). Runs at start-up (`app.ts`); a second run finds nothing.
 */
export function replaceRemovedAvatars(pick: () => Avatar = randomAvatar): number {
  let changed = 0;
  const fixed = replaceRemovedAvatar(load('avatar'), pick);
  if (fixed) {
    save('avatar', fixed);
    changed++;
  }
  let rooms: string[] = [];
  try {
    const list = JSON.parse(load('meRooms') ?? '[]') as unknown;
    if (Array.isArray(list)) rooms = list.filter((x): x is string => typeof x === 'string');
  } catch {
    // No list: nothing to look at.
  }
  for (const room of rooms) {
    for (const [read, write] of [[load, save], [sessionLoad, sessionSave]] as const) {
      const me = parseIdentity(read(`me:${room}`));
      const swap = me && replaceRemovedAvatar(me.avatar, pick);
      if (me && swap) {
        write(`me:${room}`, JSON.stringify({ name: me.name, avatar: swap }));
        changed++;
      }
    }
  }
  return changed;
}

/** Saves the default name/avatar: what the join step offers in a room I haven't been in yet. */
export function saveIdentity(name: string, avatar?: string): void {
  save('name', name);
  if (avatar) save('avatar', avatar);
}

/**
 * Rooms are independent (owner's decision, 0.9.88): the name and avatar I use in a room are kept for that room only
 * (`me:<room>`), so changing them in one room never changes another room. The default above only fills the join step
 * of a new room. The newest rooms are kept (`meRooms`, at most ROOM_IDENTITIES).
 */
const ROOM_IDENTITIES = 50;

export function roomIdentity(roomId: string): { name: string; avatar: string } | null {
  // R17: this tab's own name in the room comes first. Two tabs of one browser may be two people ("Alex" and "Alex 2");
  // the shared record holds whichever was saved last, and a reload must not turn "Alex" into "Alex 2".
  // BH7: not in the film page's overlay. Its session storage is the overlay's own (another storage partition, kept for
  // the whole tab), so it still held the name from the last film-page visit after a rename on the main site; there the
  // shared record (synced with the main site through the extension) is the one that is up to date.
  for (const raw of [isShell ? null : sessionLoad(`me:${roomId}`), load(`me:${roomId}`)]) {
    const found = parseIdentity(raw);
    if (found) return found;
  }
  return null;
}

function parseIdentity(raw: string | null): { name: string; avatar: string } | null {
  try {
    const value = JSON.parse(raw ?? 'null') as unknown;
    if (value && typeof value === 'object' && typeof (value as { name?: unknown }).name === 'string' && typeof (value as { avatar?: unknown }).avatar === 'string') {
      return value as { name: string; avatar: string };
    }
  } catch {
    // A broken record counts as none.
  }
  return null;
}

export function saveRoomIdentity(roomId: string, name: string, avatar: string): void {
  if (!isShell) sessionSave(`me:${roomId}`, JSON.stringify({ name, avatar }));
  const current = parseIdentity(load(`me:${roomId}`));
  if (current?.name === name && current.avatar === avatar) return;
  save(`me:${roomId}`, JSON.stringify({ name, avatar }));
  let rooms: string[] = [];
  try {
    const list = JSON.parse(load('meRooms') ?? '[]') as unknown;
    if (Array.isArray(list)) rooms = list.filter((x): x is string => typeof x === 'string');
  } catch {
    // Start a new list.
  }
  rooms = [...rooms.filter((r) => r !== roomId), roomId];
  for (const old of rooms.slice(0, Math.max(0, rooms.length - ROOM_IDENTITIES))) save(`me:${old}`, '');
  save('meRooms', JSON.stringify(rooms.slice(-ROOM_IDENTITIES)));
}

/**
 * Tarayıcının kalıcı kimliği: rastgele bir kod, hesap değil. Oda yöneticisinin
 * (ve oyunlarda oyuncunun) sayfayı yenileyince yöneticiliği kaybetmemesi ve atılanın hemen geri
 * girememesi için sunucuya gönderilir.
 */
export function clientId(): string {
  const saved = load('cid');
  if (saved && CLIENT_ID.test(saved)) return saved;
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  save('cid', id);
  return id;
}

/** The last room this browser was in, for "Continue where you left off" on the home page (0.9.93.2). */
export interface LastRoom {
  id: string;
  /** The saved room's name; null for a room without one (the home page shows its friendly name). */
  name: string | null;
  at: number;
}

export function lastRoom(): LastRoom | null {
  try {
    const value = JSON.parse(load('lastRoom') ?? 'null') as Partial<LastRoom> | null;
    if (!value || typeof value.id !== 'string' || typeof value.at !== 'number') return null;
    return { id: value.id, name: typeof value.name === 'string' && value.name ? value.name : null, at: value.at };
  } catch {
    return null;
  }
}

export function saveLastRoom(id: string, name: string | null): void {
  save('lastRoom', JSON.stringify({ id, name, at: Date.now() }));
}

export function forgetLastRoom(): void {
  save('lastRoom', '');
}
