/**
 * Senkron motoru hangi oynatıcıyla konuştuğunu bilmez; sadece bu arayüzü
 * kullanır. YouTube oynatıcısı, sayfadaki <video> öğesi ve ileride eklentinin
 * başka sitelerde bulduğu videolar bu arayüzü uygular.
 */
export interface PlayerAdapter {
  /**
   * Oynatma hızı küçük adımlarla (örn. 1.05x) ayarlanabiliyor mu?
   * Öyleyse küçük kaymalar sıçramadan, hafifçe hızlanıp yavaşlayarak düzeltilir.
   */
  readonly fineRate: boolean;
  /**
   * Card SYNC2: not `fineRate`, but a 5 % step may be tried now. YouTube's list of speeds has only steps of 0.25, yet the
   * player rounds any speed down to 0.05 (measured on the real embed, 24 Dec 2026; YouTube does not promise it). So the
   * engine asks, reads back what the player really does and leaves small gaps alone if that is anything else. False
   * while the step makes no sense: a live stream, a video that is loading.
   */
  mayNudge?(): boolean;
  /**
   * Biz sardığımızda oynatıcı kendiliğinden "oynuyor/durdu" olayları da yollar mı?
   * (YouTube yollar; tarayıcının <video>'su yollamaz.) Öyleyse sarmadan hemen
   * sonraki bir oynat/durdur olayı kullanıcıdan gelmiş sayılmaz.
   */
  readonly seekNoise?: boolean;
  /**
   * Card SYNC3: did somebody press a button or a key on the page, this player included, in the last few seconds? Only
   * the browser can say so for a player in a frame of its own. It tells a person's pause right after our seek from the
   * player's `seekNoise`. Unset: every play / pause in that second counts as noise.
   */
  pressed?(): boolean;
  /**
   * Card QA6 (2): a player that takes our commands late and flaps while it loads (SoundCloud's widget says "pause",
   * "play" and an old position on its own after a track opens and after our seek). For this many ms after it is
   * attached and after each of our seeks (not our play / pause), its play / pause events and its jumps that land near
   * the room's position (`SETTLE_NEAR_SECONDS`; a jump far away is still the person's) are its own noise:
   * nothing goes to the room and the engine just keeps it to the room. Unset: the usual 1 s window.
   */
  readonly settleMs?: number;
  getTime(): number;
  /** Videonun toplam süresi (saniye); bilinmiyorsa 0. */
  getDuration(): number;
  isPaused(): boolean;
  /** Video sona geldi mi? (Sona gelen videoyu tekrar başlatmamak için.) */
  isEnded(): boolean;
  /**
   * Oynat dense takılmadan oynayabilecek kadar yüklendi mi? ("Herkes hazır" için;
   * bilinmiyorsa true kabul edilir.)
   */
  canPlayThrough?(): boolean;
  getRate(): number;
  /** Tarayıcı otomatik oynatmayı engellerse 'blocked' döner. */
  play(): Promise<'ok' | 'blocked'>;
  pause(): void;
  seek(seconds: number): void;
  /**
   * Card SYNC5: put a video that has never played at this place and leave it standing there. YouTube starts such a video
   * when it is told to jump, so whoever joined a paused room started it for everybody. False: it has played, or is about
   * to, so `seek` it. Unset: a jump never starts this player's video.
   */
  place?(seconds: number): boolean;
  setRate(rate: number): void;
  /** Oynatıcının kendi olaylarını dinler (kullanıcı tıkladı mı, biz mi tetikledik ayırt etmez). */
  onEvent(listener: (event: PlayerEvent) => void): void;
  destroy(): void;
  /**
   * Our own volume control (0.9.90.1, the site's players have no controls of their own any more). Local only:
   * never sent to the room. 0–1.
   */
  getVolume?(): number;
  setVolume?(volume: number): void;
  isMuted?(): boolean;
  setMuted?(muted: boolean): void;
  /**
   * Open another video in the same player (YouTube: `cueVideoById`) instead of building a new one: switching shorts
   * took 1–2 s because every switch rebuilt the YouTube iframe. Resolves when the new video is cued.
   */
  load?(videoId: string): Promise<void>;
  /**
   * Card VS1: start loading the video where it stands without playing it (YouTube does not load a video it was never
   * asked to play, so a held start used to load nothing while it waited). Resolves once enough is loaded to start at
   * once, or when it gives up (never rejects). Meanwhile the player counts as paused and reports no play / pause.
   */
  prime?(): Promise<void>;
  /**
   * Card SRC3-fix1 part 3: the picture's own width / height (4:3 → 1.333), `null` while unknown or for a player that
   * cannot tell (YouTube, SoundCloud, Twitch: the room keeps 16:9). The room sizes the video's box to it on a computer.
   */
  getAspect?(): number | null;
  /** Captions: `null` = this video has none (the button stays hidden). */
  captions?(): boolean | null;
  setCaptions?(on: boolean): void;
}

export type PlayerEvent = 'play' | 'pause' | 'ratechange';

/** The room's video box ratio when nothing better is known. */
export const DEFAULT_ASPECT = 16 / 9;

/**
 * Card SRC3-fix1 part 3: the ratio the room's video box takes for a picture of `width` × `height`, or `null` to keep
 * the default 16:9 box (unknown size, or within 3% of 16:9, so a 1920×1088 file does not shrink the box by 6 px).
 * Clamped to 9:16 … 21:9 so an odd file never makes a sliver or a strip.
 */
export function boxAspect(width: number, height: number): number | null {
  if (!(width > 0) || !(height > 0) || !Number.isFinite(width) || !Number.isFinite(height)) return null;
  const ratio = Math.min(21 / 9, Math.max(9 / 16, width / height));
  return Math.abs(ratio / DEFAULT_ASPECT - 1) < 0.03 ? null : Math.round(ratio * 10000) / 10000;
}
