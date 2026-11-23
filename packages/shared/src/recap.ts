import { shotAt, type RecapPhoto } from './recap-photo.ts';
import type { Avatar } from './protocol.ts';

/**
 * Oturum özeti ("blend"): sunucu odada olanları sayar (StatsTracker), biri özeti açınca sayaçlar
 * bir Recap'e dönüşür ve sıfırlanır. İstemci bundan her seferinde farklı birkaç ilginç kart seçer
 * (chooseFacts). Kişiler kalıcı anahtarla sayılır ama özete sadece ad/avatar girer.
 */

export interface PersonStats {
  name: string;
  avatar?: Avatar;
  chat: number;
  reactions: number;
  pins: number;
  pauses: number;
  seeks: number;
  /** Emoji → kaç kez (özel emojiler '🖼️' altında). */
  emoji: Record<string, number>;
}

export interface StatsData {
  since: number;
  /** Son sayım anı; oda boşken null (boş odada geçen süre sayılmaz). */
  tick: number | null;
  watchMs: number;
  /** Videoda ilerlenen süre (hızla çarpılmış): ortalama hız = videoMs / watchMs. */
  videoMs: number;
  videos: number;
  titles: string[];
  lastItem: string | null;
  peak: number;
  people: Record<string, PersonStats>;
  /** Son hareket (izleme, sohbet, tepki…); bundan uzun ara verilince yeni oturum başlar. */
  last?: number;
  /** Card RC1: time watched while two or more people were in the room (the recap unlocks at `RECAP_READY_MS`). */
  togetherMs?: number;
  /** Card RC1: when the host showed this session's recap to everyone (once per session). */
  shownAt?: number;
}

export interface RecapPerson {
  name: string;
  avatar?: Avatar;
  chat: number;
  reactions: number;
  pins: number;
  pauses: number;
  seeks: number;
  /** En çok attığı emoji (varsa). */
  top?: string;
  sad: number;
  laugh: number;
}

export interface Recap {
  id: string;
  from: number;
  to: number;
  watchSec: number;
  videoSec: number;
  videos: number;
  titles: string[];
  peak: number;
  chat: number;
  reactions: number;
  pins: number;
  pauses: number;
  seeks: number;
  /** Odanın en çok kullandığı emojiler (en fazla 3). */
  emojis: Array<[string, number]>;
  people: RecapPerson[];
  /** Card RC1: a finished session's recap that was shown to everyone (one that wasn't is offered next time, N4). */
  shown?: boolean;
}

const SAD = new Set(['😢', '💔', '😭']);
const LAUGH = new Set(['😂', '🤡', '💀']);
export const STICKER_MARK = '🖼️';
const MAX_PEOPLE = 30;

export function emptyStats(now: number): StatsData {
  return { since: now, tick: now, watchMs: 0, videoMs: 0, videos: 0, titles: [], lastItem: null, peak: 0, people: {} };
}

type Who = { name: string; avatar?: Avatar };

/** İzlemeye bu kadar ara verilince yeni oturum başlar (kaydedilmemiş özet silinir). */
export const SESSION_GAP_MS = 4 * 3600_000;
/** Card RC1: the recap can be shown to everyone after this much watching together (two or more people). */
// Card RC2 (owner, 21 Nov 2026): the recap waits for 2 hours together (it was 30 min) and never offers itself.
export const RECAP_READY_MS = 2 * 3600_000;
/** Card RC1: one scene of the show; the 3-2-1 before the first one. */
export const RECAP_SCENE_MS = 5000;
export const RECAP_COUNTDOWN_MS = 3000;
/** Card RC1: one "ask the host" per person in this long. */
export const RECAP_ASK_GAP_MS = 10 * 60_000;

