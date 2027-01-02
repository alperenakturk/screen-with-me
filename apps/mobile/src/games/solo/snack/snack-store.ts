import {
  affordable, buy, buyDecor, buyRecipe, buySeason, checkBadges, collectReceipt, dayNumber, hire, incomeRate, loadSnack, newCinema, receiptFor, recipeInfo, recipesOpen, rollSeason, seasonCost, seasonWeek, serve, serveCustomer, SNACK_KEY, specialOf, STAFF, STAND_IDS, starsFor, tick, USHER_DELAY_S,
  type DecorId, type Receipt, type RecipeId, type SnackContext, type SnackSave, type StaffId, type StandId,
} from '@swm/shared/games/snack-bar';
import type { Avatar } from '@swm/shared/protocol';
import type { PlainStore } from '../../../core/stores.ts';
import { keep } from '../kept.ts';

export const STEP_MS = 1000;
const SAVE_MS = 15_000;
const NEWS_MS = 5000;
/** So many guests stand at the counter at most. */
export const SEATS = 3;
/** The next guest comes after 25 to 45 seconds, as on the website; the first one sooner. */
const wait = (random: () => number, long: boolean) => (25 + random() * 20) / (long ? 2 : 1);
const FIRST_S = 6;

/** Somebody at the counter, and what they would like. They wait until they are served. */
export interface Guest { key: number; seat: number; who: Avatar; wish: StandId; since: number }
/** The room's tip jar: whoever serves fills it; full, everybody earns more until `until`. */
export interface TipJar { fill: number; size: number; until: number }
/** Who is here: each of them makes it go faster, and a little more when we talk. */
export interface Company { others: number; talking: number }
export type Count = 1 | 10 | 'max';
export type SnackNews = { what: 'badge'; id: string } | { what: 'bucket'; coins: number } | { what: 'jar' | 'usher' | 'cinema' };
export interface SnackState {
  save: SnackSave;
  company: Company;
  /** Coins a second right now. */
  rate: number;
  guests: readonly Guest[];
  jar: TipJar | null;
  boost: boolean;
  special: StandId;
  week: number;
  day: number;
  receipt: Receipt | null;
  count: Count;
  /** What the last taps gave, for the coins that fly up. */
  gave: { key: number; at: StandId | number; coins: number } | null;
  news: (SnackNews & { key: number }) | null;
}

export interface SnackSession {
  store: { get(): SnackState; subscribe(listener: () => void): () => void };
  /** A tap on a stand: it goes to whoever wants it, else over the counter. False: the bar is closed or the stand is not here yet. */
  tap(stand: StandId): boolean;
  /** A tap on a guest. */
  serve(guest: number): void;
  buy(stand: StandId): boolean;
  /** One level, ten, or as many as there are coins for. */
  counting(count: Count): void;
  recipe(id: RecipeId): void;
  hire(id: StaffId): void;
  decorate(id: DecorId): void;
  season(): void;
  collect(): void;
  /** Starts over in a new cinema, with stars. */
  move(): void;
  show(on: boolean): void;
  away(on: boolean): void;
  close(): void;
}

export interface SnackOptions {
  plain: PlainStore;
  company(): Company;
  jar(): TipJar | null;
  /** A coin for the room's jar. */
  tip(): void;
  /** Who may come to the counter. Nobody who is in the room: a guest must not look like a friend. */
  faces(): readonly Avatar[];
  now?: () => number;
  random?: () => number;
}

/** So many levels a tap on a tag buys: with "max", one is shown where there are coins for none. */
export const levelsOf = (save: SnackSave, id: StandId, count: Count): number => (count === 'max' ? Math.max(1, affordable(save, id)) : count);

/** Is there anything behind the counter I have the coins for? */
export function canBuy({ save, week }: SnackState): boolean {
  const season = seasonCost(save, week);
  return recipesOpen(save).some((id) => recipeInfo(save, id).price <= save.coins) || STAFF.some((s) => !save.staff.includes(s.id) && s.cost <= save.coins) || (season !== null && season <= save.coins) || starsFor(save) > 0;
}

