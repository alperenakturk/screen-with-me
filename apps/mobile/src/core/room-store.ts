import {
  expectedPosition, isChatImageData, isShortMedia, isStickerData, isStickerId, MAX_CHAT_IMAGES, personOf, SYSTEM_MEMBER_ID,
  type BanEntry, type ChatMessage, type ChatReact, type ErrorCode, type KnockEntry, type Member, type Pin, type PinList, type PlaybackAction, type PlaybackState, type QueueChange, type QueueItem,
  type RoomGame, type RoomSettings, type ServerMessage,
} from '@swm/shared/protocol';
import type { BothCard } from '@swm/shared/both';
import { answered, type MyBoth } from '@swm/shared/both-view';
import type { FeedInfo } from '@swm/shared/feed';
import type { Recap, RecapShow, RecapStatus } from '@swm/shared/recap';
import type { RecapPhoto } from '@swm/shared/recap-photo';
import type { RoomBlocks } from '@swm/shared/blocks';

/**
 * One room as the screens see it. The server's messages go in, one readable state comes out; nothing here knows a phone
 * or a screen. A state never changes once it is out: every change makes a new one.
 */
export type LinkState = 'connecting' | 'open' | 'reconnecting' | 'closed';
/** `door`: the host lets people in one by one. */
export type Place = 'joining' | 'door' | 'in' | 'ended';
export type Ended = 'removed' | 'full' | 'outdated';

/** This phone's own player; the room knows nothing of it. */
export interface PlayerState {
  /** The phone wants a tap on the video before it plays with sound. */
  blocked: boolean;
  /** `refused`: YouTube does not let this video play here. `stuck`: it does not start. */
  problem: 'refused' | 'stuck' | null;
  /** The video ended and the room does not go on by itself: somebody has to start the next one. */
  over: boolean;
  /** Which page of YouTube's this is: a new number takes the old one away and makes another. */
  page: number;
  /** I left the video, only on this phone: the room goes on without me (card APP48). */
  left: boolean;
  /** I moved the room on or back, and it has not answered yet. */
  moving: Way | null;
  /** The YouTube video to be seen in the player now; after a change that is the one before for a moment. `null`: a new page, black. */
  shows: string | null;
}
export type Way = 'next' | 'prev';
/** What this phone found out by itself. `private_unsure`: the line died with a private word on it, nobody can tell whether it arrived. `first`: there is nothing to go back to. `feed_…`: why the row of Shorts stopped. */
export type OwnNotice = 'private_unsure' | 'picture_unsent' | 'first' | 'feed_end' | 'feed_quota' | 'feed_off';

export type ChatLine =
  /** `picture`: which one of `pictures`. `deleted`: by whoever wrote it, or by the host. */
  | { kind: 'said'; id: string; at: number; who: Member; text: string; picture: string | null; deleted: false | 'self' | 'host'; to: Member | null }
  /** Small lines between the messages. `opened`: who started a video (`null` = it was next in the queue). */
  | { kind: 'came' | 'left' | 'host' | 'removed'; id: string; at: number; who: Member }
  | { kind: 'party' | 'voice'; id: string; at: number; who: Member; on: boolean }
  /** `second` of the video `item`; a tap goes there. */
  | { kind: 'pin'; id: string; at: number; who: Member; item: string; second: number; note: string | null }
  /** When the room will start by itself, on this phone's clock; `null`: not any more. `begun`: it is that time now. */
  | { kind: 'film'; id: string; at: number; start: number | null; begun: boolean }
  /** `from`: the room knew it and goes on at this second. */
  | { kind: 'opened'; id: string; at: number; who: Member | null; item: string; title: string | null; from: number | null }
  /** `count`: so many videos in one go, `title` is the first one's. */
  | { kind: 'queued'; id: string; at: number; who: Member; what: QueueChange['kind']; item: string; title: string | null; count: number };