/** Card RC1: the room's recap for everyone, played in the video's place (the same scenes, in step). */
export interface RecapShow {
  id: string;
  /** Server time the first scene starts (after the 3-2-1). */
  at: number;
  facts: Fact[];
  recap: Recap;
  /** Member id of the host who showed it. */
  by: string;
  /**
   * Card RC4: server time when this copy was sent (optional). A client whose server clock is not measured yet plays the
   * show from this instead of its own computer's clock, so a skewed clock never jumps it to the end.
   */
  now?: number;
  /** Card RC3: the group photo after the poster (optional: old clients ignore it and end at the poster). */
  photo?: RecapPhoto;
}

/** Card RC1: how close this session is to its recap. `sec` = watched together at server time `at`. */
export interface RecapStatus {
  sec: number;
  at: number;
  shown: boolean;
  /** When this session started (it names the session: a nudge is once per person per session). */
  since: number;
}

/** Card RC3: the keepsake stays this long after the last photo before the show may be dropped (time to save it). */
export const RECAP_PHOTO_KEEP_MS = 3 * 60_000;

/**
 * How long a show lasts on screen before it may be dropped (its scenes plus a minute on the last one; with the group
 * photo, its last take's shot plus `RECAP_PHOTO_KEEP_MS`).
 */
export function recapShowEnd(show: Pick<RecapShow, 'at' | 'facts' | 'photo'>): number {
  const scenes = show.at + show.facts.length * RECAP_SCENE_MS + 60_000;
  return show.photo ? Math.max(scenes, shotAt(show.photo) + RECAP_PHOTO_KEEP_MS) : scenes;
}

export class StatsTracker {
  data: StatsData;

  /** `clock`: şimdiki zaman (testlerde sahte saat verilir). */
  constructor(data?: StatsData | null, now = Date.now(), private readonly clock: () => number = Date.now) {
    this.data = data && typeof data.since === 'number' && data.people ? data : emptyStats(now);
  }

  /**
   * Oynarken geçen süreyi ekler. Oda durumu her değişmeden ÖNCE eski durumla çağrılır.
   * `present`: odada biri var mı (yoksa sayım durur, dönünce kaldığı yerden başlar).
   */
  tick(now: number, playing: boolean, rate: number, present: boolean, together = false): void {
    if (playing && present) this.activity(now);
    const d = this.data;
    if (d.tick !== null && playing && now > d.tick) {
      const ms = Math.min(now - d.tick, 6 * 3600_000);
      d.watchMs += ms;
      d.videoMs += ms * rate;
      // Card RC1 (b): only watching together counts toward the recap's 30 minutes.
      if (together) d.togetherMs = (d.togetherMs ?? 0) + ms;
    }
    d.tick = present ? now : null;
  }

  /** Card RC1: the session's recap may be shown to everyone (30 min together, not shown yet). */
  ready(): boolean {
    return !this.data.shownAt && (this.data.togetherMs ?? 0) >= RECAP_READY_MS;
  }

  status(now: number): RecapStatus {
    return { sec: Math.floor((this.data.togetherMs ?? 0) / 1000), at: now, shown: !!this.data.shownAt, since: this.data.since };
  }

  /** Card RC1 (d): the session that just ended (a ≥ 4 h gap), for the room's recap list; taken once. */
  ended: Recap | null = null;

  /**
   * Bir hareket oldu. Son hareketten bu yana SESSION_GAP_MS geçtiyse önceki oturum kapanır (kaydedilmediyse
   * silinir) ve yeni oturum başlar: "bugünün özeti" gece yarısını geçen izlemeyi de aynı oturumda sayar.
   */
  activity(now = this.clock()): void {
    const last = this.data.last ?? this.data.since;
    // Card RC1 (a): "after 4 h" means 4 h or more, as the help page says.
    if (now - last >= SESSION_GAP_MS) {
      if (!this.isEmpty()) this.ended = { ...this.recap(last, `s${this.data.since.toString(36)}`), ...(this.data.shownAt ? { shown: true } : {}) };
      this.reset(now, true);
    }
    this.data.last = now;
  }

