// "Kabuk": film kendi sekmesinde oynarken eklenti, sitenin oda sayfasını sayfanın üstüne tam
// ekran bir katman olarak açar (film sayfası → eklentinin shell.html'i → sitemiz?shell=1).
// Katmanda videonun olduğu yere bir delik açılır; film sitesinin videosu o deliğe yerleşir.
// Böylece film sayfasındaki arayüz sitenin birebir aynısıdır. Oda bağlantısını site tutar;
// eklenti sadece site ile film çerçevesindeki senkron motoru arasında mesaj taşır.
// Bu dosya üç tarafın (site, shell.html, arka plan) ortak mesajlarını içerir.

import { cleanPttCode, type EmbedReply, type EmbedRequest } from './embed.ts';
import type { Member, RtcRequest, RtcResult, Signal, VoiceMode } from './protocol.ts';

/** Ekrandaki bir dikdörtgen (CSS pikseli, görünür alana göre). */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Katmanın hâli:
 * - `bar`: video henüz bulunmadı; üstte ince şerit, film sayfası görünür (kullanıcı oynat'a basabilsin).
 * - `full`: oda görünümü; `hole` videonun yeri, `islands` deliğin içinde yine görünmesi gerekenler
 *   (tepki kartları, bekleme bandı, kartlar).
 * - `open`: tam katman, delik yok (odada YouTube gibi sitenin kendi oynattığı bir şey var).
 */
export type ShellLayout =
  | { mode: 'bar'; height: number }
  /** `ptt` (card PTT1): the push-to-talk key (`KeyboardEvent.code`) the film page passes on; absent = push-to-talk off. */
  | { mode: 'full'; hole: Rect; islands: Rect[]; ptt?: string }
  | { mode: 'open' };

/** Ayar deposunun bir kaydı: değer ve ne zaman yazıldığı (hangisi yeniyse o geçerli). */
export interface StoreEntry {
  v: string;
  at: number;
}

export type StoreEntries = Record<string, StoreEntry>;

/** Site → eklenti (ana sitede site-bridge, kabukta shell.html dinler). */
export type SiteToExt =
  | { type: 'store-hello' }
  /** Kabuktaki oda sayfası dinlemeye başladı: sayfa adresi / video durumu yeniden gelsin (önceden gelen kaçmış olabilir). */
  | { type: 'shell-ready' }
  /** Sitede değişen ayarlar (ya da eklentide olmayan/daha eski olanlar). */
  | { type: 'store-push'; entries: StoreEntries }
  | { type: 'embed'; request: EmbedRequest }
  | { type: 'layout'; layout: ShellLayout }
  /** Sekmeyi başka bir adrese götür (yeni film sayfası ya da sitedeki oda). */
  | { type: 'navigate'; url: string }
  /** Bizim ⛶: film sayfasının tamamı tam ekran olsun (katman ve video birlikte). */
  | { type: 'fullscreen'; on: boolean }
  /** Elle video seçimi: film sayfasındaki videoların üstünde "Bunu senkronla" düğmeleri (aç/kapat). */
  | { type: 'pick'; on: boolean }
  /** Kullanıcı sitede bir bağlantıyı yeni sekmede açıyor: o sekme reklam sayılıp kapatılmasın. */
  | { type: 'open-ok' }
  /** Kapatılan reklam sekmesini geri aç. */
  | { type: 'reopen'; url: string }
  /** Film sayfasında sesli sohbet: eklentinin görünmeyen sayfası (offscreen) mikrofonu ve bağlantıları tutar. */
  | { type: 'voice'; msg: VoiceUp }
  /** Card ALT1 (Alt 1 / Alt 2 extensions only): bring the film's own window / tab to the front, or close it. */
  | { type: 'film-show' }
  | { type: 'film-close' }
  /** Card ALT2: my voice as the room tab has it now, for the film window's overlay (sent when it changes). */
  | { type: 'voice-state'; voice: AltVoice }
  /** Card ALT2: bring the room's own tab / window to the front ("🏠 Show room"; a join that needs a question). */
  | { type: 'room-show' }
  /** Card ALT2 (the film window's overlay): a voice button, done by the room tab's one voice connection. */
  | { type: 'voice-cmd'; cmd: AltVoiceCommand };

/**
 * Card ALT2 (Alt 1 / Alt 2 only): my voice, for the overlay in the film's window. Voice is ONE connection, owned by the
 * room tab: the overlay's voice card shows this state and sends commands back; it never opens voice of its own.
 */
export interface AltVoice {
  /** The room has voice (the server offers it). */
  available: boolean;
  /** I am in voice. */
  active: boolean;
  mic: boolean;
  deaf: boolean;
  /** Push-to-talk is on (the mic button is held to talk). */
  ptt: boolean;
  talking: boolean;
}

export type AltVoiceCommand = 'join' | 'leave' | 'mic' | 'deaf' | 'talk-on' | 'talk-off';
export const ALT_VOICE_COMMANDS: readonly AltVoiceCommand[] = ['join', 'leave', 'mic', 'deaf', 'talk-on', 'talk-off'];

/** A clean copy of an `AltVoice` from another context, or null. */
export function cleanAltVoice(x: unknown): AltVoice | null {
  if (!x || typeof x !== 'object') return null;
  const v = x as Record<string, unknown>;
  const b = (key: string) => v[key] === true;
  return { available: b('available'), active: b('active'), mic: b('mic'), deaf: b('deaf'), ptt: b('ptt'), talking: b('talking') };
}

/** Card ALT1: which extension is installed (`data-swm-kind`; absent = an older one = the overlay). */
export type ExtKind = 'overlay' | 'window' | 'tab';

/** Eklenti → site. */
export type ExtToSite =
  | { type: 'store'; entries: StoreEntries }
  | { type: 'reply'; reply: EmbedReply }
  /**
   * Film sekmesinin adresi (odadaki sayfa bu mu?). `strayed`: film sayfası reklam yönlendirmesiyle başka bir siteye
   * gitti (oda hâlâ aynı filmde; site "Filme geri dön" der).
   */
  | { type: 'page'; url: string; strayed?: boolean; via?: string }
  /** Film sayfasında senkronlanacak video bulundu mu? */
  | { type: 'video'; found: boolean }
  /** Tam ekran değişti (Esc ile çıkıldı vb.). */
  | { type: 'fullscreen'; on: boolean }
  /**
   * Film sayfasında delik açıldı: sayfa gizlendi, video deliğe oturdu. Site deliğin içini ancak bundan sonra saydam
   * yapar (önce yapınca, eklenti sayfayı gizleyene kadar geçen birkaç milisaniyede film sitesi görünüyordu).
   */
  | { type: 'hole' }
  /** Kullanıcı film sayfasında bir videoyu seçti: seçim modu bitti, senkron artık o videoda. */
  | { type: 'picked' }
  /** Film sayfasının açtığı bir sekme (başka siteye giden, büyük ihtimalle reklam) kapatıldı. */
  | { type: 'tab-closed'; url: string }
  /** Eklentinin kabukta neleri desteklediği (eski eklentide gelmez: o zaman ses kapalı kalır; `cam` 0.9.65'ten). */
  /** `version` (card EXT9-1): the extension's version; older ones send none (they don't follow a moved film address). */
  /** `compat` / `store` (EXT9-1b): its `EXT_COMPAT` and whether it came from the Web Store (Chrome updates it). */
  | { type: 'caps'; voice: boolean; cam?: boolean; version?: string; compat?: number; store?: boolean }
  /** Card ALT1 (Alt 1 / Alt 2 only): the film's separate window / tab is open (or was closed). */
  | { type: 'film'; open: boolean }
  /** Card ALT2 (Alt 1 / Alt 2 only): a voice button was pressed in the film window's overlay. */
  | { type: 'voice-cmd'; cmd: AltVoiceCommand }
  /** Card ALT2 (to the film window's overlay): my voice as the room tab has it. */
  | { type: 'voice-state'; voice: AltVoice }
  | { type: 'voice'; msg: VoiceDown };

/**
 * Site → eklentinin ses sayfası (offscreen). Film sayfasındaki katmanda mikrofon izni film sitesinin adına sorulurdu;
 * ses bu yüzden eklentide çalışır, oda bağlantısı yine sitede kalır (bağlantı mesajlarını site taşır).
 */
export type VoiceUp =
  /** Bu sitenin (yeni bağlantının) haberi: ses sayfası durumunu söyler. */
  | { op: 'hello' }
  /** `quiet`: kendiliğinden yeniden katılma (izin yoksa izin sekmesi açılmaz, sessizce vazgeçilir). */
  | { op: 'join'; mode: VoiceMode; myId: string; members: Member[]; quiet?: boolean; mic?: boolean }
  /** Seste iken site yeniden bağlandı (yeni üye kimliği): bağlantılar baştan kurulur, mikrofon kalır. */
  | { op: 'reset'; myId: string; members: Member[] }
  | { op: 'leave' }
  | { op: 'mic'; on: boolean }
  /** My volume for each person (0–1, 0 = muted for me; Discord-like, 0.9.85). Old extensions ignore it. */
  | { op: 'volume'; volumes: Record<string, number> }
  | { op: 'members'; myId: string | null; members: Member[] }
  | { op: 'signal'; from: string; data: Signal }
  | { op: 'rtc-result'; id: number; result: RtcResult }
  /** Kameramı aç/kapa (izin yoksa izin sekmesi kamerayı da sorar). */
  /**
   * CAM5: `quiet` = turn it back on after a page switch only if the camera is already allowed (no permission tab
   * opens by itself); old extensions ignore it.
   */
  | { op: 'cam'; on: boolean; quiet?: boolean }
  /** Görüntü köprüsünün cevabı / ağ adayı (ses sayfası ⇄ katmandaki site, aynı bilgisayarda). */
  | { op: 'loop'; data: Signal }
  /**
   * The devices I chose (0.9.91.14), by their names: device ids differ per site, so the extension finds the one with
   * that name; '' = the default one. Sent with every join and when I change them. Old extensions ignore it.
   */
  | { op: 'pick'; devices: DevicePicks }
  /** Which microphones / cameras / speakers there are (the extension has the permission that shows their names). */
  | { op: 'devices' };

/** Chosen devices by name ('' = the default one). */
export interface DevicePicks {
  mic: string;
  cam: string;
  speaker: string;
}

export interface DeviceInfo {
  kind: 'audioinput' | 'videoinput' | 'audiooutput';
  label: string;
}

/** Eklentinin ses sayfası → site. */
export type VoiceDown =
  | { op: 'state'; active: boolean; mic: boolean; cam?: boolean }
  /** Odaya "seste miyim / mikrofonum" bildir (site kendi bağlantısından yollar). */
  | { op: 'announce'; on: boolean; mic?: boolean; cam?: boolean }
  | { op: 'signal'; to: string; data: Signal }
  | { op: 'rpc'; id: number; request: RtcRequest }
  /** Dinlenenlerin ses seviyesi (0–1) ve kendi mikrofonumun seviyesi. */
  | { op: 'levels'; levels: [string, number][]; me: number }
  | { op: 'failed'; memberId: string }
  /** The browser forbids direct connections (no network address gathered, `ice-watch.ts`; 0.9.91.17). */
  | { op: 'blocked' }
  /** Katılamadı: `denied` mikrofon izni verilmedi. */
  | { op: 'error'; code: 'denied' | 'failed' }
  /** Kamera açılamadı. */
  | { op: 'cam-error' }
  /**
   * Görüntü köprüsü: kameralar ses sayfasının bağlantılarına gelir; katmandaki site onları bu yerel bağlantıyla alır.
   * Teklifle birlikte hangi kanalın (mid) kimin kamerası olduğu (`me`: kendi önizlemem). `data` yoksa: hiç kamera yok,
   * köprü kapandı.
   */
  | { op: 'loop'; data?: Signal; cams?: [string, string][] }
  /** Answer to `devices`. */
  | { op: 'devices'; list: DeviceInfo[] };

/** Site ⇄ site-bridge / shell.html mesajlarındaki kaynak etiketleri. */
export const SITE_SOURCE = 'screenwithme-site';
export const EXT_SOURCE = 'screenwithme-extension';

/** Ana sitedeki köprünün desteklediği kabuk sürümü (eski eklenti bunu yazmaz → "güncelle" kartı). */
export const SHELL_VERSION = '1';

/**
 * Card EXT9-1b: the site ↔ extension contract number. It moves ONLY when the site needs something an older extension
 * doesn't do (a message, a field, a behaviour the room relies on), never per release: the site says "update the
 * extension" only when the installed one's number is lower (a store user can't update on demand, so a release-number
 * check would nag them after every deploy). Extensions before it send none (= 0). 1: follows a film that moved (EXT9-1).
 * CI runs the site against the previous release's extension (`scripts/harness/embed/mixed.mjs`), so a contract change
 * that forgets this number fails there.
 */
export const EXT_COMPAT = 1;

/** Delikli katmanın kırpma yolu: tüm ekran, içinde delik, deliğin içinde adacıklar (evenodd). */
export function holePath(width: number, height: number, hole: Rect, islands: Rect[]): string {
  const box = (r: Rect) => `M${r.x} ${r.y}H${r.x + r.w}V${r.y + r.h}H${r.x}Z`;
  const parts = [box({ x: 0, y: 0, w: width, h: height }), box(hole), ...islands.map(box)];
  return `path(evenodd, "${parts.join('')}")`;
}

/**
 * Üst üste binen adacıkları kapsayan tek dikdörtgende birleştirir. Kesme yolu çift-tek kuralıyla çizilir: iki
 * adacığın kesiştiği yer iki kez sayılıp katmandan kesilirdi (art arda atılan emojiler yarım/silik görünüyordu).
 */
export function mergeRects(rects: Rect[]): Rect[] {
  const out = rects.map((r) => ({ ...r }));
  const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (let merged = true; merged; ) {
    merged = false;
    for (let i = 0; i < out.length && !merged; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!;
        const b = out[j]!;
        if (!overlap(a, b)) continue;
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        out[i] = { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
        out.splice(j, 1);
        merged = true;
        break;
      }
    }
  }
  return out;
}

/** Gelen dikdörtgen geçerli mi (sayılar, makul boyut)? Bozuk mesaj yerleşimi bozmasın. */
export function isRect(x: unknown): x is Rect {
  const r = x as Rect | null;
  return (
    !!r &&
    [r.x, r.y, r.w, r.h].every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 100_000) &&
    r.w >= 0 &&
    r.h >= 0
  );
}

/** Gelen yerleşimi doğrular (en fazla 12 adacık). */
export function cleanLayout(x: unknown): ShellLayout | null {
  const l = x as Partial<{ mode: string; height: number; hole: unknown; islands: unknown; ptt: unknown }> | null;
  if (l?.mode === 'open') return { mode: 'open' };
  if (l?.mode === 'bar') return typeof l.height === 'number' && l.height > 0 && l.height < 400 ? { mode: 'bar', height: Math.round(l.height) } : null;
  if (l?.mode === 'full' && isRect(l.hole) && Array.isArray(l.islands)) {
    const ptt = cleanPttCode(l.ptt);
    return { mode: 'full', hole: l.hole, islands: l.islands.filter(isRect).slice(0, 12), ...(ptt ? { ptt } : {}) };
  }
  return null;
}

export type { EmbedReply, EmbedRequest };