export interface RoomState {
  link: LinkState;
  place: Place;
  ended: Ended | null;
  /** At the door: is a host there who can answer? */
  hostHere: boolean;
  me: string | null;
  /** This phone holds the room's key (not only standing in for an absent host). */
  owner: boolean;
  /** Who acts as host now. */
  hostId: string | null;
  members: readonly Member[];
  /** Who of them is blocked on this phone. What they write and send is in none of the lists here. */
  blocked: readonly string[];
  playback: PlaybackState | null;
  /** The last thing done to the video and by whom (`null` = by the room itself). Unknown right after coming in. */
  last: { action: PlaybackAction; by: Member | null } | null;
  /** The last video ended and nothing is in the queue. */
  finished: boolean;
  queue: readonly QueueItem[];
  /** The row that keeps the queue filled, if one runs. */
  feed: FeedInfo | null;
  /** The moments people pinned, and in which video (`pinsNow`: only those of the video that is on). */
  pins: PinList | null;
  settings: RoomSettings;
  /** Whom the room waits for right now. */
  waiting: readonly string[];
  lines: readonly ChatLine[];
  /** The pictures sent in the chat that the room still has, as addresses with the picture in them. */
  pictures: ReadonlyMap<string, string>;
  /** The page of older messages to ask for (`null` = that is all). */
  older: number | null;
  reacts: ReadonlyMap<string, readonly ChatReact[]>;
  /** The room chooses a video in secret (`shared/both-view.ts`): the cards, who takes part, and what I said to each (`null`: I do not take part). */
  both: MyBoth | null;
  /** The card everybody said yes to last; `key` tells two apart. */
  agreed: { key: number; card: BothCard } | null;
  /** People at the door; only the host gets them. */
  knocks: readonly KnockEntry[];
  /** Whom the host took out, and who may not come back until they are let in again; only the host gets them. */
  bans: readonly BanEntry[];
  tables: readonly RoomGame[];
  /** The evening's recap that is shown to everybody right now (card APP45). */
  recap: RecapShow | null;
  /** How long the room has watched together this evening, as it said last. */
  together: RecapStatus | null;
  /** To the host only: somebody would like to see the recap. */
  asked: { key: number; name: string } | null;
  /** The recaps of earlier evenings the room still has, the newest first. */
  earlier: readonly Recap[];
  /** The newest reactions; `key` tells two of the same kind apart. */
  reactions: readonly { key: number; by: string; emoji: string; /** One of the room's own. */ picture: string | null }[];
  /** The room's own emojis, by their id. `mine`: I put it there. */
  stickers: ReadonlyMap<string, { data: string; mine: boolean }>;
  /** Who holds my hand (card APP20); `key` is new with every word of theirs. */
  touch: { key: number; by: string } | null;
  /** A cutting for my Window Garden, from a friend's. */
  gift: { key: number; from: Member; plant: string } | null;
  /** The room's tip jar of Snack Bar; `until` (this phone's clock): full, everybody earns more until then. */
  tipJar: { fill: number; size: number; until: number } | null;
  player: PlayerState;
  /** The server's last "no"; `key` changes each time, so the same one can be shown again. */
  notice: { key: number; code: ErrorCode | OwnNotice } | null;
  /** What I wrote and the room did not take: it belongs back in the field. `to`: it was for this person only. */
  unsent: { key: number; text: string; to: string | null } | null;
}

export interface RoomStore {
  get(): RoomState;
  /** `itself`: the video was over, so whoever is named did nothing. */
  receive(message: ServerMessage, itself?: boolean): void;
  link(link: LinkState): void;
  player(part: Partial<PlayerState>): void;
  unsent(text: string, to?: string | null): void;
  /** What I said to a card: the room tells nobody, not even me. */
  answered(round: string, card: number, yes: boolean): void;
  tell(code: OwnNotice): void;
  /** What somebody said last, oldest first, also when they are blocked: for a report. */
  linesBy(who: Member, count: number): string[];
  subscribe(listener: () => void): () => void;
  /** The room is over for this phone. */
  close(): void;
}

