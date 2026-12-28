import { logError } from './errors.ts';
import { hubOptions } from './fallback-gate.ts';
import { KEEPALIVE } from '@swm/shared/keepalive';
import { answerKeepalive, heardAt, startKeepalive } from './keepalive.ts';
import { closeFlooder, floodGuard, limitOf } from './limits.ts';
import { meterObject } from './meter.ts';
import { DurableObject } from 'cloudflare:workers';
import {
  AWAY_CLOSE_CODE,
  MAX_PINS,
  MAX_TABLES,
  TABLE_EMPTY_MS,
  MAX_STICKERS,
  MAX_CHAT_IMAGES,
  PROTOCOL_VERSION,
  SYSTEM_MEMBER_ID,
  CLIENT_ID,
  maxRateFor,
  countdownMedia,
  COUNTDOWN_MS,
  EXPECT_MS,
  FRIEND_LEAD_MS,
  expectedPosition,
  isShortMedia,
  SHORT_LEAD_MS,
  START_LEAD_MS,
  SHORT_START_MARGIN_MS,
  waitPausePosition,
  parseClientMessage,
  stickerId,
  type Avatar,
  type ClientKind,
  type RoomSettings,
  type ChatMessage,
  type ClientMessage,
  type PlaybackState,
  cleanTitle,
  isPublicMedia,
  type Media,
  type Member,
  type Pin,
  type PinList,
  type QueueItem,
  type QueueSong,
  type ServerMessage,
  type RtcResult,
  VOICE_MAX,
  VOICE_MAX_P2P,
  type TvOp,
  CAM_MAX,
  LIVE_MAX_VIEWERS,
  type LiveKind,
  type RoomGame,
  type RoomGameKind,
} from '@swm/shared/protocol';
import { readMemory, rememberPlayed, sameFeed, type FeedInfo, type FeedMemoryEntries } from '@swm/shared/feed';
import { applyRoomAction, freshItem, freshRoom, initialRoom, noHold, replaceItem, setItemTitle, TITLE_MAX_AGE_MS, toFind, type RoomAction, type RoomData } from '@swm/shared/room-logic';
import { freshSongMemory, SONG_DAY_CAP, songKey, songMemoryDue } from '@swm/shared/song-list';
import { youtubeSong, type SongAnswer, type SongHit } from './youtube.ts';
import { guestMay, sameSettings } from '@swm/shared/settings-access';
import { WAIT_MAX_MS, WaitTracker, type WaitSnapshot } from '@swm/shared/waiting';
import { answerBoth, BOTH_MAX_AGE_MS, bothState, inBoth, joinBoth, leaveBoth, openBoth, type BothRound } from '@swm/shared/both';
import { RATE_MAX_AGE_MS, RATE_PEOPLE_MAX, tallyRate, type FilmRate, type RateEntry, type RatePerson } from '@swm/shared/film-rate';
import { nextTake, PHOTO_AFTER_POSTER_MS, PHOTO_POSE_GAP_MS, type PhotoPose, type RecapPhoto } from '@swm/shared/recap-photo';
import { chooseFacts, freshRecaps, RECAP_ASK_GAP_MS, RECAP_COUNTDOWN_MS, RECAP_SCENE_MS, RECAP_READY_MS, RECAP_MAX_AGE_MS, recapShowEnd, RECAPS_KEEP, RECAPS_KEEP_SAVED, SESSION_GAP_MS, StatsTracker, type Recap, type RecapShow, type StatsData } from '@swm/shared/recap';
import { PollHub, readCapped } from './fallback.ts';
import { IP_HEADER, ROOM_HEADER } from './ip.ts';
import { labOnRequest, labRemembered } from './lab.ts';
import { PLANT_IDS } from '@swm/shared/games/garden';
import { RateLimiter } from './rate-limit.ts';
import { ChatStore } from '@swm/shared/chat-store';
import { firstHere, isNew, meet, type Known } from '@swm/shared/first-visit';
import { pickTint } from '@swm/shared/tint';
import { ChatOwners, canDeleteChat, deletedChat } from '@swm/shared/chat-delete';
import { ChatReactStore, reactKind } from '@swm/shared/chat-react';
import { closeTracks, newSession, publish, pull, realtimeConfig, renegotiate } from './realtime.ts';
import { resolveTitle } from './titles.ts';
import { recordUsage } from './usage.ts';
import { allowUpload } from './upload-gate.ts';
import { tvOn } from './tv-switch.ts';

const MAX_MEMBERS = 50;
/** Security L5: a connection that never says `hello` is closed after this long, and at most this many may wait. */
const UNJOINED_MS = 15_000;
const MAX_UNJOINED = 30;

/** The close reason for a connection refused at the door (its code is in `Attachment.refused`). */
function refusedReason(code: 4001 | 4012 | 4013): string {
  return code === 4012 ? 'room_ip_full' : code === 4013 ? 'join_busy' : 'room_full';
}
/** R12 "Ask before letting people in": at most this many people wait at the door at once, this many per address, and
 * each waits this long before the door closes on them; someone let in (or in the room) passes straight in for a day. */
const MAX_KNOCKS = 8;
const KNOCKS_PER_IP = 2;
const KNOCK_MAX_MS = 10 * 60_000;
const ADMIT_TTL_MS = 24 * 3600_000;
const MAX_ADMITTED = 500;
/** Custom emoji uploads per room and day (each can be ~280 KB and is kept with the room). */
const STICKER_ADDS_PER_DAY = 60;
/** Images sent in chat per room and day (0.9.88). */
const CHAT_IMAGES_PER_DAY = 100;
/** Kimse kalmayan oda bu süre sonra silinir. */
const EMPTY_ROOM_TTL_MS = 24 * 60 * 60 * 1000;
/**
 * PERF1e: the recap's counters (`stats`) are written at most this often while people are in (every emoji and every
 * play / pause / seek used to write them: half a lively room's rows). The room's alarm writes what is waiting, and the
 * last person leaving writes at once; a restart in between loses at most this much of the recap's counts.
 */
export const STATS_SAVE_MS = 30_000;
/** Kaydedilmiş oda boşken bu kadar saklanır. */
const SAVED_ROOM_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/**
 * QUOTA1a / IMG2: how long a chat image is kept after its message (CF-5, storage is the 30-day risk). A one-time room is
 * deleted a day after it empties, but one people never leave kept its images for good; a saved room kept them 30 days.
 * After this its message stays and shows the image placeholder.
 */
const CHAT_IMAGE_TTL_MS = 24 * 60 * 60 * 1000;
const SAVED_CHAT_IMAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Kayıtlı odada en fazla kaç videonun kaldığı yer hatırlanır. */
const MAX_HISTORY = 30;
/** Shorts'ta ↑ (bir öncekine dön) için hatırlanan son oynayanlar. */
const MAX_PLAYED = 30;
/**
 * Card ROOM-IDLE: a room left empty this long while playing pauses itself (from the alarm) at the place where the last
 * person was last heard, marked `idle` ("▶ Continue" for whoever comes back). Long enough that a reload never counts.
 */
const IDLE_PAUSE_MS = 120_000;
/** ROOM-IDLE: a state without the room's own idle mark (every play / pause / wait the room makes itself drops it). */
function noIdle(state: PlaybackState): PlaybackState {
  const { idle: _idle, ...rest } = noHold(state);
  return rest;
}
/** APP16: a pause with a reason nobody came back from is an ordinary pause for whoever is first in the room after this long. */
const HOLD_STALE_MS = 10 * 60_000;
/** ROOM-IDLE: `next` with `past` counts only once the room's place is at least this far into its item (seconds). */
const PAST_MIN_S = 60;
/** The lab's short grace (`{t:'lab', op:'idle-fast'}`), so an e2e can leave a room and come back. */
const LAB_IDLE_PAUSE_MS = 3_000;

/** Kayıtlı odada bir videonun kaldığı yer ve pinleri. */
interface HistoryEntry {
  position: number;
  pins: Array<Pin & { owner: string }>;
  at: number;
}
/**
 * Yönetici bundan uzun süre odada yoksa yöneticilik kalıcı olarak odadaki en eski
 * kişiye geçer (geri gelse de geri almaz). Sayfa yenilemek bu süreden kısa sürer.
 */
const HOST_GRACE_MS = 20_000;
/**
 * Card QA27a: a person whose last connection closes the way a reload does keeps their seat (and the host role) this
 * long; the same browser coming back takes it back silently, so a reload writes no "left / is host / joined" lines.
 */
const SEAT_GRACE_MS = 10_000;
/** Close codes that may be a reload or a dropped network (never a kick, a ban or a server refusal). */
const SEAT_HOLD_CODES = new Set([1000, 1001, 1005, 1006]);
/** Card APP3: an away person (phone locked, another app) whose connection is closed keeps their seat this long. */
const AWAY_SEAT_MS = 10 * 60_000;
/** The lab's short away seat (`{t:'lab', op:'away-fast'}`), so an e2e can see one run out. */
const LAB_AWAY_SEAT_MS = 3_000;
/** …and after how long without a sign of life an away connection counts as dead there (instead of STALE_MS). */
const LAB_AWAY_STALE_MS = 5_000;
/** Yasaklı listesi en fazla bu kadar kişi tutar (en eskisi düşer). */
const MAX_BANS = 200;
/** Oda adına yapılan hareketler (otomatik bekleme) bu "kişi" adına duyurulur. */
const SYSTEM: Member = { id: SYSTEM_MEMBER_ID, name: 'Moviemigo' };

/** Her WebSocket bağlantısına iliştirilen bilgi. Sunucu uykuya geçse bile korunur. */
interface Attachment {
  /**
   * QUOTA1a: refused while opening (room full, too many from one address): it gets the error at once, but a close made
   * during the upgrade never reaches the page (and blocks a later one), so the socket is closed on its first message (a
   * page sends its hello at once) or by the unjoined sweep after `UNJOINED_MS`.
   */
  refused?: 4001 | 4012 | 4013;
  id: string;
  name: string | null;
  /**
   * Opened on a local test server (`devHost`). Kept with the socket, so a room object that slept (hibernation) and woke
   * on a message still knows it (card NIGHT1: a harness's local film link was refused as `bad_link` after a quiet spell).
   */
  dev?: true;
  avatar?: Avatar;
  /** Tarayıcının kalıcı kimliği (varsa). */
  cid?: string;
  joinedAt?: number;
  /** Bu bağlantıdan en son mesaj (ping dahil) geldiği an; hayalet bağlantıları ayıklamak için. */
  seen?: number;
  /** When the connection was accepted (security L5: an unjoined one is closed after UNJOINED_MS). */
  openedAt?: number;
  /** 'ext': eklentiyle film sayfasında. */
  client?: ClientKind;
  /** Sesli sohbette: mikrofon açık mı, yayınladığı akış ve Cloudflare oturumu (oturum istemcilere gitmez). */
  voice?: { mic: boolean; track?: string; session?: string; cam?: boolean; switching?: boolean; deaf?: boolean };
  /** Film sayfasında reklam oynuyor (eklenti bildirir): oda bu kişiyi beklemez. */
  ad?: boolean;
  /** Card APP18: still loading while the room plays on (`markSlow`). */
  slow?: true;
  /** Yayın yapıyor (odada tek yayın) / yayını izliyor. */
  live?: LiveKind;
  watching?: boolean;
  /** The game table this connection has open. */
  table?: string;
  /** Card APP3: the app is out of sight (`away` message or hello): connected, but not present (see `present`). */
  away?: true;
  /** R11: the opaque per-room person key sent to clients (`personKeyFor`), from the browser id. */
  pk?: string;
  /** Card APP12: the colour of this person's name (`tintFor`). */
  tint?: number;
  /** Card APP18: this browser's first evening in this saved room (`known`). */
  first?: true;
  /** R12: waiting at the door for the host (name, avatar, when, and the hello to finish joining with once let in). */
  knock?: { name: string; avatar?: Avatar; first?: true; at: number; hello: Extract<ClientMessage, { t: 'hello' }> };
  /** Short hash of the connection's IP (set by the Worker): abuse limits only; never stored or sent to clients. */
  ip?: string;
  /** A paired TV: `cid` is its person's (so it is the same person: host rights, kicks, counted once). */
  tv?: boolean;
  /**
   * SEC8-1: the room closed this connection (kicked, refused at the door, flooding) and already ran its leave. A
   * client that never answers the Close frame keeps a CLOSING socket; nothing it still sends is acted on.
   */
  closed?: true;
}

/** A TV's link token: whose TV it is (`keyOf`) and the name / avatar it joins with. */
interface TvToken {
  key: string;
  name: string;
  avatar?: Avatar;
  /** Last use; a token unused for `TV_TOKEN_TTL_MS` is dropped. */
  at: number;
}
/** A paired TV may reconnect with its token for this long after its last use (a TV left on overnight re-pairs). */
const TV_TOKEN_TTL_MS = 12 * 60 * 60_000;
const MAX_TV_TOKENS = 50;
/** A reconnect keeps its member id for this long after it was last given out (see `memberIds`). */
const MEMBER_ID_TTL_MS = 24 * 60 * 60_000;
const MAX_MEMBER_IDS = 200;
/** So many people keep the colour of their name (`tints`); the oldest goes first. */
const MAX_TINTS = 200;

/**
 * Bu kadar süredir hiç mesaj (ping dahil) gelmeyen bağlantı kopmuş sayılır ve kapatılır.
 * İstemciler 10 sn'de bir ping atar; ama Chrome arka plandaki sekmelerde zamanlayıcıyı
 * dakikada bire kadar yavaşlattığı için süre uzun tutulur.
 */
const STALE_MS = 150_000;
/** Hayalet ayıklama en fazla bu sıklıkla çalışır. */
const PRUNE_EVERY_MS = 20_000;

/** Card APP18: so long a face that stepped back or forward stays there at least. */
const SLOW_GAP_MS = 5000;

type Joined = Attachment & { name: string };
/** What a closed connection leaves: a reload's seat (SEAT_GRACE_MS) or an away person's (AWAY_SEAT_MS). */
type SeatKind = 'reload' | 'away';

/** A game table: the game, its opener's persistent key (never sent to clients) and since when nobody has it open. */
interface Table {
  game: RoomGame;
  owner: string;
  emptyAt: number | null;
}

/** Bir yasak: yönetici kaldırana kadar (ya da oda silinene kadar) geçerli. */
interface Ban {
  id: string;
  name: string;
  avatar?: Avatar;
}

function memberOf(attachment: Joined): Member {
  const member: Member = { id: attachment.id, name: attachment.name };
  if (attachment.avatar) member.avatar = attachment.avatar;
  if (attachment.client === 'ext') member.client = 'ext';
  // Cloudflare oturumu gizli kalır; diğerleri sadece akışın adını ve mikrofon durumunu görür.
  if (attachment.voice) {
    member.voice = { mic: attachment.voice.mic, ...(attachment.voice.track ? { track: attachment.voice.track } : {}), ...(attachment.voice.cam ? { cam: true } : {}), ...(attachment.voice.cam && attachment.voice.switching ? { switching: true } : {}), ...(attachment.voice.deaf ? { deaf: true } : {}) };
  }
  if (attachment.ad) member.ad = true;
  else if (attachment.slow) member.slow = true;
  if (attachment.live) member.live = attachment.live;
  if (attachment.watching) member.watching = true;
  if (attachment.tv) member.tv = true;
  if (attachment.table) member.table = attachment.table;
  if (attachment.pk) member.pk = attachment.pk;
  if (attachment.tint !== undefined) member.tint = attachment.tint;
  if (attachment.first) member.first = true;
  if (attachment.away) member.away = true;
  return member;
}

/** Yöneticilik ve atma için kişiyi tanıyan anahtar: kalıcı kimlik varsa o, yoksa bağlantı. */
/** Serves that fill the room's tip jar (side games 2). */
const TIP_JAR_SIZE = 60;

function keyOf(attachment: Attachment): string {
  return attachment.cid ? `c:${attachment.cid}` : `i:${attachment.id}`;
}

/** Aynı tarayıcıdan bağlı ikinci bir kişinin yasağı: tarayıcı + isim. */
function banKey(attachment: Attachment, name: string | null): string {
  return `${keyOf(attachment)}|n:${name ?? ''}`;
}

function titleKey(media: Media): string {
  if (media.kind === 'test') return 'test';
  if (media.kind === 'tiktok') return `tt:${media.id}`;
  if (media.kind === 'vimeo') return `vm:${media.id}`;
  if (media.kind === 'soundcloud') return `sc:${media.user}/${media.track}`;
  if (media.kind === 'twitch') return 'video' in media ? `tw:${media.video}` : `twc:${media.clip}`;
  if (media.kind === 'live') return `live:${media.site}/${media.channel}`;
  if (media.kind === 'radio') return `radio:${media.url}`;
  if (media.kind === 'song') return 'song';
  return media.kind === 'youtube' ? `yt:${media.id}` : media.url;
}

function newId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
}

/**
 * Bir izleme odası. Her oda ID'si için Cloudflare bu sınıftan tek bir nesne
 * çalıştırır; odadaki herkes aynı nesneye bağlanır. Böylece odalar birbirinden
 * bağımsız ölçeklenir.
 *
 * WebSocket Hibernation kullanılır: kimse bir şey yapmazken nesne uykuya
 * geçer ve ücret işlemez, bağlantılar açık kalır. Uyanınca constructor tekrar
 * çalışır, bu yüzden oda durumu bellekte değil depoda (storage) da tutulur.
 *
 * Oda yöneticisi: odaya ilk giren kişi. Kalıcı kimliğiyle tanındığı için
 * sayfayı yenilese de yönetici kalır. Odada değilken, odadaki en eski kişi
 * geçici olarak yönetici sayılır; asıl yönetici dönünce yetki ona geri geçer.
 */
export class Room extends DurableObject<Env> {
  private room: RoomData = initialRoom(Date.now());
  /**
   * Açık videonun pinlenmiş anları; video değişince sıfırlanır. `owner` pinleyenin kalıcı
   * anahtarı (kendi pinini silebilsin); istemcilere hiç gönderilmez.
   */
  private pins: { itemId: string | null; list: Array<Pin & { owner: string }> } = { itemId: null, list: [] };
  /**
   * Card CH1: the chat, kept in pages until the room is deleted (at least CHAT_KEEP messages; `@swm/shared/chat-store`).
   * Only its newest two pages are in memory (`chatStore.recent`); older pages are read when someone scrolls up.
   */
  private readonly chatStore = new ChatStore(this.ctx.storage);
  /** Card MSG1: who sent each message (a short tag of the browser key), server-only, for "Delete for everyone". */
  private readonly chatOwners = new ChatOwners(this.ctx.storage);
  /** CHAT1: reactions on chat messages (who reacted stays here; clients get counts and their own). */
  private readonly chatReacts = new ChatReactStore(this.ctx.storage);
  /**
   * Odanın özel emojileri (kimlik → data: adresi), eklenme sırasıyla. Her biri depoda ayrı
   * anahtarda (`sticker:<id>`; tek değer en fazla 128 KB), sıra `stickers` listesinde.
   */
  private stickers = new Map<string, string>();
  /**
   * Images sent in chat (0.9.88): id → data URL, oldest first; storage `chatimg:<id>` + order `chatImages`. Only the
   * images of messages still in the chat history are kept (at most MAX_CHAT_IMAGES); deleted with the room.
   */
  private chatImages = new Map<string, string>();
  private chatImageDay: { day: number; count: number } = { day: 0, count: 0 };
  /** Chat images per IP: a few at once, then one every 10 s. */
  private readonly imageLimit = new RateLimiter(5, 0.1);
  /** Özel emojiyi ekleyenin kalıcı anahtarı (kaldırabilsin diye; istemcilere gitmez). */
  private stickerOwners: Record<string, string> = {};
  /** Sıradaki her öğeye oy verenlerin kalıcı anahtarları (istemcilere gitmez; sadece sayı gider). */
  private voters: Record<string, string[]> = {};
  /** Looked-up titles by video, with when (card Y2: a YouTube title is kept at most 30 days). */
  private titles = new Map<string, { title: string; at: number }>();
  /** Oturum özeti sayaçları (son özetten beri) ve önceki özetler. */
  private stats = new StatsTracker();
  private recaps: Recap[] = [];
  /** Kayıtlı oda: video (titleKey) → kaldığı yer + pinler. */
  private history: Record<string, HistoryEntry> = {};
  /**
   * Card QA6 (3): the video that played to its end with nothing queued (the room stopped on its last frame), and where.
   * Moving on from it while it still stands there counts as finished: a saved room opens it from the start next time.
   */
  private endedItem: { id: string; position: number } | null = null;
  /** Daha önce oynayanlar (en yenisi sonda): "bir önceki" bunlardan gelir. */
  private played: QueueItem[] = [];
  /** Card SH2: the room's running feed (shown to everyone in the Queue) and the YouTube ids it has played. */
  private feed: FeedInfo | null = null;
  /** Card RC1: the recap showing for everyone now, and whether the video was playing when it started (resumes after). */
  private recapShow: (RecapShow & { resume: boolean }) | null = null;
  /** Card APP17: "Both say yes" running in the room. What somebody said goes to nobody else. */
  private both: BothRound | null = null;
  /** Card FR1: the film poll; `answers` and `expect` are browser keys and never leave the server. */
  /** `pids`: person key → their id in `people` (QA6 (4); absent in polls from before). Never sent. */
  private filmRate: { pub: FilmRate; answers: Record<string, RateEntry>; expect: string[]; pids?: Record<string, string> } | null = null;
  /** Card RC1: last "ask the host" per person key (in memory only, never stored). */
  private recapAsks = new Map<string, number>();
  /**
   * Card RC3: the group photo's poses (by public person id, never a browser id) and each person's last change; in
   * memory only, dropped with the show. The last "↻ One more" (room-wide, one per `PHOTO_AGAIN_GAP_MS`).
   */
  private photoPoses = new Map<string, PhotoPose>();
  private photoPoseAt = new Map<string, number>();
  private photoAgainAt = 0;
  /** Card RC1: the last together-seconds told to the room (`recap-status` goes out when it moves). */
  private recapToldSec = -1;
  private feedMemory: FeedMemoryEntries = [];
  /** Card MUS3: songs this room searched on YouTube today (UTC day), capped at SONG_DAY_CAP; cache hits don't count. */
  private songDay: { day: string; n: number } = { day: '', n: 0 };
  /** Card MUS3: songs being looked for right now (item ids, memory only), so one song is searched once. */
  private readonly songBusy = new Set<string>();
  /** Card MUS3: this room's found songs (song key → hits and when), 30 days at most, so "Wrong song?" costs nothing. */
  private songHits: Record<string, { at: number; hits: SongHit[] }> = {};
  /** The site's own address (the shared cache's keys live under it), from the last request that reached the room. */
  private origin = '';
  /** Odada açık oyun ve açanın kalıcı anahtarı (anahtar istemcilere gitmez). */
  /** Game tables, oldest first: the game, its opener's key (never sent) and since when nobody has it open. */
  private tables: Table[] = [];
  private hostKey: string | null = null;
  /** True on a local test server (`wrangler dev`): local media links are allowed there (security L4). */
  private devHost = false;
  /** A local lab server (`lab.ts`, Test Lab DL3b): only then does a `lab` message do anything. */
  private lab = false;
  /** Security L3: person key → until when they may not make the room wait (memory only; at most a minute old). */
  private readonly waitCooldowns = new Map<string, number>();
  /** Card APP18: when each member was last shown as loading, or as there again. */
  private readonly slowAt = new Map<string, number>();
  /** The last item that started playing (it got its "3-2-1" then, or didn't need one): no second countdown. */
  private counted: string | null = null;
  /** Card SH1 (2): the Short in its lead-in and whose players are primed for it (memory only: lost, the cap still starts it). */
  private lead: { itemId: string; primed: Set<string>; margin?: number } | null = null;
  /** Card APP16: someone here has just sent an invitation: until then a new video waits for the friend (only the time is kept). */
  private expecting: number | null = null;
  /** Yönetici ne zamandan beri odada yok (varsa). */
  private hostGoneAt: number | null = null;
  /** Card QA27a: seats held for people who just left (by keyOf), until `until`; kept in storage ('seats'). */
  private seats: Record<string, { member: Joined; until: number }> = {};
  /** APP3: the lab shortened this room's away seats (`away-fast`; lab servers only). */
  private labAwayFast = false;
  /**
   * APP3: the address (hash) each away seat came from, by person key: away seats count toward `ROOM_IP_CONNECTIONS`.
   * Memory only, never stored: after the object slept the count starts again, `MAX_MEMBERS` still holds.
   */
  private readonly seatIps = new Map<string, string>();
  /** Atılanlar: kişi anahtarı (keyOf) → yasak. */
  private bans: Record<string, Ban> = {};
  private settings: RoomSettings = { waitForAll: true };
  /** "Herkes hazır": kim takıldı, oda bekliyor mu (depoya da yazılır; bkz. saveWaits). */
  private readonly waits = new WaitTracker();
  /** LOAD1: the waits snapshot as last written (`saveWaits` writes only a change). */
  private savedWaits: string | null = null;
  private waitTimer: ReturnType<typeof setTimeout> | null = null;
  /** Oda ne zamandan beri boş (24 saat sonra silinir). */
  private emptySince: number | null = null;
  /**
   * Card APP3: since when only away people have been connected (someone locked their phone while in voice): the room
   * pauses itself as if it were empty (`idleSince`). Null while anyone is present, and in a room nobody is away in.
   */
  private awaySince: number | null = null;
  /** APP3: since when the room was empty before somebody came to the door (a knock is nobody watching). Memory only. */
  private emptyBefore: number | null = null;
  /** Hayalet ayıklamanın en son çalıştığı an (bkz. pruneStale). */
  private lastPrune = 0;
  /** ROOM-IDLE: when a person last really left (a close, not a silent connection dropped); in memory. */
  private lastLeftAt = 0;
  /** ROOM-IDLE: the lab shortened this room's idle grace (`idle-fast`; lab servers only). */
  private labIdleFast = false;
  /** QUOTA1a: the per-connection message ceiling (`limits.ts`). */
  private readonly flood = floodGuard(this.env);
  /** HTTP fallback connections (`fallback.ts`): the same messages and rules as the WebSockets. */
  private readonly polls = new PollHub({
    admit: (socket, request) => this.admit(socket, request),
    message: (socket, raw) => this.webSocketMessage(socket, raw),
    closed: (socket, code) => this.webSocketClose(socket, code),
    schedule: () => this.scheduleAlarm(),
  }, hubOptions(this.env));

