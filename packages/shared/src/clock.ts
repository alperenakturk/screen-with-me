/** Senkron motorunun ihtiyaç duyduğu tek şey: tahmini sunucu saati. */
export interface Clock {
  now(): number;
  readonly synced: boolean;
}

/**
 * Saat farkını başka bir yerden (örn. eklentinin arka planından) hazır alan saat.
 * Aynı bilgisayardaki tüm bağlamlar aynı yerel saati paylaştığı için fark yeterlidir.
 */
export class OffsetClock implements Clock {
  private offset = 0;
  private hasOffset = false;

  set(offset: number, synced: boolean): void {
    this.offset = offset;
    this.hasOffset = synced;
  }

  get synced(): boolean {
    return this.hasOffset;
  }

  now(): number {
    return Date.now() + this.offset;
  }
}

/**
 * Herkesin bilgisayar saati birkaç saniye farklı olabilir. Bu sınıf,
 * ping/pong ölçümleriyle sunucu saatini tahmin eder (NTP'nin basit hali).
 *
 * Her ölçümde: istemci `c` anında ping atar, sunucu kendi saatini `s` olarak
 * yollar, cevap `now` anında gelir. Gidiş-dönüş süresinin yarısı kadar
 * önce sunucu saati `s` idi; buradan fark (offset) hesaplanır. En kısa
 * gidiş-dönüşlü ölçüm en güvenilir olandır, o kullanılır.
 */
/**
 * LOAD1: a sample older than this is dropped, so a computer clock that jumped (sleep, an NTP step) is not judged by an
 * old low-latency sample for long. The room page samples every 5 minutes (`ROOM_CLOCK_EVERY`) and on every (re)connect.
 */
export const SAMPLE_MAX_AGE_MS = 12 * 60_000;

export class ServerClock implements Clock {
  private samples: { rtt: number; offset: number; at: number }[] = [];
  private offset = 0;

  constructor(private readonly localNow: () => number = () => Date.now()) {}

  addSample(clientSent: number, serverTime: number): void {
    const now = this.localNow();
    const rtt = now - clientSent;
    if (rtt < 0) return;
    const offset = serverTime + rtt / 2 - now;
    this.samples = this.samples.filter((sample) => now - sample.at <= SAMPLE_MAX_AGE_MS);
    this.samples.push({ rtt, offset, at: now });
    if (this.samples.length > 8) this.samples.shift();
    let best = this.samples[0]!;
    for (const sample of this.samples) if (sample.rtt < best.rtt) best = sample;
    this.offset = best.offset;
  }

  /** Server time minus local time (ms), for the 🐞 Test Lab's status. */
  get offsetMs(): number {
    return this.offset;
  }

  get synced(): boolean {
    return this.samples.length > 0;
  }

  /** Tahmini sunucu saati (ms). */
  now(): number {
    return this.localNow() + this.offset;
  }

  /** En iyi ölçümün gidiş-dönüş süresi (ms). */
  get rtt(): number | null {
    if (this.samples.length === 0) return null;
    return Math.min(...this.samples.map((s) => s.rtt));
  }
}

/**
 * A planned time to show: the estimate of the server's clock moves by some hundredths of a second, so a film time of
 * 21:00 can come back as 20:59:59.9 and must still read 21:00.
 */
export const toMinute = (at: number): number => Math.round(at / 60_000) * 60_000;