const LINES_MAX = 1000;
const REACTIONS_MAX = 12;
/** Stands for a room's own picture emoji, which this app does not show yet, and in a report for a picture somebody sent. */
export const PICTURE = '🖼️';
const ENDINGS: Partial<Record<ErrorCode, Ended>> = { kicked: 'removed', room_full: 'full', room_ip_full: 'full', knock_busy: 'full', version: 'outdated' };

const START: RoomState = {
  link: 'connecting', place: 'joining', ended: null, hostHere: false, me: null, owner: false, hostId: null, members: [], blocked: [], playback: null, last: null,
  finished: false, queue: [], feed: null, pins: null, settings: { waitForAll: true }, waiting: [], lines: [], pictures: new Map(), stickers: new Map(), older: null, reacts: new Map(), both: null, agreed: null, knocks: [], bans: [], tables: [], recap: null, together: null, asked: null, earlier: [], reactions: [], touch: null, gift: null, tipJar: null, notice: null, unsent: null,
  player: { blocked: false, problem: null, over: false, left: false, page: 0, moving: null, shows: null },
};

const said = (m: ChatMessage): ChatLine => ({
  kind: 'said', id: m.id, at: m.at, who: m.by, text: m.text, picture: m.deleted ? null : m.image ?? null, deleted: m.deleted ? (personOf(m.deleted.by) === personOf(m.by) ? 'self' : 'host') : false, to: m.to ?? null,
});
/** The room's clock is a guess: so many ms before its hour the film may already begin. */
const EARLY = 2000;
/** Videos one person puts in the queue this soon after each other are one piece of news (as on the site). */
const RUN_MS = 3000;
/** So many seconds may lie between the pin and the news of it. */
const PIN_NEAR = 15;
/** The pins of the video that is on. */
export const pinsNow = ({ pins, playback }: Pick<RoomState, 'pins' | 'playback'>): readonly Pin[] => (pins && playback?.item?.id === pins.itemId ? pins.pins : []);
const person = (by: Member) => (by.id === SYSTEM_MEMBER_ID ? null : by);

/**
 * `now`: the server's time, so our small lines stand in the right place between the messages. `blocks`: whom this phone
 * leaves out. It happens here and not on the screens, so none of them can forget it. `flying`: does it show the emojis of
 * others? Mine is always seen, or nothing would answer my tap.
 */
