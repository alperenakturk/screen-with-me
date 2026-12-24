// Eklentinin parçaları arasındaki mesajlar.
//
//   site (ana sayfa)  →  site-bridge  →  arka plan (background)
//   site (kabukta)   ⇄  shell.html   ⇄  arka plan  ⇄  film sekmesindeki çerçeveler (content)
//
// Eklentinin kendi oda bağlantısı yok: odayı her zaman site tutar. Film sekmesinde site,
// eklentinin açtığı katmanın (kabuk) içinde çalışır; arka plan site ile film sayfasındaki
// senkron motoru arasında mesaj taşır.

import type { EmbedControl, EmbedReply, EmbedRequest, EmbedStatus } from '@swm/shared/embed';
import type { ClientMessage, PlaybackState } from '@swm/shared/protocol';
import type { AltVoice, AltVoiceCommand, FilmBlocked, FilmCamSignal, Rect, ShellLayout, StoreEntries } from '@swm/shared/shell';

/** Çerçevelerin "bir sekmede oda var mı" diye baktığı yer (chrome.storage.session): kabuklu sekmeler. */
export const SESSIONS_KEY = 'sessions';
/**
 * Card EXT-FIX2: the background's last steps with tabs (chrome.storage.session, the popup's "Details for a bug report"):
 * which tab asked to go, which tab opened or was sent where (host only), and a room tab that left our site.
 */
export const TRAIL_KEY = 'trail';
/** Card E9-9: 'tr' or 'en', the only one of the site's settings in `chrome.storage.local` (written by `store.ts`). */
export const LANG_KEY = 'swm-lang';

/** Film çerçevesi ⇄ arka plan. */
export const PORT_NAME = 'swm';
/** shell.html ⇄ arka plan. */
export const SHELL_PORT_NAME = 'swm-shell';
/** Cards ALT1 / ALT3: our site's room tab (site-bridge) ⇄ background. */
export const BRIDGE_PORT_NAME = 'swm-bridge';
/** The site bridge's own world in the page: it says there that it runs and still belongs to the extension. */
export interface BridgeWorld {
  swmBridge?: () => boolean;
}
/** Çerçeve → arka plan */
export type FrameMessage =
  /** SEC8-7: the top frame put its overlay back (the page removed or wrapped it): a fresh nonce for the new shell.html. */
  | { type: 'shell-again' }
  /** `size` tanı içindir: en iyi videonun ekrandaki boyutu. */
  | { type: 'candidate'; score: number; size?: string }
  /** Videonun durumu (sitedeki ilerleme çubuğu ve pin şeridi için). */
  | { type: 'status'; status: EmbedStatus }
  /** Film sayfasında basılan kısayol ya da film sitesinin tam ekran düğmesi siteye iletilsin. */
  /** `ptt` + `code` (card PTT1): the push-to-talk key the site's layout named, matched by its `KeyboardEvent.code`. */
  | { type: 'key'; key: string; up?: boolean; code?: string; ptt?: boolean }
  | { type: 'fullscreen' }
  /**
   * Fare film sayfasında oynadı (oda görünümünde): sitenin tam ekran kontrolleri belirsin. `click`: tıklandı (hemen
   * ardından sekme başka siteye giderse reklam yönlendirmesi sayılır, katman kalkmaz).
   */
  | { type: 'activity'; click?: boolean; edge?: boolean }
  /** Üst çerçeve: delik açıldı (sayfa gizli, video yerinde); site deliğin içini saydam yapabilir. */
  | { type: 'hole' }
  /** Bizim tam ekranımız bitti/başladı (üst çerçeve: Esc vb.). */
  | { type: 'fullscreen-changed'; on: boolean }
  /** SEC8-7: the film page (top frame) has something of its own in the browser's top layer (an open popover / dialog). */
  | { type: 'top-layer'; on: boolean }
  /** Seçim modunda kullanıcı bu çerçevedeki bir videoyu seçti ("🎯 Bunu senkronla"). */
  | { type: 'picked' }
  | { type: 'send'; message: ClientMessage };

