import { momentsOf, readMoments, type Moment } from './moments.ts';
import { cleanName, cleanRoomName, isAvatar, isShortMedia, personOf, ROOM_ID_PATTERN, type Avatar, type Member, type PlaybackState } from './protocol.ts';
import type { Fact } from './recap.ts';

/**
 * The ticket an evening leaves behind: when, with whom, for how long and what was on. This phone or browser writes it
 * down for itself from what the room shows anyway; no server hears of it. ("Delete my Moviemigo data" in the app takes
 * all of them.)
 */
export interface Evening {
  id: string;
  room: string;
  /** What the room was called; `null` = it had no name of its own. */
  name: string | null;
  /** When I was no longer alone, and until when. */
  at: number;
  end: number;
  /** So long we were together. */
  ms: number;
  /** The others, whoever stayed longest first. */
  people: { key: string; name: string; avatar?: Avatar; ms: number }[];
  videos: number;
  shorts: number;
  /** Tables I sat at. */
  games: number;
  /** What was on longest. */
  best?: { title: string; /** YouTube's id, for its picture. */ video?: string; ms: number; /** When we heard the title. */ heard: number };
  /** The loud moments of the evening's recap, if one was shown (card APP45): the back of the ticket. */
  loud?: Moment[];
  /** What was on last, so it does not count twice for whoever goes out and comes back. */
  last?: string;
}

export interface Evenings {
  /** Newest first. */
  list(): readonly Evening[];
  /** Writes along until the returned function is called; it says which ticket to show now, if any. */
  watch(roomId: string, room: Watched, table: () => string | null): () => Evening | null;
  forget(id: string): void;
  /** The phone has been wiped. */
  clear(): void;
}
/** What a ticket needs to know of the room. `place`: 'in' while I am in it; `link`: 'open' while it hears me. */
export interface EveningRoom {
  place: string;
  link: string;
  me: string | null;
  members: readonly Member[];
  /** Who of them I have blocked. */
  blocked: readonly string[];
  playback: PlaybackState | null;
  settings: { name?: string | null };
  recap?: { facts: readonly Fact[] } | null;
}
type Watched = { get(): EveningRoom; subscribe(listener: () => void): () => void };
/** Where the phone or the browser keeps them. */
interface Store { get(key: string): string | null; set(key: string, value: string): void }
export interface EveningsOptions {
  /** Other tabs write into the same place: read again before every use. */
  tabs?: boolean;
  /** Nothing was heard for longer: we were not together. A browser wakes a tab nobody looks at only once a minute. */
  asleep?: number;
}
/** The names of whom I blocked and who are here. */
export const hiddenNames = (members: readonly Member[], blocked: readonly string[]): string[] => members.filter((m) => blocked.includes(m.id)).map((m) => m.name);

const KEY = 'evenings';
const MOST = 60;
const MINUTE = 60_000;
/** Shorter than this was a quick look, not an evening. */
const LEAST_MS = 10 * MINUTE;
/** Whoever comes back to the same room within this time goes on with the same evening. */
const SAME_MS = 3 * 60 * MINUTE;
/** An evening whose ticket was seen is shown again only when it has grown by so much. */
const GROWN_MS = 30 * MINUTE;
const BEAT_MS = 15_000;
/** Nothing was heard for longer: the phone was asleep, and we were not together. */
const ASLEEP_MS = 40_000;
const SAVE_MS = MINUTE;
const PERSON_MS = MINUTE;
const PEOPLE_MAX = 24;
const TABLE_MS = 30_000;
const SEEN_MS = { video: MINUTE, short: 3000 } as const;
/** YouTube's titles and pictures may be kept for 30 days (its developer policies, III.E.4.d); the rest of a ticket is ours. */
const TITLE_MS = 30 * 24 * 60 * MINUTE;
const TITLE_MAX = 200;
const VIDEO_ID = /^[\w-]{6,20}$/;

const whole = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const count = (x: unknown): number => (whole(x) ? Math.floor(x) : 0);