export function createRoomStore(now: () => number, blocks?: RoomBlocks, flying: () => boolean = () => true): RoomStore {
  let state = START;
  /** What the screens get: the same without the people I blocked. */
  let view = START;
  let count = 0;
  /** Whom the chat last called host. A host whose phone locks stays it here until they are really gone (as on the site). */
  let hostTold: string | null = null;
  const removed = new Set<string>();
  const listeners = new Set<() => void>();

  const hides = (who: Member) => blocks?.has(who) === true;
  /** From which lines the ones to see were taken; `null`: a block changed since. */
  let sifted: readonly ChatLine[] | null = null;
  function sift(): RoomState {
    if (!blocks) return state;
    const blocked = state.members.filter(hides).map((m) => m.id);
    const lines = sifted === state.lines ? view.lines : state.lines.filter((l) => l.kind !== 'said' || !hides(l.who));
    sifted = state.lines;
    return {
      ...state,
      lines: lines.length === state.lines.length ? state.lines : lines,
      blocked: blocked.join() === view.blocked.join() ? view.blocked : blocked,
    };
  }
  /** Somebody blocked may have a new name or place since; the list of people and who wrote what tell. */
  function meet() {
    blocks?.meet([...state.members, ...state.lines.flatMap((l) => (l.kind === 'said' ? [l.who] : []))]);
    sifted = null;
  }
  const change = (part: Partial<RoomState>) => {
    state = { ...state, ...part };
    if (part.members || part.lines) meet();
    view = sift();
    for (const listener of [...listeners]) listener();
  };
  const unwatch = blocks?.subscribe(() => {
    meet();
    const gone = state.members.filter(hides).map((m) => m.id);
    change({ reactions: state.reactions.filter((r) => !gone.includes(r.by)), ...(state.touch && gone.includes(state.touch.by) ? { touch: null } : {}) });
  });
  const line = (kind: 'came' | 'left' | 'host' | 'removed', who: Member): ChatLine => ({ kind, id: `line-${++count}`, at: now(), who });
  const withLines = (more: ChatLine[]): Partial<RoomState> => {
    if (!more.length) return {};
    const lines = [...state.lines, ...more];
    // Past the limit the oldest go; the page before them would leave a hole, so it is no longer offered.
    return lines.length > LINES_MAX ? { lines: lines.slice(-LINES_MAX), older: null } : { lines };
  };
  const hostOf = (members: Member[], hostId: string | null, ownerAway: boolean) =>
    members.find((m) => m.away && (m.owner || (ownerAway && m.id === hostTold)))?.id ?? hostId;

  function people(members: Member[], hostId: string | null, ownerAway: boolean): Partial<RoomState> {
    const before = new Map(state.members.map((m) => [m.id, m]));
    const after = new Set(members.map((m) => m.id));
    const lines: ChatLine[] = [];
    for (const m of members) if (!before.has(m.id) && m.id !== state.me) lines.push(line('came', m));
    for (const m of state.members) if (!after.has(m.id) && !removed.delete(m.id)) lines.push(line('left', m));
    for (const m of members) {
      const was = before.get(m.id);
      const on = m.voice !== undefined;
      if (was && m.id !== state.me && on !== (was.voice !== undefined) && !hides(m)) lines.push({ kind: 'voice', id: `line-${++count}`, at: now(), who: m, on });
    }
    const host = hostOf(members, hostId, ownerAway);
    const who = members.find((m) => m.id === host);
    if (host !== hostTold && hostTold !== null && who) lines.push(line('host', who));
    hostTold = host;
    return { members, hostId, ...withLines(lines) };
  }

  function titled(id: string, title: string): Partial<RoomState> {
    const name = <T extends QueueItem | null>(item: T): T => (item?.id === id ? { ...item, title } : item);
    return {
      queue: state.queue.map(name),
      lines: state.lines.map((l) => ((l.kind === 'opened' || l.kind === 'queued') && l.item === id ? { ...l, title } : l)),
      playback: state.playback && { ...state.playback, item: name(state.playback.item) },
    };
  }

  /** A video that comes back brings its old pins along; a new one stands where the video is right now. */
  function pinned(pins: PinList): Partial<RoomState> {
    const known = new Set(state.pins?.itemId === pins.itemId ? state.pins.pins.map((p) => p.id) : []);
    const [one, ...more] = pins.pins.filter((p) => !known.has(p.id));
    const { playback } = state;
    const isNew = one && !more.length && playback?.item?.id === pins.itemId && Math.abs(one.at - expectedPosition(playback, now())) < PIN_NEAR;
    return {
      pins,
      ...withLines(isNew && !hides(one.by) ? [{ kind: 'pin', id: `line-${++count}`, at: now(), who: one.by, item: pins.itemId, second: one.at, note: one.note ?? null }] : []),
    };
  }

  /** Shorts come and go by the dozen: they are no news. */
  function queued(change: QueueChange | null): Partial<RoomState> {
    if (!change || person(change.by) === null || isShortMedia(change.item.media) || hides(change.by)) return {};
    const { kind: what, by: who, item } = change;
    const last = state.lines.at(-1);
    const at = now();
    if (what === 'add' && last?.kind === 'queued' && last.what === 'add' && last.who.id === who.id && at - last.at < RUN_MS) return { lines: [...state.lines.slice(0, -1), { ...last, at, count: last.count + 1 }] };
    return withLines([{ kind: 'queued', id: `line-${++count}`, at, who, what, item: item.id, title: item.title, count: 1 }]);
  }

  /** The film time is set, moved, taken away, or it is that time. */
  function film({ startsAt }: RoomSettings): ChatLine[] {
    const before = state.settings.startsAt;
    if (startsAt === before) return [];
    const begun = startsAt === undefined && now() >= before! - EARLY;
    return [{ kind: 'film', id: `line-${++count}`, at: now(), start: startsAt === undefined ? null : startsAt - (now() - Date.now()), begun }];
  }

  function photographed(change: (photo: RecapPhoto) => RecapPhoto): Partial<RoomState> | null {
    const { recap } = state;
    return recap?.photo ? { recap: { ...recap, photo: change(recap.photo) } } : null;
  }

  function read(m: ServerMessage, itself: boolean): Partial<RoomState> | null {
    switch (m.t) {
      case 'welcome': {
        hostTold = hostOf(m.members, m.hostId, false);
        // The room sends its history again, but neither private messages nor our own small lines.
        const kept = state.lines.filter((l) => l.kind !== 'said' || l.to !== null);
        const lines = [...m.chat.map(said), ...kept].sort((a, b) => a.at - b.at).slice(-LINES_MAX);
        return {
          place: 'in', me: m.you, owner: m.owner === true, hostId: m.hostId, members: m.members, playback: m.state, last: null, finished: false, queue: m.queue, feed: m.feed ?? null,
          settings: m.settings ?? START.settings, waiting: m.waiting ?? [], lines, pins: m.pins ?? null, older: m.chatMore ?? null, both: null, knocks: [], bans: [], tables: m.tables ?? (m.game ? [m.game] : []),
          recap: m.recapShow ?? null, together: m.recapStatus ?? null, asked: null,
          // They follow the welcome one by one.
          stickers: new Map(),
        };
      }
      case 'knock-wait': return { place: 'door', hostHere: m.hostHere };
      case 'members': return people(m.members, m.hostId, m.ownerAway === true);
      case 'owner': return { owner: m.value };
      case 'kicked': {
        // The new list of people may come first; then "left" already stands there.
        const left = state.lines.findLast((l) => (l.kind === 'left' || l.kind === 'came') && l.who.id === m.who.id);
        if (left?.kind === 'left') return { lines: state.lines.map((l) => (l === left ? { ...line('removed', m.who), at: l.at } : l)) };
        removed.add(m.who.id);
        return withLines([line('removed', m.who)]);
      }
      case 'state': {
        const { item } = m.state;
        const opened = item && item.id !== state.playback?.item?.id && !isShortMedia(item.media);
        return {
          playback: m.state, last: { action: m.action, by: itself ? null : person(m.by) }, finished: m.ended === true,
          ...withLines(opened ? [{ kind: 'opened', id: `line-${++count}`, at: now(), who: m.action === 'load' ? person(m.by) : null, item: item.id, title: item.title, from: m.resumed ?? null }] : []),
        };
      }
      case 'title': return titled(m.itemId, m.title);
      case 'queue': return { queue: m.queue, ...queued(m.change) };
      case 'feed': return { feed: m.feed };
      case 'pins': return pinned(m.pins);
      // Only the party lights say who it was.
      case 'settings': return { settings: m.settings, ...withLines([...film(m.settings), ...(m.by && !hides(m.by) ? [{ kind: 'party' as const, id: `line-${++count}`, at: now(), who: m.by, on: m.settings.party === true }] : [])]) };
      case 'waiting': return { waiting: m.ids };
      case 'both': return { both: m.both && { round: m.both, mine: m.mine ?? null }, ...(m.found ? { agreed: { key: ++count, card: m.found } } : {}) };
      case 'knocks': return { knocks: m.list };
      case 'bans': return { bans: m.bans };
      case 'tables': return { tables: m.tables };
      case 'recap-show': return { recap: m.show, asked: null };
      case 'recap-status': return { together: m.status };
      case 'recap-pose': return photographed(({ poses, ...photo }) => ({ ...photo, poses: { ...poses, [m.id]: m.pose } }));
      case 'recap-photo': return photographed(({ poses }) => ({ ...m.photo, poses: { ...poses, ...m.photo.poses } }));
      // The room tells only the name.
      case 'recap-ask': return state.members.some((one) => one.name === m.name && hides(one)) ? null : { asked: { key: ++count, name: m.name } };
      case 'recaps': return { earlier: [...m.recaps].sort((a, b) => b.to - a.to) };
      case 'chat': return state.lines.some((l) => l.id === m.message.id) ? null : withLines([said(m.message)]);
      case 'chat-image': {
        // The room is not trusted either: nothing else ever becomes the address of a picture.
        if (!isStickerId(m.id) || !isChatImageData(m.data)) return null;
        return { pictures: new Map([...state.pictures, [m.id, m.data] as const].slice(-MAX_CHAT_IMAGES)) };
      }
      case 'sticker': {
        const { id, data } = m.sticker;
        return isStickerId(id) && isStickerData(data) ? { stickers: new Map([...state.stickers, [id, { data, mine: m.mine === true }]]) } : null;
      }
      case 'sticker-removed': {
        const stickers = new Map(state.stickers);
        return stickers.delete(m.id) ? { stickers } : null;
      }
      case 'chat-deleted': {
        const old = state.lines.find((l) => l.id === m.message.id);
        if (old?.kind !== 'said') return null;
        const pictures = new Map(state.pictures);
        if (old.picture !== null && !state.lines.some((l) => l !== old && l.kind === 'said' && l.picture === old.picture)) pictures.delete(old.picture);
        // A private one comes back without saying for whom it was.
        return { pictures, lines: state.lines.map((l) => (l === old ? { ...said(m.message), at: old.at, to: old.to } : l)) };
      }
      case 'chat-older': {
        const known = new Set(state.lines.map((l) => l.id));
        return { lines: [...m.messages.filter((x) => !known.has(x.id)).map(said), ...state.lines], older: m.more ?? null };
      }
      case 'chat-reacts': {
        const reacts = new Map(state.reacts);
        for (const { id, r } of m.list) { if (r.length) reacts.set(id, r); else reacts.delete(id); }
        return { reacts };
      }
      case 'touch': {
        const who = state.members.find((one) => one.id === m.by);
        if (m.on) return who && !hides(who) ? { touch: { key: ++count, by: m.by } } : null;
        return state.touch?.by === m.by ? { touch: null } : null;
      }
      case 'gift': return hides(m.from) ? null : { gift: { key: ++count, from: m.from, plant: m.plant } };
      case 'tipjar': return { tipJar: { fill: m.fill, size: m.size, until: m.until && m.until - (now() - Date.now()) } };
      case 'reaction': return hides(m.by) || (m.by.id !== state.me && !flying()) ? null : { reactions: [...state.reactions, { key: ++count, by: m.by.id, emoji: m.emoji ?? PICTURE, picture: (m.sticker !== undefined && state.stickers.get(m.sticker)?.data) || null }].slice(-REACTIONS_MAX) };
      case 'error': {
        const ended = ENDINGS[m.code];
        return ended ? { place: 'ended', ended } : { notice: { key: ++count, code: m.code } };
      }
      // Everything else belongs to parts this app does not have (yet), or to a newer server.
      default: return null;
    }
  }

  return {
    get: () => view,
    receive(message, itself = false) {
      if (state.place === 'ended') return;
      const part = read(message, itself);
      if (part) change(part);
    },
    link(link) { if (link !== state.link) change({ link }); },
    player(part) {
      const next = { ...state.player, ...part };
      if ((Object.keys(next) as (keyof PlayerState)[]).some((key) => next[key] !== state.player[key])) change({ player: next });
    },
    unsent(text, to = null) { change({ unsent: { key: ++count, text, to } }); },
    answered(round, card, yes) {
      const { both } = state;
      if (!both || both.mine === null || both.round.id !== round || card >= both.mine.length) return;
      change({ both: { ...both, mine: answered(both.mine, card, yes) } });
    },
    tell(code) { change({ notice: { key: ++count, code } }); },
    linesBy(who, count) {
      const theirs = state.lines.filter((l) => l.kind === 'said' && !l.deleted && (l.who.id === who.id || personOf(l.who) === personOf(who)));
      return theirs.slice(-count).map((l) => (l.kind !== 'said' ? '' : l.picture ? `${PICTURE} ${l.text}`.trim() : l.text));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    close: () => unwatch?.(),
  };
}