  private person(key: string, who: Who): PersonStats {
    this.activity();
    let p = this.data.people[key];
    if (!p) {
      // Çok kalabalık odada sayaçlar şişmesin.
      if (Object.keys(this.data.people).length >= MAX_PEOPLE) {
        return { name: who.name, chat: 0, reactions: 0, pins: 0, pauses: 0, seeks: 0, emoji: {} };
      }
      p = { name: who.name, chat: 0, reactions: 0, pins: 0, pauses: 0, seeks: 0, emoji: {} };
      this.data.people[key] = p;
    }
    p.name = who.name;
    if (who.avatar) p.avatar = who.avatar;
    return p;
  }

  chat(key: string, who: Who): void {
    this.person(key, who).chat++;
  }

  reaction(key: string, who: Who, emoji: string | null): void {
    const p = this.person(key, who);
    p.reactions++;
    const mark = emoji ?? STICKER_MARK;
    p.emoji[mark] = (p.emoji[mark] ?? 0) + 1;
  }

  pin(key: string, who: Who): void {
    this.person(key, who).pins++;
  }

  action(key: string, who: Who, action: string): void {
    if (action === 'pause') this.person(key, who).pauses++;
    else if (action === 'seek') this.person(key, who).seeks++;
  }

  /** Yeni bir video açıldı (aynı öğe tekrar sayılmaz). */
  video(itemId: string, title: string | null): void {
    this.activity();
    if (this.data.lastItem === itemId) return;
    this.data.lastItem = itemId;
    this.data.videos++;
    if (title) this.data.titles = [...this.data.titles.filter((x) => x !== title), title].slice(-5);
  }

  /** Başlık sonradan bulunduysa listeye ekler. */
  title(itemId: string, title: string): void {
    if (this.data.lastItem === itemId && !this.data.titles.includes(title)) this.data.titles = [...this.data.titles, title].slice(-5);
  }

  people(count: number): void {
    if (count > this.data.peak) this.data.peak = count;
  }

  /** Gösterecek bir şey yok mu (1 dk'dan az izleme ve hiç etkileşim yok)? */
  isEmpty(): boolean {
    const d = this.data;
    const any = Object.values(d.people).some((p) => p.chat + p.reactions + p.pins > 0);
    return d.watchMs < 60_000 && !any;
  }

  recap(now: number, id: string): Recap {
    const d = this.data;
    const people = Object.values(d.people).map((p): RecapPerson => {
      const sorted = Object.entries(p.emoji).sort((a, b) => b[1] - a[1]);
      const out: RecapPerson = {
        name: p.name,
        chat: p.chat,
        reactions: p.reactions,
        pins: p.pins,
        pauses: p.pauses,
        seeks: p.seeks,
        sad: Object.entries(p.emoji).reduce((n, [e, c]) => n + (SAD.has(e) ? c : 0), 0),
        laugh: Object.entries(p.emoji).reduce((n, [e, c]) => n + (LAUGH.has(e) ? c : 0), 0),
      };
      if (p.avatar) out.avatar = p.avatar;
      if (sorted[0]) out.top = sorted[0][0];
      return out;
    });
    const totals: Record<string, number> = {};
    for (const p of Object.values(d.people)) for (const [e, c] of Object.entries(p.emoji)) totals[e] = (totals[e] ?? 0) + c;
    const sum = (k: 'chat' | 'reactions' | 'pins' | 'pauses' | 'seeks') => people.reduce((n, p) => n + p[k], 0);
    return {
      id,
      from: d.since,
      to: now,
      watchSec: Math.round(d.watchMs / 1000),
      videoSec: Math.round(d.videoMs / 1000),
      videos: d.videos,
      titles: [...d.titles],
      peak: d.peak,
      chat: sum('chat'),
      reactions: sum('reactions'),
      pins: sum('pins'),
      pauses: sum('pauses'),
      seeks: sum('seeks'),
      emojis: Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 3),
      people,
    };
  }

  /** Özet açıldı: yeni dönem başlar (açık video yeni dönemde tekrar sayılmaz). */
  reset(now: number, present: boolean): void {
    const lastItem = this.data.lastItem;
    this.data = emptyStats(now);
    this.data.lastItem = lastItem;
    this.data.tick = present ? now : null;
  }
}