function read(plain: Store): Evening[] {
  let data: unknown;
  try { data = JSON.parse(plain.get(KEY) ?? '[]'); } catch { return []; }
  if (!Array.isArray(data)) return [];
  return data.flatMap((raw: unknown): Evening[] => {
    if (typeof raw !== 'object' || raw === null) return [];
    const { id, room, name, at, end, ms, people, videos, shorts, games, best, last, loud } = raw as Record<string, unknown>;
    if (typeof id !== 'string' || !id || typeof room !== 'string' || !ROOM_ID_PATTERN.test(room) || !whole(at) || !whole(end) || !whole(ms) || !Array.isArray(people)) return [];
    const known = people.flatMap((one: unknown): Evening['people'] => {
      if (typeof one !== 'object' || one === null) return [];
      const p = one as Record<string, unknown>;
      const clean = cleanName(p.name);
      return clean && typeof p.key === 'string' && whole(p.ms) ? [{ key: p.key, name: clean, ms: p.ms, ...(isAvatar(p.avatar) ? { avatar: p.avatar } : {}) }] : [];
    });
    if (!known.length) return [];
    const moments = readMoments(loud);
    const b = typeof best === 'object' && best !== null ? best as Record<string, unknown> : {};
    return [{
      id, room, name: cleanRoomName(name), at, end, ms, people: known.slice(0, PEOPLE_MAX), videos: count(videos), shorts: count(shorts), games: count(games),
      ...(typeof b.title === 'string' && b.title && whole(b.ms) && whole(b.heard)
        ? { best: { title: b.title.slice(0, TITLE_MAX), ms: b.ms, heard: b.heard, ...(typeof b.video === 'string' && VIDEO_ID.test(b.video) ? { video: b.video } : {}) } } : {}),
      ...(typeof last === 'string' ? { last } : {}), ...(moments.length ? { loud: moments } : {}),
    }];
  }).sort((a, b) => b.at - a.at).slice(0, MOST);
}

/** The others I am with right now: neither my own TV or second tab nor whom I blocked. A room of locked phones is not an evening. */
function company(state: EveningRoom): Member[] {
  if (state.place !== 'in' || state.link !== 'open' || !state.me) return [];
  const mine = state.members.find((m) => m.id === state.me);
  const others = state.members.filter((m) => m.id !== state.me && !m.tv && !state.blocked.includes(m.id) && !(mine?.pk && m.pk === mine.pk));
  return others.some((m) => !m.away) ? others : [];
}

/** What a ticket shows. `null`: it was only a quick look, which is kept no longer than somebody may come back to it. */
function finished(e: Evening): Evening | null {
  const people = e.people.filter((p) => p.ms >= PERSON_MS);
  return e.ms >= LEAST_MS && people.length > 0 ? { ...e, people } : null;
}