/** Arka plan → çerçeve */
export type BackgroundMessage =
  | { type: 'activate'; state: PlaybackState; offset: number; synced: boolean }
  /** Senkron bu çerçevede dursun; `pause`: odada artık bu film yok, video da dursun. */
  | { type: 'deactivate'; pause?: boolean }
  /** Bu sekmede oda yok: çerçeve uykuya dönsün. */
  | { type: 'idle' }
  | { type: 'state'; state: PlaybackState }
  | { type: 'clock'; offset: number; synced: boolean }
  /** Sitenin kontrollerinden gelen komut (tam ekran çubuğu, pin şeridi, hız). */
  | { type: 'control'; control: EmbedControl }
  /**
   * Üst çerçeve: odanın katmanını (kabuk) aç. SEC8-4 (review 8 R8-7): `nonce` is new for every open; the content script
   * hands it to its own shell.html (postMessage to the extension's origin) and the background accepts only the shell
   * port that says it, once, so a copy of shell.html the film page frames itself never gets the room.
   */
  | { type: 'shell-open'; roomId: string; nonce: string }
  /** SEC9-2 (review 9): our own shell.html took the nonce and joined (the top frame stops waiting for it). */
  | { type: 'shell-bound' }
  /**
   * Katmanın hâli tüm çerçevelere: `active` videolu çerçeve mi. Üst çerçeve `hole`'a göre videoyu
   * yerleştirir; ara çerçeveler videolu iç çerçeveyi kendi alanlarına büyütür.
   */
  /** `fromSite`: yerleşimi site bildirdi (yoksa arka planın yer tutucusu: katman henüz boyanmadı, örtü kalsın). */
  | { type: 'shell-layout'; layout: ShellLayout; active: boolean; fromSite: boolean }
  /** Üst çerçeve: film sayfasını tam ekran yap / çık. */
  | { type: 'shell-fullscreen'; on: boolean }
  /** Elle video seçimi: videoların üstüne "Bunu senkronla" düğmeleri çizilsin / kalksın. */
  | { type: 'pick'; on: boolean }
  /** Başka bir çerçevedeki video seçildi: bu çerçevenin elle seçimi geçersiz. */
  | { type: 'unpick' };

/** Arka plan → sekmedeki tüm çerçeveler: "bu sekmede oda var, videonu bildir". */
export const PROBE = 'swm-probe';

/** SEC8-4: the content script → its shell.html: the port nonce (`{ source: SHELL_KEY_SOURCE, nonce }`). */
export const SHELL_KEY_SOURCE = 'swm-shell-key';

/** shell.html → arka plan */
export type ShellPortMessage =
  /** `nonce` (SEC8-4): the one the content script gave this shell.html (the room tab's bridge sends none). */
  | { type: 'hello'; nonce?: string }
  | { type: 'embed'; request: EmbedRequest }
  | { type: 'layout'; layout: ShellLayout }
  | { type: 'navigate'; url: string }
  | { type: 'fullscreen'; on: boolean }
  | { type: 'pick'; on: boolean }
  /** Site bir bağlantıyı yeni sekmede açıyor (sohbetteki link): o sekme reklam sayılıp kapatılmasın. */
  | { type: 'open-ok' }
  /** Kapatılan reklam sekmesini geri aç ("Geri aç"). */
  | { type: 'reopen'; url: string }
  /** Card ALT1 (from the room tab's bridge): show / close the film's window or tab. */
  | { type: 'film-show' }
  | { type: 'film-close' }
  /** Card ALT2 (from the room tab's bridge): my voice now. */
  | { type: 'alt-voice'; voice: AltVoice }
  /** Card ALT2: bring the room's own tab up (bridge, or the film window's overlay: "🏠 Show room"). */
  | { type: 'room-show' }
  /** Card ALT2 (from the film window's overlay): a voice button, for the room tab's one voice connection. */
  | { type: 'voice-cmd'; cmd: AltVoiceCommand }
  /** Card CAM-FILM (room tab bridge or the film tab's overlay): the friends' cameras link, passed to the other side. */
  | { type: 'cam-film'; signal: FilmCamSignal };

/** Arka plan → shell.html */
export type ShellPortReply =
  /** Bu sekmenin odası: shell.html sitemizi ancak bunu alınca açar (başka bir sayfaya gömülen shell.html hiçbir şey açmaz). */
  | { type: 'room'; roomId: string }
  | { type: 'reply'; reply: EmbedReply }
  /** `via` (card EXT9-1): the address we sent the tab to, which redirected here. */
  | { type: 'page'; url: string; strayed?: boolean; via?: string; status?: number }
  | { type: 'video'; found: boolean }
  | { type: 'fullscreen'; on: boolean }
  | { type: 'hole' }
  /** SEC8-7: see FrameMessage `top-layer`. */
  | { type: 'top-layer'; on: boolean }
  | { type: 'picked' }
  | { type: 'tab-closed'; url: string }
  /** Card ALT1 (to the room tab's bridge): the film's window / tab is open or was closed. */
  | { type: 'film'; open: boolean; blocked?: FilmBlocked }
  /** Card ALT2 (to the room tab's bridge): a voice button was pressed in the film window. */
  | { type: 'voice-cmd'; cmd: AltVoiceCommand }
  /** Card ALT2 (to the film window's overlay): my voice as the room tab has it. */
  | { type: 'voice-state'; voice: AltVoice }
  /** Card CAM-FILM (to the other side): the friends' cameras link. */
  | { type: 'cam-film'; signal: FilmCamSignal };

/** Ana site → arka plan (site-bridge üzerinden): "bu sekme film sayfasına gitsin, odanın katmanıyla". */
export interface SiteGoMessage {
  type: 'site-go';
  roomId: string;
  url: string;
  /** SEC8-7: the film origin's cover mark (`cover-key.ts`; only content scripts can make it). */
  cover?: string;
}

/** Card E9-9: the site's settings, asked of the background by the site bridge and shell.html (`store-client.ts`). */
export type StoreMessage = { type: 'store-get' } | { type: 'store-put'; entries: StoreEntries };

export type { Rect };