  // Her bağlantı için ayrı kovalar: genel komutlar, emoji, sohbet.
  private readonly commandLimit = new RateLimiter(20, 4);
  /** SEC8-2 (review 8, R8-2): a vote rewrites and sends everyone the whole queue: one a second per person. */
  private readonly voteLimit = new RateLimiter(3, 1);
  /** Card APP3: "away" / "back" on their own limit: a burst of other commands must not swallow the one word a phone says. */
  private readonly awayLimit = new RateLimiter(10, 1);
  /**
   * SEC9-1 (review 9): a queue change (add, remove, move, songs, vote) writes the queue and sends everyone all of it, so
   * it is paced per person (browser key) and per address (IP hash) as well as per connection. The burst fits what the
   * site sends at once (a pasted list or a playlist of up to 50, one add every 300 ms, and a reorder); after it, two
   * a second.
   */
  private readonly queueEditLimit = new RateLimiter(60, 2);
  private readonly queueEditIpLimit = new RateLimiter(80, 2);
  /**
   * SEC8-2 (review 8, R8-11): the addresses (IP hashes) that answered the running film poll as someone not in the room
   * when it started; one such late answer per address, so a new browser id per reconnect can't stuff it. Memory only
   * (IP hashes are never stored); a restart forgets it, the answer cap still holds.
   */
  private lateRateIps: { id: string; ips: Set<string> } | null = null;
  // Emojiler art arda atılabilir (abanma serbest); bu sadece kötüye kullanımı keser. Yönetici isterse
  // settings.reactionGap ile kişi başı aralık koyar (lastReaction).
  private readonly reactionLimit = new RateLimiter(12, 5);
  /** Card APP20: a held hand is said again every few seconds; this is far above it. */
  private readonly touchLimit = new RateLimiter(10, 2);
  /** Yöneticinin emoji aralığı için kişinin (tarayıcının) son geçen emojisi; sadece aralık açıkken yazılır. */
  private readonly lastReaction = new Map<string, number>();
  /** "Odaya döndüm" haberi: kişi başı en fazla yarım dakikada bir (filmdekileri kart yağmuruna tutmasın). */
  private readonly homeLimit = new RateLimiter(1, 1 / 30);
  /** Side games 2: a tip per person at most every 2 s; a cutting per person at most every 30 s. */
  private readonly tipLimit = new RateLimiter(2, 0.5);
  private readonly giftLimit = new RateLimiter(1, 1 / 30);
  /** The room's tip jar (pick 5): filled by everyone's Snack Bar serves; full = +10 % for everyone till the film ends. */
  private tipJar: { fill: number; boost: string | null } = { fill: 0, boost: null };
  /** Custom emojis added today in this room (`stickerDay` in storage); at most STICKER_ADDS_PER_DAY. */
  private stickerDay: { day: number; count: number } = { day: 0, count: 0 };
  /** Özel emoji ekleme: birkaç tane hemen, sonra 20 sn'de bir (büyük veri). */
  private readonly stickerLimit = new RateLimiter(4, 0.05);
  // Sohbet: art arda 8 mesaj, sonra saniyede 1 (daha sıkısı arkadaşlar arasında yazışırken takılıyordu).
  private readonly chatLimit = new RateLimiter(8, 1);
  /** CH1: older chat pages one person may ask for (a page a second, a short burst for a quick scroll). */
  private readonly chatOlderLimit = new RateLimiter(4, 1);
  /** MSG1: deletes per person (a few at once, then one every 2 s). */
  private readonly chatDeleteLimit = new RateLimiter(5, 0.5);
  /** CHAT1: reactions on messages, per browser (a second tab shares it). */
  private readonly chatReactLimit = new RateLimiter(10, 2);
  /** Sesli sohbetin bağlantı işleri (her yeni dinlenen kişi için birkaç istek). */
  private readonly rtcLimit = new RateLimiter(30, 3);
  /** The lines of voice and of a shared screen (for each other person an offer or an answer and some addresses). */
  private readonly signalLimit = new RateLimiter(80, 10);
  /**
   * Security L2: signals per person (browser) and per pair of people, so a reconnect (a new member id) no longer
   * resets the flood limit and one person cannot hammer one other person. A real call needs an offer, an answer and
   * some ICE candidates per pair; a camera on/off or a reconnect adds a few more.
   * Card CI11: a pair refills 6 a second (was 2). One connection is an offer plus 4-7 candidates; a few quick leave /
   * join rounds (each a new connection, a flash join two or three) emptied the old budget, the next offer was dropped
   * without a word and that camera stayed dark until the 15 s watchdog (CI's voice-rejoin, ~1 in 5 runs). Still half
   * the person's own rate; the burst stays 40.
   */
  private readonly personSignalLimit = new RateLimiter(120, 12);
  private readonly pairSignalLimit = new RateLimiter(40, 6);
  /** TV pairing attempts per person: a wrong code costs one (6-digit codes can't be guessed this way). */
  private readonly tvLinkLimit = new RateLimiter(5, 5 / 60);
  private readonly tvLimit = new RateLimiter(20, 4);
  private tvTokens: Record<string, TvToken> = {};
  /**
   * Member ids given out, by browser id (0.9.91.16): a reconnect of the same browser keeps its member id, so the
   * voice and camera connections between browsers (they don't pass through us) survive a dropped room connection or
   * a server restart. Owner: "why does it throw me out of voice and put me back". Browser ids never leave the server.
   */
  private memberIds: Record<string, { cid: string; at: number }> = {};
  /** Card APP12: person key (`pk`) → the colour of their name. */
  private tints: Record<string, number> = {};
  /** Card APP18: which browsers have been here (a scrambled code) and when each first came. */
  private known: Known | null = null;
  /** R11: the salt of this room's person keys (storage `personSalt`, made on first use). */
  private personSalt: string | null = null;
  /** R12: person key → when they were last in (or let in); they pass the door for `ADMIT_TTL_MS` (storage `admitted`). */
  private admitted: Record<string, number> = {};
  /** This room's id (from the Worker's header; a paired TV is told where to go). */
  private roomId: string | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    meterObject(this, ctx, env, 'room');
    startKeepalive(ctx);
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<RoomData>('room');
      if (saved && Array.isArray(saved.queue)) this.room = saved;
      await this.chatStore.load();
      await this.chatOwners.load();
      await this.chatReacts.load();
      this.voters = (await ctx.storage.get<Record<string, string[]>>('voters')) ?? {};
      const stickerIds = (await ctx.storage.get<string[]>('stickers')) ?? [];
      this.stickerOwners = (await ctx.storage.get<Record<string, string>>('stickerOwners')) ?? {};
      const stickerData = await ctx.storage.get<string>(stickerIds.map((id) => `sticker:${id}`));
      for (const id of stickerIds) {
        const data = stickerData.get(`sticker:${id}`);
        if (data) this.stickers.set(id, data);
      }
      this.stickerDay = (await ctx.storage.get<{ day: number; count: number }>('stickerDay')) ?? this.stickerDay;
      const imageIds = (await ctx.storage.get<string[]>('chatImages')) ?? [];
      const imageData = await ctx.storage.get<string>(imageIds.map((id) => `chatimg:${id}`));
      for (const id of imageIds) {
        const data = imageData.get(`chatimg:${id}`);
        if (data) this.chatImages.set(id, data);
      }
      this.chatImageDay = (await ctx.storage.get<{ day: number; count: number }>('chatImageDay')) ?? this.chatImageDay;
      this.hostKey = (await ctx.storage.get<string>('host')) ?? null;
      this.hostGoneAt = (await ctx.storage.get<number>('hostGoneAt')) ?? null;
      this.counted = (await ctx.storage.get<string>('counted')) ?? null;
      this.expecting = (await ctx.storage.get<number>('expecting')) ?? null;
      // Eski biçim (anahtar → bitiş zamanı, 10 dk'lık yasak) artık geçersiz; sadece yeni biçim okunur.
      const bans = (await ctx.storage.get<Record<string, Ban | number>>('bans')) ?? {};
      for (const [key, ban] of Object.entries(bans)) if (typeof ban === 'object') this.bans[key] = ban;
      this.settings = (await ctx.storage.get<RoomSettings>('settings')) ?? { waitForAll: true };
      this.waits.restore(await ctx.storage.get<WaitSnapshot>('waits'));
      this.savedWaits = JSON.stringify(this.waits.snapshot());
      this.emptySince = (await ctx.storage.get<number>('emptySince')) ?? null;
      this.awaySince = (await ctx.storage.get<number>('awaySince')) ?? null;
      this.labIdleFast = (await ctx.storage.get<boolean>('labIdleFast')) ?? false;
      this.labAwayFast = (await ctx.storage.get<boolean>('labAwayFast')) ?? false;
      const pins = await ctx.storage.get<typeof this.pins>('pins');
      if (pins && Array.isArray(pins.list)) this.pins = pins;
      this.history = (await ctx.storage.get<Record<string, HistoryEntry>>('history')) ?? {};
      this.endedItem = (await ctx.storage.get<{ id: string; position: number }>('endedItem')) ?? null;
      this.stats = new StatsTracker(await ctx.storage.get<StatsData>('stats'));
      this.recaps = (await ctx.storage.get<Recap[]>('recaps')) ?? [];
      await this.pruneRecaps(Date.now());
      this.played = (await ctx.storage.get<QueueItem[]>('played')) ?? [];
      this.feed = (await ctx.storage.get<FeedInfo>('feed')) ?? null;
      this.recapShow = (await ctx.storage.get<RecapShow & { resume: boolean }>('recapShow')) ?? null;
      this.filmRate = (await ctx.storage.get<NonNullable<typeof this.filmRate>>('filmRate')) ?? null;
      this.both = (await ctx.storage.get<BothRound>('both')) ?? null;
      // Card NX5: "Watch in a window" (NX2) is gone: an old room's ready ticks (browser keys) are deleted.
      if ((await ctx.storage.get('hand')) !== undefined) void ctx.storage.delete('hand').catch((error: unknown) => logError('room: hand', error));
      this.feedMemory = readMemory(await ctx.storage.get('feedMemory'), Date.now());
      this.songDay = (await ctx.storage.get<typeof this.songDay>('songDay')) ?? this.songDay;
      this.songHits = (await ctx.storage.get<typeof this.songHits>('songHits')) ?? {};
      this.origin = (await ctx.storage.get<string>('origin')) ?? '';
      this.tvTokens = (await ctx.storage.get<Record<string, TvToken>>('tvTokens')) ?? {};
      this.memberIds = (await ctx.storage.get<Record<string, { cid: string; at: number }>>('memberIds')) ?? {};
      this.tints = (await ctx.storage.get<Record<string, number>>('tints')) ?? {};
      this.known = (await ctx.storage.get<Known>('known')) ?? null;
      this.seats = (await ctx.storage.get<typeof this.seats>('seats')) ?? {};
      this.admitted = (await ctx.storage.get<Record<string, number>>('admitted')) ?? {};
      this.roomId = (await ctx.storage.get<string>('roomId')) ?? null;
      const tables = await ctx.storage.get<Table[]>('tables');
      // Before tables a room held one game ('game').
      const single = tables ? null : await ctx.storage.get<{ game: RoomGame; owner: string }>('game');
      this.tables = tables ?? (single ? [{ ...single, emptyAt: Date.now() }] : []);
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    // S9-2: nothing is stored before the paths a connection does not take are answered. A look at a room nobody ever opened
    // (`/info` on any id) wakes a fresh object that has no alarm to delete a row again.
    // Ana sayfadaki kayıtlı odalar listesi: oda hâlâ kayıtlı mı, adı, içeride kaç kişi var.
    if (path.endsWith('/info')) {
      // The join screen (0.9.91.20) also shows who is waiting and what is on: the names (and faces, card APP3) of up to
      // 3 people (one per person, TVs left out), how many people, and the playing item's title. Anyone with the link
      // could join and see the same; nothing else (browser ids, IPs) ever leaves.
      // APP3: away people with a closed connection count: whoever sends the link from the phone's share window has just
      // put the app in the background, and their friend must still see who is inviting.
      // Whoever has been here longest comes first (often the one who sent the link), not the order of the connections.
      const inside = this.inside().sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0));
      const people = new Map<string, Joined>();
      for (const a of inside) if (!a.tv && !people.has(keyOf(a))) people.set(keyOf(a), a);
      const shown = [...people.values()].slice(0, 3);
      const item = this.room.state.item;
      // SEC8-8 (review 8, R8-12): with "Ask before letting people in" on, the link alone no longer lets anyone see
      // inside: no names and no title before the door (the counts stay, as on the door's own screen).
      const door = this.settings.knock === true;
      return Response.json({
        saved: this.settings.saved === true,
        name: this.settings.name ?? null,
        // QA6 (4): people, not connections (two tabs of one browser are one person: "3 inside" for 2 people).
        online: new Set(inside.map((a) => keyOf(a))).size,
        count: people.size,
        people: door ? [] : shown.map((a) => a.name),
        faces: door ? [] : shown.map((a) => a.avatar ?? null),
        playing: door || !item ? null : (item.title ?? null),
        // APP16: a video stands ready and starts when whoever opens this link is in.
        ...(!door && people.size > 0 && this.waitsForFriend() ? { waits: true } : {}),
      });
    }
    // Yönetici odayı ana sayfadaki listeden çıkardı: kayıt kalkar (boşsa 24 saat sonra silinir).
    if (path.endsWith('/unsave') && request.method === 'POST') return this.unsaveFromHome(request);
    // P-LEGAL-D: a deletion request (KVKK 11 / GDPR 17) answered at once. Only the Worker calls this path, after it
    // checked the `WIPE_TOKEN` secret (`/api/admin/wipe/<room>`); no client route reaches it.
    if (path === '/__wipe' && request.method === 'POST' && request.headers.get('X-SWM-Wipe') === '1') return this.wipeNow();
    // A room on a local test server (`wrangler dev`) may queue local video files and film pages (harnesses).
    if (/^(localhost|127\.0\.0\.1)$/.test(new URL(request.url).hostname)) this.devHost = true;
    // Networks where the WebSocket never opens (phone hotspots): the same connection over plain HTTP requests.
    const polled = await this.polls.handle(request);
    if (polled) return polled;
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    await this.admit(server, request);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** CI's local server (`SWM_LOCAL_UNPACED` on localhost): every test runs from one address, so the per-address cap is off. */
  private unpaced(request: Request): boolean {
    return this.env.SWM_LOCAL_UNPACED === '1' && /^(localhost|127\.0\.0\.1)$/.test(new URL(request.url).hostname);
  }

  /**
   * What the room knows of its own address: the site's origin (song search) and its id (a TV it pairs). Written for a
   * connection only (S9-2): when it ends, the empty room's alarm deletes both. A fallback step with a made-up session
   * id writes nothing.
   */
  private async learnAddress(request: Request): Promise<void> {
    this.lab = await labOnRequest(this.ctx.storage, this.env, request, this.lab);
    const origin = new URL(request.url).origin;
    if (origin !== this.origin) {
      this.origin = origin;
      await this.ctx.storage.put('origin', origin);
    }
    const roomId = request.headers.get(ROOM_HEADER);
    if (roomId && roomId !== this.roomId) {
      this.roomId = roomId;
      await this.ctx.storage.put('roomId', roomId);
    }
  }

  /** A new connection (WebSocket or HTTP fallback): full room → closed, otherwise it waits for its hello. */
  private async admit(server: WebSocket, request: Request): Promise<void> {
    // Security L5: "full" counts people who joined; sockets that never said hello are closed after UNJOINED_MS and
    // only MAX_UNJOINED may wait at once (51 silent sockets used to make a room "full" for 150 s).
    const now = Date.now();
    this.closeUnjoined(now, server);
    const others = this.openSockets().filter((s) => s !== server).map((s) => s.deserializeAttachment() as Attachment | null);
    const joined = others.filter((a) => a?.name).length;
    // LOAD1: a socket already refused is on its way out (closed on its first message), so it doesn't hold a place.
    const waiting = others.filter((a) => !a?.name && !a?.refused).length;
    const ip = request.headers.get(IP_HEADER);
    if (joined >= MAX_MEMBERS) {
      server.serializeAttachment({ id: newId().slice(0, 8), name: null, openedAt: now, refused: 4001 } satisfies Attachment);
      this.sendTo(server, { t: 'error', code: 'room_full' });
    } else if (waiting >= MAX_UNJOINED) {
      // LOAD1: only the line of connections still saying hello is full (a big group opening one link at once); the
      // room has places, so the page tries again in ~2 s (`join_busy`), instead of being told the room is full.
      server.serializeAttachment({ id: newId().slice(0, 8), name: null, openedAt: now, refused: 4013 } satisfies Attachment);
      this.sendTo(server, { t: 'error', code: 'join_busy' });
    } else if (ip && !this.unpaced(request) && others.filter((a) => a?.ip === ip && !a.refused).length >= limitOf(this.env, 'ROOM_IP_CONNECTIONS')) {
      // QUOTA1a: one address can't fill a room (generous for carrier NAT and families; CI's local server skips it).
      server.serializeAttachment({ id: newId().slice(0, 8), name: null, openedAt: now, refused: 4012 } satisfies Attachment);
      this.sendTo(server, { t: 'error', code: 'room_ip_full' });
    } else {
      const attachment: Attachment = { id: newId().slice(0, 8), name: null, openedAt: now, ...(ip ? { ip } : {}), ...(this.devHost ? { dev: true as const } : {}) };
      server.serializeAttachment(attachment);
      await this.learnAddress(request);
      await this.freezeIfLongEmpty();
      this.statsTick(true);
      this.emptyBefore = this.emptySince ?? this.emptyBefore;
      await this.setEmptySince(null);
    }
  }

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    // QUOTA1a: the free keepalive reaches the object only over the HTTP fallback (a WebSocket's gets the runtime's answer).
    if (raw === KEEPALIVE) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a) {
        a.seen = Date.now();
        ws.serializeAttachment(a);
      }
      answerKeepalive(ws, raw);
      return;
    }
    // SEC8-1: a connection the room closed (or one closing) is done: a client that ignores the Close frame must not
    // keep chatting, editing the queue or relaying voice with its old name.
    if (ws.readyState !== WebSocket.OPEN || (ws.deserializeAttachment() as Attachment | null)?.closed) return;
    const refused = (ws.deserializeAttachment() as Attachment | null)?.refused;
    if (refused) {
      ws.close(refused, refusedReason(refused));
      return;
    }
    // QUOTA1a: a connection that sends far more than any person would is closed (pings count, the keepalive doesn't).
    if (!this.flood.allow(ws)) {
      await this.shut(ws, () => closeFlooder(ws, JSON.stringify({ t: 'error', code: 'flood' } satisfies ServerMessage)));
      return;
    }
    const message = typeof raw === 'string' ? parseClientMessage(raw) : null;
    if (message === null) {
      this.sendTo(ws, { t: 'error', code: 'bad_message' });
      return;
    }

    const attachment = ws.deserializeAttachment() as Attachment;
    const now = Date.now();
    attachment.seen = now;
    ws.serializeAttachment(attachment);
    if (now - this.lastPrune > PRUNE_EVERY_MS) await this.pruneStale(now);

    if (message.t === 'ping') {
      this.sendTo(ws, { t: 'pong', c: message.c, s: Date.now() });
      return;
    }

    if (message.t === 'hello') {
      // One hello per connection (security review 2, H1 / M1): a second one could change the browser id at will (every
      // per-person limit bypassed) and re-sent every custom emoji and chat image (a memory flood over the fallback).
      // Clients never send it twice; a reconnect is a new connection.
      if (attachment.name !== null || attachment.knock) {
        this.sendTo(ws, { t: 'error', code: 'bad_message' });
        return;
      }
      // Her hello herkese yayın tetikler; art arda hello ile odayı boğmasınlar.
      if (!this.commandLimit.allow(attachment.id)) {
        this.sendTo(ws, { t: 'error', code: 'rate_limited' });
        return;
      }
      await this.join(ws, attachment, message);
      return;
    }

    if (attachment.name === null) {
      this.sendTo(ws, { t: 'error', code: 'not_joined' });
      return;
    }
    const joined: Joined = { ...attachment, name: attachment.name };
    const me = memberOf(joined);

    // These have limits of their own: a rain of emojis, or the lines of voice and of a shared screen, must not take from a
    // person's play / pause / seek, nor get lost because of it (four who begin to watch at once are about 40 messages).
    const cheap = message.t === 'react' || message.t === 'chat-react' || message.t === 'home' || message.t === 'rtc' || message.t === 'signal' || message.t === 'live-signal' || message.t === 'away';
    if (!cheap && !this.commandLimit.allow(me.id)) {
      this.sendTo(ws, { t: 'error', code: 'rate_limited' });
      return;
    }

    // Yönetici modları: oynatma ya da sıra yöneticiye kilitliyse başkasının isteği reddedilir
    // (istemci "not_host" alınca kendi oynatıcısını odanın durumuna geri döndürür).
    if (!this.isHost(ws)) {
      // `next` with `end`: a player says the video is over; that is not somebody's wish (the case below looks at it).
      const playback = ['play', 'pause', 'seek', 'rate', 'load', 'jump', 'prev', 'hold', 'go'].includes(message.t) || (message.t === 'next' && !message.end) || (message.t === 'song' && message.op === 'other' && this.room.state.item?.id === message.id);
      const queueEdit = ['enqueue', 'dequeue', 'move', 'songs'].includes(message.t) || (message.t === 'song' && (message.op === 'find' || this.room.state.item?.id !== message.id));
      if ((playback && this.settings.hostOnly) || (queueEdit && this.settings.lockQueue)) {
        this.sendTo(ws, { t: 'error', code: 'not_host' });
        return;
      }
    }
    // SEC9-1: queue changes are paced per person and per address too (`queueEditLimit`).
    if (['enqueue', 'dequeue', 'move', 'songs', 'song', 'vote'].includes(message.t) || (message.t === 'both' && message.op === 'open')) {
      const person = keyOf(attachment);
      if (!this.queueEditLimit.allow(person) || !this.queueEditIpLimit.allow(attachment.ip ?? person)) {
        this.sendTo(ws, { t: 'error', code: 'rate_limited' });
        return;
      }
    }

    switch (message.t) {
      case 'vote':
        await this.vote(keyOf(attachment), message.id, message.up);
        return;
      case 'voice':
        await this.setVoice(ws, attachment, message.on, message.mic, message.cam, message.switching, message.deaf);
        return;
      case 'live':
        this.setLive(ws, attachment, message.on, message.kind);
        return;
      case 'live-stop':
        if (!this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        this.stopLive();
        return;
      case 'live-watch':
        this.setWatch(ws, attachment, message.on);
        return;
      case 'game':
        // Old clients: one game per room.
        if (message.kind) await this.openTable(ws, attachment, me, message.kind);
        else {
          const mine = [...this.tables].reverse().find((t) => t.owner === keyOf(attachment)) ?? (this.isHost(ws) ? this.tables.at(-1) : undefined);
          if (mine) await this.closeTable(ws, attachment, me, mine.game.id);
        }
        return;
      case 'table':
        if (message.open) await this.openTable(ws, attachment, me, message.open);
        else if (message.close) await this.closeTable(ws, attachment, me, message.close);
        return;
      case 'at':
        await this.setAt(ws, attachment, message.table);
        return;
      case 'live-signal': {
        // Yayın bağlantısı sadece yayıncı ile onu izleyen arasında (IP'ler sadece yayına katılanlara görünür).
        if (!this.signalLimit.allow(me.id)) return;
        const target = this.openSockets().find((c) => (c.deserializeAttachment() as Attachment | null)?.id === message.to);
        const other = target?.deserializeAttachment() as Attachment | null;
        if (other && !this.signalAllowed(attachment, other)) return;
        const paired = (attachment.live && other?.watching) || (attachment.watching && other?.live);
        if (target && paired) this.sendTo(target, { t: 'live-signal', from: me.id, data: message.data });
        return;
      }
      case 'signal': {
        // Eşler arası ses: bağlantı mesajını sadece ikisi de seste ise karşıya ilet (sunucu içeriğe bakmaz,
        // sadece doğrulanmış kopyasını taşır). Kim seste değilse IP adresini kimse öğrenemez.
        if (!this.signalLimit.allow(me.id) || !attachment.voice) return;
        const target = this.openSockets().find((c) => (c.deserializeAttachment() as Attachment | null)?.id === message.to);
        const other = target?.deserializeAttachment() as Attachment | null;
        if (other && !this.signalAllowed(attachment, other)) return;
        if (target && other?.voice) this.sendTo(target, { t: 'signal', from: me.id, data: message.data });
        return;
      }
      case 'rtc':
        if (!this.rtcLimit.allow(me.id)) {
          this.sendTo(ws, { t: 'rtc', id: message.id, ok: false, error: 'rate_limited' });
          return;
        }
        await this.rtc(ws, message);
        return;
      case 'tv-link':
        await this.linkTv(ws, attachment, joined, message.code);
        return;
      case 'tv':
        await this.relayTv(ws, attachment, message.op, message.value);
        return;
      case 'tip': {
        // Only while something plays; the jar is for this film.
        if (!this.room.state.item || this.room.state.paused || !this.tipLimit.allow(keyOf(attachment))) return;
        this.tipJar.fill += 1;
        if (this.tipJar.fill >= TIP_JAR_SIZE) {
          this.tipJar = { fill: 0, boost: this.room.state.item.id };
          this.broadcast({ t: 'tipjar', fill: 0, size: TIP_JAR_SIZE, boost: this.tipJar.boost, by: me });
        } else if (this.tipJar.fill % 5 === 0) {
          this.broadcast({ t: 'tipjar', fill: this.tipJar.fill, size: TIP_JAR_SIZE, boost: this.tipJar.boost });
        }
        return;
      }
      case 'feed': {
        // Card SH2: a feed fills the queue, so a locked queue locks it too.
        if (this.settings.lockQueue && !this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        const next = message.feed;
        // Card FD1: "Only the host can start a feed" covers starting, steering and stopping; pausing or resuming the
        // same feed stays open to everyone (ordinary playback).
        const onlyPause = next !== null && this.feed !== null && sameFeed(this.feed, next);
        if (this.settings.feedHostOnly && !this.isHost(ws) && !onlyPause) return this.sendTo(ws, { t: 'error', code: 'feed_host' });
        if (next === null) this.feed = null;
        else {
          // Same feed paused / resumed: the runner stays. Otherwise whoever starts or steers it runs it.
          const prev = this.feed;
          const keep = prev !== null && sameFeed(prev, next);
          const steered = !keep && prev !== null && prev.kind === next.kind;
          // A runner who left hands it to whoever touches it next (their tab picks it up).
          const runner = keep && this.present().some((a) => a.id === prev.by) ? prev.by : me.id;
          this.feed = { ...next, by: runner, steers: keep || steered ? prev.steers + (steered ? 1 : 0) : 0 };
        }
        if (this.feed) await this.ctx.storage.put('feed', this.feed);
        else await this.ctx.storage.delete('feed');
        // Card FD1: a stop says who stopped it (member id), so everyone reads "Robin stopped Sam's feed".
        this.broadcast(this.feed ? { t: 'feed', feed: this.feed } : { t: 'feed', feed: null, stopper: me.id });
        return;
      }
      case 'feed-played':
        this.sendTo(ws, { t: 'feed-played', ids: this.feedMemory.map(([id]) => id) });
        return;
      case 'lab':
        // Test Lab (DL3b): fill the tip jar for the film now, on a local lab server only (`lab.ts`).
        this.lab ||= await labRemembered(this.ctx.storage, this.env);
        if (!this.lab) return this.sendTo(ws, { t: 'error', code: 'bad_message' });
        if (message.op === 'song-cap') {
          this.songDay = { day: new Date().toISOString().slice(0, 10), n: SONG_DAY_CAP };
          await this.ctx.storage.put('songDay', this.songDay);
          return;
        }
        if (message.op === 'age-songs') {
          // YT-SONG30: the room's song memory turns 31 days old; the real alarm then runs and must forget it.
          const before = Object.keys(this.songHits).length;
          const back = TITLE_MAX_AGE_MS + 86_400_000;
          this.songHits = Object.fromEntries(Object.entries(this.songHits).map(([k, v]) => [k, { ...v, at: v.at - back }]));
          await this.ctx.storage.put('songHits', this.songHits);
          await this.alarm();
          const after = Object.keys(this.songHits).length;
          this.broadcast({ t: 'chat', message: { id: newId(), text: `Lab: song memory ${before} → ${after} after 31 days`, by: me, at: Date.now() } });
          return;
        }
        if (message.op === 'idle-fast') {
          // ROOM-IDLE: this room pauses itself 3 s after the last person leaves (instead of IDLE_PAUSE_MS).
          this.labIdleFast = true;
          await this.ctx.storage.put('labIdleFast', true);
          return;
        }
        if (message.op === 'away-fast') {
          // APP3: this room holds an away person's seat 3 s (instead of AWAY_SEAT_MS).
          this.labAwayFast = true;
          await this.ctx.storage.put('labAwayFast', true);
          return;
        }
        if (message.op === 'known-past') {
          // APP18: this evening was yesterday: whoever comes from now on for the first time is new here.
          if (!this.known) return;
          const day = 86_400_000;
          this.known = { from: this.known.from - day, seen: Object.fromEntries(Object.entries(this.known.seen).map(([code, at]) => [code, at - day])) };
          await this.ctx.storage.put('known', this.known);
          return;
        }
        if (message.op === 'idle-now' || message.op === 'idle-past') {
          // ROOM-IDLE: `idle-now` the room pauses as the alarm would after everyone left; `idle-past` a playing room's place
          // moves 12 hours on (a room left playing for hours), so the players must find it past the end.
          const state = this.room.state;
          if (!state.item) return;
          const now = Date.now();
          const at = expectedPosition(state, now);
          this.room = { ...this.room, state: message.op === 'idle-now' ? { ...state, paused: true, position: at, updatedAt: now, idle: true } : { ...state, paused: false, position: at + 12 * 3600, updatedAt: now } };
          await this.ctx.storage.put('room', this.room);
          this.broadcast({ t: 'state', state: this.room.state, action: message.op === 'idle-now' ? 'pause' : 'seek', by: SYSTEM });
          return;
        }
        if (message.op === 'age-images') {
          // IMG2: the chat images' time is up now (their messages stay, showing the placeholder).
          await this.pruneChatImages(Date.now() + this.chatImageTtl());
          await this.scheduleAlarm();
          return;
        }
        if (message.op === 'recap-gap') {
          // RC1: the session's last activity moves 4 h back: the next activity starts a new session.
          const d = this.stats.data;
          d.last = (d.last ?? d.since) - SESSION_GAP_MS;
          d.since -= SESSION_GAP_MS;
          await this.saveStats(true);
          return;
        }
        if (message.op === 'recap-together') {
          // RC2: this session counts 2 h together now (Test Lab `recap.button`): the ✨ button shows for everyone.
          this.stats.data.togetherMs = Math.max(this.stats.data.togetherMs ?? 0, RECAP_READY_MS);
          await this.saveStats(true);
          this.tellRecapStatus(true);
          return;
        }
        if (message.op === 'recap-photo') {
          // RC3: the running show's group photo starts now (get ready, then the 3 · 2 · 1), skipping the scenes.
          const show = this.liveRecapShow();
          if (!show?.photo) return;
          show.photo = { at: Date.now() + 500, take: show.photo.take };
          await this.ctx.storage.put('recapShow', this.recapShow);
          this.broadcast({ t: 'recap-photo', photo: this.publicPhoto(show.photo) });
          await this.scheduleAlarm();
          return;
        }
        if (message.op === 'chat-fill') {
          // CH1: 250 numbered messages at once (lab only), to check that a long chat stays and pages back in.
          const base = this.chatStore.count;
          for (let i = 1; i <= 250; i++) await this.chatStore.add({ id: newId(), text: `Lab message ${base + i}`, by: me, at: Date.now() });
          this.broadcast({ t: 'chat', message: { id: newId(), text: `Lab: ${base + 250} messages kept`, by: me, at: Date.now() } });
          return;
        }
        if (!this.room.state.item) return;
        this.tipJar = { fill: 0, boost: this.room.state.item.id };
        this.broadcast({ t: 'tipjar', fill: 0, size: TIP_JAR_SIZE, boost: this.tipJar.boost, by: me });
        return;
      case 'gift': {
        // A cutting goes to one person in the room (by person, not to myself); its plant is checked against the album.
        const mine = attachment.pk;
        const target = this.joined().find((a) => a.id === message.to && !a.tv);
        if (!target || !mine || target.pk === mine || !PLANT_IDS.includes(message.plant) || !this.giftLimit.allow(keyOf(attachment))) return;
        for (const socket of this.openSockets()) {
          const a = socket.deserializeAttachment() as Attachment | null;
          if (a?.name && !a.tv && !a.knock && a.pk === target.pk) this.sendTo(socket, { t: 'gift', from: me, plant: message.plant });
        }
        return;
      }
      case 'home':
        // Sadece haber: filmdekilere "sen de dön" diye sorulur (sık basılıp kimseyi rahatsız etmesin).
        if (!this.homeLimit.allow(keyOf(attachment))) return;
        this.broadcast({ t: 'home', by: me }, ws);
        return;
      case 'react': {
        // Yönetici emojileri kapattıysa (yönetici dahil) kimse atamaz. Sınırlar kişi (tarayıcı) başına:
        // aynı kişinin ikinci sekmesi aralığı aşamasın.
        const who = keyOf(attachment);
        if (this.settings.noReactions || !this.reactionLimit.allow(who)) return;
        // Yöneticinin koyduğu aralık (küçük pay: ağ gecikmesi iki basışı yaklaştırabilir).
        const gap = (this.settings.reactionGap ?? 0) * 1000;
        if (gap > 0) {
          const now = Date.now();
          if (now - (this.lastReaction.get(who) ?? 0) < gap - 150) return;
          this.lastReaction.set(who, now);
        }
        if (message.sticker !== undefined) {
          if (!this.stickers.has(message.sticker)) return;
          this.broadcast({ t: 'reaction', sticker: message.sticker, by: me });
        } else {
          this.broadcast({ t: 'reaction', emoji: message.emoji, by: me });
        }
        this.stats.reaction(who, me, message.emoji ?? null);
        await this.saveStats();
        return;
      }
      case 'touch': {
        // Card APP20: only between exactly two people (an away seat is a third one, too). Passed on, never kept.
        const person = keyOf(attachment);
        const people = new Set(this.seated().filter((a) => !a.tv).map(keyOf));
        if (people.size !== 2 || !this.touchLimit.allow(person)) return;
        for (const other of this.openSockets()) {
          const to = other.deserializeAttachment() as Attachment | null;
          if (to?.name && !to.tv && keyOf(to) !== person) this.sendTo(other, { t: 'touch', by: me.id, on: message.on });
        }
        return;
      }
      case 'sticker-add': {
        const id = await stickerId(message.data);
        if (this.stickers.has(id)) return;
        // Per IP (a new browser id doesn't reset it), a daily cap per room and the daily byte budget across all rooms
        // (R4-1, `UploadGate`): images are big and kept for days.
        const uploader = attachment.ip ?? keyOf(attachment);
        if (!this.stickerLimit.allow(uploader) || !(await this.countStickerAdd()) || !(await allowUpload(this.env, uploader, message.data.length))) {
          this.sendTo(ws, { t: 'error', code: 'rate_limited' });
          return;
        }
        // Dolunca en eski özel emoji gider.
        while (this.stickers.size >= MAX_STICKERS) {
          const oldest = this.stickers.keys().next().value as string;
          this.stickers.delete(oldest);
          delete this.stickerOwners[oldest];
          await this.ctx.storage.delete(`sticker:${oldest}`);
          this.broadcast({ t: 'sticker-removed', id: oldest });
          await this.stickerReactsGone(oldest);
        }
        this.stickers.set(id, message.data);
        this.stickerOwners[id] = keyOf(attachment);
        await this.ctx.storage.put({ [`sticker:${id}`]: message.data, stickers: [...this.stickers.keys()], stickerOwners: this.stickerOwners });
        this.broadcast({ t: 'sticker', sticker: { id, data: message.data } }, ws);
        this.sendTo(ws, { t: 'sticker', sticker: { id, data: message.data }, mine: true });
        return;
      }
      case 'sticker-clear': {
        if (!this.isHost(ws)) {
          this.sendTo(ws, { t: 'error', code: 'not_host' });
          return;
        }
        const ids = [...this.stickers.keys()];
        if (ids.length === 0) return;
        this.stickers.clear();
        this.stickerOwners = {};
        await this.ctx.storage.delete(ids.map((id) => `sticker:${id}`));
        await this.ctx.storage.put({ stickers: [], stickerOwners: {} });
        for (const id of ids) this.broadcast({ t: 'sticker-removed', id });
        for (const id of ids) await this.stickerReactsGone(id);
        return;
      }
      case 'sticker-remove': {
        if (!this.stickers.has(message.id)) return;
        if (this.stickerOwners[message.id] !== keyOf(attachment) && !this.isHost(ws)) {
          this.sendTo(ws, { t: 'error', code: 'not_host' });
          return;
        }
        this.stickers.delete(message.id);
        delete this.stickerOwners[message.id];
        await this.ctx.storage.delete(`sticker:${message.id}`);
        await this.ctx.storage.put({ stickers: [...this.stickers.keys()], stickerOwners: this.stickerOwners });
        this.broadcast({ t: 'sticker-removed', id: message.id });
        await this.stickerReactsGone(message.id);
        return;
      }
      case 'pin': {
        const item = this.room.state.item;
        if (!item) return;
        if (this.pins.itemId !== item.id) this.pins = { itemId: item.id, list: [] };
        if (this.pins.list.length >= MAX_PINS) {
          this.sendTo(ws, { t: 'error', code: 'rate_limited' });
          return;
        }
        // Anı sunucu kendi oynatma durumundan hesaplar (istemciye güvenmez).
        const at = Math.round(expectedPosition(this.room.state, Date.now()) * 10) / 10;
        const pin: Pin & { owner: string } = { id: newId(), at, by: { id: me.id, name: me.name }, owner: keyOf(attachment) };
        if (me.avatar) pin.by.avatar = me.avatar;
        if (message.note) pin.note = message.note;
        this.pins.list.push(pin);
        this.stats.pin(keyOf(attachment), me);
        this.pins.list.sort((x, y) => x.at - y.at);
        await this.savePins();
        return;
      }
      case 'unpin': {
        const pin = this.pins.list.find((p) => p.id === message.id);
        if (!pin) return;
        if (pin.owner !== keyOf(attachment) && !this.isHost(ws)) {
          this.sendTo(ws, { t: 'error', code: 'not_host' });
          return;
        }
        this.pins.list = this.pins.list.filter((p) => p !== pin);
        await this.savePins();
        return;
      }
      case 'recap-show': {
        // Card RC4 (owner, 23 Nov 2026): only the host (acting host counts) shows this session's recap, to everyone at
        // once; guests ask (`recap-ask`). Once ready, once per session (the `shownAt` lock below). The host's Test Lab
        // may skip the 2 h.
        if (!this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        this.statsTick();
        const lab = message.lab === true && (this.lab ||= await labRemembered(this.ctx.storage, this.env));
        if (this.stats.data.shownAt) return this.sendTo(ws, { t: 'error', code: 'recap_shown' });
        if (!lab && !this.stats.ready()) return this.sendTo(ws, { t: 'error', code: 'recap_not_ready' });
        const now = Date.now();
        const recap = this.stats.recap(now, newId());
        const state = this.room.state;
        const playing = !state.paused && state.item !== null;
        // Card RC1 (c): shown means played for everyone: the lock is set as the host's show starts.
        this.stats.data.shownAt = now;
        await this.saveStats(true);
        const at = now + RECAP_COUNTDOWN_MS;
        const facts = chooseFacts(recap, Math.random, 6);
        // Card RC3: the group photo follows the poster (get ready, then the 3 · 2 · 1 on this clock).
        const photo: RecapPhoto = { at: at + (facts.length - 1) * RECAP_SCENE_MS + PHOTO_AFTER_POSTER_MS, take: 1 };
        this.photoPoses.clear();
        this.photoPoseAt.clear();
        this.photoAgainAt = 0;
        this.recapShow = { id: recap.id, at, facts, recap, by: me.id, resume: playing, photo };
        await this.ctx.storage.put('recapShow', this.recapShow);
        // The video pauses and stays where it is (the queue does not change); "Back to the video" resumes it.
        if (playing) {
          this.room = { ...this.room, state: { ...noIdle(state), paused: true, position: waitPausePosition(state, now), updatedAt: now } };
          await this.ctx.storage.put('room', this.room);
          this.broadcast({ t: 'state', state: this.room.state, action: 'pause', by: me });
        }
        this.broadcast({ t: 'recap-show', show: this.publicShow(this.recapShow) });
        this.tellRecapStatus(true);
        // RC4: the show ends for everyone by itself a minute after its last scene (the alarm), even with the host gone.
        await this.scheduleAlarm();
        return;
      }
      case 'both': {
        if (attachment.tv) return;
        const round = this.liveBoth();
        const key = keyOf(attachment);
        if (message.op === 'open') {
          // The cards end in a video for everybody, so whoever may not choose one may not lay them out either.
          if (this.settings.hostOnly && !this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
          const others = round && !this.stateOfBoth(round).over && inBoth(round, this.eyes()).some((k) => k !== key);
          // Somebody was quicker: they take part in that one.
          return this.saveBoth(others ? joinBoth(round, key) ?? round : openBoth(newId(), me.name, Date.now(), message.cards, key), ws);
        }
        if (!round || round.id !== message.id) return this.tellBoth(ws);
        if (message.op === 'close') {
          if (round.opener !== key && !this.isHost(ws)) return;
          return this.saveBoth(null);
        }
        const next = message.op === 'say' ? answerBoth(round, key, message.card, message.yes) : message.op === 'join' ? joinBoth(round, key) : leaveBoth(round, key);
        if (next) await this.saveBoth(next, message.op === 'say' ? null : undefined, ws);
        return;
      }
      case 'rate-start': {
        // Card FR1: the host only (the button is on the film page's rail); one poll at a time.
        if (!this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        const running = this.liveFilmRate();
        if (running && !running.pub.results) return this.sendTo(ws, { t: 'rate', rate: running.pub });
        if (!this.commandLimit.allow(me.id)) return;
        const people: RatePerson[] = [];
        const expect: string[] = [];
        // QA6 (4): one entry per person (two tabs of one browser were listed twice: "Liked it most: Alex, Alex").
        const pids: Record<string, string> = {};
        const listed = new Set<string>();
        for (const j of this.joined()) {
          const key = keyOf(j);
          // APP3: an away person can be picked, but nobody waits for their answer.
          if (!j.away && !expect.includes(key)) expect.push(key);
          if (listed.has(key)) continue;
          listed.add(key);
          if (people.length < RATE_PEOPLE_MAX) {
            pids[key] = j.id;
            people.push(j.avatar ? { id: j.id, name: j.name, avatar: j.avatar } : { id: j.id, name: j.name });
          }
        }
        this.filmRate = { pub: { id: newId(), by: me.name, at: Date.now(), people, answered: 0, waiting: expect.length }, answers: {}, expect, pids };
        await this.saveFilmRate();
        await this.scheduleAlarm();
        return;
      }
      case 'rate-answer': {
        const poll = this.liveFilmRate();
        if (!poll || poll.pub.id !== message.id || poll.pub.results) return;
        const key = keyOf(attachment);
        if (poll.answers[key]) return;
        // SEC8-2 (review 8, R8-11): someone who was not here at the start answers only while the poll has room, and
        // once per address (a reconnect with a new browser id is a new key).
        if (!poll.expect.includes(key)) {
          if (poll.expect.length >= MAX_MEMBERS || Object.keys(poll.answers).length >= MAX_MEMBERS) return;
          if (attachment.ip) {
            if (this.lateRateIps?.id !== poll.pub.id) this.lateRateIps = { id: poll.pub.id, ips: new Set() };
            if (this.lateRateIps.ips.has(attachment.ip)) return;
            this.lateRateIps.ips.add(attachment.ip);
          }
        }
        const { t: _t, id: _id, ...answer } = message;
        // FR2: who answered, for "everyone's score" on the results card (the stars question says it is shown).
        // QA6 (4): the person's id in `people` (an answer from their other tab is still theirs on the results card).
        const id = poll.pids?.[key] ?? me.id;
        poll.answers[key] = { ...answer, by: me.avatar ? { id, name: me.name, avatar: me.avatar } : { id, name: me.name } };
        if (!poll.expect.includes(key)) poll.expect.push(key);
        poll.pub.answered = Object.keys(poll.answers).length;
        poll.pub.waiting = poll.expect.length;
        this.settleRate();
        await this.saveFilmRate();
        return;
      }
      case 'hand':
        // Card NX5: "Watch in a window" was removed; a tab still open from before may send this: dropped, nothing kept.
        return;
      case 'rate-end': {
        const poll = this.liveFilmRate();
        if (!poll) return;
        if (!this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        if (!poll.pub.results) poll.pub.results = tallyRate(Object.values(poll.answers), poll.pub.people);
        else this.filmRate = null;
        await this.saveFilmRate();
        return;
      }
      case 'recap-pose': {
        // Card RC3: how someone appears in the group photo; relayed to everyone, kept in memory for late joiners.
        const photo = this.liveRecapShow()?.photo;
        if (!photo) return;
        const now = Date.now();
        if (now - (this.photoPoseAt.get(me.id) ?? 0) < PHOTO_POSE_GAP_MS) return;
        this.photoPoseAt.set(me.id, now);
        this.photoPoses.set(me.id, message.pose);
        this.broadcast({ t: 'recap-pose', id: me.id, pose: message.pose });
        return;
      }
      case 'recap-photo-again': {
        // Card RC3: "↻ One more" (anyone): after this take's shot, at most `PHOTO_TAKES` per show, one per 20 s.
        const show = this.liveRecapShow();
        const now = Date.now();
        const next = show?.photo ? nextTake(show.photo, now, this.photoAgainAt) : null;
        if (!show || !next) return;
        this.photoAgainAt = now;
        show.photo = next;
        await this.ctx.storage.put('recapShow', this.recapShow);
        this.broadcast({ t: 'recap-photo', photo: this.publicPhoto(show.photo) });
        await this.scheduleAlarm();
        return;
      }
      case 'recap-end': {
        if (!this.recapShow) return;
        if (!this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        await this.endRecapShow(me.id);
        return;
      }
      case 'recap-ask': {
        const key = keyOf(attachment);
        const now = Date.now();
        const last = this.recapAsks.get(key) ?? 0;
        if (now - last < RECAP_ASK_GAP_MS || this.recapShow) return;
        this.recapAsks.set(key, now);
        for (const [id, at] of this.recapAsks) if (now - at >= RECAP_ASK_GAP_MS) this.recapAsks.delete(id);
        const hostId = this.hostId();
        for (const socket of this.openSockets()) {
          const a = socket.deserializeAttachment() as Attachment | null;
          if (a?.name && hostId && this.isHost(socket)) this.sendTo(socket, { t: 'recap-ask', name: me.name });
        }
        return;
      }
      case 'recap':
      case 'recap-save': {
        // Card RC4 (owner): this session's recap is the host's to show to everyone; nobody watches it alone (guests
        // ask). Earlier sessions' recaps (the `recaps` list) still replay alone.
        if (message.t === 'recap' && !this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        if (!this.commandLimit.allow(me.id)) return;
        this.statsTick();
        if (this.stats.isEmpty()) {
          this.sendTo(ws, { t: 'error', code: 'recap_empty' });
          return;
        }
        const now = Date.now();
        // Bugünün özeti: oturumun başından şimdiye, sayaç sıfırlanmaz; sadece isteyene gider.
        const recap = this.stats.recap(now, newId());
        if (message.t === 'recap') {
          this.sendTo(ws, { t: 'recap', recap, by: me });
          return;
        }
        // Kaydet: aynı oturumun önceki kaydı yenisiyle değişir (oturum başı aynı).
        const keep = this.settings.saved ? RECAPS_KEEP_SAVED : RECAPS_KEEP;
        this.recaps = [...this.recaps.filter((r) => now - r.to < RECAP_MAX_AGE_MS && r.from !== recap.from), recap].slice(-keep);
        await this.ctx.storage.put('recaps', this.recaps);
        this.broadcast({ t: 'recaps', recaps: this.recaps });
        return;
      }
      case 'chat-older': {
        if (!this.chatOlderLimit.allow(me.id)) {
          this.sendTo(ws, { t: 'error', code: 'rate_limited' });
          return;
        }
        const older = await this.chatStore.older(message.page);
        this.sendTo(ws, { t: 'chat-older', page: message.page, messages: older.messages, ...(older.more === undefined ? {} : { more: older.more }) });
        await this.sendReacts(ws, older.messages.map((m) => m.id));
        return;
      }
      case 'chat-react':
        await this.reactToChat(ws, attachment, message);
        return;
      case 'chat-delete':
        await this.deleteChat(ws, attachment, me, message.id);
        if (this.chatReacts.has(message.id) && this.chatStore.recent.find((m) => m.id === message.id)?.deleted) await this.chatReacts.forget(message.id);
        return;
      case 'recaps':
        this.sendTo(ws, { t: 'recaps', recaps: this.recaps.filter((r) => Date.now() - r.to < RECAP_MAX_AGE_MS) });
        return;
      case 'chat':
        if (!this.chatLimit.allow(me.id)) {
          this.sendTo(ws, { t: 'error', code: 'rate_limited' });
          return;
        }
        let image: string | undefined;
        if (message.image !== undefined) {
          const uploader = attachment.ip ?? keyOf(attachment);
          // A picture this room already keeps is not stored again, so only a new one counts against the budget (R4-1).
          const fresh = !this.chatImages.has(await stickerId(message.image));
          if (!this.imageLimit.allow(uploader) || !(await this.countChatImage()) || (fresh && !(await allowUpload(this.env, uploader, message.image.length)))) {
            this.sendTo(ws, { t: 'error', code: 'rate_limited' });
            return;
          }
          image = await this.storeChatImage(message.image);
        }
        if (message.to !== undefined) {
          await this.sendPrivate(ws, me, message.to, message.text);
          return;
        }
        this.stats.chat(keyOf(attachment), me);
        const id = newId();
        await this.chatOwners.add(id, { k: await this.ownerTag(attachment) });
        await this.addChat({ id, text: message.text, by: me, at: Date.now(), ...(image ? { image } : {}) });
        // Card RC1 (d): a message after a ≥ 4 h gap ends the old session (its recap goes into the list now).
        if (this.stats.ended) await this.saveStats();
        // IMG2: the alarm drops the image when its time is up.
        if (image) await this.scheduleAlarm();
        return;
      case 'rename': {
        if (attachment.tv) return;
        const oldPk = attachment.pk;
        attachment.name = message.name;
        if (message.avatar) attachment.avatar = message.avatar;
        attachment.pk = await this.personKeyFor(attachment);
        attachment.tint = await this.tintFor(attachment.pk, attachment.tint);
        ws.serializeAttachment(attachment);
        // My TV keeps my name and avatar (it is me on another screen).
        for (const tv of this.tvSockets(keyOf(attachment))) {
          const a = tv.deserializeAttachment() as Attachment;
          if (a.pk !== oldPk) continue;
          a.name = attachment.name;
          if (attachment.avatar) a.avatar = attachment.avatar;
          a.pk = attachment.pk;
          a.tint = attachment.tint;
          tv.serializeAttachment(a);
        }
        this.broadcast(this.membersMessage());
        return;
      }
      case 'kick':
        await this.kick(ws, me, message.id);
        return;
      case 'away':
        if (!this.awayLimit.allow(me.id)) return this.sendTo(ws, { t: 'error', code: 'rate_limited' });
        await this.setAway(ws, attachment, message.on);
        return;
      case 'knock-answer':
        await this.answerKnock(ws, message.id, message.allow);
        return;
      case 'make-host':
        await this.makeHost(ws, message.id);
        return;
      case 'unban':
        await this.unban(ws, message.id);
        return;
      case 'ready': {
        // Reklam: `ad` gelince işaret değişir; motorun sonraki "takıldım"ı reklamdayken bekletmez (film reklam boyunca
        // ilerlemez), "oynuyorum" (film geri geldi) işareti kaldırır.
        const ad = message.ad ?? (message.ready ? false : attachment.ad === true);
        if (ad !== (attachment.ad === true)) {
          if (ad) attachment.ad = true;
          else delete attachment.ad;
          ws.serializeAttachment(attachment);
          this.broadcast(this.membersMessage());
        }
        // Security L3: the 30 s "don't make the room wait again" belongs to the person (browser), so a reconnect with
        // a new member id does not reset it.
        if (!message.ready && !ad) {
          const until = this.waitCooldowns.get(keyOf(attachment)) ?? 0;
          if (until > Date.now()) this.waits.holdOff(me.id, until);
        }
        this.waits.setReady(me.id, message.ready || ad);
        await this.evaluateWait();
        await this.saveWaits();
        if (message.ready || ad) this.markSlow([me.id], false);
        else if (!this.room.state.paused) this.markSlow([me.id], true);
        if (message.primed) await this.primed(me.id, message.primed);
        return;
      }
      case 'settings': {
        // Card ROOM2: a guest may change the settings that are everyone's (`settings-access.ts`), nothing else.
        if (!this.isHost(ws) && !(Object.keys(message) as (keyof typeof message)[]).every((key) => key === 't' || guestMay(this.settings, key))) {
          this.sendTo(ws, { t: 'error', code: 'not_host' });
          return;
        }
        // QA4 (security): saving, naming and unsaving the room belong to its real host (the host key), like "Make
        // host" (M2). A guest acting as host while the host is away keeps the rules, but could otherwise unsave the
        // host's saved room (wiping where its videos were left) or rename it.
        if ((message.saved !== undefined || message.name !== undefined) && keyOf(attachment) !== this.hostKey) {
          this.sendTo(ws, { t: 'error', code: 'not_host' });
          return;
        }
        const next: RoomSettings = { ...this.settings };
        if (message.waitForAll !== undefined) next.waitForAll = message.waitForAll;
        if (message.hostOnly !== undefined) next.hostOnly = message.hostOnly;
        if (message.lockQueue !== undefined) next.lockQueue = message.lockQueue;
        if (message.autoNext !== undefined) next.autoNext = message.autoNext;
        if (message.loop !== undefined) next.loop = message.loop;
        if (message.loopHostOnly !== undefined) next.loopHostOnly = message.loopHostOnly;
        if (message.saved !== undefined) next.saved = message.saved;
        if (message.noReactions !== undefined) next.noReactions = message.noReactions;
        if (message.liveHostOnly !== undefined) next.liveHostOnly = message.liveHostOnly;
        if (message.feedHostOnly !== undefined) next.feedHostOnly = message.feedHostOnly;
        if (message.countdown !== undefined) next.countdown = message.countdown;
        if (message.knock !== undefined) next.knock = message.knock;
        if (message.reactionGap !== undefined) next.reactionGap = message.reactionGap;
        if (message.name !== undefined) next.name = message.name;
        if (message.startsAt === null) delete next.startsAt;
        // Geçmişte ya da 30 günden ileride plan olmaz.
        else if (message.startsAt !== undefined && message.startsAt > Date.now() && message.startsAt < Date.now() + 30 * 86_400_000) next.startsAt = message.startsAt;
        // S9-4: nothing changed, so nothing is written, the alarm stays and nobody else hears of it. The sender still gets
        // the settings as they are (a refused start time, a switch their page showed wrong).
        if (sameSettings(next, this.settings)) return this.sendTo(ws, { t: 'settings', settings: this.settings });
        // Everyone in the room now may come back without knocking.
        if (message.knock) for (const a of this.joined()) await this.admit24h(keyOf(a));
        // Kayıt kapanınca hatırlananlar da silinir.
        if (message.saved === false && Object.keys(this.history).length) {
          this.history = {};
          await this.ctx.storage.delete('history');
        }
        this.settings = next;
        await this.ctx.storage.put('settings', this.settings);
        this.broadcast({ t: 'settings', settings: this.settings });
        // BH3: the door opened (the switch went off): whoever waits comes in now instead of waiting out the 10 minutes.
        if (message.knock === false) {
          for (const waiting of this.openSockets()) {
            const a = waiting.deserializeAttachment() as Attachment | null;
            if (!a?.knock || a.name) continue;
            const hello = a.knock.hello;
            delete a.knock;
            waiting.serializeAttachment(a);
            await this.join(waiting, a, hello);
          }
        }
        // "Sadece yönetici yayın açsın" açıldı: başkasının süren yayını kapanır.
        if (message.liveHostOnly === true) this.stopLive(true);
        await this.evaluateWait();
        await this.scheduleAlarm();
        return;
      }
      case 'party': {
        // Card PARTY1: anyone's, unless the host keeps playback to themselves (a mood goes with who runs the evening).
        if (this.settings.hostOnly && !this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        if (message.on === (this.settings.party === true)) return this.sendTo(ws, { t: 'settings', settings: this.settings });
        await this.setParty(message.on);
        this.broadcast({ t: 'settings', settings: this.settings, by: me });
        return;
      }
      case 'next': {
        // Döngü açıkken biten Shorts sıradakine geçmez, başa sarar ("Sonraki"ye basmak yine geçer).
        const item = this.room.state.item;
        // Host mode: what stands still is not over, whatever a guest's player says (no refusal: nobody pressed anything).
        if (this.settings.hostOnly && this.room.state.paused && !this.isHost(ws)) return;
        const loop = message.end && this.settings.loop && ((item?.media.kind === 'youtube' && item.media.short) || item?.media.kind === 'tiktok');
        await this.apply(ws, me, loop ? { t: 'restart', from: message.from } : { t: 'next', from: message.from, ...(this.pastAllowed(ws, message) ? { past: true as const, ...(this.settings.autoNext === false ? { hold: true as const } : {}) } : {}) });
        return;
      }
      case 'prev': {
        const item = this.played.at(-1);
        if (item) await this.apply(ws, me, { t: 'prev', from: message.from, item });
        return;
      }
      case 'songs': {
        // Card MUS3: the songs wait in the queue as text; the room finds the next one on YouTube (`songAhead`).
        const items: QueueItem[] = message.list.map((song) => ({ id: newId(), media: { kind: 'song' }, title: null, by: me.name, song }));
        await this.apply(ws, me, { t: 'songs', items });
        return;
      }
      case 'song':
        await this.songOp(ws, me, message.id, message.op);
        return;
      case 'hold':
        await this.apply(ws, me, { t: 'hold', why: message.why, by: me.name, ...(me.pk ? { pk: me.pk } : {}) });
        return;
      case 'go': {
        const item = this.room.state.item;
        const counts = item !== null && countdownMedia(item.media) && this.settings.countdown !== false && this.watching() >= 2;
        await this.apply(ws, me, { t: 'go', lead: counts ? COUNTDOWN_MS : 0 });
        return;
      }
      case 'expect':
        // Somebody is here already: there is nobody to wait for. (A second press within a minute writes nothing.)
        if (this.watching() < 2 && (this.expecting ?? 0) < Date.now() + EXPECT_MS - 60_000) await this.setExpecting(Date.now() + EXPECT_MS);
        return;
      case 'load':
      case 'enqueue': {
        // Security L4: only public addresses go into a room (a local test server may use its own).
        const dev = this.devHost || (ws.deserializeAttachment() as Attachment | null)?.dev === true;
        if (!dev && !isPublicMedia(message.media)) return this.sendTo(ws, { t: 'error', code: 'bad_link' });
        // Video beklemeden herkese gider; başlık (biliniyorsa hemen, yoksa) sonradan eklenir.
        const item = this.makeItem(message.media, me, message.title ?? null);
        if (message.t === 'enqueue' && message.feed) item.feed = true;
        await this.apply(ws, me, { t: message.t, item });
        if (item.title === null) await this.fillTitle(item);
        return;
      }
      default:
        await this.apply(ws, me, message);
    }
  }

  override async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try {
      ws.close(code === 1005 ? 1000 : code);
    } catch {
      // Zaten kapanmış olabilir.
    }
    // SEC8-1: the room already closed it and ran its leave (`shut`).
    if ((ws.deserializeAttachment() as Attachment | null)?.closed) return;
    this.lastLeftAt = Date.now();
    await this.onLeave(ws, this.seatFor(ws, code));
  }

  /**
   * What a closing connection leaves behind. Card APP3: the app closes with `AWAY_CLOSE_CODE` when it goes out of sight
   * without voice; someone who said "away" and then just drops gets the same (the closing word may never arrive from a
   * phone in a lift). In voice a drop stays a drop: 10 seconds, then they have left.
   */
  private seatFor(ws: WebSocket, code: number): SeatKind | null {
    if (code === AWAY_CLOSE_CODE) return 'away';
    if (!SEAT_HOLD_CODES.has(code)) return null;
    const a = ws.deserializeAttachment() as Attachment | null;
    return a?.away && !a.voice ? 'away' : 'reload';
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    if ((ws.deserializeAttachment() as Attachment | null)?.closed) return;
    // APP3: a lost connection of someone away keeps their seat, however the runtime reports it.
    await this.onLeave(ws, this.seatFor(ws, 1006) === 'away' ? 'away' : null);
  }

  /**
   * SEC8-1: closes a connection the room is done with (kicked, refused at the door, flooding) and forgets it now. A
   * client that never answers the Close frame keeps a CLOSING socket and its close event may never come: the `closed`
   * mark goes on first (a message racing in is dropped), then `close` runs, then the leave (voice, stream, waits, the
   * member list), once.
   */
  private async shut(ws: WebSocket, close: () => void, seat: SeatKind | null = null): Promise<void> {
    const a = ws.deserializeAttachment() as Attachment | null;
    if (a?.closed) return;
    if (a) {
      a.closed = true;
      ws.serializeAttachment(a);
    }
    try {
      close();
    } catch {
      // Already closed.
    }
    await this.onLeave(ws, seat);
  }

  /**
   * Tek alarm iki işe bakar (nesne uyusa da kaybolmasın diye setTimeout yerine):
   * 1) "Herkes hazır" beklemesinin süresi dolduysa odayı devam ettir.
   * 2) Oda 24 saattir boşsa depoyu temizle.
   */
  override async alarm(): Promise<void> {
    const now = Date.now();
    await this.polls.sweepDue(now);
    await this.releaseSeats(now);
    if (this.statsDirty && now - this.statsSavedAt >= STATS_SAVE_MS) await this.saveStats(true);
    // Empty but never marked empty: the object restarted while only HTTP fallback connections (kept in memory) were
    // in (or an old version's alarm). Start counting now instead of deleting a room people were just in.
    if (this.openSockets().length === 0 && this.emptySince === null) await this.setEmptySince(now);
    if (this.idleSince() === null && !this.someoneHere()) await this.setAwaySince(now);
    if (this.openSockets().length === 0 && this.emptySince !== null && now - this.emptySince >= this.emptyTtl()) {
      await this.forgetEverything(now);
      return;
    }
    // Card ROOM-IDLE: connections that went silent (a frozen background tab, a sleeping phone) leave from the alarm too:
    // with only those in it, a playing room never counted as empty and went on "playing" for hours (the owner came back
    // 12 hours later to a video whose place was far past its end). Then the empty room pauses itself after the grace.
    // APP3: with only away people left the check goes on in a paused room too: a dead phone would keep the room for ever.
    if ((this.playing() || this.awaySince !== null) && this.openSockets().length) await this.pruneStale(now);
    await this.freezeIfLongEmpty();
    await this.pruneRecaps(now);
    await this.pruneSongMemory(now);
    // Card FR1: a poll is deleted an hour after it started (privacy.html), whoever is or isn't in the room.
    if (this.filmRate && !this.liveFilmRate()) this.broadcast({ t: 'rate', rate: null });
    if (this.both && !this.liveBoth()) this.broadcast({ t: 'both', both: null });
    // Card RC4: a show past its last scene + a minute ends for everyone (not only for late joiners' welcome).
    if (this.recapShow && now >= recapShowEnd(this.recapShow)) await this.endRecapShow(SYSTEM.id, false);
    if (this.chatImages.size) await this.pruneChatImages(now);
    if (this.waits.waitingSince !== null && now - this.waits.waitingSince >= WAIT_MAX_MS) await this.evaluateWait();
    await this.closeEmptyTables(now);
    if (this.settings.startsAt !== undefined && now >= this.settings.startsAt) await this.startScheduled(now);
    await this.scheduleAlarm();
  }


  /**
   * Deletes everything the room stored and every in-memory record a later write would put back: the 24-hour (or 30-day)
   * empty-room deletion, and P-LEGAL-D's deletion on request (`wipeNow`).
   */
  private async forgetEverything(now: number): Promise<void> {
    await this.ctx.storage.deleteAll();
    this.room = initialRoom(now);
    this.chatStore.reset();
    this.chatOwners.reset();
    this.chatReacts.reset();
    this.stickers.clear();
    this.stickerOwners = {};
    this.stickerDay = { day: 0, count: 0 };
    this.chatImages.clear();
    this.chatImageDay = { day: 0, count: 0 };
    this.pins = { itemId: null, list: [] };
    this.hostKey = null;
    this.hostGoneAt = null;
    this.bans = {};
    this.settings = { waitForAll: true };
    this.voters = {};
    this.history = {};
    this.played = [];
    this.feed = null;
    this.feedMemory = [];
    this.songDay = { day: '', n: 0 };
    this.songHits = {};
    this.stats = new StatsTracker(null, now);
    this.statsDirty = false;
    this.recaps = [];
    this.filmRate = null;
    this.both = null;
    this.waits.restore({ notReady: [], cooldownUntil: [], waitingFor: [], waitingSince: null });
    this.savedWaits = JSON.stringify(this.waits.snapshot());
    this.emptySince = null;
    this.awaySince = null;
    this.emptyBefore = null;
    this.labIdleFast = false;
    this.labAwayFast = false;
    this.tables = [];
    // In-memory records the next write would otherwise put back (security review 2, L8).
    this.tvTokens = {};
    this.memberIds = {};
    this.tints = {};
    this.known = null;
    this.seats = {};
    this.seatIps.clear();
    this.counted = null;
    this.personSalt = null;
    this.admitted = {};
    // S9-2: the next connection writes them again (kept in memory they would stay out of the storage).
    this.origin = '';
    this.roomId = null;
    // SEC9-3 (review 9): the recap show (names and per-person stats), its photo and the other session records in memory.
    this.recapShow = null;
    this.recapAsks.clear();
    this.photoPoses.clear();
    this.photoPoseAt.clear();
    this.photoAgainAt = 0;
    this.endedItem = null;
    this.tipJar = { fill: 0, boost: null };
    this.titles.clear();
    this.lateRateIps = null;
    this.lead = null;
    this.expecting = null;
    this.waitCooldowns.clear();
    this.slowAt.clear();
    this.lastReaction.clear();
  }

  /**
   * P-LEGAL-D: deletes this room now. Everyone still in is closed first, marked `closed` (SEC8-1) so their close events
   * write nothing back; then the storage and the in-memory records go and no alarm is left. A page that reconnects finds
   * a new, empty room.
   */
  private async wipeNow(): Promise<Response> {
    let closed = 0;
    for (const ws of [...this.ctx.getWebSockets(), ...this.polls.sockets()]) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a) {
        a.closed = true;
        ws.serializeAttachment(a);
      }
      try {
        ws.close(4014, 'room_deleted');
        closed++;
      } catch {
        // Already closed.
      }
    }
    await this.forgetEverything(Date.now());
    await this.ctx.storage.deleteAlarm();
    return Response.json({ wiped: true, closed });
  }

  /**
   * R12: does this hello have to wait at the door? Not when the setting is off, for the host, for someone already in
   * the room (another tab) or let in within a day. A full door (too many waiting, or too many from one address)
   * refuses the knock. A TV is its person's second device and never knocks (it came with a token).
   */
  private async mustKnock(ws: WebSocket, attachment: Attachment, hello: Extract<ClientMessage, { t: 'hello' }>): Promise<boolean> {
    if (!this.settings.knock || attachment.tv || this.hostKey === null) return false;
    const key = keyOf(attachment);
    if (key === this.hostKey || this.joined(ws).some((a) => keyOf(a) === key)) return false;
    const seen = this.admitted[key];
    if (seen !== undefined && Date.now() - seen < ADMIT_TTL_MS) return false;
    // Before the counting below: nothing may come between that and the place at the door.
    const first = attachment.cid !== undefined && this.settings.saved === true && isNew(this.known, await this.browserCode(attachment), Date.now());
    // BH3: the same browser knocking again (a reload, a dropped network) replaces its older knock: one card per person.
    for (const old of this.openSockets(ws)) {
      const a = old.deserializeAttachment() as Attachment | null;
      if (a?.knock && !a.name && keyOf(a) === key) {
        try {
          old.close(4005, 'replaced');
        } catch {
          // Already closed.
        }
      }
    }
    const waiting = this.knockers(ws).filter((a) => keyOf(a) !== key);
    if (waiting.length >= MAX_KNOCKS || (attachment.ip && waiting.filter((a) => a.ip === attachment.ip).length >= KNOCKS_PER_IP)) {
      this.sendTo(ws, { t: 'error', code: 'knock_busy' });
      ws.close(4010, 'knock_busy');
      return true;
    }
    attachment.knock = { name: hello.name, ...(hello.avatar ? { avatar: hello.avatar } : {}), ...(first ? { first } : {}), at: Date.now(), hello };
    ws.serializeAttachment(attachment);
    this.sendKnocks();
    // APP3: somebody at the door is not somebody watching: the idle clock of a room nobody is in goes on.
    await this.settleEmpty(undefined, this.emptyBefore ?? Date.now());
    return true;
  }

  /** R12: the connections waiting at the door, oldest first. */
  private knockers(except?: WebSocket): Attachment[] {
    return this.openSockets(except)
      .map((s) => s.deserializeAttachment() as Attachment | null)
      .filter((a): a is Attachment => !!a?.knock && !a.name)
      .sort((a, b) => a.knock!.at - b.knock!.at);
  }

  /**
   * R12: the host's tabs get the list of who waits; everyone waiting learns whether a host is there to answer. BH3: the
   * host is whoever acts as host now (`hostId`: the real host, or the oldest person while they are away), the same rule
   * `answerKnock` checks, and everyone else gets an empty list, so cards never stay with someone who lost the role.
   */
  private sendKnocks(except?: WebSocket): void {
    const waiting = this.knockers(except);
    const list = waiting.map((a) => ({ id: a.id, name: a.knock!.name, ...(a.knock!.avatar ? { avatar: a.knock!.avatar } : {}), ...(a.knock!.first ? { first: true as const } : {}) }));
    const hostId = this.hostId(except);
    const hostAttachment = this.joined(except).find((a) => a.id === hostId);
    const actingKey = hostAttachment ? keyOf(hostAttachment) : null;
    let hostHere = false;
    for (const ws of this.openSockets(except)) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (!a?.name || a.tv) continue;
      const isHost = keyOf(a) === actingKey;
      if (isHost) hostHere = true;
      this.sendTo(ws, { t: 'knocks', list: isHost ? list : [] });
    }
    for (const ws of this.openSockets(except)) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a?.knock && !a.name) this.sendTo(ws, { t: 'knock-wait', hostHere });
    }
  }

  /** R12: the host lets someone in (they finish joining now) or refuses them (banned like a kick). */
  private async answerKnock(ws: WebSocket, id: string, allow: boolean): Promise<void> {
    if (!this.isHost(ws)) {
      this.sendTo(ws, { t: 'error', code: 'not_host' });
      return;
    }
    const target = this.openSockets().find((s) => {
      const a = s.deserializeAttachment() as Attachment | null;
      return a?.id === id && !!a.knock && !a.name;
    });
    if (target) {
      const a = target.deserializeAttachment() as Attachment;
      const knock = a.knock!;
      if (allow) {
        await this.admit24h(keyOf(a));
        delete a.knock;
        target.serializeAttachment(a);
        await this.join(target, a, knock.hello);
      } else {
        const keys = Object.keys(this.bans);
        if (keys.length >= MAX_BANS) delete this.bans[keys[0]!];
        this.bans[keyOf(a)] = { id: newId(), name: knock.name, ...(knock.avatar ? { avatar: knock.avatar } : {}) };
        await this.ctx.storage.put('bans', this.bans);
        this.sendTo(target, { t: 'error', code: 'kicked' });
        await this.shut(target, () => target.close(4003, 'kicked'));
        this.sendBans();
      }
    }
    this.sendKnocks(target && !allow ? target : undefined);
  }

  /** R12: this person may pass the door for a day (also refreshed whenever they join or leave). */
  private async admit24h(key: string): Promise<void> {
    const now = Date.now();
    for (const [k, at] of Object.entries(this.admitted)) if (now - at > ADMIT_TTL_MS) delete this.admitted[k];
    delete this.admitted[key];
    this.admitted[key] = now;
    const keys = Object.keys(this.admitted);
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ADMITTED))) delete this.admitted[k];
    await this.ctx.storage.put('admitted', this.admitted);
  }

  /**
   * R11: a person's key for the other clients, the same for every tab (and paired TV) of one browser, different for two
   * browsers even with the same name and avatar. A hash of the browser id with a random salt kept by this room, so it
   * can't be turned back into the id or linked to the same person in another room.
   */
  private async personKeyFor(attachment: Attachment): Promise<string> {
    await this.salt();
    // R16 / R17: a person is the browser *and* the name (as kicks are: `banKey`): two names in one browser are two
    // people (the owner's "alperen" and "alperen 2" in one Chrome), the same name in its tabs / TV stays one.
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${this.personSalt}|${keyOf(attachment)}|n:${attachment.name ?? ''}`));
    return [...new Uint8Array(digest).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /** Card APP18: like the person key, but of the browser alone: another name does not make it another one. Never sent to anybody. */
  private async browserCode(attachment: Attachment): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${await this.salt()}|${keyOf(attachment)}|browser`));
    return [...new Uint8Array(digest).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /** Card APP18: remembers this browser; `false` on its first evening in a saved room that others knew before. */
  private async metBefore(attachment: Attachment): Promise<boolean> {
    if (!attachment.cid || attachment.tv) return true;
    const code = await this.browserCode(attachment);
    const now = Date.now();
    // A host before the first entry: the room is older than this memory.
    const known = meet(this.known, code, now, this.hostKey !== null);
    if (known !== this.known) {
      this.known = known;
      await this.ctx.storage.put('known', known);
    }
    return !(this.settings.saved === true && firstHere(known, code, now));
  }

  /** Saved recaps live at most `RECAP_MAX_AGE_MS` (90 days): older ones leave storage on load and on each alarm, not
   * only when someone reads or saves one (security review 2, L8). */
  private async pruneRecaps(now: number): Promise<void> {
    const kept = freshRecaps(this.recaps, now);
    if (kept.length === this.recaps.length) return;
    this.recaps = kept;
    await this.ctx.storage.put('recaps', this.recaps);
  }

  /** Planlı saat geldi: plan kalkar, durmuş bir video varsa oda herkes için oynar. */
  private async startScheduled(now: number): Promise<void> {
    const { startsAt: _done, ...rest } = this.settings;
    this.settings = rest;
    await this.ctx.storage.put('settings', this.settings);
    this.broadcast({ t: 'settings', settings: this.settings });
    const state = this.room.state;
    if (state.item && state.paused) {
      this.statsTick();
      this.room = { ...this.room, state: { ...noIdle(state), paused: false, updatedAt: now } };
      await this.ctx.storage.put('room', this.room);
      this.broadcast({ t: 'state', state: this.room.state, action: 'play', by: SYSTEM });
    }
  }

  /**
   * Hayalet bağlantıları ayıklar: uyku/Wi-Fi değişimi gibi durumlarda istemci kopar ama
   * sunucu bağlantıyı açık sanmaya devam edebilir. O kişi odada görünür, kendisi ise kimseyi
   * görmez ve hareketleri gitmez. Uzun süredir sessiz olanları kapatıp listeden düşürürüz.
   */
  /** Security L2: one signal from `from` to `to`, counted per person and per pair (by browser, not connection). */
  private signalAllowed(from: Attachment, to: Attachment): boolean {
    return this.personSignalLimit.allow(keyOf(from)) && this.pairSignalLimit.allow(`${keyOf(from)}>${keyOf(to)}`);
  }

  /** Security L3: copies the members' wait cooldowns to their people (browsers). */
  private rememberWaitCooldowns(): void {
    const now = Date.now();
    for (const [key, until] of this.waitCooldowns) if (until <= now) this.waitCooldowns.delete(key);
    for (const [id, until] of this.waits.cooldowns()) {
      if (until <= now) continue;
      const a = this.joined().find((m) => m.id === id);
      if (a) this.waitCooldowns.set(keyOf(a), Math.max(until, this.waitCooldowns.get(keyOf(a)) ?? 0));
    }
  }

  /** Security L5: closes connections that have not said `hello` within UNJOINED_MS (except `keep`). */
  private closeUnjoined(now: number, keep?: WebSocket): void {
    for (const ws of this.openSockets()) {
      if (ws === keep) continue;
      const a = ws.deserializeAttachment() as Attachment | null;
      if (!a || a.name || a.openedAt === undefined || now - a.openedAt <= UNJOINED_MS) continue;
      if (a.knock && now - a.knock.at <= KNOCK_MAX_MS) continue;
      try {
        if (a.refused) ws.close(a.refused, refusedReason(a.refused));
        else ws.close(a.knock ? 4011 : 4008, a.knock ? 'knock_timeout' : 'no_hello');
      } catch {
        // Already closed.
      }
    }
  }

  private async pruneStale(now: number): Promise<void> {
    this.lastPrune = now;
    this.closeUnjoined(now);
    let lastHeard = 0;
    let lastPresent = 0;
    for (const ws of this.openSockets()) {
      const a = ws.deserializeAttachment() as Attachment | null;
      // QUOTA1a: "heard" = its last message or the runtime's last answer to its free keepalive.
      const heard = heardAt(this.ctx, ws, a?.seen);
      if (!a?.name || heard === undefined || now - heard <= this.staleMs(a)) continue;
      lastHeard = Math.max(lastHeard, heard);
      if (!a.away) lastPresent = Math.max(lastPresent, heard);
      // ROOM-IDLE: `shut` marks it closed first, so its late close event does not run the leave a second time.
      // APP3: someone who said "away" and then went silent keeps the seat, like one whose connection closed (not when
      // the silence is longer than the seat would have been).
      await this.shut(ws, () => ws.close(4004, 'stale'), a.away && !a.voice && now - heard < AWAY_SEAT_MS ? 'away' : null);
    }
    // ROOM-IDLE: silent connections were the last ones in: the room has been empty since the last one was last heard
    // (not since now), or since the last person really left, if that was later; its video pauses where it was then.
    const since = Math.max(lastHeard, this.lastLeftAt);
    if (lastHeard && this.emptySince !== null && since < this.emptySince) await this.setEmptySince(since);
    const left = Math.max(lastPresent, this.lastLeftAt);
    if (lastPresent && this.awaySince !== null && left < this.awaySince) await this.setAwaySince(left);
  }

  /** Bir sonraki alarmı en yakın işe göre kurar (yoksa kaldırır). */
  private async scheduleAlarm(): Promise<void> {
    const times: number[] = [];
    if (this.waits.waitingSince !== null) times.push(this.waits.waitingSince + WAIT_MAX_MS + 50);
    if (this.emptySince !== null) times.push(this.emptySince + this.emptyTtl());
    // ROOM-IDLE: an empty room that still plays (or has tables) pauses after the grace; a playing room with people in it
    // checks for silent connections every STALE_MS (an active room prunes on its own messages and pushes this on).
    // Card APP3: a room with only away people counts as empty here (`idleSince`), and goes on checking for dead phones
    // once it is paused (an away phone in voice whose network died would keep the room from ever being deleted).
    const idle = this.idleSince();
    if (idle !== null && (this.playing() || this.tables.length || this.settings.party)) times.push(idle + this.idleMs());
    if (this.awaySince !== null || (idle === null && this.playing())) {
      const stale = this.firstStaleAt();
      if (stale !== null) times.push(stale);
    }
    const imageDue = this.chatImageDue();
    if (imageDue !== null) times.push(imageDue + 50);
    if (this.settings.startsAt !== undefined) times.push(this.settings.startsAt);
    for (const table of this.tables) if (table.emptyAt !== null) times.push(table.emptyAt + TABLE_EMPTY_MS);
    // BH8: HTTP fallback sessions that stop polling are closed in the alarm.
    const due = this.polls.nextDue();
    if (due !== null) times.push(due);
    if (this.statsDirty) times.push(this.statsSavedAt + STATS_SAVE_MS);
    if (this.filmRate) times.push(this.filmRate.pub.at + RATE_MAX_AGE_MS + 50);
    if (this.both) times.push(this.both.at + BOTH_MAX_AGE_MS + 50);
    if (this.recapShow) times.push(recapShowEnd(this.recapShow) + 50);
    for (const seat of Object.values(this.seats)) times.push(seat.until + 50);
    // Card YT-SONG30: the room wakes when its oldest found song turns 30 days old, to forget it.
    const songsDue = songMemoryDue(this.songHits);
    if (songsDue !== null) times.push(songsDue + 50);
    if (times.length) await this.ctx.storage.setAlarm(Math.min(...times));
    else await this.ctx.storage.deleteAlarm();
  }

  /** Ana sayfadan kayıt kaldırma: sadece yöneticinin tarayıcı kimliğiyle. */
  /** Counts one chat image for today; false when the room's daily cap is used up. */
  private async countChatImage(): Promise<boolean> {
    const day = Math.floor(Date.now() / 86_400_000);
    if (this.chatImageDay.day !== day) this.chatImageDay = { day, count: 0 };
    if (this.chatImageDay.count >= CHAT_IMAGES_PER_DAY) return false;
    this.chatImageDay.count++;
    await this.ctx.storage.put('chatImageDay', this.chatImageDay);
    return true;
  }

  /** Keeps a chat image and sends its data to everyone (before the message that shows it). Returns its id. */
  private async storeChatImage(data: string): Promise<string> {
    const id = await stickerId(data);
    const known = this.chatImages.delete(id);
    // Sent again: it moves to the newest end (everyone here already has the data).
    this.chatImages.set(id, data);
    await this.ctx.storage.put({ [`chatimg:${id}`]: data, chatImages: [...this.chatImages.keys()] });
    if (!known) this.broadcast({ t: 'chat-image', id, data });
    return id;
  }

  /** How long this room keeps a chat image (IMG2). */
  private chatImageTtl(): number {
    return this.settings.saved ? SAVED_CHAT_IMAGE_TTL_MS : CHAT_IMAGE_TTL_MS;
  }

  /** When the oldest kept chat image runs out (null: none). */
  private chatImageDue(): number | null {
    const ats = this.chatStore.recent.filter((m) => m.image && this.chatImages.has(m.image)).map((m) => m.at);
    return ats.length ? Math.min(...ats) + this.chatImageTtl() : null;
  }

  /**
   * Drops images whose messages left the chat history or are older than `chatImageTtl()` (IMG2), and the oldest ones
   * beyond MAX_CHAT_IMAGES.
   */
  private async pruneChatImages(now = Date.now()): Promise<void> {
    const ttl = this.chatImageTtl();
    const used = new Set(this.chatStore.recent.flatMap((m) => (m.image && now - m.at < ttl ? [m.image] : [])));
    const drop = [...this.chatImages.keys()].filter((id) => !used.has(id));
    const kept = [...this.chatImages.keys()].filter((id) => used.has(id));
    drop.push(...kept.slice(0, Math.max(0, kept.length - MAX_CHAT_IMAGES)));
    if (drop.length === 0) return;
    for (const id of drop) this.chatImages.delete(id);
    await this.ctx.storage.delete(drop.map((id) => `chatimg:${id}`));
    await this.ctx.storage.put('chatImages', [...this.chatImages.keys()]);
  }

  /** Counts one custom emoji upload for today; false when the room's daily cap is used up. */
  private async countStickerAdd(): Promise<boolean> {
    const day = Math.floor(Date.now() / 86_400_000);
    if (this.stickerDay.day !== day) this.stickerDay = { day, count: 0 };
    if (this.stickerDay.count >= STICKER_ADDS_PER_DAY) return false;
    this.stickerDay.count++;
    await this.ctx.storage.put('stickerDay', this.stickerDay);
    return true;
  }

  private async unsaveFromHome(request: Request): Promise<Response> {
    // Capped like every body a room object reads (the Worker already refuses > 1 KB; this holds even without it).
    const text = await readCapped(request, 1024).catch(() => null);
    let body: { cid?: unknown } | null = null;
    try {
      body = text ? (JSON.parse(text) as { cid?: unknown }) : null;
    } catch {
      body = null;
    }
    const cid = typeof body?.cid === 'string' && CLIENT_ID.test(body.cid) ? body.cid : null;
    if (!cid || `c:${cid}` !== this.hostKey) return new Response('forbidden', { status: 403 });
    if (this.settings.saved) {
      const { saved: _saved, ...rest } = this.settings;
      this.settings = rest;
      this.history = {};
      await this.ctx.storage.delete('history');
      await this.ctx.storage.put('settings', this.settings);
      this.broadcast({ t: 'settings', settings: this.settings });
      await this.scheduleAlarm();
    }
    return new Response('ok');
  }

  /** Özet sayacına "şu ana kadar oynadı mı" bilgisini işler (oda durumu değişmeden önce çağrılır). */
  private statsTick(present = this.someoneHere()): void {
    const s = this.room.state;
    const people = new Set(this.present().map((a) => a.cid ?? a.id)).size;
    this.stats.tick(Date.now(), !s.paused && s.item !== null, s.rate, present, people >= 2);
    this.tellRecapStatus();
  }

  /** Card RC1: everyone learns how far this session is toward its recap (when it moved by a minute, or `force`). */
  private tellRecapStatus(force = false): void {
    const status = this.stats.status(Date.now());
    const minute = status.shown ? -2 : Math.floor(status.sec / 60);
    if (!force && minute === this.recapToldSec) return;
    this.recapToldSec = minute;
    this.broadcast({ t: 'recap-status', status });
  }

  /** The show without the server's own `resume` flag. */
  /** Card FR1: the film poll unless it is older than an hour (then it is dropped). */
  private liveFilmRate(): typeof this.filmRate {
    if (this.filmRate && Date.now() - this.filmRate.pub.at > RATE_MAX_AGE_MS) {
      this.filmRate = null;
      void this.ctx.storage.delete('filmRate').catch((error: unknown) => logError('room: film rate', error));
    }
    return this.filmRate;
  }

  /** Card APP17: the round, unless it is older than an hour (then it and what everybody said are deleted). */
  private liveBoth(): BothRound | null {
    if (this.both && Date.now() - this.both.at > BOTH_MAX_AGE_MS) {
      this.both = null;
      void this.ctx.storage.delete('both').catch((error: unknown) => logError('room: both', error));
    }
    return this.both;
  }

  /** The people of the room, for a round: with their eyes on it (a page that is just reloading too), or away. */
  private eyes(except?: WebSocket, away = false): Set<string> {
    return new Set(this.seated(except).filter((a) => !a.tv && (a.away === true) === away).map((a) => keyOf(a)));
  }
  private stateOfBoth(round: BothRound, except?: WebSocket): ReturnType<typeof bothState> {
    return bothState(round, this.eyes(except), this.eyes(except, true));
  }

  /** Card APP17: what one person may see of the round: the cards, who takes part, and what they said themselves. */
  private tellBoth(ws: WebSocket, except?: WebSocket): void {
    const round = this.liveBoth();
    if (!round) return this.sendTo(ws, { t: 'both', both: null });
    const here = this.eyes(except);
    const ids = new Map(this.seated(except).map((a) => [keyOf(a), a.id]));
    const a = ws.deserializeAttachment() as Attachment | null;
    const mine = a?.name ? round.people[keyOf(a)] : undefined;
    this.sendTo(ws, {
      t: 'both',
      both: { id: round.id, by: round.by, cards: round.cards, in: inBoth(round, here).flatMap((k) => ids.get(k) ?? []), ...(this.stateOfBoth(round, except).over ? { over: true } : {}) },
      ...(mine && !mine.out ? { mine: mine.said } : {}),
    });
  }

  /**
   * Card APP17: keeps the round (it must outlive the object's sleep) and looks whether all of them have found something:
   * then it is over and that video starts for the room. `starter`: who opened it, for the alarm. `null` = somebody only
   * answered: nobody is told, not even that they did, unless something came of it. `from`: whose message or leaving it was.
   */
  private async saveBoth(round: BothRound | null, starter?: WebSocket | null, from?: WebSocket, leaving?: WebSocket): Promise<void> {
    const before = this.both;
    const state = round ? this.stateOfBoth(round, leaving) : null;
    if (round && state!.over && !round.over) round = { ...round, over: true };
    // Nobody takes part any more: what they said is deleted at once.
    const gone = !round || state!.found !== null || (Object.values(round.people).every((p) => p.out));
    this.both = gone ? null : round;
    if (gone) await this.ctx.storage.delete('both');
    else await this.ctx.storage.put('both', round);
    if (starter) await this.scheduleAlarm();
    const card = round && state!.found !== null ? round.cards[state!.found]! : null;
    if (card) {
      this.broadcast({ t: 'both', both: null, found: card }, leaving);
      const item = this.makeItem({ kind: 'youtube', id: card.id }, { id: SYSTEM.id, name: round!.by }, null);
      // Whoever said the last yes, or anybody of them when it was a leaving that decided it.
      const part = (s: WebSocket | undefined): Joined | null => { const a = s?.deserializeAttachment() as Attachment | null | undefined; return a?.name && round!.people[keyOf(a)] ? (a as Joined) : null; };
      const ws = [from, ...this.openSockets(leaving)].find((s) => s !== leaving && part(s));
      if (ws) await this.apply(ws, memberOf(part(ws)!), { t: 'load', item });
      if (item.title === null) await this.fillTitle(item);
      return;
    }
    const over = state?.over === true && !(before && this.stateOfBoth(before, leaving).over);
    if (starter === null && !over) return;
    for (const ws of this.openSockets(leaving)) if ((ws.deserializeAttachment() as Attachment | null)?.name) this.tellBoth(ws, leaving);
  }

  /** Card APP17: somebody left or went away: the others may have agreed already. */
  private async settleBoth(leaving?: WebSocket): Promise<void> {
    if (this.liveBoth()) await this.saveBoth(this.both, undefined, undefined, leaving);
  }

  /** Card FR1: stores the poll (it must outlive the object's sleep) and tells everyone what they may see. */
  private async saveFilmRate(): Promise<void> {
    if (this.filmRate) await this.ctx.storage.put('filmRate', this.filmRate);
    else await this.ctx.storage.delete('filmRate');
    this.broadcast({ t: 'rate', rate: this.filmRate?.pub ?? null });
  }

  private publicShow(show: RecapShow & { resume?: boolean }): RecapShow {
    const { resume: _resume, photo, ...rest } = show;
    // RC4: the server's time now, for a client whose clock is not measured yet. RC3: the poses picked so far.
    return { ...rest, ...(photo ? { photo: this.publicPhoto(photo) } : {}), now: Date.now() };
  }

  /** Card RC3: a take with the poses picked so far (late joiners draw everyone as they chose). */
  private publicPhoto(photo: RecapPhoto): RecapPhoto {
    return this.photoPoses.size ? { at: photo.at, take: photo.take, poses: Object.fromEntries(this.photoPoses) } : { at: photo.at, take: photo.take };
  }

  /** Card RC1: the show still on screen (one past its last scene by a minute is dropped). */
  private liveRecapShow(): RecapShow | null {
    // RC4: the alarm ends a show that ran out and tells everyone; until then a late joiner just doesn't get it.
    return this.recapShow && Date.now() <= recapShowEnd(this.recapShow) ? this.recapShow : null;
  }

  /**
   * Card RC1: the host ended the show: everyone goes back, the paused video plays on if it was playing. RC4: the alarm
   * ends a show that ran out (`resume` false: the room stays paused until someone plays it).
   */
  private async endRecapShow(by: string, resume = this.recapShow?.resume === true): Promise<void> {
    this.recapShow = null;
    this.photoPoses.clear();
    this.photoPoseAt.clear();
    await this.ctx.storage.delete('recapShow');
    this.broadcast({ t: 'recap-show', show: null, by });
    const state = this.room.state;
    if (resume && state.paused && state.item) {
      this.statsTick();
      const now = Date.now();
      this.room = { ...this.room, state: { ...noIdle(state), paused: false, updatedAt: now } };
      await this.ctx.storage.put('room', this.room);
      this.broadcast({ t: 'state', state: this.room.state, action: 'play', by: SYSTEM });
    }
  }

  /** Counters changed since the last write (PERF1e), and when that write was. */
  private statsDirty = false;
  private statsSavedAt = 0;

  /** Writes the recap's counters now if the last write is `STATS_SAVE_MS` old (or `force`), else leaves it to the alarm. */
  private async saveStats(force = false): Promise<void> {
    const now = Date.now();
    // Card RC1 (d): a session that ended goes into the room's recap list whole (a show earlier didn't cut it short).
    const ended = this.stats.ended;
    if (ended) {
      this.stats.ended = null;
      const keep = this.settings.saved ? RECAPS_KEEP_SAVED : RECAPS_KEEP;
      this.recaps = [...freshRecaps(this.recaps, now).filter((r) => r.from !== ended.from), ended].slice(-keep);
      await this.ctx.storage.put('recaps', this.recaps);
      this.broadcast({ t: 'recaps', recaps: this.recaps });
      this.tellRecapStatus(true);
      force = true;
    }
    if (force || now - this.statsSavedAt >= STATS_SAVE_MS) {
      await this.ctx.storage.put('stats', this.stats.data);
      this.statsSavedAt = now;
      this.statsDirty = false;
      return;
    }
    if (!this.statsDirty) {
      this.statsDirty = true;
      await this.scheduleAlarm();
    }
  }

  /** Boş oda ne kadar saklanır: kaydedilmiş oda 30 gün, diğerleri 24 saat. */
  private emptyTtl(): number {
    return this.settings.saved ? SAVED_ROOM_TTL_MS : EMPTY_ROOM_TTL_MS;
  }

  /** Card PARTY1: writes the party lights into the room's settings (off = no field), for the hibernating object too. */
  private async setParty(on: boolean): Promise<void> {
    const { party: _, ...rest } = this.settings;
    this.settings = on ? { ...rest, party: true } : rest;
    await this.ctx.storage.put('settings', this.settings);
  }

  /**
   * Oda oynarken herkes çıktıysa saat ilerlemeye devam eder; dönen kişi videoyu çok ileride
   * bulurdu. Card ROOM-IDLE: after IDLE_PAUSE_MS empty (from the alarm, or at the next join at the latest) the video
   * counts as paused where it was when the last person left, marked `idle` ("▶ Continue" for whoever comes back).
   * (Kısa kopmalarda, ör. sayfa yenileme, oynamaya devam eder.)
   */
  private async freezeIfLongEmpty(joining?: WebSocket): Promise<void> {
    // Herkes çıkıp uzun boş kalan odada açık oyunlar da biter (dönen kişi eski oyunu bulmasın).
    // Card APP3: or with only away people in it; one still connected (in voice) hears both changes.
    const since = this.idleSince();
    if (since === null || Date.now() - since < this.idleMs()) return;
    if (this.tables.length) {
      for (const table of [...this.tables]) this.dropTable(table.game.id);
      await this.ctx.storage.put('tables', this.tables);
      this.broadcast({ t: 'tables', tables: [] }, joining);
      this.broadcast({ t: 'game', game: null }, joining);
    }
    // Card PARTY1: the party is over once everyone has been gone for the grace (a reload keeps the lights on).
    if (this.settings.party) {
      await this.setParty(false);
      this.broadcast({ t: 'settings', settings: this.settings }, joining);
    }
    const state = this.room.state;
    if (state.paused || !state.item) return;
    const position = expectedPosition(state, since);
    this.room = { ...this.room, state: { ...state, paused: true, position, updatedAt: Date.now(), idle: true } };
    await this.ctx.storage.put('room', this.room);
    this.broadcast({ t: 'state', state: this.room.state, action: 'pause', by: SYSTEM }, joining);
  }

  /** ROOM-IDLE: when the least recently heard connection turns stale (null: nobody in), for the alarm's check. */
  private firstStaleAt(): number | null {
    let first: number | null = null;
    for (const ws of this.openSockets()) {
      const a = ws.deserializeAttachment() as Attachment | null;
      const heard = a?.name ? heardAt(this.ctx, ws, a.seen) : undefined;
      if (heard !== undefined) first = Math.min(first ?? Infinity, heard + this.staleMs(a!));
    }
    return first === null ? null : Math.max(Date.now(), first + 1000);
  }

  /** How long this connection may be silent (the lab's 5 s for an away one after `away-fast`). */
  private staleMs(a: Attachment): number {
    return this.labAwayFast && a.away ? LAB_AWAY_STALE_MS : STALE_MS;
  }

  /**
   * ROOM-IDLE: a `next` with `past` (a player found the room's place past the video's end) counts only when the room's
   * place really is well into the item (a wrong clock or length on one screen cannot empty the room early), and in a
   * host-only room only from the host (a guest's is a plain `next`, as before).
   */
  private pastAllowed(ws: WebSocket, message: Extract<ClientMessage, { t: 'next' }>): boolean {
    if (!message.past || expectedPosition(this.room.state, Date.now()) < PAST_MIN_S) return false;
    return !this.settings.hostOnly || this.isHost(ws);
  }

  /** ROOM-IDLE: the room's video plays (its clock runs). */
  private playing(): boolean {
    return !!this.room.state.item && !this.room.state.paused;
  }

  /** ROOM-IDLE: the idle grace (the lab's 3 s after `idle-fast`). */
  private idleMs(): number {
    return this.labIdleFast ? LAB_IDLE_PAUSE_MS : IDLE_PAUSE_MS;
  }

  /** Kayıtlı odada bir videonun kaldığı yeri ve pinlerini hatırlar (en yeni MAX_HISTORY tane). */
  private remember(item: QueueItem, position: number): void {
    const pins = this.pins.itemId === item.id ? this.pins.list : [];
    this.history[titleKey(item.media)] = { position: Math.round(position), pins, at: Date.now() };
    const keys = Object.keys(this.history).sort((a, b) => this.history[b]!.at - this.history[a]!.at);
    for (const key of keys.slice(MAX_HISTORY)) delete this.history[key];
  }

  /** Bekleme durumunu depoya yazar (nesne uyuyup uyanınca kaldığı yerden devam). */
  private async saveWaits(): Promise<void> {
    // LOAD1: every leave and every "ready" came here and wrote a row, mostly the same snapshot again (a full room's
    // refused reconnects alone wrote thousands a minute). Only a change is written now.
    const snapshot = this.waits.snapshot();
    const text = JSON.stringify(snapshot);
    if (text === this.savedWaits) return;
    await this.ctx.storage.put('waits', snapshot);
    this.savedWaits = text;
  }

  /** ROOM-IDLE + APP3: since when nobody has been present: nobody connected, or only away people. */
  private idleSince(): number | null {
    return this.awaySince ?? this.emptySince;
  }

  /** Card APP3: written only when away people are the only ones left; a room without them never touches the key. */
  private async setAwaySince(at: number | null): Promise<void> {
    if (this.awaySince === at) return;
    this.awaySince = at;
    if (at === null) await this.ctx.storage.delete('awaySince');
    else await this.ctx.storage.put('awaySince', at);
    await this.scheduleAlarm();
  }

  private async setEmptySince(at: number | null): Promise<void> {
    if (this.emptySince === at) return;
    this.emptySince = at;
    if (at === null) await this.ctx.storage.delete('emptySince');
    else await this.ctx.storage.put('emptySince', at);
    await this.scheduleAlarm();
  }

  private async join(ws: WebSocket, attachment: Attachment, hello: Extract<ClientMessage, { t: 'hello' }>): Promise<void> {
    if (hello.v !== PROTOCOL_VERSION) {
      this.sendTo(ws, { t: 'error', code: 'version' });
      ws.close(4002, 'version');
      return;
    }
    if (hello.cid) attachment.cid = hello.cid;
    if (hello.client) attachment.client = hello.client;
    else delete attachment.client;
    if (hello.tv) {
      // A paired TV joins as its person's second device: their browser id (never sent to anyone), name and avatar.
      // R4-10: only while the TV is switched on (`TV=on`).
      const token = tvOn(this.env) ? this.tvTokens[hello.tv] : undefined;
      if (!token || Date.now() - token.at > TV_TOKEN_TTL_MS) {
        this.sendTo(ws, { t: 'error', code: 'tv_token' });
        ws.close(4006, 'tv_token');
        return;
      }
      token.at = Date.now();
      const owner = this.joined(ws).find((a) => keyOf(a) === token.key && !a.tv);
      if (owner) {
        token.name = owner.name;
        if (owner.avatar) token.avatar = owner.avatar;
      }
      await this.ctx.storage.put('tvTokens', this.tvTokens);
      attachment.cid = token.key.slice(2);
      attachment.tv = true;
      hello = { ...hello, name: token.name, ...(token.avatar ? { avatar: token.avatar } : {}) };
    } else {
      delete attachment.tv;
    }
    if (this.bans[keyOf(attachment)] || this.bans[banKey(attachment, hello.name)]) {
      this.sendTo(ws, { t: 'error', code: 'kicked' });
      ws.close(4003, 'kicked');
      return;
    }

    // APP3: the places of away people are taken (`admit` counts connections only): a newcomer finds the room full,
    // whoever comes back to their own place or replaces their own old connection does not.
    const own = this.seats[keyOf(attachment)]?.member.id;
    if (this.inside().filter((a) => !attachment.cid || a.cid !== attachment.cid || (a.id !== hello.prev && a.id !== own)).length >= MAX_MEMBERS) {
      this.sendTo(ws, { t: 'error', code: 'room_full' });
      ws.close(4001, refusedReason(4001));
      return;
    }

    // R12: with "Ask before letting people in", a newcomer waits at the door until the host lets them in.
    if (await this.mustKnock(ws, attachment, hello)) return;
    await this.admit24h(keyOf(attachment));

    attachment.name = hello.name;
    attachment.pk = await this.personKeyFor(attachment);
    attachment.tint = await this.tintFor(attachment.pk);
    if (await this.metBefore(attachment)) delete attachment.first;
    else attachment.first = true;
    attachment.joinedAt ??= Date.now();
    if (hello.avatar) attachment.avatar = hello.avatar;
    else delete attachment.avatar;
    if (hello.away && !hello.tv) attachment.away = true;
    else delete attachment.away;
    ws.serializeAttachment(attachment);

    // A reconnect replaces its previous connection right away (same browser id + the old member id): otherwise the
    // old one stayed in the room — with its frozen camera tile — until the stale check (up to 150 s).
    if (hello.prev && attachment.cid) {
      for (const other of this.openSockets(ws)) {
        const old = other.deserializeAttachment() as Attachment | null;
        if (old?.id !== hello.prev || old.cid !== attachment.cid) continue;
        // `shut`: a dead connection often ends much later; by then its person may be away, and a second leave would
        // take their seat and the host role (APP3).
        await this.shut(other, () => other.close(4005, 'replaced'));
      }
      // Same browser as the one that had this id, and nobody holds it now: keep it.
      const given = Object.hasOwn(this.memberIds, hello.prev) ? this.memberIds[hello.prev] : undefined;
      const taken = this.openSockets(ws).some((other) => (other.deserializeAttachment() as Attachment | null)?.id === hello.prev);
      if (given?.cid === attachment.cid && Date.now() - given.at < MEMBER_ID_TTL_MS && !taken) {
        attachment.id = hello.prev;
        ws.serializeAttachment(attachment);
      }
    }
    await this.rememberMemberId(attachment);
    await this.takeSeat(ws, attachment);
    // Yeni gelen, aslında kopmuş birini odada görmesin.
    await this.pruneStale(Date.now());
    await this.settleHost(ws, attachment);
    // APP3: someone present ends "only away people"; an away one coming in (a locked phone changing networks) does not.
    if (attachment.away) await this.settleEmpty(undefined, this.emptyBefore ?? Date.now());
    else await this.someoneBack(ws);
    await this.settleHold(ws);
    this.emptyBefore = null;
    await this.handFeed(undefined, ws);
    // ROOM-IDLE: the room's alarm watches for silent connections while it plays, this one too (its hello came after
    // the alarm was last set, when it had no name yet and did not count).
    if (this.playing() || this.awaySince !== null) await this.scheduleAlarm();
    // Odaya ilk giren yönetici olur.
    if (this.hostKey === null) {
      this.hostKey = keyOf(attachment);
      await this.ctx.storage.put('host', this.hostKey);
    }

    await this.freshenTitles();
    const { members, hostId } = this.membersMessage();
    this.stats.people(members.length);
    await this.saveStats();
    this.sendTo(ws, {
      t: 'welcome',
      you: attachment.id,
      state: this.room.state,
      queue: this.room.queue,
      members,
      hostId,
      ...(keyOf(attachment) === this.hostKey ? { owner: true } : {}),
      ...((): { chat: ChatMessage[]; chatMore?: number } => {
        const { messages, more } = this.chatStore.welcome();
        return more === undefined ? { chat: messages } : { chat: messages, chatMore: more };
      })(),
      settings: this.settings,
      waiting: this.waits.waiting,
      pins: this.currentPins(),
      voice: this.env.VOICE !== 'off',
      voiceMode: realtimeConfig(this.env) ? 'sfu' : 'p2p',
      ...(this.tables.length ? { game: this.tables.at(-1)!.game } : {}),
      tables: this.tables.map((t) => t.game),
      ...(this.feed ? { feed: this.feed } : {}),
      ...(this.liveRecapShow() ? { recapShow: this.publicShow(this.recapShow!) } : {}),
      recapStatus: this.stats.status(Date.now()),
      ...(this.liveFilmRate() ? { rate: this.liveFilmRate()!.pub } : {}),
    });
    // Card APP17: back in a round they took part in: the others see them there again.
    if (this.liveBoth()?.people[keyOf(attachment)]) await this.settleBoth();
    else if (this.both) this.tellBoth(ws);
    // Özel emojiler tek tek (hepsi bir mesajda 1 MB sınırını aşabilir).
    // The person who added an emoji gets `mine` so they can remove it after a reload (the owner key itself never leaves).
    const myKey = keyOf(attachment);
    for (const [id, data] of this.stickers) {
      this.sendTo(ws, { t: 'sticker', sticker: { id, data }, ...(this.stickerOwners[id] === myKey ? { mine: true } : {}) });
    }
    // Chat images of the history, one per message (the 1 MB limit again).
    for (const [id, data] of this.chatImages) this.sendTo(ws, { t: 'chat-image', id, data });
    await this.sendReacts(ws, this.chatStore.recent.map((m) => m.id));
    if (this.tipJar.fill || this.tipJar.boost) this.sendTo(ws, { t: 'tipjar', fill: this.tipJar.fill, size: TIP_JAR_SIZE, boost: this.tipJar.boost });
    this.broadcast({ t: 'members', members, hostId }, ws);
    this.sendBans();
    // R12: the host (any of their tabs) sees who is waiting at the door; those waiting learn a host is here.
    if (this.settings.knock || this.knockers().length) this.sendKnocks();
    // My phone / computer learns that my TV is here (and a phone joining later learns it too).
    if (attachment.tv) for (const other of this.personSockets(myKey, ws)) this.sendTo(other, { t: 'tv', op: 'present', value: true });
    else if (this.tvSockets(myKey).length) this.sendTo(ws, { t: 'tv', op: 'present', value: true });
  }

  /** Card APP12: the colour of a person's name: the one they had, on a new name the one they `keep`, else one the others here do not have. */
  private async tintFor(pk: string, keep?: number): Promise<number> {
    if (Object.hasOwn(this.tints, pk)) return this.tints[pk]!;
    const here = new Map(this.inside().flatMap((a) => (a.pk && a.tint !== undefined ? [[a.pk, a.tint] as const] : [])));
    const known = Object.keys(this.tints);
    const tint = keep ?? pickTint([...here.values()], known.length);
    for (const old of known.slice(0, Math.max(0, known.length - MAX_TINTS + 1))) delete this.tints[old];
    this.tints[pk] = tint;
    await this.ctx.storage.put('tints', this.tints);
    return tint;
  }

  private async rememberMemberId(attachment: Attachment): Promise<void> {
    if (!attachment.cid) return;
    const now = Date.now();
    for (const [id, entry] of Object.entries(this.memberIds)) if (now - entry.at > MEMBER_ID_TTL_MS) delete this.memberIds[id];
    delete this.memberIds[attachment.id];
    const ids = Object.keys(this.memberIds);
    for (const id of ids.slice(0, Math.max(0, ids.length - MAX_MEMBER_IDS + 1))) delete this.memberIds[id];
    this.memberIds[attachment.id] = { cid: attachment.cid, at: now };
    await this.ctx.storage.put('memberIds', this.memberIds);
  }

  /** My TV connections (`key` = keyOf of the person). */
  private tvSockets(key: string, except?: WebSocket): WebSocket[] {
    return this.openSockets(except).filter((s) => {
      const a = s.deserializeAttachment() as Attachment | null;
      return !!a?.name && a.tv === true && keyOf(a) === key;
    });
  }

  /** My other (not TV) connections: phone, computer, film page. */
  private personSockets(key: string, except?: WebSocket): WebSocket[] {
    return this.openSockets(except).filter((s) => {
      const a = s.deserializeAttachment() as Attachment | null;
      return !!a?.name && !a.tv && keyOf(a) === key;
    });
  }

  /**
   * Pair the TV showing `code` to me: a fresh link token goes to the TV through its waiting object (`TvLink`); the TV
   * then joins this room with it. Only a person with a browser id can pair (the TV becomes "them").
   */
  private async linkTv(ws: WebSocket, attachment: Attachment, me: Joined, code: string): Promise<void> {
    if (attachment.tv || !attachment.cid || !tvOn(this.env)) return this.sendTo(ws, { t: 'error', code: 'tv_code' });
    const key = keyOf(attachment);
    if (!this.tvLinkLimit.allow(key)) return this.sendTo(ws, { t: 'error', code: 'rate_limited' });
    const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    const now = Date.now();
    for (const [old, entry] of Object.entries(this.tvTokens)) if (now - entry.at > TV_TOKEN_TTL_MS) delete this.tvTokens[old];
    const keys = Object.keys(this.tvTokens);
    if (keys.length >= MAX_TV_TOKENS) delete this.tvTokens[keys[0]!];
    this.tvTokens[token] = { key, name: me.name, ...(me.avatar ? { avatar: me.avatar } : {}), at: now };
    const room = this.roomId;
    const delivered = room
      ? await this.env.TVLINKS.get(this.env.TVLINKS.idFromName(code))
          .fetch('https://tv/deliver', { method: 'POST', body: JSON.stringify({ room, token }) })
          .then((r) => r.ok)
          .catch(() => false)
      : false;
    if (!delivered) {
      delete this.tvTokens[token];
      return this.sendTo(ws, { t: 'error', code: 'tv_code' });
    }
    await this.ctx.storage.put('tvTokens', this.tvTokens);
    this.sendTo(ws, { t: 'tv', op: 'linked' });
  }

  /**
   * Phone ⇄ TV: from my phone / computer to my TV(s), from my TV to my other connections; never to anyone else.
   * `unlink` from the phone also drops my link tokens (the TV can't come back without a new code).
   */
  private async relayTv(ws: WebSocket, attachment: Attachment, op: TvOp, value?: number | boolean): Promise<void> {
    const key = keyOf(attachment);
    if (!this.tvLimit.allow(attachment.id)) return;
    const message: ServerMessage = value === undefined ? { t: 'tv', op } : { t: 'tv', op, value };
    if (attachment.tv) {
      for (const other of this.personSockets(key)) this.sendTo(other, message);
      return;
    }
    if (op === 'unlink') {
      let changed = false;
      for (const [token, entry] of Object.entries(this.tvTokens)) {
        if (entry.key !== key) continue;
        delete this.tvTokens[token];
        changed = true;
      }
      if (changed) await this.ctx.storage.put('tvTokens', this.tvTokens);
    }
    for (const tv of this.tvSockets(key)) this.sendTo(tv, message);
  }

  /**
   * Opens a game table (at most MAX_TABLES; the game itself runs in its own object under a new id). One table per
   * person: opening another replaces my old one if nobody else has it open, otherwise `table_own`.
   */
  private async openTable(ws: WebSocket, attachment: Attachment, me: Member, kind: RoomGameKind): Promise<void> {
    const key = keyOf(attachment);
    const old = this.tables.find((t) => t.owner === key);
    if (old) {
      const others = this.joined().some((a) => a.table === old.game.id && keyOf(a) !== key);
      if (others) return this.sendTo(ws, { t: 'error', code: 'table_own' });
      this.dropTable(old.game.id);
    }
    if (this.tables.length >= MAX_TABLES) return this.sendTo(ws, { t: 'error', code: 'tables_full' });
    const game: RoomGame = { kind, id: newId(), by: me, at: Date.now() };
    // Counts as empty until someone opens it (the opener does at once).
    this.tables.push({ game, owner: key, emptyAt: Date.now() });
    await this.saveTables();
    this.broadcast({ t: 'tables', tables: this.tables.map((t) => t.game), opened: game.id, by: me });
    // Old clients follow the newest table.
    this.broadcast({ t: 'game', game });
  }

  /** Closes a table: its opener or the host. People at it are sent back (their clients close the game). */
  private async closeTable(ws: WebSocket, attachment: Attachment, me: Member, id: string): Promise<void> {
    const table = this.tables.find((t) => t.game.id === id);
    if (!table) return;
    if (table.owner !== keyOf(attachment) && !this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'not_host' });
    this.dropTable(id);
    await this.saveTables();
    this.broadcast({ t: 'tables', tables: this.tables.map((t) => t.game), closed: id, by: me });
    this.broadcast(this.tables.length ? { t: 'game', game: this.tables.at(-1)!.game } : { t: 'game', game: null, by: me });
    this.broadcast(this.membersMessage());
  }

  /** Removes a table and the "at this table" marks (without saving or telling anyone). */
  private dropTable(id: string): void {
    this.tables = this.tables.filter((t) => t.game.id !== id);
    for (const socket of this.openSockets()) {
      const a = socket.deserializeAttachment() as Attachment | null;
      if (a?.table !== id) continue;
      delete a.table;
      socket.serializeAttachment(a);
    }
  }

  /** "I have this table open" (or none): shown in the hub; a table nobody has open closes after TABLE_EMPTY_MS. */
  private async setAt(ws: WebSocket, attachment: Attachment, table: string | null): Promise<void> {
    if (table !== null && !this.tables.some((t) => t.game.id === table)) return;
    if ((attachment.table ?? null) === table) return;
    if (table === null) delete attachment.table;
    else attachment.table = table;
    ws.serializeAttachment(attachment);
    this.broadcast(this.membersMessage());
    await this.markEmptyTables();
  }

  /** Updates when each table became empty (nobody has it open); saves and re-arms the alarm when that changed. */
  private async markEmptyTables(except?: WebSocket): Promise<void> {
    const used = new Set(this.joined(except).flatMap((a) => (a.table ? [a.table] : [])));
    let changed = false;
    for (const table of this.tables) {
      const emptyAt = used.has(table.game.id) ? null : (table.emptyAt ?? Date.now());
      if (emptyAt !== table.emptyAt) {
        table.emptyAt = emptyAt;
        changed = true;
      }
    }
    if (!changed) return;
    await this.saveTables();
    await this.scheduleAlarm();
  }

  /** Closes tables nobody has had open for TABLE_EMPTY_MS. */
  private async closeEmptyTables(now: number): Promise<void> {
    const old = this.tables.filter((t) => t.emptyAt !== null && now - t.emptyAt >= TABLE_EMPTY_MS);
    if (!old.length) return;
    for (const table of old) {
      this.dropTable(table.game.id);
      this.broadcast({ t: 'tables', tables: this.tables.map((t) => t.game), closed: table.game.id });
    }
    await this.saveTables();
    this.broadcast(this.tables.length ? { t: 'game', game: this.tables.at(-1)!.game } : { t: 'game', game: null });
  }

  private async saveTables(): Promise<void> {
    await this.ctx.storage.put('tables', this.tables);
  }

  /** Sesli sohbete katıl / ayrıl / mikrofonu aç-kapa (bağlantı başına; herkese `members` gider). */
  private async setVoice(ws: WebSocket, attachment: Attachment, on: boolean, mic?: boolean, cam?: boolean, switching?: boolean, deaf?: boolean): Promise<void> {
    if (on) {
      if (this.env.VOICE === 'off') return this.sendTo(ws, { t: 'error', code: 'voice_unavailable' });
      const max = realtimeConfig(this.env) ? VOICE_MAX : VOICE_MAX_P2P;
      const inVoice = this.joined().filter((a) => a.voice && a.id !== attachment.id).length;
      if (!attachment.voice && inVoice >= max) return this.sendTo(ws, { t: 'error', code: 'voice_full' });
      attachment.voice = { ...attachment.voice, mic: mic ?? attachment.voice?.mic ?? true };
      // Card VC1: every voice message says whether its sender is deafened (no flag = not deafened); a deafened mic is off.
      if (deaf) {
        attachment.voice.deaf = true;
        attachment.voice.mic = false;
      } else delete attachment.voice.deaf;
      // Kamera sadece eşler arası seste (Cloudflare yolunda görüntü yok); aynı anda en fazla CAM_MAX.
      if (cam !== undefined && !realtimeConfig(this.env)) {
        const cams = this.joined().filter((a) => a.voice?.cam && a.id !== attachment.id).length;
        if (cam && !attachment.voice.cam && cams >= CAM_MAX) {
          ws.serializeAttachment(attachment);
          this.sendTo(ws, { t: 'error', code: 'cam_full' });
          this.broadcast(this.membersMessage());
          return;
        }
        if (cam) attachment.voice.cam = true;
        else delete attachment.voice.cam;
        // CAM1: "camera changing…" lasts only while the camera is on; every other voice message clears it.
        if (cam && switching) attachment.voice.switching = true;
        else delete attachment.voice.switching;
      }
    } else {
      if (!attachment.voice) return;
      delete attachment.voice;
    }
    ws.serializeAttachment(attachment);
    this.broadcast(this.membersMessage());
  }

  /**
   * Yayın aç/kapa: odada aynı anda tek yayın (başkası yayındaysa `live_busy`). Yayın bitince izleyiciler bırakılır.
   */
  private setLive(ws: WebSocket, attachment: Attachment, on: boolean, kind?: LiveKind): void {
    if (on && kind) {
      if (this.settings.liveHostOnly && !this.isHost(ws)) return this.sendTo(ws, { t: 'error', code: 'live_host' });
      if (this.joined().some((a) => a.live && a.id !== attachment.id)) return this.sendTo(ws, { t: 'error', code: 'live_busy' });
      attachment.live = kind;
      delete attachment.watching;
      ws.serializeAttachment(attachment);
    } else {
      if (!attachment.live) return;
      delete attachment.live;
      ws.serializeAttachment(attachment);
      this.clearWatchers();
    }
    this.broadcast(this.membersMessage());
  }

  /**
   * Yöneticinin "yayını durdur"u (ya da "sadece yönetici yayın açsın" açılınca başkasının yayını): yayıncıya
   * `live_stopped` gider (görüntüsünü kapatır), izleyiciler bırakılır.
   */
  private stopLive(onlyOthers = false): void {
    for (const socket of this.openSockets()) {
      const a = socket.deserializeAttachment() as Attachment | null;
      if (!a?.live || (onlyOthers && this.isHost(socket))) continue;
      delete a.live;
      socket.serializeAttachment(a);
      this.sendTo(socket, { t: 'error', code: 'live_stopped' });
      this.clearWatchers();
      this.broadcast(this.membersMessage());
    }
  }

  /** Yayını izle/bırak: en fazla LIVE_MAX_VIEWERS kişi (yayıncı her izleyiciye ayrı kopya yollar). */
  private setWatch(ws: WebSocket, attachment: Attachment, on: boolean): void {
    if (on) {
      if (attachment.watching || attachment.live || !this.joined().some((a) => a.live)) return;
      const viewers = this.joined().filter((a) => a.watching).length;
      if (viewers >= LIVE_MAX_VIEWERS) return this.sendTo(ws, { t: 'error', code: 'live_full' });
      attachment.watching = true;
    } else {
      if (!attachment.watching) return;
      delete attachment.watching;
    }
    ws.serializeAttachment(attachment);
    this.broadcast(this.membersMessage());
  }

  /** Yayın bitti: izleyicilerin işareti kalkar. */
  private clearWatchers(except?: WebSocket): void {
    for (const socket of this.openSockets(except)) {
      const a = socket.deserializeAttachment() as Attachment | null;
      if (!a?.watching) continue;
      delete a.watching;
      socket.serializeAttachment(a);
    }
  }

  /**
   * Sesli sohbetin bağlantı işleri: Cloudflare Realtime'a bu bağlantı adına gideriz. Oturum sunucuda tutulur,
   * istemci sadece odadaki birinin sesini üye kimliğiyle isteyebilir.
   */
  private async rtc(ws: WebSocket, message: Extract<ClientMessage, { t: 'rtc' }>): Promise<void> {
    const reply = (result: RtcResult) => this.sendTo(ws, { t: 'rtc', id: message.id, ...result });
    const config = realtimeConfig(this.env);
    if (!config) return reply({ ok: false, error: 'voice_unavailable' });
    // Bekleme sırasında bağlantının bilgisi değişmiş olabilir: her adımda tazesini oku.
    const fresh = () => ws.deserializeAttachment() as Attachment | null;
    const me = fresh();
    if (!me?.voice) return reply({ ok: false, error: 'not_in_voice' });
    try {
      if (message.op === 'session') {
        if (!me.voice.session) {
          const session = await newSession(config);
          const now = fresh();
          if (!now?.voice) return reply({ ok: false, error: 'not_in_voice' });
          now.voice.session = session;
          ws.serializeAttachment(now);
        }
        return reply({ ok: true });
      }
      const session = me.voice.session;
      if (!session) return reply({ ok: false, error: 'not_in_voice' });
      switch (message.op) {
        case 'publish': {
          const sdp = await publish(config, session, message.sdp, message.mid, message.track);
          const now = fresh();
          if (now?.voice) {
            now.voice.track = message.track;
            ws.serializeAttachment(now);
            // Diğerleri yeni akışı görünce dinlemeye başlar.
            this.broadcast(this.membersMessage());
          }
          return reply({ ok: true, sdp, sdpType: 'answer' });
        }
        case 'pull': {
          const target = this.joined().find((a) => a.id === message.from);
          if (!target?.voice?.track || !target.voice.session) return reply({ ok: false, error: 'no_track' });
          const result = await pull(config, session, target.voice.session, target.voice.track);
          return reply({ ok: true, mid: result.mid, renegotiate: result.renegotiate, ...(result.sdp ? { sdp: result.sdp, sdpType: result.sdpType } : {}) });
        }
        case 'renegotiate':
          await renegotiate(config, session, message.sdp);
          return reply({ ok: true });
        case 'close':
          await closeTracks(config, session, message.mids);
          return reply({ ok: true });
      }
    } catch (error) {
      console.warn('realtime', String(error));
      return reply({ ok: false, error: 'upstream' });
    }
  }

  /** Açık videonun pinleri (sahipleri olmadan); başka videoya aitse ya da boşsa yok. */
  private currentPins(): PinList | undefined {
    const item = this.room.state.item;
    if (!item || this.pins.itemId !== item.id || this.pins.list.length === 0) return undefined;
    return { itemId: item.id, pins: this.pins.list.map(({ owner: _owner, ...pin }) => pin) };
  }

  private async savePins(): Promise<void> {
    await this.ctx.storage.put('pins', this.pins);
    const list = this.currentPins();
    this.broadcast({ t: 'pins', pins: list ?? { itemId: this.pins.itemId ?? '', pins: [] } });
  }

  /**
   * Settles the host when someone joins: a host back within HOST_GRACE_MS stays host; one away longer loses the room
   * for good to the oldest person here (not the one joining), except in a saved room (card HOST1).
   */
  private async settleHost(ws: WebSocket, joining: Attachment): Promise<void> {
    if (this.hostKey === null || this.hostGoneAt === null) return;
    const returned = keyOf(joining) === this.hostKey;
    if (Date.now() - this.hostGoneAt < HOST_GRACE_MS) {
      if (returned) await this.setHostGone(null);
      return;
    }
    // Card HOST1 (owner, 30 Nov 2026): a saved room's owner never loses it. The host key stays; while the owner is
    // away the oldest person acts as host (`hostId`: playback and room rules, never save / rename / 👑), and the
    // owner's browser is host again the moment it is back. One-time rooms hand the key on for good, as before.
    if (this.settings.saved) {
      if (returned) await this.setHostGone(null);
      return;
    }
    let oldest: Joined | null = null;
    for (const a of this.present(ws)) if (!oldest || (a.joinedAt ?? 0) < (oldest.joinedAt ?? 0)) oldest = a;
    if (oldest) await this.moveHostKey(keyOf(oldest));
    // Odada kimse yoksa ve dönen asıl yöneticiyse yönetici kalır.
    if (oldest || returned) await this.setHostGone(null);
  }

  /** QA4: the host key moves for good; the old and the new owner's connections learn it (`owner`: 👑, save, rename). */
  private async moveHostKey(key: string): Promise<void> {
    const old = this.hostKey;
    if (key === old) return;
    this.hostKey = key;
    await this.ctx.storage.put('host', key);
    for (const ws of this.openSockets()) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (!a?.name) continue;
      const k = keyOf(a);
      if (k === key) this.sendTo(ws, { t: 'owner', value: true });
      else if (k === old) this.sendTo(ws, { t: 'owner', value: false });
    }
  }

  private async setHostGone(at: number | null): Promise<void> {
    this.hostGoneAt = at;
    if (at === null) await this.ctx.storage.delete('hostGoneAt');
    else await this.ctx.storage.put('hostGoneAt', at);
  }

  /**
   * The host hands the role to someone in the room (0.9.93.2, owner): it goes to that person (all their tabs, by
   * browser), for good, as if they had made the room; the old host becomes a guest. Not to a TV (it is its person).
   */
  private async makeHost(ws: WebSocket, targetId: string): Promise<void> {
    // Security M2: only the real host may hand the role on. During the host's reload grace (HOST_GRACE_MS) the oldest
    // guest acts as host, but must not be able to make that permanent for themselves.
    const me = ws.deserializeAttachment() as Attachment | null;
    if (!this.isHost(ws) || !me || keyOf(me) !== this.hostKey) return this.sendTo(ws, { t: 'error', code: 'not_host' });
    const target = this.joined().find((a) => a.id === targetId);
    if (!target || target.tv || target.away || keyOf(target) === this.hostKey) return;
    await this.moveHostKey(keyOf(target));
    await this.setHostGone(null);
    this.broadcast(this.membersMessage());
    // BH4: the new host gets the list of people removed (else they could not let anyone back in until a reload).
    this.sendBans();
    // BH3: the knock cards move to the new host (the old one's empty).
    if (this.knockers().length) this.sendKnocks();
  }

  private async kick(ws: WebSocket, me: Member, targetId: string): Promise<void> {
    if (!this.isHost(ws)) {
      this.sendTo(ws, { t: 'error', code: 'not_host' });
      return;
    }
    const target = this.openSockets().find((s) => (s.deserializeAttachment() as Attachment | null)?.id === targetId);
    if (!target) return this.kickSeat(ws, me, targetId);
    if (target === ws) return;
    const attachment = target.deserializeAttachment() as Attachment;
    if (!attachment.name) return;
    // APP3: whoever stands in for an away host never removes them.
    const mine = keyOf(ws.deserializeAttachment() as Attachment);
    if (keyOf(attachment) === this.hostKey && mine !== this.hostKey) return this.sendTo(ws, { t: 'error', code: 'not_host' });

    // Aynı tarayıcıdan (aynı kimlik) bağlı biri: tarayıcıyı yasaklarsak yönetici de
    // giremez. Farklı isimliyse (aynı bilgisayardan ikinci kişi / test) sadece o isim
    // yasaklanır; aynı isimliyse yöneticinin kendi diğer sekmesidir, yasaksız kapatılır.
    const sameBrowser = keyOf(attachment) === keyOf(ws.deserializeAttachment() as Attachment);
    const sameName = sameBrowser && attachment.name === me.name;

    if (!sameName) {
      // Kalıcı yasak: yönetici listeden kaldırana kadar geri giremez.
      await this.ban(sameBrowser ? banKey(attachment, attachment.name) : keyOf(attachment), { ...attachment, name: attachment.name });
    }

    this.sendTo(target, { t: 'error', code: 'kicked' });
    // SEC8-1: closed and forgotten at once (its leave sends everyone the new member list).
    await this.shut(target, () => target.close(4003, 'kicked'));
    if (sameName) return;
    this.broadcast({ t: 'kicked', who: memberOf({ ...attachment, name: attachment.name }), by: me }, target);
    // Aynı kişinin başka sekmedeki bağlantıları da (ör. site + eklenti) çıkarılır.
    // Aynı tarayıcıdaki çıkarmada sadece aynı isimli bağlantılar (yöneticiye dokunma).
    for (const other of this.openSockets(target)) {
      const a = other.deserializeAttachment() as Attachment | null;
      if (a && other !== ws && keyOf(a) === keyOf(attachment) && (!sameBrowser || a.name === attachment.name)) {
        this.sendTo(other, { t: 'error', code: 'kicked' });
        await this.shut(other, () => other.close(4003, 'kicked'));
      }
    }
    this.sendBans();
  }

  private async ban(key: string, person: Joined): Promise<void> {
    const keys = Object.keys(this.bans);
    if (keys.length >= MAX_BANS) delete this.bans[keys[0]!];
    const ban: Ban = { id: newId(), name: person.name };
    if (person.avatar) ban.avatar = person.avatar;
    this.bans[key] = ban;
    await this.ctx.storage.put('bans', this.bans);
  }

  /** Card APP3: removes an away person whose connection is closed: the seat goes, and their return is refused. */
  private async kickSeat(ws: WebSocket, me: Member, targetId: string): Promise<void> {
    const entry = Object.entries(this.seats).find(([, s]) => s.member.id === targetId && s.member.away);
    if (!entry) return;
    const [key, seat] = entry;
    if (key === this.hostKey) return this.sendTo(ws, { t: 'error', code: 'not_host' });
    delete this.seats[key];
    this.seatIps.delete(key);
    await this.ctx.storage.put('seats', this.seats);
    await this.ban(key, seat.member);
    this.broadcast({ t: 'kicked', who: memberOf(seat.member), by: me });
    this.broadcast(this.membersMessage());
    this.sendBans();
  }

  private async unban(ws: WebSocket, banId: string): Promise<void> {
    if (!this.isHost(ws)) {
      this.sendTo(ws, { t: 'error', code: 'not_host' });
      return;
    }
    const entry = Object.entries(this.bans).find(([, ban]) => ban.id === banId);
    if (!entry) return;
    delete this.bans[entry[0]];
    await this.ctx.storage.put('bans', this.bans);
    this.sendBans();
  }

  /** Yasaklılar listesini yöneticiye (onun bütün bağlantılarına) yollar. */
  private sendBans(except?: WebSocket): void {
    const hostId = this.hostId(except);
    const people = this.joined(except);
    const host = people.find((a) => a.id === hostId);
    if (!host) return;
    const message: ServerMessage = { t: 'bans', bans: Object.values(this.bans) };
    for (const ws of this.openSockets(except)) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a?.name && keyOf(a) === keyOf(host)) this.sendTo(ws, message);
    }
  }

  /**
   * Card APP18: these members' video is still loading while the room plays on without them, or is there again. Nobody
   * steps back more than once in `SLOW_GAP_MS`, however often their phone says so.
   */
  private markSlow(ids: readonly string[], on: boolean): void {
    const now = Date.now();
    let changed = false;
    for (const ws of this.openSockets()) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (!a?.name || !ids.includes(a.id) || (a.slow === true) === on || (on && now - (this.slowAt.get(a.id) ?? 0) < SLOW_GAP_MS)) continue;
      if (on) a.slow = true;
      else delete a.slow;
      this.slowAt.set(a.id, now);
      ws.serializeAttachment(a);
      changed = true;
    }
    if (changed) this.broadcast(this.membersMessage());
  }

  /**
   * "Herkes hazır": takılan biri varsa odayı durdurur, herkes hazır olunca ya da
   * süre dolunca devam ettirir (kararlar WaitTracker'da).
   */
  private async evaluateWait(): Promise<void> {
    const now = Date.now();
    const state = this.room.state;
    // APP3: nobody waits for an away person, and one present person with away ones counts as alone.
    const joined = this.present();
    const present = new Set(joined.map((a) => a.id));
    // Tek kişiyken (aynı tarayıcının birden çok sekmesi de tek kişi) bekleme yok: kişi kendi yüklemesi
    // yüzünden odayı kendine durdurmasın. Senkron özellikleri 2+ kişiyle anlamlı.
    const people = new Set(joined.map((a) => a.cid ?? a.id)).size;
    const held = this.waits.waiting;
    const decision = this.waits.decide(now, this.settings.waitForAll && people >= 2, !state.paused && state.item !== null, present);

    if (decision.kind === 'start') {
      this.statsTick();
      // Card SH1 (2): a wait in a video's first seconds holds it at 0:00, so nobody loses the start.
      this.room = { ...this.room, state: { ...noIdle(state), paused: true, position: waitPausePosition(state, now), updatedAt: now } };
      await this.ctx.storage.put('room', this.room);
      this.broadcast({ t: 'state', state: this.room.state, action: 'pause', by: SYSTEM });
      this.broadcast({ t: 'waiting', ids: decision.ids });
      // Süre dolunca beklenenler olmadan devam etmek için tekrar bak.
      if (this.waitTimer !== null) clearTimeout(this.waitTimer);
      // The alarm covers this too; the timer is there because live alarms were seen running late right after a deploy.
      // CF-6: never a floating promise.
      this.waitTimer = setTimeout(() => this.evaluateWait().catch((error: unknown) => logError('room: wait timer', error)), WAIT_MAX_MS + 50);
    } else if (decision.kind === 'update') {
      this.broadcast({ t: 'waiting', ids: decision.ids });
    } else if (decision.kind === 'resume') {
      if (this.waitTimer !== null) clearTimeout(this.waitTimer);
      this.waitTimer = null;
      if (state.paused && state.item !== null) {
        this.statsTick();
        this.room = { ...this.room, state: { ...noIdle(state), paused: false, updatedAt: now } };
        await this.ctx.storage.put('room', this.room);
        this.broadcast({ t: 'state', state: this.room.state, action: 'play', by: SYSTEM });
      }
      this.broadcast({ t: 'waiting', ids: [] });
      if (decision.timedOut) this.markSlow(held, true);
      this.rememberWaitCooldowns();
    }
    if (decision.kind === 'start' || decision.kind === 'resume') {
      await this.saveWaits();
      await this.scheduleAlarm();
    }
  }

  /** Bir oynatma/sıra komutunu uygular, kaydeder ve değişenleri herkese yollar. */
  private async apply(ws: WebSocket, me: Member, action: RoomAction): Promise<void> {
    const update = applyRoomAction(this.room, action, Date.now());
    if (update.error) this.sendTo(ws, { t: 'error', code: update.error });
    if (update.stateAction === null && !update.queueChanged) return;

    // Biri elle oynattı/durdurdu/sardı: otomatik bekleme iptal, o ne dediyse o.
    const held = this.waits.waiting;
    const waited = update.stateAction !== null && this.waits.cancel();
    if (waited) {
      if (this.waitTimer !== null) clearTimeout(this.waitTimer);
      this.waitTimer = null;
      this.broadcast({ t: 'waiting', ids: [] });
      await this.saveWaits();
      await this.scheduleAlarm();
    }

    const before = this.room.state;
    // APP16: "Start now": I no longer wait for my friend.
    if (before.hold?.why === 'friend' && update.stateAction === 'play') await this.setExpecting(null);
    this.statsTick();
    this.room = update.data;
    // The room stood still only for whoever loads. A jump or another speed does not say "stand still": it goes on from there
    // (before, it stayed paused until somebody pressed play).
    if (waited && (update.stateAction === 'seek' || update.stateAction === 'rate') && this.room.state.paused) {
      this.room = { ...this.room, state: { ...this.room.state, paused: false, updatedAt: Date.now() } };
      this.markSlow(held, true);
    }
    // ROOM-IDLE: a play, pause, seek or new item ends the room's own idle pause ("▶ Continue" goes).
    if (update.stateAction !== null && this.room.state.idle) {
      const { idle: _idle, ...state } = this.room.state;
      this.room = { ...this.room, state };
    }
    // ROOM-IDLE: the room starts or stops playing: its alarm checks for silent connections only while it plays.
    if (update.stateAction !== null && this.playing() !== (!!before.item && !before.paused)) await this.scheduleAlarm();
    const actor = ws.deserializeAttachment() as Attachment | null;
    if (update.stateAction !== null && actor && !update.queueEnded) this.stats.action(keyOf(actor), me, update.stateAction);
    if (update.queueEnded && this.room.state.item) {
      this.endedItem = { id: this.room.state.item.id, position: this.room.state.position };
      await this.ctx.storage.put('endedItem', this.endedItem);
    }
    const opened = this.room.state.item;
    if (opened && opened.id !== before.item?.id) {
      this.stats.video(opened.id, opened.title);
      // Card SH2: a feed never brings back what this room has played.
      if (opened.media.kind === 'youtube') {
        this.feedMemory = rememberPlayed(this.feedMemory, opened.media.id, Date.now());
        await this.ctx.storage.put('feedMemory', this.feedMemory);
      }
      // YouTube 2x'ten hızlı oynatmaz, TikTok hep 1×: önceki videodan kalan yüksek hız düşürülür.
      const max = maxRateFor(opened.media);
      if (this.room.state.rate > max) this.room = { ...this.room, state: { ...this.room.state, rate: max } };
    }
    if (before.item && before.item.id !== this.room.state.item?.id) {
      // "Bir önceki" listesi: geri dönülen listeden çıkar, geçilen listeye girer.
      if (action.t === 'prev') this.played.pop();
      else this.played = [...this.played.filter((p) => p.id !== before.item!.id), before.item].slice(-MAX_PLAYED);
      await this.ctx.storage.put('played', this.played);
    }
    let resumed: number | undefined;
    let restoredPins = false;
    const now = Date.now();
    if (this.settings.saved && before.item?.id !== this.room.state.item?.id) {
      // "Sıradaki" ile geçilen video bitmiş (ya da atlanmış) sayılır: baştan başlasın.
      // QA6 (3): so is one that played to its end and still stands there (a finished film used to reopen on its last
      // frame, and the host got "rate it together?" at once).
      const ended = this.endedItem;
      const finished = !!before.item && !!ended && ended.id === before.item.id && before.paused && before.position >= ended.position - 1;
      if (before.item && (action.t === 'next' || finished)) delete this.history[titleKey(before.item.media)];
      else if (before.item) this.remember(before.item, expectedPosition(before, now));
      const item = this.room.state.item;
      const saved = item ? this.history[titleKey(item.media)] : undefined;
      if (item && saved) {
        // Baştan 15 sn'den azsa baştan başlamak daha doğal.
        if (saved.position > 15) {
          resumed = saved.position;
          this.room = { ...this.room, state: { ...this.room.state, position: saved.position, updatedAt: now } };
        }
        if (saved.pins.length) {
          this.pins = { itemId: item.id, list: saved.pins.map((p) => ({ ...p })) };
          restoredPins = true;
        }
      }
      await this.ctx.storage.put('history', this.history);
    }
    // APP16: only a video somebody chooses waits for a friend, not the next one of a list.
    await this.countdown(now, resumed !== undefined, action.t === 'load' || action.t === 'enqueue' ? me : null);
    await this.ctx.storage.put('room', this.room);
    await this.saveStats();
    if (update.queueChanged) {
      // Sıradan çıkanların oyları unutulur.
      const ids = new Set(this.room.queue.map((q) => q.id));
      for (const id of Object.keys(this.voters)) if (!ids.has(id)) delete this.voters[id];
      await this.ctx.storage.put('voters', this.voters);
      this.broadcast({
        t: 'queue',
        queue: this.room.queue,
        change: update.change ? { ...update.change, by: me } : null,
      });
    }
    if (update.stateAction !== null) {
      // Card QA6 (1): the queue ran out at the video's end: nobody paused, the room stopped by itself (no "X paused").
      const by = update.queueEnded ? SYSTEM : me;
      this.broadcast({ t: 'state', state: this.room.state, action: update.stateAction, by, ...(resumed !== undefined ? { resumed } : {}), ...(update.queueEnded ? { ended: true as const } : {}) });
    }
    // Pinler video mesajından sonra gitsin (istemci yeni videoda pin listesini sıfırlıyor).
    if (restoredPins) await this.savePins();
    await this.songAhead(ws, me);
  }

  /**
   * Card MUS3: the song that plays next is found on YouTube ahead of time, one song at a time: the first song still to
   * find in the queue, unless a playable item comes before it. A song nothing was found for is passed by; one stopped by
   * the cap or the quota stops the list there (the rest would stop too). When nothing plays, the found song starts.
   */
  private async songAhead(ws: WebSocket, me: Member): Promise<void> {
    if (this.room.state.item === null) {
      const ready = this.room.queue.find((q) => !toFind(q));
      if (ready) return this.apply(ws, me, { t: 'jump', id: ready.id });
    }
    for (const item of this.room.queue) {
      if (!toFind(item)) return;
      const miss = item.song?.miss;
      if (miss === 'cap' || miss === 'quota' || miss === 'off' || miss === 'busy') return;
      if (miss) continue;
      await this.findSong(ws, me, item);
      return;
    }
  }

  /** Card MUS3: looks one song up and puts the answer on its item: found (now a YouTube video) or why not. */
  private async findSong(ws: WebSocket, me: Member, item: QueueItem): Promise<void> {
    const song = item.song;
    if (!song || this.songBusy.has(item.id)) return;
    this.songBusy.add(item.id);
    try {
      const finding = replaceItem(this.room, { ...item, song: { q: song.q, ...(song.len ? { len: song.len } : {}), finding: true } });
      if (finding) {
        this.room = finding;
        this.broadcast({ t: 'queue', queue: this.room.queue, change: null });
      }
      const answer = await this.songHitsFor(ws, song);
      const now = this.room.queue.find((q) => q.id === item.id);
      if (!now) return;
      const base = { q: song.q, ...(song.len ? { len: song.len } : {}) };
      const hit = 'hits' in answer ? answer.hits[0] : undefined;
      // Card YT-SONG30: the title's age is the search's, so `freshenTitles` drops it 30 days after YouTube answered.
      const next: QueueItem = hit && 'at' in answer
        ? { ...now, media: { kind: 'youtube', id: hit.id }, title: cleanTitle(hit.title), titleAt: answer.at, song: { ...base, pick: 0 } }
        : { ...now, song: { ...base, miss: 'miss' in answer ? answer.miss : 'none' } };
      const room = replaceItem(this.room, next);
      if (!room) return;
      this.room = room;
      await this.ctx.storage.put('room', this.room);
      this.broadcast({ t: 'queue', queue: this.room.queue, change: null });
    } finally {
      this.songBusy.delete(item.id);
    }
    await this.songAhead(ws, me);
  }

  /** Card MUS3: a song's ranked results: this room's own memory, then the shared cache, then (cap allowing) a search. */
  private async songHitsFor(ws: WebSocket, song: QueueSong): Promise<SongAnswer> {
    const key = songKey(song.q);
    const now = Date.now();
    const mine = this.songHits[key];
    if (mine && now - mine.at <= TITLE_MAX_AGE_MS) return { hits: mine.hits, searched: false, at: mine.at };
    const day = new Date(now).toISOString().slice(0, 10);
    if (this.songDay.day !== day) this.songDay = { day, n: 0 };
    const a = ws.deserializeAttachment() as Attachment | null;
    const ip = a?.ip ?? (a ? keyOf(a) : 'room');
    const fake = !this.env.YOUTUBE_API_KEY && (this.lab ||= await labRemembered(this.ctx.storage, this.env));
    const answer = await youtubeSong(this.env, this.origin, song, ip, this.songDay.n < SONG_DAY_CAP, fake);
    if ('hits' in answer) {
      if (answer.searched) {
        this.songDay = { day: this.songDay.day, n: this.songDay.n + 1 };
        await this.ctx.storage.put('songDay', this.songDay);
      }
      this.songHits = { ...freshSongMemory(this.songHits, now) };
      const keys = Object.keys(this.songHits);
      if (keys.length >= 120) delete this.songHits[keys[0]!];
      // Card YT-SONG30: the time YouTube answered (a copy from the shared cache keeps its own), never the copy's time.
      this.songHits[key] = { at: answer.at, hits: answer.hits };
      await this.ctx.storage.put('songHits', this.songHits);
      await this.scheduleAlarm();
    }
    return answer;
  }

  /**
   * Card MUS3: `find` looks for a song still to find again (after the cap, the quota or no result); `other` ("Wrong
   * song?") puts the search's next result in its place: a queued song changes in place, the playing one starts again
   * from 0:00 with the other video. After the last result it says so (`song_last`).
   */
  private async songOp(ws: WebSocket, me: Member, id: string, op: 'find' | 'other'): Promise<void> {
    const playing = this.room.state.item?.id === id ? this.room.state.item : null;
    const item = playing ?? this.room.queue.find((q) => q.id === id);
    if (!item?.song) return;
    if (op === 'find') {
      if (!toFind(item)) return;
      return this.findSong(ws, me, { ...item, song: { q: item.song.q, ...(item.song.len ? { len: item.song.len } : {}) } });
    }
    if (toFind(item)) return;
    const answer = await this.songHitsFor(ws, item.song);
    if (!('hits' in answer)) return this.sendTo(ws, { t: 'error', code: 'song_last' });
    const pick = (item.song.pick ?? 0) + 1;
    const hit = answer.hits[pick];
    if (!hit) return this.sendTo(ws, { t: 'error', code: 'song_last' });
    const changed: QueueItem = { ...item, media: { kind: 'youtube', id: hit.id }, title: cleanTitle(hit.title), titleAt: answer.at, song: { ...item.song, pick } };
    if (playing) {
      // Another video: a new item id, so every page loads it (the wrong one is not kept as "previous").
      await this.apply(ws, me, { t: 'load', item: { ...changed, id: newId() } });
      this.played = this.played.filter((p) => p.id !== item.id);
      await this.ctx.storage.put('played', this.played);
      return;
    }
    const room = replaceItem(this.room, changed);
    if (!room) return;
    this.room = room;
    await this.ctx.storage.put('room', this.room);
    this.broadcast({ t: 'queue', queue: this.room.queue, change: null });
  }

  /**
   * Card SH1 (2): a Short's lead-in ends early once every viewer's player is primed (loaded, holding at 0:00):
   * the start moves to SHORT_START_MARGIN_MS from now, never later than the lead-in's own cap. TVs are not waited for.
   */
  private async primed(memberId: string, itemId: string): Promise<void> {
    const lead = this.lead;
    const state = this.room.state;
    const now = Date.now();
    if (!lead || lead.itemId !== itemId || state.item?.id !== itemId || state.paused) return;
    // Card VS1: alone the start only has to reach me: at once. Card VS2: so a prime that ends just before the lead-in's
    // cap still starts it now (it used to be ignored inside the last SHORT_START_MARGIN_MS: ~0.2 s lost per Short).
    const alone = new Set(this.present().filter((a) => !a.tv).map((a) => keyOf(a))).size < 2;
    const margin = lead.margin ?? (alone ? 0 : SHORT_START_MARGIN_MS);
    if (state.updatedAt <= now + margin) return void (this.lead = null);
    lead.primed.add(memberId);
    if (!this.present().filter((a) => !a.tv).every((a) => lead.primed.has(a.id))) return;
    this.lead = null;
    this.room = { ...this.room, state: { ...state, updatedAt: now + margin } };
    await this.ctx.storage.put('room', this.room);
    this.broadcast({ t: 'state', state: this.room.state, action: 'play', by: SYSTEM });
  }

  /**
   * "3-2-1, together" (0.9.93.2, owner): the first time an item starts playing from its beginning, with two or more
   * people (by browser, TVs aside), it starts COUNTDOWN_MS later for everyone: `updatedAt` lies ahead, the engines hold
   * the player at the start until then (it buffers meanwhile) and every page shows the countdown. Not for Shorts /
   * TikTok / film pages / the sync test (`countdownMedia`), a video that resumes where it was left, or when the host
   * turned it off. Each item gets it once (`counted`).
   */
  private async countdown(now: number, resumed: boolean, chooser: Member | null): Promise<void> {
    const state = this.room.state;
    const item = state.item;
    if (!item || state.paused || item.id === this.counted) return;
    this.counted = item.id;
    await this.ctx.storage.put('counted', item.id);
    if (resumed || expectedPosition(state, now) > 1) return;
    // Card SH1 (2): a Short has no countdown, but a short silent lead-in: everyone has it loaded and starts at 0:00.
    if (isShortMedia(item.media)) {
      this.room = { ...this.room, state: { ...state, position: 0, updatedAt: now + SHORT_LEAD_MS } };
      this.lead = { itemId: item.id, primed: new Set() };
      return;
    }
    if (!countdownMedia(item.media)) return;
    const people = new Set(this.present().filter((a) => !a.tv).map((a) => keyOf(a)));
    // Card VS1: alone, a silent lead-in instead: the room's clock starts when my player has loaded (primed), not while
    // it is still loading (which used to make it seek ahead and load twice).
    if (people.size < 2) {
      // Card APP16: my friend is on the way: the video stands at its start until they are in (`settleHold`).
      if (chooser && this.settings.countdown !== false && this.settings.startsAt === undefined && (this.expecting ?? 0) > now) {
        this.room = { ...this.room, state: { ...state, paused: true, position: 0, updatedAt: now, hold: { why: 'friend', by: chooser.name, ...(chooser.pk ? { pk: chooser.pk } : {}) } } };
        return;
      }
      this.room = { ...this.room, state: { ...state, position: Math.max(0, expectedPosition(state, now)), updatedAt: now + START_LEAD_MS } };
      this.lead = { itemId: item.id, primed: new Set() };
      return;
    }
    if (this.settings.countdown === false) return;
    this.room = { ...this.room, state: { ...state, position: Math.max(0, expectedPosition(state, now)), updatedAt: now + COUNTDOWN_MS } };
  }

  /**
   * Sıradaki bir öğeye oy ver / geri al. Sıra oya göre (çok olan önde) yeniden dizilir; eşit
   * oydakiler eklenme sırasını korur. Sıradakine geçişte en çok oy alan oynar.
   */
  private async vote(key: string, itemId: string, up: boolean): Promise<void> {
    if (!this.room.queue.some((q) => q.id === itemId)) return;
    // Only people in the room count, at most `MAX_MEMBERS` per item (security review 2, M1: the list used to grow
    // without a cap until the storage value limit froze the queue).
    const present = new Set(this.inside().map((a) => keyOf(a)));
    const before = this.voters[itemId] ?? [];
    const list = new Set(before.filter((k) => present.has(k)));
    if (up) list.add(key);
    else list.delete(key);
    const after = [...list].slice(-MAX_MEMBERS);
    // SEC8-2 (review 8, R8-2): a vote that changes nothing writes nothing and sends nobody the queue (~239 KB full).
    if (after.length === before.length && after.every((k, i) => k === before[i])) return;
    // …and a real change (a toggle) goes out at most once a second per person.
    if (!this.voteLimit.allow(key)) return;
    this.voters[itemId] = after;
    const order = new Map(this.room.queue.map((q, i) => [q.id, i]));
    const queue = this.room.queue
      .map((q) => ({ ...q, votes: this.voters[q.id]?.length ?? 0 }))
      .sort((a, b) => b.votes - a.votes || order.get(a.id)! - order.get(b.id)!);
    this.room = { ...this.room, queue };
    await this.ctx.storage.put({ room: this.room, voters: this.voters });
    this.broadcast({ t: 'queue', queue: this.room.queue, change: null });
  }

  /**
   * Card Y2 (YouTube Developer Policies: non-authorized data at most 30 days): drops stored YouTube titles older than
   * 30 days (or of unknown age) from the room, the recently played list and saved recaps, then looks the playing item's
   * and the next few queued items' titles up again. Runs when someone joins; a room nobody joins keeps nothing visible.
   */
  private async freshenTitles(): Promise<void> {
    const now = Date.now();
    const room = freshRoom(this.room, now);
    const played = this.played.map((p) => freshItem(p, now));
    const playedChanged = played.some((p, i) => p !== this.played[i]);
    const recaps = this.recaps.map((r) => (now - r.to > TITLE_MAX_AGE_MS && r.titles.length ? { ...r, titles: [] } : r));
    const recapsChanged = recaps.some((r, i) => r !== this.recaps[i]);
    if (room !== this.room) {
      this.room = room;
      await this.ctx.storage.put('room', this.room);
    }
    if (playedChanged) {
      this.played = played;
      await this.ctx.storage.put('played', this.played);
    }
    if (recapsChanged) {
      this.recaps = recaps;
      await this.ctx.storage.put('recaps', this.recaps);
    }
    for (const [key, value] of this.titles) if (now - value.at > TITLE_MAX_AGE_MS) this.titles.delete(key);
    await this.pruneSongMemory(now);
    const refill = [this.room.state.item, ...this.room.queue.slice(0, 10)].filter((i): i is QueueItem => !!i && i.media.kind === 'youtube' && i.title === null);
    for (const item of refill) void this.fillTitle(item);
  }

  /**
   * Card YT-SONG30 (III.E.4.d): drops the song memory's entries YouTube answered more than 30 days ago, from memory and
   * storage. Runs from the alarm (`scheduleAlarm` wakes the room when the oldest entry turns 30 days, so a saved room
   * nobody uses keeps nothing older) and when someone joins (`freshenTitles`).
   */
  private async pruneSongMemory(now: number): Promise<void> {
    const fresh = freshSongMemory(this.songHits, now);
    if (fresh === this.songHits) return;
    this.songHits = fresh;
    if (Object.keys(fresh).length) await this.ctx.storage.put('songHits', fresh);
    else await this.ctx.storage.delete('songHits');
  }

  private makeItem(media: Media, me: Member, givenTitle: string | null): QueueItem {
    const cached = this.titles.get(titleKey(media));
    if (givenTitle !== null) return { id: newId(), media, title: withHost(media, givenTitle), by: me.name };
    if (cached && Date.now() - cached.at <= TITLE_MAX_AGE_MS) return { id: newId(), media, title: cached.title, titleAt: cached.at, by: me.name };
    return { id: newId(), media, title: null, by: me.name };
  }

  /** Başlığı bulur, odadaki öğeye yazar ve herkese bildirir. */
  private async fillTitle(item: QueueItem): Promise<void> {
    const key = titleKey(item.media);
    const cached = this.titles.get(key);
    const fresh = cached && Date.now() - cached.at <= TITLE_MAX_AGE_MS ? cached : null;
    if (fresh && item.title === fresh.title) return;
    const title = fresh?.title ?? (await resolveTitle(item.media));
    // Card Y3: a YouTube title lookup that reached YouTube's oEmbed counts for the quota form (0 units).
    if (!fresh && item.media.kind === 'youtube') void recordUsage(this.env, 'oembed', { oembed: 1 });
    // Bulunamadıysa hatırlama: geçici bir ağ sorunu olabilir, bir dahaki sefere tekrar denensin.
    if (title === null) return;
    const at = fresh?.at ?? Date.now();
    if (!fresh) {
      if (this.titles.size > 500) this.titles.clear();
      this.titles.set(key, { title, at });
    }
    // Beklerken oda değişmiş olabilir; güncel duruma uygula.
    const next = setItemTitle(this.room, item.id, title, at);
    if (next === null) return;
    this.room = next;
    await this.ctx.storage.put('room', this.room);
    this.stats.title(item.id, title);
    await this.saveStats();
    this.broadcast({ t: 'title', itemId: item.id, title });
  }

  /**
   * R13: a private message goes to the person's own connections (not their TV) and back to mine; never into the
   * room's history, the recap or anyone else's socket.
   */
  private async sendPrivate(ws: WebSocket, me: Member, toId: string, text: string): Promise<void> {
    // R16: by person (browser + name), so another name in the same browser is someone else, not myself.
    const mine = (ws.deserializeAttachment() as Attachment).pk;
    const target = this.joined().find((a) => a.id === toId && !a.tv);
    if (!target || !mine || target.pk === mine) {
      this.sendTo(ws, { t: 'error', code: 'private_gone' });
      return;
    }
    const theirs = target.pk;
    const message: ChatMessage = { id: newId(), text, by: me, at: Date.now(), to: memberOf(target) };
    // MSG1: only who sent it and the two person keys are kept (never the text), so the sender can delete it.
    await this.chatOwners.add(message.id, { k: await this.ownerTag(ws.deserializeAttachment() as Attachment), p: [mine, theirs ?? ''] });
    for (const socket of this.openSockets()) {
      const a = socket.deserializeAttachment() as Attachment | null;
      if (!a?.name || a.tv || a.knock) continue;
      if (a.pk === mine || a.pk === theirs) this.sendTo(socket, { t: 'chat', message });
    }
  }

  /**
   * Card MSG1: "Delete for everyone". The sender may delete their message, the (acting) host anyone's in the room's
   * chat (not a private one). The text and image leave the stored history (the message is replaced, not hidden) and
   * everyone gets the line that stands in its place; a private one goes only to its two people.
   */
  private async deleteChat(ws: WebSocket, attachment: Attachment, me: Member, id: string): Promise<void> {
    if (!this.chatDeleteLimit.allow(me.id)) return this.sendTo(ws, { t: 'error', code: 'rate_limited' });
    const owner = this.chatOwners.get(id);
    const tag = await this.ownerTag(attachment);
    if (owner?.p) {
      if (owner.k !== tag) return this.sendTo(ws, { t: 'error', code: 'not_host' });
      // Private messages are never stored: the clients merge this line into the bubble they hold.
      const line: ChatMessage = { id, text: '', by: me, at: Date.now(), deleted: { by: me } };
      for (const socket of this.openSockets()) {
        const a = socket.deserializeAttachment() as Attachment | null;
        if (!a?.name || a.tv || a.knock) continue;
        if (a.pk && owner.p.includes(a.pk)) this.sendTo(socket, { t: 'chat-deleted', message: line });
      }
      return;
    }
    const isHost = this.isHost(ws);
    let refused = false;
    const old = await this.chatStore.replace(id, (m) => {
      if (m.deleted || !canDeleteChat(owner, tag, isHost, true)) {
        refused = !m.deleted;
        return m;
      }
      return deletedChat(m, me);
    });
    if (refused) return this.sendTo(ws, { t: 'error', code: 'not_host' });
    if (!old || old.deleted) return;
    this.broadcast({ t: 'chat-deleted', message: deletedChat(old, me) });
    if (old.image) await this.pruneChatImages();
  }

  /**
   * Card CHAT1: my reaction on a room chat message, added or taken back. Only messages in the newest two pages, not
   * deleted (private messages are never stored, so they can't get one); a custom emoji must be in the room. Everyone
   * gets the new counts, each with their own `me`.
   */
  private async reactToChat(ws: WebSocket, attachment: Attachment, message: Extract<ClientMessage, { t: 'chat-react' }>): Promise<void> {
    if (!this.chatReactLimit.allow(keyOf(attachment))) return this.sendTo(ws, { t: 'error', code: 'rate_limited' });
    const target = this.chatStore.recent.find((m) => m.id === message.id);
    if (!target || target.deleted) return;
    if (message.sticker !== undefined && !this.stickers.has(message.sticker)) return;
    if (!(await this.chatReacts.toggle(message.id, reactKind(message), await this.ownerTag(attachment)))) return;
    await this.broadcastReacts([message.id]);
  }

  /** CHAT1: the reactions of these messages to one connection (only those that have some). */
  private async sendReacts(ws: WebSocket, ids: string[]): Promise<void> {
    const attachment = ws.deserializeAttachment() as Attachment | null;
    if (!attachment?.name) return;
    const list = this.chatReacts.views(ids, await this.ownerTag(attachment));
    if (list.length) this.sendTo(ws, { t: 'chat-reacts', list });
  }

  /** CHAT1: these messages' reactions to everyone, each connection with its own `me` (an empty list: none left). */
  private async broadcastReacts(ids: string[]): Promise<void> {
    const tags = new Map<string, string>();
    for (const socket of this.openSockets()) {
      const a = socket.deserializeAttachment() as Attachment | null;
      if (!a?.name) continue;
      const key = keyOf(a);
      let tag = tags.get(key);
      if (!tag) tags.set(key, (tag = await this.ownerTag(a)));
      this.sendTo(socket, { t: 'chat-reacts', list: ids.map((id) => this.chatReacts.view(id, tag!)) });
    }
  }

  /** CHAT1: a custom emoji left the room: its reactions go, and the messages that had it are sent again. */
  private async stickerReactsGone(id: string): Promise<void> {
    const changed = await this.chatReacts.dropKind(reactKind({ sticker: id }));
    if (changed.length) await this.broadcastReacts(changed);
  }

  /** The room's random salt for person keys and owner tags (made once, kept in storage). */
  private async salt(): Promise<string> {
    this.personSalt ??= (await this.ctx.storage.get<string>('personSalt')) ?? null;
    if (!this.personSalt) {
      this.personSalt = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
      await this.ctx.storage.put('personSalt', this.personSalt);
    }
    return this.personSalt;
  }

  /** MSG1: a short tag of the browser key (salted like `personKeyFor`, without the name: a rename keeps my messages). */
  private async ownerTag(attachment: Attachment): Promise<string> {
    await this.salt();
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${this.personSalt}|owner|${keyOf(attachment)}`));
    return [...new Uint8Array(digest).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  private async addChat(message: ChatMessage): Promise<void> {
    await this.chatStore.add(message);
    this.broadcast({ t: 'chat', message });
    if (message.image || this.chatImages.size) await this.pruneChatImages();
  }

  /**
   * Card QA27a: the same browser is back within SEAT_GRACE_MS. With the same member id (the tab's handover) it keeps
   * its old place in the room (joinedAt), so the member list others get is unchanged and their chat shows nothing.
   */
  private async takeSeat(ws: WebSocket, attachment: Attachment): Promise<void> {
    const key = keyOf(attachment);
    const seat = this.seats[key];
    if (!seat) return;
    delete this.seats[key];
    this.seatIps.delete(key);
    await this.ctx.storage.put('seats', this.seats);
    if (seat.member.id === attachment.id && seat.member.joinedAt !== undefined) {
      attachment.joinedAt = seat.member.joinedAt;
      ws.serializeAttachment(attachment);
    }
  }

  /**
   * Card QA27a: holds the seat of someone whose last connection just closed like a reload (see SEAT_GRACE_MS). Card
   * APP3: or because their app went out of sight (AWAY_SEAT_MS). Answers which seat they got.
   */
  private async holdSeat(leaving: WebSocket, attachment: Attachment, kind: SeatKind): Promise<SeatKind | null> {
    const key = keyOf(attachment);
    if (!attachment.name || attachment.tv || !attachment.cid || this.bans[key]) return null;
    if (this.joined(leaving).some((a) => keyOf(a) === key)) return null;
    // What only lives with a connection (voice, a stream, a table, an ad break) is not held; the address hash never
    // goes to storage.
    const { voice: _v, live: _l, watching: _w, table: _t, ad: _a, slow: _s, ip, ...rest } = attachment;
    const held = kind === 'away' && (key === this.hostKey || this.awaySeatFree(leaving, ip)) ? 'away' : 'reload';
    const member: Joined = { ...rest, name: attachment.name };
    if (held === 'away') {
      member.away = true;
      if (ip) this.seatIps.set(key, ip);
    }
    this.seats[key] = { member, until: Date.now() + (held === 'reload' ? SEAT_GRACE_MS : this.labAwayFast ? LAB_AWAY_SEAT_MS : AWAY_SEAT_MS) };
    await this.ctx.storage.put('seats', this.seats);
    await this.scheduleAlarm();
    return held;
  }

  /**
   * Card APP3: is there room for one more long seat? Seats and people together stay within a full room, and one address
   * can't fill the list with people who "locked their phone" (the same limit as for open connections; a seat whose
   * address the object forgot while it slept counts for every address). Past either, the seat is an ordinary reload's.
   * The host's own seat is always free: losing it would cost them the room.
   */
  private awaySeatFree(leaving: WebSocket, ip: string | undefined): boolean {
    if (this.joined(leaving).length + Object.keys(this.seats).length >= MAX_MEMBERS) return false;
    if (!ip) return true;
    const open = this.joined(leaving).filter((a) => a.ip === ip).length;
    const seats = Object.entries(this.seats).filter(([key, s]) => s.member.away && (this.seatIps.get(key) ?? ip) === ip).length;
    return open + seats < limitOf(this.env, 'ROOM_IP_CONNECTIONS');
  }

  /** Card QA27a: seats nobody came back for are let go; everyone then sees the normal leave (and host) change. */
  private async releaseSeats(now: number): Promise<void> {
    let released = false;
    for (const [key, seat] of Object.entries(this.seats)) {
      if (seat.until > now) continue;
      delete this.seats[key];
      this.seatIps.delete(key);
      released = true;
      // APP3: an away host has been gone since now, not since they locked their phone (see `settleHost`).
      if (key === this.hostKey && this.hostGoneAt === null && !this.joined().some((a) => keyOf(a) === key)) await this.setHostGone(now);
    }
    if (!released) return;
    await this.ctx.storage.put('seats', this.seats);
    if (this.settleRate()) await this.saveFilmRate();
    await this.settleBoth();
    this.broadcast(this.membersMessage());
    this.sendBans();
    if (this.settings.knock || this.knockers().length) this.sendKnocks();
  }

  /** Joined people plus the seats held for those reloading (not counted twice). */
  private seated(except?: WebSocket): Joined[] {
    const people = this.joined(except);
    const here = new Set(people.map((a) => keyOf(a)));
    for (const [key, seat] of Object.entries(this.seats)) if (!here.has(key)) people.push(seat.member);
    return people;
  }

  /**
   * Card APP3: the people who are here with their eyes on the room: connected and not away. Host, "everyone ready", the
   * start of a Short, the feed and the idle pause ask this; `joined` (connected) and `seated` (connected or a seat
   * held) are for the member list, voice and the like.
   */
  private present(except?: WebSocket): Joined[] {
    return this.joined(except).filter((a) => !a.away);
  }

  /**
   * Card APP3: who the room counts as its people: connected, or away with the connection closed. Someone whose page just
   * closed (a reload's seat, 10 s) is not among them: votes and the invite ticket never counted them.
   */
  private inside(): Joined[] {
    return [...this.joined(), ...Object.values(this.seats).map((s) => s.member).filter((m) => m.away)];
  }

  /** Card APP3: a connection of someone neither away nor waiting at the door (one still saying hello counts, as always). */
  private someoneHere(except?: WebSocket): boolean {
    return this.openSockets(except).some((s) => {
      const a = s.deserializeAttachment() as Attachment | null;
      return !a?.away && !(a?.knock && !a.name);
    });
  }

  /**
   * Card FR1: everyone still here has answered: the results come out by themselves. Asked after every answer and when
   * someone leaves or goes away (APP3); a page that is just reloading still counts as here. True when they came out now.
   */
  private settleRate(leaving?: WebSocket): boolean {
    const poll = this.liveFilmRate();
    if (!poll || poll.pub.results || !Object.keys(poll.answers).length) return false;
    const here = new Set(this.seated(leaving).filter((a) => !a.away).map((a) => keyOf(a)));
    if (!here.size || poll.expect.some((k) => !poll.answers[k] && here.has(k))) return false;
    poll.pub.results = tallyRate(Object.values(poll.answers), poll.pub.people);
    return true;
  }

  /** Card APP3: the app went out of sight with its connection open (in voice), or is back. */
  private async setAway(ws: WebSocket, attachment: Attachment, on: boolean): Promise<void> {
    if ((attachment.away === true) === on || attachment.tv) return;
    // The minutes so far count with the people who were watching until now.
    this.statsTick();
    if (on) {
      attachment.away = true;
      this.lastLeftAt = Date.now();
      // Not `remove`: their "don't make the room wait again" stays with them.
      this.waits.setReady(attachment.id, true);
    } else delete attachment.away;
    ws.serializeAttachment(attachment);
    if (!on) {
      await this.someoneBack();
      await this.settleHold();
    }
    await this.handFeed();
    this.broadcast(this.membersMessage());
    this.sendBans();
    if (this.settings.knock || this.knockers().length) this.sendKnocks();
    if (this.waits.waitingSince !== null) await this.evaluateWait();
    await this.saveWaits();
    if (this.settleRate()) await this.saveFilmRate();
    await this.settleBoth();
    await this.settleEmpty();
  }

  /** Card APP3: someone is present again after only away people: the room is paused where it was, if it was long. */
  private async someoneBack(joining?: WebSocket): Promise<void> {
    if (this.awaySince === null) return;
    await this.freezeIfLongEmpty(joining);
    this.statsTick(true);
    await this.setAwaySince(null);
  }

  /** Card APP16: the people watching (by browser, TVs and away people aside). */
  private watching(): number {
    return new Set(this.present().filter((a) => !a.tv).map((a) => keyOf(a))).size;
  }

  /** Card APP16: a video stands ready for the friend. A film time set since then counts more: the room starts at that time. */
  private waitsForFriend(): boolean {
    return this.room.state.hold?.why === 'friend' && this.settings.startsAt === undefined;
  }

  private async setExpecting(until: number | null): Promise<void> {
    if (this.expecting === until) return;
    this.expecting = until;
    if (until === null) await this.ctx.storage.delete('expecting');
    else await this.ctx.storage.put('expecting', until);
  }

  /**
   * Card APP16: somebody came in (or back from another app). With two of us here the invitation has done its work, and a
   * video that waited for the friend starts: up to FRIEND_LEAD_MS for every player to load it (`primed` makes it sooner),
   * the last COUNTDOWN_MS are the 3-2-1. A phone that never loads holds nobody up. `joining` gets the state with its welcome.
   */
  private async settleHold(joining?: WebSocket): Promise<void> {
    const state = this.room.state;
    const now = Date.now();
    const together = this.watching() >= 2;
    const hold = state.hold;
    if (together) await this.setExpecting(null);
    if (!hold || !state.paused || !state.item) return;
    if (this.waitsForFriend() && together) {
      this.statsTick();
      // With the 3-2-1 switched off there is only a moment to load.
      const counts = this.settings.countdown !== false;
      this.lead = { itemId: state.item.id, primed: new Set(), ...(counts ? { margin: COUNTDOWN_MS } : {}) };
      this.room = { ...this.room, state: { ...noIdle(state), paused: false, updatedAt: now + (counts ? FRIEND_LEAD_MS : START_LEAD_MS) } };
      await this.ctx.storage.put('room', this.room);
      this.broadcast({ t: 'state', state: this.room.state, action: 'play', by: SYSTEM }, joining);
      await this.scheduleAlarm();
      return;
    }
    // Nobody is coming any more, or whoever said "one minute" never came back: an ordinary pause.
    const over = hold.why === 'friend' ? !this.waitsForFriend() || (this.expecting ?? 0) < now : !together && now - state.updatedAt > HOLD_STALE_MS;
    if (!over) return;
    this.room = { ...this.room, state: noHold(state) };
    await this.ctx.storage.put('room', this.room);
    this.broadcast({ t: 'state', state: this.room.state, action: 'pause', by: SYSTEM }, joining);
  }

  /** The last person present left or went away: the counters close and the idle clock starts (at `since`). */
  private async settleEmpty(leaving?: WebSocket, since = Date.now()): Promise<void> {
    if (this.someoneHere(leaving)) return;
    const nobody = this.openSockets(leaving).length === 0;
    this.statsTick(false);
    if (this.awaySince === null) {
      await this.saveStats(true);
      // Kayıtlı odada son kişi çıkınca açık videonun yeri de hatırlansın.
      const state = this.room.state;
      if (this.settings.saved && state.item) {
        this.remember(state.item, expectedPosition(state, since));
        await this.ctx.storage.put('history', this.history);
      }
      if (!nobody) await this.setAwaySince(since);
    }
    if (nobody) await this.setEmptySince(Date.now());
  }

  /**
   * Card APP3: a feed whose runner is away goes on with someone present (whoever acts as host, else the person here
   * longest; never a TV). One who left for good is replaced by the tabs themselves (`shorts-feed.ts`).
   */
  private async handFeed(except?: WebSocket, joining?: WebSocket): Promise<void> {
    const feed = this.feed;
    if (!feed || !this.seated(except).some((a) => a.id === feed.by && a.away)) return;
    const here = this.present(except).filter((a) => !a.tv).sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0));
    const host = this.hostId(except);
    const next = here.find((a) => a.id === host) ?? here[0];
    if (!next) return;
    this.feed = { ...feed, by: next.id };
    await this.ctx.storage.put('feed', this.feed);
    // Someone joining reads it in their welcome.
    this.broadcast({ t: 'feed', feed: this.feed }, except ?? joining);
  }

  private async onLeave(leaving: WebSocket, seat: SeatKind | null = null): Promise<void> {
    const attachment = leaving.deserializeAttachment() as Attachment | null;
    const held = seat && attachment ? await this.holdSeat(leaving, attachment, seat) : null;
    if (attachment) {
      for (const limiter of [this.commandLimit, this.chatLimit, this.chatOlderLimit, this.chatDeleteLimit, this.rtcLimit, this.signalLimit, this.tvLimit, this.awayLimit]) limiter.forget(attachment.id);
      this.slowAt.delete(attachment.id);
      // Kişi başı tutulanlar: aynı tarayıcının başka bağlantısı kalmadıysa unutulur.
      const key = keyOf(attachment);
      if (!this.joined(leaving).some((other) => keyOf(other) === key)) {
        this.reactionLimit.forget(key);
        this.touchLimit.forget(key);
        this.homeLimit.forget(key);
        this.lastReaction.delete(key);
      }
      // Security L3: their wait cooldown stays with the person after they leave.
      const until = this.waits.cooldowns().find(([id]) => id === attachment.id)?.[1] ?? 0;
      if (until > Date.now()) this.waitCooldowns.set(keyOf(attachment), Math.max(until, this.waitCooldowns.get(keyOf(attachment)) ?? 0));
      this.waits.remove(attachment.id);
      // My TV left: my phone / computer stops showing it as connected.
      if (attachment.tv && attachment.name && !this.tvSockets(key, leaving).length) {
        for (const other of this.personSockets(key, leaving)) this.sendTo(other, { t: 'tv', op: 'present', value: false });
      }
      // Yayıncı çıktı: yayın biter, izleyiciler bırakılır.
      if (attachment.live) this.clearWatchers(leaving);
      // Yöneticinin son bağlantısı gittiyse saymaya başla (bkz. settleHost). APP3: an away host's 20 s start when the
      // seat ends (`releaseSeats`).
      if (held !== 'away' && attachment.name && key === this.hostKey && this.hostGoneAt === null && !this.joined(leaving).some((a) => keyOf(a) === key)) {
        await this.setHostGone(Date.now());
      }
    }
    // LOAD1: a connection that never joined (refused at a full room, a knocker, one that never said hello) changes
    // neither the member list nor the bans; a full room's refused reconnects used to send everyone both, each time.
    const member = !attachment || attachment.name !== null;
    if (held === 'away') await this.handFeed(leaving);
    if (member) this.broadcast(this.membersMessage(leaving), leaving);
    // R12: a knocker gave up, or the host left (those waiting learn nobody can answer now).
    if (attachment?.knock || (attachment?.name && this.knockers(leaving).length)) this.sendKnocks(leaving);
    if (attachment?.name && this.settings.knock) await this.admit24h(keyOf(attachment));
    if (attachment?.table) await this.markEmptyTables(leaving);
    // Yönetici çıktıysa geçici yönetici listeyi alsın.
    if (member) this.sendBans(leaving);
    // Beklenen kişi çıktıysa oda beklemeyi bıraksın.
    if (this.waits.waitingSince !== null) await this.evaluateWait();
    await this.saveWaits();
    if (this.settleRate(leaving)) await this.saveFilmRate();
    if (member) await this.settleBoth(leaving);
    await this.settleEmpty(leaving);
  }

  private openSockets(except?: WebSocket): WebSocket[] {
    return [...this.ctx.getWebSockets(), ...this.polls.sockets()].filter((ws) => ws !== except && ws.readyState === WebSocket.OPEN);
  }

  private joined(except?: WebSocket): Joined[] {
    const list: Joined[] = [];
    for (const ws of this.openSockets(except)) {
      const attachment = ws.deserializeAttachment() as Attachment | null;
      if (attachment?.name) list.push({ ...attachment, name: attachment.name });
    }
    return list;
  }

  /** Şu anki yöneticinin üye ID'si: asıl yönetici odadaysa o, değilse odadaki en eski kişi. */
  private hostId(except?: WebSocket): string | null {
    // Card QA27a: a held seat counts, so nobody else becomes acting host while the host reloads. Card APP3: an away
    // person never acts as host (with a seat or in voice); the real host has the role again the moment they are back.
    const people = this.seated(except).filter((a) => !a.away);
    // Yönetici birden çok sekmeyle bağlıysa ilk bağlanan sekme 👑 gösterilir (yetki hepsinde: isHost).
    let host: Joined | null = null;
    for (const a of people) if (keyOf(a) === this.hostKey && (!host || (a.joinedAt ?? 0) < (host.joinedAt ?? 0))) host = a;
    if (host) return host.id;
    let oldest: Joined | null = null;
    for (const a of people) if (!oldest || (a.joinedAt ?? 0) < (oldest.joinedAt ?? 0)) oldest = a;
    return oldest?.id ?? null;
  }

  /**
   * Bu bağlantı yöneticinin mi? Kişiye göre bakılır: yönetici aynı tarayıcıdan iki
   * sekmeyle (ör. site + eklenti) bağlıysa ikisi de yöneticidir.
   */
  private isHost(ws: WebSocket): boolean {
    const hostId = this.hostId();
    const host = this.joined().find((a) => a.id === hostId);
    const me = ws.deserializeAttachment() as Attachment | null;
    return !!host && !!me && keyOf(me) === keyOf(host);
  }

  private membersMessage(except?: WebSocket): Extract<ServerMessage, { t: 'members' }> {
    const seated = this.seated(except);
    // Card HOST1: in a saved room, say when the owner is away (the host shown only acts for them until they are back).
    const ownerAway = this.settings.saved === true && this.hostKey !== null && seated.length > 0 && !seated.some((a) => keyOf(a) === this.hostKey && !a.away);
    // APP3: whose room it is while they are away (the stand-in's page shows no "remove" for them).
    const rows = seated.map((a) => (a.away && keyOf(a) === this.hostKey ? { ...memberOf(a), owner: true as const } : memberOf(a)));
    return { t: 'members', members: rows, hostId: this.hostId(except), ...(ownerAway ? { ownerAway: true as const } : {}) };
  }

  private broadcast(message: ServerMessage, except?: WebSocket): void {
    const data = JSON.stringify(message);
    for (const ws of this.openSockets(except)) {
      const attachment = ws.deserializeAttachment() as Attachment | null;
      if (attachment?.name) ws.send(data);
    }
  }

  private sendTo(ws: WebSocket, message: ServerMessage): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // Bağlantı kapanmışsa önemli değil.
    }
  }
}

// ClientMessage'ın tüm türlerinin yukarıda ele alındığını derleyiciye kontrol ettirir.
type _Handled = Exclude<
  ClientMessage['t'],
  'ping' | 'hello' | 'away' | 'tv-link' | 'tv' | 'vote' | 'feed' | 'feed-played' | 'recap' | 'recap-save' | 'recaps' | 'recap-show' | 'recap-end' | 'recap-ask' | 'recap-pose' | 'recap-photo-again' | 'rate-start' | 'rate-answer' | 'rate-end' | 'both' | 'hand' | 'chat-older' | 'chat-delete' | 'chat-react' | 'home' | 'tip' | 'lab' | 'gift' | 'voice' | 'rtc' | 'signal' | 'live' | 'live-watch' | 'live-stop' | 'live-signal' | 'game' | 'table' | 'at' | 'react' | 'touch' | 'sticker-add' | 'sticker-remove' | 'sticker-clear' | 'pin' | 'unpin' | 'chat' | 'rename' | 'kick' | 'knock-answer' | 'make-host' | 'unban' | 'ready' | 'settings' | 'party' | 'expect' | 'load' | 'enqueue' | 'song' | RoomAction['t']
>;
const _exhaustive: [_Handled] extends [never] ? true : never = true;
void _exhaustive;

/**
 * Security L4: a film page's title is chosen by the person who opened it, so its site's name goes with it ("Title ·
 * site.example"), and nobody can make a page look like it is somewhere else. A radio station's name is the
 * sender's too (card SRC3, security review 5, R5-4): its stream's host goes with it ("Station · stream.example").
 */
function withHost(media: Media, title: string): string {
  if (media.kind !== 'page' && media.kind !== 'radio') return title;
  let host = '';
  try {
    host = new URL(media.url).hostname.replace(/^www\./, '');
  } catch {
    return title;
  }
  if (!host || title.toLowerCase().includes(host.toLowerCase())) return title;
  return cleanTitle(`${title} · ${host}`) ?? title;
}