export function createEvenings(plain: Store, now: () => number, { tabs = false, asleep = ASLEEP_MS }: EveningsOptions = {}): Evenings {
  let all: readonly Evening[] = read(plain);
  const fresh = () => (tabs ? (all = read(plain)) : all);
  const keep = (every: readonly Evening[]) => {
    const next = every.filter((e) => now() - e.end < SAME_MS || finished(e)).sort((a, b) => b.at - a.at).slice(0, MOST);
    all = next;
    // A full phone: they count until the app is closed.
    try { plain.set(KEY, JSON.stringify(next)); } catch { /* see above */ }
  };
  const old = (e: Evening) => e.best !== undefined && now() - e.best.heard > TITLE_MS;

  function watch(roomId: string, room: Watched, table: () => string | null): () => Evening | null {
    const before = fresh().find((e) => e.room === roomId && now() - e.end < SAME_MS);
    const people = new Map<string, { key: string; name: string; avatar?: Avatar; ms: number; blocked: boolean }>();
    for (const p of before?.people ?? []) people.set(p.key, { ...p, blocked: false });
    const items = new Map<string, { ms: number; short: boolean; title: string | null; video?: string; heard: number }>();
    const tables = new Map<string, number>();
    let ms = before?.ms ?? 0;
    let at = before?.at ?? 0;
    let end = before?.end ?? 0;
    let last = before?.last;
    let loud = before?.loud ?? [];
    let was = room.get();
    let sat = table();
    let heard = now();
    let saved = 0;

    /** What the time since the last look was spent on; it belongs to how things stood then. */
    function look() {
      const time = now();
      const spent = Math.max(0, time - heard);
      const [state, seat] = [was, sat];
      heard = time;
      was = room.get();
      sat = table();
      if (was.recap) loud = momentsOf(was.recap.facts, hiddenNames(was.members, was.blocked));
      // The title often comes a moment after the video.
      const item = was.playback?.item;
      const shown = item && items.get(item.id);
      if (shown && item.title && item.title !== shown.title) Object.assign(shown, { title: item.title.slice(0, TITLE_MAX), heard: time });
      const others = company(state);
      if (!others.length || spent > asleep) return;
      if (!ms) at = time - spent;
      ms += spent;
      end = time;
      for (const m of others) {
        // The room's key for somebody changes with their name, their place in it does not.
        const one = people.get(personOf(m)) ?? people.get(m.id) ?? { key: '', name: '', ms: 0, blocked: false };
        Object.assign(one, { key: personOf(m), name: m.name, blocked: false }, m.avatar ? { avatar: m.avatar } : {});
        one.ms += spent;
        people.set(one.key, one).set(m.id, one);
      }
      const on = state.playback?.item;
      if (on && !state.playback!.paused) {
        const one = items.get(on.id) ?? {
          ms: 0, short: isShortMedia(on.media), title: on.title?.slice(0, TITLE_MAX) ?? null, heard: time, ...(on.media.kind === 'youtube' ? { video: on.media.id } : {}),
        };
        one.ms += spent;
        items.set(on.id, one);
        if (one.ms >= SEEN_MS[one.short ? 'short' : 'video']) last = on.id;
      }
      if (seat) tables.set(seat, (tables.get(seat) ?? 0) + spent);
    }

    /** The evening as it is now. */
    function print(): Evening | null {
      const state = room.get();
      // (Somebody from before I went out is known by their key only.)
      for (const m of state.members) { const one = state.blocked.includes(m.id) && (people.get(m.id) ?? people.get(personOf(m))); if (one) one.blocked = true; }
      const hidden = hiddenNames(state.members, state.blocked);
      const moments = loud.filter((m) => m.name === undefined || !hidden.includes(m.name));
      const who = [...new Set(people.values())].filter((p) => p.ms > 0 && !p.blocked).sort((a, b) => b.ms - a.ms).slice(0, PEOPLE_MAX);
      if (!ms || !who.length) return null;
      const watched = [...items].filter(([id, i]) => id !== before?.last && i.ms >= SEEN_MS[i.short ? 'short' : 'video']);
      const best = [...items.values()].flatMap(({ title, video, ms, heard }) => (title ? [{ title, ms, heard, ...(video ? { video } : {}) }] : []))
        .concat(before?.best ?? []).sort((a, b) => b.ms - a.ms)[0];
      return {
        id: before?.id ?? `${roomId}-${at}`, room: roomId, name: state.settings.name ?? before?.name ?? null, at, end, ms,
        people: who.map(({ blocked: _, ...p }) => p),
        videos: (before?.videos ?? 0) + watched.filter(([, i]) => !i.short).length,
        shorts: (before?.shorts ?? 0) + watched.filter(([, i]) => i.short).length,
        games: (before?.games ?? 0) + [...tables.values()].filter((t) => t >= TABLE_MS).length,
        ...(best ? { best } : {}), ...(last ? { last } : {}), ...(moments.length ? { loud: moments } : {}),
      };
    }
    function save(): Evening | null {
      const evening = print();
      saved = now();
      if (evening) keep([evening, ...fresh().filter((e) => e.id !== evening.id)]);
      return evening;
    }

    const unwatch = room.subscribe(look);
    // Kept while it goes on: an app that is swiped away gets no chance to say goodbye.
    const beat = setInterval(() => { look(); if (now() - saved >= SAVE_MS) save(); }, BEAT_MS);
    return () => {
      clearInterval(beat);
      unwatch();
      look();
      if (ms === (before?.ms ?? 0)) return null;
      const evening = save();
      const ticket = evening && finished(evening);
      return ticket && (!before || !finished(before) || ticket.ms - before.ms >= GROWN_MS) ? ticket : null;
    };
  }

  return {
    list() {
      if (fresh().some(old)) keep(all.map((e) => { if (!old(e)) return e; const { best: _, ...rest } = e; return rest; }));
      return all.flatMap((e) => finished(e) ?? []);
    },
    watch,
    forget: (id) => keep(fresh().filter((e) => e.id !== id)),
    clear() { all = []; },
  };
}