/** Özetteki kartlar. 'time' hep ilk, 'summary' hep son; aradakiler her seferinde rastgele. */
export type Fact =
  | { kind: 'time' }
  | { kind: 'videos' }
  | { kind: 'speed'; rate: number }
  | { kind: 'talker'; person: RecapPerson }
  | { kind: 'reactor'; person: RecapPerson }
  | { kind: 'sad'; person: RecapPerson }
  | { kind: 'laugh'; person: RecapPerson }
  | { kind: 'emoji'; emoji: string; count: number }
  | { kind: 'pins'; person: RecapPerson }
  | { kind: 'pauser'; person: RecapPerson }
  | { kind: 'seeker'; person: RecapPerson }
  | { kind: 'crowd' }
  | { kind: 'summary' };

const top = (people: RecapPerson[], key: keyof Pick<RecapPerson, 'chat' | 'reactions' | 'pins' | 'pauses' | 'seeks' | 'sad' | 'laugh'>) =>
  [...people].sort((a, b) => b[key] - a[key])[0];

/** Bu özete uyan ilginç kartlardan en fazla `count` tanesini rastgele seçer. */
export function chooseFacts(recap: Recap, random: () => number = Math.random, count = 6): Fact[] {
  const many = recap.people.length >= 2;
  const options: Fact[] = [];
  const add = (ok: boolean, fact: () => Fact) => ok && options.push(fact());
  const rate = recap.watchSec > 0 ? Math.round((recap.videoSec / recap.watchSec) * 100) / 100 : 1;
  add(recap.videos >= 2, () => ({ kind: 'videos' }));
  add(recap.watchSec >= 120 && Math.abs(rate - 1) >= 0.05, () => ({ kind: 'speed', rate }));
  const talker = top(recap.people, 'chat');
  add(many && !!talker && talker.chat >= 3, () => ({ kind: 'talker', person: talker! }));
  const reactor = top(recap.people, 'reactions');
  add(!!reactor && reactor.reactions >= 3, () => ({ kind: 'reactor', person: reactor! }));
  const sad = top(recap.people, 'sad');
  add(!!sad && sad.sad >= 2, () => ({ kind: 'sad', person: sad! }));
  const laugh = top(recap.people, 'laugh');
  add(!!laugh && laugh.laugh >= 3, () => ({ kind: 'laugh', person: laugh! }));
  const emoji = recap.emojis[0];
  add(!!emoji && emoji[1] >= 3, () => ({ kind: 'emoji', emoji: emoji![0], count: emoji![1] }));
  const pinner = top(recap.people, 'pins');
  add(!!pinner && pinner.pins >= 1, () => ({ kind: 'pins', person: pinner! }));
  const pauser = top(recap.people, 'pauses');
  add(many && !!pauser && pauser.pauses >= 3, () => ({ kind: 'pauser', person: pauser! }));
  const seeker = top(recap.people, 'seeks');
  add(!!seeker && seeker.seeks >= 3, () => ({ kind: 'seeker', person: seeker! }));
  add(recap.peak >= 3, () => ({ kind: 'crowd' }));
  // Karıştır (Fisher–Yates) ve ilk birkaçını al: her açılışta sürpriz olsun.
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j]!, options[i]!];
  }
  return [{ kind: 'time' }, ...options.slice(0, count), { kind: 'summary' }];
}

/** Kullanıcının kaydettiği özetlerden kaç tane tutulur (kayıtlı odada daha çok) ve ne kadar süre. */
export const RECAPS_KEEP = 5;
export const RECAPS_KEEP_SAVED = 20;
export const RECAP_MAX_AGE_MS = 90 * 86_400_000;

/** The saved recaps still inside `RECAP_MAX_AGE_MS` (a recap's age counts from its end, `to`). */
export function freshRecaps<T extends { to: number }>(recaps: readonly T[], now: number): T[] {
  return recaps.filter((r) => now - r.to < RECAP_MAX_AGE_MS);
}