/** Snack Bar: the website's rules and its save (`packages/shared/src/games/snack-bar.ts`), without a screen. It never asks what is on. */
export function createSnack({ plain, company, jar, tip, faces, now = Date.now, random = Math.random }: SnackOptions): SnackSession {
  const kept = keep(plain, SNACK_KEY, loadSnack);
  let guests: readonly Guest[] = [];
  let next = FIRST_S;
  let count: Count = 1;
  let gave: SnackState['gave'] = null;
  let news: SnackState['news'] = null;
  let newsAt = 0;
  let key = 0;
  let last = now();
  let savedAt = last;
  let shown = false;
  let going = false;
  let full = jar()?.until ?? 0;
  const context = (): SnackContext & { special: StandId; week: number } => {
    const { others, talking } = company();
    const day = dayNumber(now());
    return { others, voiceOthers: talking, boost: (jar()?.until ?? 0) > now(), special: specialOf(day), week: seasonWeek(day) };
  };
  const look = (): SnackState => {
    const save = kept.value();
    const ctx = context();
    return { save: { ...save }, company: company(), rate: incomeRate(save, ctx), guests, jar: jar(), boost: ctx.boost === true, special: ctx.special, week: ctx.week, day: dayNumber(now()), receipt: receiptFor(save), count, gave, news };
  };
  let state = look();
  const listeners = new Set<() => void>();
  const tell = (what?: SnackNews) => {
    if (what) { news = { ...what, key: ++key }; newsAt = now(); }
    state = look();
    for (const listener of [...listeners]) listener();
  };
  const badges = (): SnackNews | undefined => { const badge = checkBadges(kept.value()).at(-1); return badge && { what: 'badge', id: badge.id }; };
  const write = () => { savedAt = now(); kept.save(); };
  /** One thing was bought or given: written down at once, with the badge it may have brought. */
  const done = (what?: SnackNews) => { const badge = badges(); write(); tell(badge ?? what); };
  /** After a tap only a new badge is written down at once; the coins go with the next step. */
  const tapped = () => { const badge = badges(); if (badge) write(); tell(badge); };

  function came() {
    const save = kept.value();
    const seats = [1, 0, 2].filter((seat) => !guests.some((g) => g.seat === seat));
    const here = faces().filter((face) => !guests.some((g) => g.who === face));
    const stands = STAND_IDS.filter((id) => save.levels[id] > 0);
    const one = <T>(list: readonly T[]): T | undefined => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
    const who = one(here);
    const wish = one(stands);
    if (seats.length && who && wish) guests = [...guests, { key: ++key, seat: seats[0]!, who, wish, since: now() }];
  }
  function gives(guest: Guest): number {
    const coins = serveCustomer(kept.value(), context());
    if (!coins) return 0;
    guests = guests.filter((g) => g !== guest);
    gave = { key: ++key, at: guest.seat, coins };
    tip();
    return coins;
  }

  function step() {
    const at = now();
    const seconds = (at - last) / 1000;
    last = at;
    const save = kept.value();
    const ctx = context();
    rollSeason(save, ctx.week);
    tick(save, seconds, ctx, at);
    let what: SnackNews | undefined;
    if (ctx.others === 0) { guests = []; next = FIRST_S; } else if (seconds > 0 && seconds <= 5) {
      next -= seconds;
      if (next <= 0) { came(); next = wait(random, save.staff.includes('long-line')); }
      const late = save.staff.includes('usher') ? guests.find((g) => at - g.since >= USHER_DELAY_S * 1000) : undefined;
      if (late && gives(late)) what = { what: 'usher' };
    }
    const until = jar()?.until ?? 0;
    if (until > full && until > at) what = { what: 'jar' };
    full = until;
    const badge = badges();
    if (badge || at - savedAt >= SAVE_MS) write();
    if (!shown) return;
    if (news && at - newsAt > NEWS_MS) news = null;
    tell(badge ?? what);
  }
  let timer: ReturnType<typeof setInterval> | null = null;

  return {
    store: { get: () => state, subscribe(listener) { listeners.add(listener); return () => void listeners.delete(listener); } },
    tap(stand) {
      const save = kept.value();
      if (save.levels[stand] < 1) return false;
      const guest = guests.find((g) => g.wish === stand);
      if (guest) { if (!gives(guest)) return false; tapped(); return true; }
      const coins = serve(save, context());
      if (!coins) return false;
      gave = { key: ++key, at: stand, coins };
      tip();
      tapped();
      return true;
    },
    serve(one) {
      const guest = guests.find((g) => g.key === one);
      if (guest && gives(guest)) tapped();
    },
    buy(stand) {
      const save = kept.value();
      const bought = buy(save, stand, levelsOf(save, stand, count));
      if (bought) done();
      return bought;
    },
    counting(next) { count = next; tell(); },
    recipe(id) { if (buyRecipe(kept.value(), id)) done(); },
    hire(id) { if (hire(kept.value(), id)) done(); },
    decorate(id) { if (buyDecor(kept.value(), id)) done(); },
    season() { if (buySeason(kept.value(), context().week)) done(); },
    collect() {
      const coins = collectReceipt(kept.value());
      if (coins) done({ what: 'bucket', coins });
    },
    move() { if (newCinema(kept.value())) { guests = []; done({ what: 'cinema' }); } },
    show(on) {
      shown = on;
      if (on && !going) { going = true; last = now(); timer = setInterval(step, STEP_MS); }
      if (on) { news = null; gave = null; }
      if (going) { write(); tell(); }
    },
    away(on) { if (on && going) kept.save(); },
    close() {
      if (timer) clearInterval(timer);
      timer = null;
      if (going) kept.save();
      going = false;
    },
  };
}
