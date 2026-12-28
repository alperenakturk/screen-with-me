import type { Recap, RecapShow, RecapStatus } from './recap.ts';
import { isPhotoPose, type PhotoPose, type RecapPhoto } from './recap-photo.ts';
import { BOTH_MAX, cleanBothCards, type Both, type BothCard } from './both.ts';
import { cleanRateAnswer, type FilmRate, type RateAnswer } from './film-rate.ts';
import { cleanHandAt, HAND_OPS, type HandOp, type HandSync } from './hand-sync.ts';
import { cleanFeedIn, type FeedIn, type FeedInfo } from './feed.ts';
import { SONG_LEN_MAX, SONG_LIST_MAX, SONG_TEXT_MAX, type SongLine } from './song-list.ts';

// Sunucu ile istemciler (site ve ileride eklenti) arasındaki mesaj formatı.
// Bu dosya hem tarayıcıda hem Cloudflare sunucusunda çalışır, bu yüzden
// DOM'a veya Node'a özel hiçbir şey kullanmaz.

export const PROTOCOL_VERSION = 3;

export const ROOM_ID_PATTERN = /^[A-Za-z0-9_-]{4,32}$/;
export const NAME_MAX_LENGTH = 32;
export const CHAT_MAX_LENGTH = 300;
export const QUEUE_MAX_LENGTH = 100;
export const MIN_RATE = 0.25;
/** HTML5 videolar 4x'e kadar; YouTube en fazla 2x (YOUTUBE_MAX_RATE). */
export const MAX_RATE = 4;
/**
 * "3-2-1, together" (0.9.93.2): a video that starts from its beginning for the first time, with two or more people,
 * starts this much later for everyone (the state's `updatedAt` lies ahead; engines hold at the start until then).
 */
export const COUNTDOWN_MS = 3000;

/** Videos that get the countdown: not Shorts / TikTok (they flow one into the next), film pages or the sync test. */
/** An upright video for the Shorts view: a YouTube Short or any TikTok. */
export function isShortMedia(media: Media): boolean {
  return (media.kind === 'youtube' && media.short === true) || media.kind === 'tiktok';
}
export function countdownMedia(media: Media): boolean {
  return (media.kind === 'youtube' && media.short !== true) || media.kind === 'html5' || media.kind === 'vimeo' || media.kind === 'soundcloud' || media.kind === 'twitch';
}
export const YOUTUBE_MAX_RATE = 2;
/** TikTok's embed player has no speed setting: a TikTok always plays at 1×. */
export const TIKTOK_RATE = 1;
/** Vimeo's player changes speed only on videos from paid Vimeo accounts: a Vimeo video always plays at 1×. */
export const VIMEO_RATE = 1;
/** SoundCloud's widget, Twitch's and Kick's players have no speed setting (card SRC3): always 1×. */
export const SOUNDCLOUD_RATE = 1;

/** The fastest a video of this kind can play. */
export function maxRateFor(media: Media | null | undefined): number {
  if (media?.kind === 'youtube') return YOUTUBE_MAX_RATE;
  if (media?.kind === 'tiktok') return TIKTOK_RATE;
  if (media?.kind === 'vimeo') return VIMEO_RATE;
  if (media?.kind === 'soundcloud' || media?.kind === 'twitch' || media?.kind === 'live' || media?.kind === 'radio') return SOUNDCLOUD_RATE;
  return MAX_RATE;
}
/** Bir mesajın en fazla kaç bayt olabileceği (kötü niyetli büyük mesajlara karşı). */
export const MAX_MESSAGE_BYTES = 4096;
/** Card MUS3: a pasted song list (50 songs of up to 120 characters) may be this long. */
export const SONGS_MESSAGE_MAX = 16_000;
/**
 * Emoji tepkileri, sekizli sayfalar halinde (arayüzde ↑↓ ile sayfa değişir).
 * İlk sayfa her zamanki; sonrakiler daha absürt/eğlenceli. Sunucu listede
 * olmayanı kabul etmez. Sona sayfa eklemek eski istemcileri bozmaz.
 */
/** Card EMO1 (owner, 21 Nov 2026): the "Hand signs" pages (two of eight); each may carry a skin tone (`SKIN_TONES`). */
export const HAND_PAGES = [
  ['👍', '👏', '🙌', '👋', '🤞', '🫶', '✌️', '👌'],
  ['🤙', '🤘', '👊', '🙏', '🤟', '💪', '✋', '👐'],
] as const;
export const HAND_REACTIONS = HAND_PAGES.flat();
/** Card EMO1: the Fitzpatrick modifiers a hand may carry ('' = the default yellow). */
export const SKIN_TONES = ['', '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'] as const;
export const REACTION_PAGES = [
  ['😂', '😮', '😍', '😱', '👏', '🔥', '😢', '💀'],
  ['🤮', '💩', '🥵', '🤡', '🤯', '😴', '🙄', '🥴'],
  ['😡', '🍿', '🎉', '👀', '💔', '🙏', '😈', '👻'],
  ...HAND_PAGES,
] as const;
/** Card EMO1: the first hand-signs page's place among REACTION_PAGES (the next one follows it). */
export const HANDS_PAGE = 3;
/** Card EMO1: a hand in a skin tone (a tone replaces the emoji's U+FE0F presentation mark, as in ✌🏽). */
export const handInTone = (hand: string, tone: string): string => (tone ? hand.replace('\uFE0F', '') + tone : hand);

export const REACTIONS = REACTION_PAGES.flat();
/**
 * Card CHAT1: emojis only the chat's reaction picker offers (not on the emoji bar's 8-slot pages, which stay as they
 * are). Accepted like any reaction; adding to the list needs no protocol bump (older clients just draw the emoji).
 */
export const CHAT_REACTIONS = ['❤️'] as const;

export type Reaction = (typeof REACTION_PAGES)[number][number] | (typeof CHAT_REACTIONS)[number] | `${string}${Exclude<(typeof SKIN_TONES)[number], ''>}`;
const TONED = new Set<string>(HAND_REACTIONS.flatMap((hand) => SKIN_TONES.map((tone) => handInTone(hand, tone))));

/**
 * Çizilmiş avatarlar (public/avatars/<kimlik>.svg; scripts/avatars.mjs çizer). Değer,
 * metin geçen yerlerde (sohbet satırı, bildirim) kullanılan emoji karşılığı.
 */
export const DRAWN_AVATARS = {
  wizard: '🧙',
  warrior: '⚔️',
  elf: '🧝',
  dwarf: '⛏️',
  janissary: '🎖️',
  horseman: '🏹',
  veiled: '🧕',
  sorceress: '🧙‍♀️',
  detective: '🕵️',
  pirate: '🏴‍☠️',
  astronaut: '🧑‍🚀',
  inventor: '🔧',
  ninja: '🥷',
  cowboy: '🤠',
  vampire: '🧛',
  robot: '🤖',
  hero: '🦸',
  explorer: '🧭',
  chef: '🧑‍🍳',
  rocker: '🎸',
  ghost: '👻',
  alien: '👽',
  samurai: '⚔️',
  fairy: '🧚',
  spy: '🕶️',
  armadillo: '🐾',
  director: '🎬',
  diva: '🎭',
  driver: '🚗',
  captain: '⚓',
  conductor: '🚂',
} as const;

export type DrawnAvatar = keyof typeof DRAWN_AVATARS;

/**
 * Avatar sayfaları: 0) temalara ait karakterler, 1-4) parodiler (sadece tarzı andırır, isim yok):
 * film, dizi, anime, oyun. Sunucu bunların dışındakini kabul etmez; yeni avatar eklemek eski
 * istemcileri bozmaz (onlarda emoji yerine kimlik görünür). Hayvan emojileri 0.9.57'de kalktı
 * (seçmiş olanın kayıtlı avatarı geçersiz sayılır, rastgele temalı karakter verilir).
 */
export const AVATAR_PAGES = [
  [
    'wizard', 'sorceress', 'warrior', 'elf', 'dwarf',
    'janissary', 'horseman', 'veiled', 'director', 'diva', 'driver', 'captain', 'conductor',
  ],
  // Card R20: the parody pages are gone (copyright audit, docs/internal/research/ip-audit.md); "Genres" holds our own
  // genre archetypes (Design's avatars-3, the owner's 17 of 18).
  ['detective', 'pirate', 'astronaut', 'inventor', 'ninja', 'cowboy', 'vampire', 'robot', 'hero', 'explorer', 'chef', 'rocker', 'ghost', 'alien', 'samurai', 'fairy', 'spy', 'armadillo'],
] as const;

/** Avatarın bulunduğu sayfa (yoksa 0). */
export function avatarPageOf(avatar: string | null | undefined): number {
  return Math.max(0, AVATAR_PAGES.findIndex((p) => (p as readonly string[]).includes(avatar ?? '')));
}

export const AVATARS = AVATAR_PAGES.flat();

/**
 * Card R27 (owner, 4 Nov 2026): the picker has no tabs; one grid shows every avatar, themed and genre mixed, in this
 * fixed shuffled order (the same on every open and every device, so people find theirs again). A seeded shuffle of
 * `AVATARS`, so a new avatar only needs to be on a page. The pages stay for the random pick (themed) and the home art.
 */
export const AVATAR_GRID: readonly string[] = (() => {
  const list: string[] = [...AVATARS];
  let seed = 0x5eed1e;
  const next = () => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return seed / 2 ** 32;
  };
  for (let i = list.length - 1; i > 0; i--) {
    const k = Math.floor(next() * (i + 1));
    [list[i], list[k]] = [list[k]!, list[i]!];
  }
  return list;
})();

export type Avatar = (typeof AVATAR_PAGES)[number][number];

export function isAvatar(x: unknown): x is Avatar {
  return typeof x === 'string' && (AVATARS as readonly string[]).includes(x);
}

export function isDrawnAvatar(x: unknown): x is DrawnAvatar {
  return typeof x === 'string' && Object.prototype.hasOwnProperty.call(DRAWN_AVATARS, x);
}

/** Metin içinde gösterilecek hali: çizilmiş avatarın emoji karşılığı (eski kayıtlarda emoji olabilir: kendisi). */
export function avatarText(avatar: string | undefined | null): string {
  if (!avatar) return '';
  return isDrawnAvatar(avatar) ? DRAWN_AVATARS[avatar] : avatar;
}

/**
 * Card R20 (owner, 4 Nov 2026): parody avatars removed because they read as one exact character (copyright and store
 * risk; the IP audit's high and medium ones, `docs/internal/research/ip-audit.md`). The server treats them as unknown (not in `AVATARS`); a saved one is replaced once by `replaceRemovedAvatar`.
 */
export const REMOVED_AVATARS: readonly string[] = [
  'sponge', 'starfish', 'squid', 'nightguard', 'speedster', 'scientist', 'sidekick', 'chemist',
  'cavecreature', 'greenblade', 'strawhat', 'cook', 'notebookgenius', 'sweetsleuth', 'airmonk', 'waterfriend',
  'earthgirl', 'pinecap', 'sweaterkid', 'timetraveler', 'wizardboy', 'redhead', 'wizardgirl', 'hunter',
  'jester', 'dragonqueen', 'catburglar', 'goth', 'hacker', 'cartoonist', 'lawyer', 'swordsman',
];

/** A removed avatar → a random themed one (the 0.9.57 rule); anything else → null (keep it). */
export function replaceRemovedAvatar(value: unknown, pick: () => Avatar = randomAvatar): Avatar | null {
  return typeof value === 'string' && REMOVED_AVATARS.includes(value) ? pick() : null;
}

/** Yeni gelen için rastgele: temalı karakterlerden. */
export function randomAvatar(): Avatar {
  const pool = AVATAR_PAGES[0];
  return pool[Math.floor(Math.random() * pool.length)]!;
}

/** Yöneticinin seçebileceği emoji aralıkları (sn): 0 serbest (varsayılan). */
export const REACTION_GAPS = [0, 1, 3, 5, 10] as const;
export type ReactionGap = (typeof REACTION_GAPS)[number];

export const TITLE_MAX_LENGTH = 200;

export type Media =
  /** `short`: YouTube Shorts linkinden (youtube.com/shorts/…) geldi; oda dikey "Shorts görünümüne" geçer. */
  | { kind: 'youtube'; id: string; short?: true }
  /**
   * Doğrudan video dosyası (.mp4 vb.); sitede oynar. `poster`: a podcast episode's cover art (card P2; an audio file
   * shows it instead of a black video box), only from Apple's image servers (`PODCAST_ART`).
   */
  | { kind: 'html5'; url: string; poster?: string }
  /** Videonun içinde olduğu bir web sayfası; eklentiyle, herkes kendi sekmesinde açarak izler. */
  | { kind: 'page'; url: string }
  /** Senkron testi: sitenin çizdiği 12 sn'lik sayaç (dosya yok); iki ekran aynı sayıyı göstermeli. */
  | { kind: 'test' }
  /**
   * A TikTok video (0.9.91.18), played with TikTok's official embed player; always upright, so the room switches to
   * the Shorts view. `user`: the @handle from the link (the title lookup and "open on TikTok" need it).
   */
  | { kind: 'tiktok'; id: string; user?: string }
  /**
   * A Vimeo video (card P1), played with Vimeo's own embed player. `hash`: the private key of an unlisted video
   * (`vimeo.com/<id>/<hash>` or `?h=`), needed to embed it.
   */
  | { kind: 'vimeo'; id: string; hash?: string }
  /**
   * A SoundCloud track (card SRC3), played with SoundCloud's own widget: `soundcloud.com/<user>/<track>`. `secret`:
   * the `s-…` key of a private track's share link, needed to embed it. Optional new kind: no protocol bump.
   */
  | { kind: 'soundcloud'; user: string; track: string; secret?: string }
  /**
   * Twitch (card SRC3), Twitch's own embed player: a past broadcast (`video`, synced, seeks snap to Twitch's segments)
   * or a clip (`clip`, no control API: everyone's clip starts together, nothing else is synced).
   */
  | { kind: 'twitch'; video: string }
  | { kind: 'twitch'; clip: string }
  /**
   * A live channel (card SRC3) on Twitch or Kick, in the site's own player: nothing to sync, everyone watches live.
   */
  | { kind: 'live'; site: 'twitch' | 'kick'; channel: string }
  /** A web radio station's live stream (card SRC3): everyone hears the same station from when the room plays. */
  | { kind: 'radio'; url: string }
  /**
   * Card MUS3: a song still to find (its text is the item's `song.q`). Only the server makes it (a pasted song list),
   * a client can't send it, and it never plays: the room finds it on YouTube when it is next, and the item's media
   * becomes that YouTube video. Optional new kind: no protocol bump.
   */
  | { kind: 'song' };

/** Sıradaki ya da şu an oynayan bir video. */
export interface QueueItem {
  id: string;
  media: Media;
  /** Sunucunun bulduğu başlık (bulamazsa null). */
  title: string | null;
  /** When the title was looked up (card Y2: a YouTube title older than 30 days is dropped and looked up again). */
  titleAt?: number;
  /** Ekleyen kişinin adı. */
  by: string;
  /** Sıradakiler için 👍 sayısı (sıra buna göre dizilir; yoksa 0). */
  votes?: number;
  /** Card SH2: the room's feed added it (a new or steered feed takes these out again). */
  feed?: true;
  /** Card MUS3: it came from a pasted song list (found on YouTube, or `media.kind === 'song'` while still to find). */
  song?: QueueSong;
}

/**
 * Card MUS3: a song from a pasted list. `q` is the song as pasted ("Artist – Title", cleaned), `len` its length in
 * seconds when the source gave one, `pick` which of the search's results plays (0 = the best; "Wrong song?" moves on),
 * `miss` why it is still to find: `cap` (the room's songs for today are used up), `quota` (the site's YouTube searches
 * for today are used up), `busy` (too many searches in a minute), `none` (nothing found), `failed` / `off` (no search).
 * `finding`: the room is looking for it now.
 */
export interface QueueSong {
  q: string;
  len?: number;
  pick?: number;
  miss?: SongMiss;
  finding?: true;
}
export type SongMiss = 'cap' | 'quota' | 'busy' | 'none' | 'failed' | 'off';

/**
 * Odanın oynatma durumu. Sunucu tutar, herkes buna uyar.
 * `position`, `updatedAt` anındaki saniyedir. Video oynuyorsa o andan
 * beri geçen süre eklenerek şu anki konum hesaplanır (bkz. expectedPosition).
 */
export interface PlaybackState {
  item: QueueItem | null;
  paused: boolean;
  position: number;
  rate: number;
  /** Sunucu saatine göre milisaniye. */
  updatedAt: number;
  /**
   * Card ROOM-IDLE: the room paused itself because everyone had left (the server's alarm, after a grace): whoever comes
   * back sees "▶ Continue" in the frame. Gone with the next play / pause / seek / item.
   */
  idle?: true;
  /** Card APP16: why the paused room stands still. Gone with the next play or item. */
  hold?: Hold;
}

/** Card APP16: the reasons somebody can give for a pause ("one minute"). */
export const HOLD_WHYS = ['tea', 'door', 'minute'] as const;
export type HoldWhy = (typeof HOLD_WHYS)[number];
/** `friend` is the room's own reason: a video waits at its start for the friend who was just invited. `by`: who asked for it, `pk` their person key (names can repeat). */
export interface Hold {
  why: HoldWhy | 'friend';
  by: string;
  pk?: string;
}
/** Card APP16: how long "I have just sent an invitation" (`expect`) makes new videos wait for the friend. */
export const EXPECT_MS = 30 * 60_000;
/** Card APP16: the friend is in: at most this long for everybody's player to load before the video starts anyway (the last 3 s are the 3-2-1). */
export const FRIEND_LEAD_MS = 8000;

/** Bağlantının nereden geldiği: sitedeki oda sayfası mı, eklentiyle film sayfası mı. */
export type ClientKind = 'web' | 'ext';

export interface Member {
  id: string;
  name: string;
  /** Eski istemciler avatar yollamaz; o zaman yoktur. */
  avatar?: Avatar;
  /** 'ext': eklentiyle bir sayfada (filmde) izliyor. Eski istemcilerde yok (site sayılır). */
  client?: ClientKind;
  /** Sesli sohbette (yoksa seste değil). `track`: yayınladığı ses akışı (diğerleri bununla dinler). */
  voice?: MemberVoice;
  /** Film sayfasında reklam izliyor (oda onu beklemez; bitince yetişir). */
  ad?: boolean;
  /** Card APP18: their video is still loading while the room plays on without them. Optional, old clients ignore it. */
  slow?: true;
  /** Card APP18: in a saved room, on a browser or phone the room had never seen before this evening. Optional, old clients ignore it. */
  first?: true;
  /** Yayın yapıyor (ekran paylaşımı ya da kamera; odada aynı anda tek yayın). */
  live?: LiveKind;
  /** Yayını izliyor. */
  watching?: boolean;
  /** A TV paired to this person (same name and avatar): it shows the room, the person's phone is its remote. */
  tv?: boolean;
  /** The game table (its id) this person has open, playing or watching (the games hub shows who is where). */
  table?: string;
  /**
   * Card APP3: away: their phone is locked or shows another app. They keep their place (a closed connection for
   * `AWAY_SEAT_MS` on the server), but never act as host and nobody waits for them. Optional, old clients ignore it.
   */
  away?: true;
  /** Card APP3: only with `away`: the room is theirs (the role waits for them; whoever stands in can't remove them). */
  owner?: true;
  /** Owner's test round 1, R11: an opaque per-room person key (from the browser id, never the id itself). Two people
   * with the same name and avatar differ here; the same person's tabs (and paired TV) share it. Old servers send none. */
  pk?: string;
  /** Card APP12: the colour of their name in this room (`tint.ts`, 0 to `TINTS` - 1), theirs as long as the room knows them. Old servers send none. */
  tint?: number;
}

/** Who a member is, for counting and grouping people (not for stored settings): the person key when the server sent
 * one, else name + avatar as before. */
export function personOf(m: { pk?: string; name: string; avatar?: string | null }): string {
  return m.pk ? `p:${m.pk}` : `n:${m.name}|${m.avatar ?? ''}`;
}

/** Yayın türü: ekran/pencere/sekme paylaşımı ya da kamera. */
export type LiveKind = 'screen' | 'camera';

/** Odanın içinde oynanan oyunlar (PlayWithMe): XOX, Dört Taş, Çiz-Bil, Bilgi yarışması. */
/** `classics`: 🎲 Classics, one table with a shelf of boards (XOX, Connect Four, dama…); `xox` / `four` tables still
 * open for older pages but the hall offers Classics. */
export const ROOM_GAME_KINDS = ['xox', 'four', 'draw', 'quiz', 'poker', 'classics', 'sea', 'duel'] as const;
/** A table id (the room's `newId()`; game objects accept the same shape). */
const TABLE_ID = /^[A-Za-z0-9_-]{3,40}$/;
export type RoomGameKind = (typeof ROOM_GAME_KINDS)[number];
/**
 * A game table in the room (the games hub holds up to `MAX_TABLES` at once). The game itself runs in its own server
 * object (`id` is its id, handed out by the room; nobody sets up a separate game room); the room only keeps which
 * tables are open and who opened them.
 */
export interface RoomGame {
  kind: RoomGameKind;
  id: string;
  by: Member;
  /** Açıldığı an (sunucu saati). */
  at: number;
}
/** Tables open at once in a room, and how long a table nobody has open stays. */
export const MAX_TABLES = 4;
export const TABLE_EMPTY_MS = 2 * 60_000;
/**
 * Yayını aynı anda en fazla bu kadar kişi izler: yayıncı her izleyiciye ayrı kopya yollar (720p ~2 Mbit/s; 4 izleyici
 * ev internetinin yükleme hızının sınırı).
 */
export const LIVE_MAX_VIEWERS = 4;

export interface MemberVoice {
  /** Mikrofonu açık mı (sessize aldıysa false; yine de odayı dinler). */
  mic: boolean;
  /** Kamerası açık mı (görüntülü sohbet, eşler arası; yoksa kapalı). */
  cam?: boolean;
  /**
   * CAM1: the camera is being switched (another lens or device): the others show "camera changing…" over the picture
   * instead of a frozen or black one. Optional, old clients ignore it.
   */
  switching?: boolean;
  /** Yayın hazır olunca gelir: diğerleri bu üyenin sesini bununla çeker. */
  track?: string;
  /** Card VC1: deafened (hears no voice or stream; the mic is off too). Optional, old clients ignore it. */
  deaf?: boolean;
}

/** Sesli sohbette aynı anda en fazla bu kadar kişi (SFU'da herkes herkesi çeker; maliyet ve kalabalık). */
export const VOICE_MAX = 10;
/** Eşler arası seste en fazla bu kadar kişi: herkes herkese ayrı akış yollar, ev internetinin yükleme hızı yetmez. */
export const VOICE_MAX_P2P = 8;
/**
 * Aynı anda en fazla bu kadar kamera: her kamera seste olan herkese ayrı kopya yollar, her izleyici de hepsini çözer
 * (dizüstü ısınır, yavaş internet yetmez).
 */
export const CAM_MAX = 6;
/**
 * Card VC4 (owner, 21 Nov 2026: 5 in voice and 4 cameras ran without trouble): what we recommend. Past it (more cameras
 * or more people in voice) the room's chat says once that slow connections may struggle.
 */
export const CAM_RECOMMENDED = 4;
export const VOICE_RECOMMENDED = 6;

/**
 * Sesli sohbetin taşınma yolu. `p2p`: eşler arası (kartsız, ücretsiz; sunucu sadece bağlantı mesajlarını
 * aktarır). `sfu`: Cloudflare Realtime (sunucuda anahtar varsa; IP'ler gizli, daha çok kişi).
 */
export type VoiceMode = 'p2p' | 'sfu';

/** Eşler arası bağlantı kurmak için iki tarayıcı arasında taşınan mesaj (WebRTC teklif/cevap ya da ağ adayı). */
export type Signal =
  /**
   * `c` (optional, card VC2): which connection this belongs to. The voice offerer picks a fresh id per connection; the
   * answer and every network candidate carry it back, so a late message for a connection that is already gone (a quick
   * leave and rejoin) is dropped instead of being applied to the new one. Old clients send none (accepted as before).
   */
  | { sdp: { type: 'offer' | 'answer'; sdp: string }; c?: string }
  | { candidate: { candidate: string; sdpMid?: string | null; sdpMLineIndex?: number | null }; c?: string }
  /**
   * A viewer that starts watching asks the streamer for a fresh offer (BH2): after a reload the viewer keeps its
   * member id, and the streamer still holds the connection to the page that is gone.
   */
  | { ask: true }
  /**
   * Card VC6: "your camera stopped reaching me": the friend resets their copy of the camera for me (`1`: unpaused and
   * sent again; `2`: the video sender restarted, a fresh encoder and key frame), and if they make the offers to me they
   * renegotiate with an ICE restart. Older clients ignore it.
   */
  | { heal: 1 | 2; c?: string };
/** SDP (WebRTC bağlantı tarifi) birkaç KB olabilir: sadece `rtc` mesajları bu kadar büyük olabilir. */
export const RTC_MESSAGE_MAX = 24_000;
const SDP_MAX = 20_000;

/**
 * Sesli sohbetin bağlantı işleri (istemci → sunucu → Cloudflare Realtime). Cloudflare oturumunu sunucu açar ve
 * bağlantıya bağlar; istemci başkasının oturumuna dokunamaz, sadece odadaki birinin sesini (üye kimliğiyle) çekebilir.
 */
export type RtcRequest =
  /** Bu bağlantı için Cloudflare oturumu aç (yoksa). */
  | { op: 'session' }
  /** Kendi mikrofon akışımı yayınla: teklif SDP'si + akışın mid'i ve adı. */
  | { op: 'publish'; sdp: string; mid: string; track: string }
  /** Odadaki bir üyenin sesini çek (Cloudflare yeni bir teklif döner, cevap `renegotiate` ile gider). */
  | { op: 'pull'; from: string }
  /** Cloudflare'in teklifine cevap. */
  | { op: 'renegotiate'; sdp: string }
  /** Artık dinlemediğim akışları kapat (çıkan kişi). */
  | { op: 'close'; mids: string[] };

export type RtcResult =
  | { ok: true; sdp?: string; sdpType?: 'offer' | 'answer'; renegotiate?: boolean; mid?: string }
  | { ok: false; error: 'voice_unavailable' | 'voice_full' | 'not_in_voice' | 'no_track' | 'upstream' | 'rate_limited' };

export interface RoomSettings {
  /** Videosu takılan biri olduğunda oda onu kısa süre beklesin mi? */
  waitForAll: boolean;
  /** Sadece yönetici oynat/durdur/sar/hız/yeni video yapabilsin (sıradakine geçiş herkese açık). */
  hostOnly?: boolean;
  /** Sıraya ekleme/silme/taşıma sadece yöneticide (oylama serbest). */
  lockQueue?: boolean;
  /** Planlı başlangıç (sunucu saati, ms): o an gelince oda kendiliğinden oynar. */
  startsAt?: number;
  /** Video bitince sıradakine kendiliğinden geçilsin mi? (yoksa açık; false: "başlat" düğmesi çıkar) */
  autoNext?: boolean;
  /** Kaydedilmiş oda: 30 gün saklanır, videoların kaldığı yer ve pinleri hatırlanır. */
  saved?: boolean;
  /** Yönetici emojileri kapattı (dikkat dağılmasın): kimse tepki atamaz. */
  noReactions?: boolean;
  /** Bir kişinin iki emojisi arasındaki en kısa süre (sn; yoksa/0: serbest, art arda atılabilir). */
  reactionGap?: ReactionGap;
  /** Kaydedilmiş odanın adı (yönetici verir). */
  name?: string;
  /** Shorts bitince sıradakine geçmek yerine başa sarsın (sadece Shorts videolarında). */
  loop?: boolean;
  /** Card ROOM2: the host turned off "Everyone can use loop" (absent / false: anyone may switch loop). */
  loopHostOnly?: boolean;
  /** Yayını (ekran paylaşımı / kamera) sadece yönetici açabilsin. */
  liveHostOnly?: boolean;
  /** "3-2-1, together" before a new video (default on; false turns it off). */
  countdown?: boolean;
  /** R12: "Ask before letting people in": a newcomer waits until the host lets them in (default off). */
  knock?: boolean;
  /** Card FD1: only the host starts, steers or stops the room's feed (pausing stays open to everyone; default off). */
  feedHostOnly?: boolean;
  /**
   * Card PARTY1: the room's party lights are on (absent = off). Switched with the `party` message, never with
   * `settings`: a mood of the evening, not a room rule. The server turns it off once everyone has left.
   */
  party?: boolean;
}

/** R12: someone waiting at the door (to the host only). `id` is their connection's member id. */
export interface KnockEntry {
  id: string;
  name: string;
  avatar?: Avatar;
  /** Card APP18: as `Member.first`. */
  first?: true;
}

/** Odadan çıkarılmış (yasaklı) biri. `id` yasağı kaldırmak içindir; tarayıcı kimliği gizli kalır. */
export interface BanEntry {
  id: string;
  name: string;
  avatar?: Avatar;
}

/** Oda adına yapılan (kişiden gelmeyen) hareketlerin "yapanı". */
export const SYSTEM_MEMBER_ID = 'system';

/** Card QA27a: a connection closed with this code left for good (no held seat on the server). */
export const LEFT_CLOSE_CODE = 4100;
/** Card APP3: closed because the app went out of sight (phone locked, another app): the seat waits ten minutes. */
export const AWAY_CLOSE_CODE = 4101;

export interface ChatMessage {
  id: string;
  /** May be empty when the message is only an image. */
  text: string;
  by: Member;
  /** Sunucu saati (ms). */
  at: number;
  /** Image sent with the message (0.9.88): its id; the data arrives separately as `chat-image`. */
  image?: string;
  /**
   * R13: a private message to this person. It goes only to their connections (not their TV) and to the sender's, is
   * never kept in the room's history and never reaches anyone else, the host included.
   */
  to?: Member;
  /**
   * Card MSG1: the message was deleted for everyone (its text and image are gone from the room's history; `text` is
   * empty). `by` is who deleted it: the sender, or the (acting) host for someone else's. Old clients ignore it.
   */
  deleted?: { by: Member };
}

/** Card CHAT1: one reaction on a chat message: `k` an emoji or `s:` + a custom emoji id, `n` people, `me` I gave it. */
export interface ChatReact {
  k: string;
  n: number;
  me?: true;
}

/** Card CHAT1: a chat message's reactions. */
export interface ChatReacts {
  id: string;
  r: ChatReact[];
}

export type PlaybackAction = 'load' | 'next' | 'play' | 'pause' | 'seek' | 'rate';

export type QueueChange =
  | { kind: 'add'; item: QueueItem; by: Member }
  | { kind: 'remove'; item: QueueItem; by: Member }
  | { kind: 'move'; item: QueueItem; by: Member };

/** İstemci → sunucu. `at`, istemcinin tahmin ettiği sunucu saatidir. */
export type ClientMessage =
  /**
   * `cid`: tarayıcıda saklanan kalıcı kimlik. Sayfa yenilense de aynı kalır;
   * oda yöneticisinin yenileyince yöneticiliği kaybetmemesi ve atılan kişinin
   * hemen geri girememesi için kullanılır. Hesap değildir, sadece rastgele bir kod.
   */
  /** `prev`: my member id on the connection this one replaces (reconnect): the server drops that one at once. */
  /** `tv`: the link token a TV got when a phone paired it (the TV joins as that person's second device). */
  /** `away`: this connection opens while the app is out of sight (a locked phone in voice changed networks). */
  | { t: 'hello'; v: number; name: string; avatar?: Avatar; cid?: string; client?: ClientKind; prev?: string; tv?: string; away?: true }
  /** Card APP3: the app went out of sight (`on`) or is back. Only the phone app sends it. */
  | { t: 'away'; on: boolean }
  /** Pair a TV that shows this code (`TV_CODE`) to me: the TV joins this room as my second device. */
  | { t: 'tv-link'; code: string }
  /** Between a person's phone / computer and their paired TV (the server relays it only within the same person). */
  | { t: 'tv'; op: TvOp; value?: number | boolean }
  /** İsim ya da avatar değiştir. */
  | { t: 'rename'; name: string; avatar?: Avatar }
  /** (Sadece oda yöneticisi) birini odadan çıkar; yönetici kaldırana kadar geri giremez. */
  | { t: 'kick'; id: string }
  /** (Host only, 0.9.93.2) hand the host role to this person (their member id); it stays with them. */
  | { t: 'make-host'; id: string }
  /** (Sadece oda yöneticisi) bir yasağı kaldır (`id`: BanEntry.id). */
  | { t: 'unban'; id: string }
  /** (Host only, R12) let someone waiting at the door in, or refuse them (refused = banned like a kick). */
  | { t: 'knock-answer'; id: string; allow: boolean }
  /**
   * "Herkes hazır": videom takıldı (ready=false) ya da tekrar oynayabilir (ready=true).
   * Sunucu takılan biri olduğunda odayı kısa süre bekletir. `ad`: film sayfasında reklam oynuyor; oda bu kişiyi
   * beklemez (reklamı herkes farklı anda görür), kişiler listesinde "reklamda" yazar, reklam bitince kişi yetişir.
   */
  /**
   * `primed` (card SH1 (2)): my player has loaded this item and holds at its start, so a Short's lead-in can end as
   * soon as everyone is primed (an optional field: no protocol bump).
   */
  | { t: 'ready'; ready: boolean; ad?: boolean; primed?: string }
  /** (Sadece oda yöneticisi) oda ayarlarını değiştir. */
  /** Yalnızca gelen alanlar değişir; startsAt: null planı kaldırır. */
  | { t: 'settings'; waitForAll?: boolean; hostOnly?: boolean; lockQueue?: boolean; autoNext?: boolean; loop?: boolean; loopHostOnly?: boolean; saved?: boolean; noReactions?: boolean; liveHostOnly?: boolean; feedHostOnly?: boolean; countdown?: boolean; knock?: boolean; reactionGap?: ReactionGap; name?: string; startsAt?: number | null }
  /** Card PARTY1: party lights on / off for the whole room (anyone; in a host-only room only the host). */
  | { t: 'party'; on: boolean }
  /** Sıradaki bir videoya oy ver (up) ya da oyunu geri al. */
  | { t: 'vote'; id: string; up: boolean }
  | { t: 'ping'; c: number }
  /** Bugünün özeti: oturumun başından şimdiye (sadece isteyene gelir, sayaç sıfırlanmaz). */
  | { t: 'recap' }
  /** Şu anki oturumun özetini kaydet (oturum bitince silinmesin). */
  | { t: 'recap-save' }
  /** Bu odanın önceki özetleri. */
  | { t: 'recaps' }
  /** Card RC1: the host shows this session's recap to everyone (once per session; `lab` skips the 30 min on a lab server). */
  | { t: 'recap-show'; lab?: true }
  /** Card RC1: the host ends the show for everyone (the paused video comes back). */
  | { t: 'recap-end' }
  /** Card RC1: a guest asks the host to show the recap (one per person per 10 min, never stored). */
  | { t: 'recap-ask' }
  /** Card RC3: how I appear in the show's group photo (only while a show with `photo` runs; relayed, never stored). */
  | { t: 'recap-pose'; pose: PhotoPose }
  /** Card RC3: "↻ One more" (anyone; at most 3 takes per show, one per 20 s). */
  | { t: 'recap-photo-again' }
  /** Card FR1: the host starts "Rate the film" for everyone (film page only; one poll at a time). */
  | { t: 'rate-start' }
  /** Card FR1: my answers to the poll `id` (sent once, after the last question). */
  | ({ t: 'rate-answer'; id: string } & RateAnswer)
  /** Card FR1: the host shows the results now (still running) or closes the poll for everyone (results out). */
  | { t: 'rate-end' }
  /** Card APP17, "Both say yes" (`both.ts`): choose the cards, take part or stop, close it for everyone, answer one card. */
  | { t: 'both'; op: 'open'; cards: BothCard[] }
  | { t: 'both'; op: 'join' | 'leave' | 'close'; id: string }
  | { t: 'both'; op: 'say'; id: string; card: number; yes: boolean }
  /** Card NX2: the hand remote of a film page watched in a window (ready / start together / pause everyone). */
  | { t: 'hand'; op: HandOp; at?: string }
  /** Card CH1: one older page of the room's chat (the number from `welcome.chatMore` or the last `chat-older`). */
  | { t: 'chat-older'; page: number }
  /** Card MSG1: delete a chat message for everyone (my own, or anyone's when I am the (acting) host). */
  | { t: 'chat-delete'; id: string }
  /** Card CHAT1: add my reaction to a room chat message, or take it back (the same emoji / custom emoji again). */
  | { t: 'chat-react'; id: string; emoji: Reaction; sticker?: undefined }
  | { t: 'chat-react'; id: string; sticker: string; emoji?: undefined }
  /** Film sayfasından odaya dönüyorum: filmdeki diğerlerine "sen de dön" diye sorulur. */
  | { t: 'home' }
  /** Snack Bar served a customer while the film plays: a coin for the room's shared tip jar (side games 2, pick 5). */
  | { t: 'tip' }
  /** Card SH2: start, steer, pause or resume the room's feed (`null` stops it). The server keeps one feed per room. */
  | { t: 'feed'; feed: FeedIn | null }
  /** Card SH2: the ids this room has played (the feed's tab asks once, then skips them). */
  | { t: 'feed-played' }
  /** Test Lab (DL3b): only a local lab server (`SWM_LAB_SERVER`) acts on it; elsewhere `bad_message`. */
  /** `age-images` (QUOTA1a / IMG2): the room's chat images run out now, as if their time had passed. */
  /** `recap-gap` (RC1): the session's last activity moves 4 h back, so the next activity starts a new session. */
  /** `song-cap` (MUS3): the room's songs for today are used up now (a new song can't be searched; cached ones still play). */
  /** `age-songs` (YT-SONG30): the room's song memory turns 31 days old and the room's alarm runs (it must forget it). */
  /** `idle-*` (card ROOM-IDLE): `idle-fast` this room's idle grace becomes 3 s; `idle-now` the room pauses as if everyone
   * had left (`idle`); `idle-past` a playing room's place moves 12 hours on (a room left playing). */
  /** `away-fast` (card APP3): this room holds an away person's seat 3 s instead of ten minutes. */
  | { t: 'lab'; op: 'tipjar' | 'age-images' | 'chat-fill' | 'recap-gap' | 'recap-together' | 'recap-photo' | 'song-cap' | 'age-songs' | 'idle-fast' | 'idle-now' | 'idle-past' | 'away-fast' | 'known-past' }
  /** Window Garden: a cutting of a bloomed plant for someone in the room (side games 2, pick 8). */
  | { t: 'gift'; to: string; plant: string }
  /** Sesli sohbete katıl / ayrıl / mikrofonu aç-kapa. `track`: yayın hazır olunca adı. */
  | { t: 'voice'; on: boolean; mic?: boolean; track?: string; cam?: boolean; switching?: boolean; deaf?: boolean }
  /** Sesli sohbetin bağlantı işi; cevap aynı `id` ile `{t:'rtc'}` olarak gelir. */
  | ({ t: 'rtc'; id: number } & RtcRequest)
  /** Eşler arası seste: bir üyeye bağlantı mesajı (sunucu sadece ikisi de seste ise iletir). */
  | { t: 'signal'; to: string; data: Signal }
  /** Yayın aç/kapa (odada aynı anda tek yayın). */
  | { t: 'live'; on: boolean; kind?: LiveKind }
  /** Yayını izle/bırak (en fazla LIVE_MAX_VIEWERS). */
  | { t: 'live-watch'; on: boolean }
  /** (Sadece yönetici) odadaki yayını durdur. */
  | { t: 'live-stop' }
  /** Yayın bağlantı mesajı (sunucu sadece yayıncı ile izleyicisi arasında iletir). */
  | { t: 'live-signal'; to: string; data: Signal }
  /** Odada oyun aç (`kind`) ya da açık oyunu bitir (`end`; sadece açan ya da yönetici). */
  /** Old clients (one game per room): opens a table / closes my newest one. */
  | { t: 'game'; kind?: RoomGameKind; end?: boolean }
  /** Open a new game table, or close one (its opener or the host). */
  | { t: 'table'; open?: RoomGameKind; close?: string }
  /** The table I have open now (playing or watching), or none. */
  | { t: 'at'; table: string | null }
  /** Hemen aç (şu an oynayanın yerine). `title` sadece sayfalar için kullanılır (sekmenin başlığı). */
  | { t: 'load'; media: Media; title?: string }
  /** Sıraya ekle. Oda boşsa hemen açılır. `feed`: the room's feed adds it (card SH2). */
  | { t: 'enqueue'; media: Media; title?: string; feed?: true }
  | { t: 'dequeue'; id: string }
  /** Card MUS3: a pasted song list into the queue (at most SONG_LIST_MAX); the room finds each song when it is next. */
  | { t: 'songs'; list: SongLine[] }
  /** Card MUS3: `find` looks for a song still to find again; `other` ("Wrong song?") plays the search's next result. */
  | { t: 'song'; id: string; op: 'find' | 'other' }
  | { t: 'move'; id: string; to: number }
  /** Sıradaki bir öğeyi hemen oynat. */
  | { t: 'jump'; id: string }
  /**
   * Sıradakine geç. `from`, geçilecek (şu an oynayan) öğenin ID'si; aynı anda gelen istekler bir kez uygulanır.
   * `end`: video kendiliğinden bitti (oda "döngü"deyse Shorts sıradakine geçmez, başa sarar).
   */
  /**
   * `end`: the player reached the item's end. `past` (card ROOM-IDLE): the room's place is past the item's end (it was left
   * playing for hours): with nothing queued the room empties instead of stopping on the item.
   */
  | { t: 'next'; from: string; end?: true; past?: true;
      /** Server only (never read from a client): with `past` in a room whose "auto next" is off, the room empties
       * and keeps its queue instead of starting the next item. */
      hold?: true }
  /** Bir önceki videoya dön (Shorts'ta ↑): şu an oynayan, sıranın başına geri girer. */
  | { t: 'prev'; from: string }
  | { t: 'play'; position: number; at: number }
  | { t: 'pause'; position: number; at: number }
  /** Card APP16: pause and say why; `go`: on from here with 3-2-1; `expect`: I have just sent an invitation (see `EXPECT_MS`). */
  | { t: 'hold'; why: HoldWhy }
  | { t: 'go' }
  | { t: 'expect' }
  | { t: 'seek'; position: number; at: number }
  | { t: 'rate'; rate: number; position: number; at: number }
  /** Card APP20: I hold the other one's hand, in a room of exactly two. Said again every few seconds while the finger rests. */
  | { t: 'touch'; on: boolean }
  | { t: 'react'; emoji: Reaction; sticker?: undefined }
  /** Odadaki bir özel emojiyle (GIF/resim) tepki ver. */
  | { t: 'react'; sticker: string; emoji?: undefined }
  /** Odaya özel emoji ekle (küçültülmüş resim ya da GIF, data: adresi). Kimliğini sunucu hesaplar. */
  | { t: 'sticker-add'; data: string }
  /** Özel emojiyi odadan kaldır (ekleyen ya da yönetici). */
  | { t: 'sticker-remove'; id: string }
  /** Remove every custom emoji from the room (host only). */
  | { t: 'sticker-clear' }
  /** Videonun şu anını pinle (an'ı sunucu hesaplar); isteğe bağlı kısa not. */
  | { t: 'pin'; note?: string }
  /** Pini kaldır (kendi pinin ya da yöneticiysen herhangi biri). */
  | { t: 'unpin'; id: string }
  /** `image`: a picture sent in chat (0.9.88, `isChatImageData`); then `text` may be empty. */
  | { t: 'chat'; text: string; image?: string; /** R13: a private message to this member id (text only). */ to?: string };

export type ErrorCode =
  | 'bad_message'
  | 'not_joined'
  | 'version'
  | 'room_full'
  /** LOAD1: the room has places, but too many connections are saying hello at once; the page tries again in ~2 s. */
  | 'join_busy'
  /** QUOTA1a: this address already has `ROOM_IP_CONNECTIONS` connections in the room. */
  | 'room_ip_full'
  /** QUOTA1a: this connection sent far more than a person would; it is closed (the page reconnects). */
  | 'flood'
  | 'rate_limited'
  | 'queue_full'
  /** Card MUS3: "Wrong song?" has no other result left for this song. */
  | 'song_last'
  /** Oda yöneticisi seni çıkardı (ya da kısa süre önce çıkarılmıştın). */
  | 'kicked'
  /** R12: too many people are already waiting at the door; try again later. */
  | 'knock_busy'
  /** R13: the person a private message was for is not in the room any more. */
  | 'private_gone'
  /** Bu işlem sadece oda yöneticisine açık. */
  | 'not_host'
  /** Sesli sohbet dolu (VOICE_MAX) ya da bu sunucuda kapalı. */
  | 'voice_full'
  | 'voice_unavailable'
  /** Aynı anda açık kamera sınırı (CAM_MAX) dolu. */
  | 'cam_full'
  /** Odada zaten bir yayın var / yayının izleyici sınırı dolu. */
  | 'live_busy'
  | 'live_full'
  /** Yayını sadece yönetici açabilir (`settings.liveHostOnly`) / yönetici yayınını durdurdu. */
  | 'live_host'
  | 'live_stopped'
  /** Card FD1: only the host starts, steers or stops this room's feed (`settings.feedHostOnly`). */
  | 'feed_host'
  /** Odada başka biri oyun açmış (önce o bitmeli; açan ya da yönetici değiştirebilir). */
  | 'game_busy'
  /** The room already has `MAX_TABLES` tables. */
  | 'tables_full'
  /** I already have a table with people at it (close it first). */
  | 'table_own'
  /** Odada açık sayfayı (filmi) hâlâ izleyenler var: herkes odaya dönmeden yeni video açılamaz. */
  | 'others_watching'
  /** Özet için henüz yeterince şey olmadı. */
  | 'recap_empty'
  /** Card RC1: this session's recap was already shown to everyone / is not ready (30 min together) yet. */
  | 'recap_shown'
  | 'recap_not_ready'
  /** No TV is waiting with that code (wrong, used or expired) / the TV's link token is no longer valid. */
  | 'tv_code'
  | 'tv_token'
  /** Security L4: a video file / film page link that is not a public https address. */
  | 'bad_link';

/** Sunucu → istemci. */
export type ServerMessage =
  | {
      t: 'welcome';
      you: string;
      state: PlaybackState;
      queue: QueueItem[];
      members: Member[];
      /** Oda yöneticisinin üye ID'si. */
      hostId: string | null;
      /**
       * QA4: this browser holds the room's host key (the real host; never true for a guest who only acts as host while
       * the host is away). Only the owner saves, renames or unsaves the room and sees it as 👑 "theirs" on the home page.
       */
      owner?: boolean;
      chat: ChatMessage[];
      /** Card CH1: older chat is kept; ask for this page with `chat-older` (absent: `chat` is everything). */
      chatMore?: number;
      /** Eski sunucular yollamaz. */
      settings?: RoomSettings;
      /** Şu an beklenenler (üye ID'leri). */
      waiting?: string[];
      /** Açık videonun pinlenmiş anları. */
      pins?: PinList;
      /** Sesli sohbet bu sunucuda açık mı (kapatıldıysa ya da eski sunucuysa yok/false). */
      voice?: boolean;
      /** Sesin taşınma yolu (yoksa p2p). */
      voiceMode?: VoiceMode;
      /** Odada açık oyun (yoksa yok). Old clients: the newest table. */
      game?: RoomGame;
      /** The room's game tables, oldest first. */
      tables?: RoomGame[];
      /** Card SH2: the room's running feed (absent: none). */
      feed?: FeedInfo;
      /** Card RC1: the recap showing now (absent: none) and how close this session is to its recap. */
      recapShow?: RecapShow;
      recapStatus?: RecapStatus;
      /** Card FR1: the film poll running or showing its results (absent: none). */
      rate?: FilmRate;
    }
  | { t: 'pong'; c: number; s: number }
  | { t: 'state'; state: PlaybackState; action: PlaybackAction; by: Member; /** Kayıtlı odada video kaldığı yerden açıldıysa o saniye. */ resumed?: number; /** Card QA6 (1): the video ended with nothing queued: the room stopped by itself (`by` is the system). */ ended?: true }
  | { t: 'queue'; queue: QueueItem[]; change: QueueChange | null }
  /** Video beklemeden yayınlanır; başlığı sonradan bulununca bu mesaj gelir. */
  | { t: 'title'; itemId: string; title: string }
  | { t: 'members'; members: Member[]; hostId: string | null; /** Card HOST1: a saved room's owner is away (`hostId` only acts for them). */ ownerAway?: true }
  /** QA4: the room's host key moved to (true) or away from (false) this browser ("Make host", the host gone for good). */
  | { t: 'owner'; value: boolean }
  /** Sesli sohbet bağlantı işinin cevabı (`id` isteğinki). */
  | ({ t: 'rtc'; id: number } & RtcResult)
  /** Eşler arası seste bir üyeden gelen bağlantı mesajı. */
  | { t: 'signal'; from: string; data: Signal }
  /** Yayının bağlantı mesajı (yayıncıdan izleyiciye ya da tersi). */
  | { t: 'live-signal'; from: string; data: Signal }
  /** Biri odadan çıkarıldı (herkese duyurulur). */
  | { t: 'kicked'; who: Member; by: Member }
  /** Yasaklılar listesi (sadece yöneticiye; değişince ve yönetici değişince gelir). */
  | { t: 'bans'; bans: BanEntry[] }
  /** R12: to someone at the door: waiting for the host (`hostHere`: a host is connected and can answer). */
  | { t: 'knock-wait'; hostHere: boolean }
  /** R12: to the host: who is waiting at the door (all of them, oldest first; empty = nobody). */
  | { t: 'knocks'; list: KnockEntry[] }
  /** Oda takılan birini bekliyor (boş liste: bekleme bitti). */
  | { t: 'waiting'; ids: string[] }
  /** `by` (card PARTY1): who switched the party lights, only on that change ("Alex turned the party lights on"). */
  | { t: 'settings'; settings: RoomSettings; by?: Member }
  /** emoji ya da sticker (odadaki özel emojinin kimliği) gelir. */
  | { t: 'reaction'; emoji?: Reaction; sticker?: string; by: Member }
  /** Card APP20: `by` (a member's id) holds my hand, or has let go. Without a new word for a few seconds it has ended too. */
  | { t: 'touch'; by: string; on: boolean }
  /** Biri film sayfasından odaya döndü (gönderen hariç herkese). */
  | { t: 'home'; by: Member }
  /** The room's tip jar: how full it is, its size, and the film (room item) its +10 % is for after it filled. */
  | { t: 'tipjar'; fill: number; size: number; boost: string | null; by?: Member }
  /** A cutting from someone in the room (only to its recipient). */
  | { t: 'gift'; from: Member; plant: string }
  /** Odada oyun açıldı (`game`) ya da bitti (`null`); `by`: bitireni. */
  | { t: 'game'; game: RoomGame | null; by?: Member }
  /** The tables changed: the full list, plus what happened (a table opened, or one closed and by whom). */
  | { t: 'tables'; tables: RoomGame[]; opened?: string; closed?: string; by?: Member }
  /** Odaya bir özel emoji eklendi (girişte de odadakiler tek tek gelir). */
  /** `mine`: only in the copy sent to the person who added it (so they can remove it after a reload). */
  | { t: 'sticker'; sticker: Sticker; mine?: boolean }
  /** Bir özel emoji odadan kaldırıldı. */
  | { t: 'sticker-removed'; id: string }
  /** Açık videonun pinleri değişti (tam liste). */
  | { t: 'pins'; pins: PinList }
  | { t: 'chat'; message: ChatMessage }
  /** Data of a chat image (sent before its message, and one by one after `welcome` for the history). */
  | { t: 'chat-image'; id: string; data: string }
  /** Card MSG1: a chat message was deleted; `message` is what now stands in its place (`deleted` set, no text). */
  | { t: 'chat-deleted'; message: ChatMessage }
  /**
   * Card CHAT1: reactions on chat messages now (after `welcome` and `chat-older`: every listed message that has some;
   * after a change: that message, `r` empty when none are left). Who reacted is never sent, only `me` on mine.
   */
  | { t: 'chat-reacts'; list: ChatReacts[] }
  | { t: 'error'; code: ErrorCode }
  /** Relayed from my paired TV / my phone (`TvOp`); `present` comes from the server: my TV joined (true) or left. */
  | { t: 'tv'; op: TvOp | 'present' | 'linked'; value?: number | boolean }
  | { t: 'recap'; recap: Recap; by: Member }
  | { t: 'recaps'; recaps: Recap[] }
  /** Card RC1: the show starts (`show`) or ends (`null`, `by` = who ended it). */
  | { t: 'recap-show'; show: RecapShow | null; by?: string }
  | { t: 'recap-status'; status: RecapStatus }
  /** Card RC1: to the host's tabs only: someone asks to see the recap (display name only). */
  | { t: 'recap-ask'; name: string }
  /** Card RC3: someone's pose for the group photo (public person id). */
  | { t: 'recap-pose'; id: string; pose: PhotoPose }
  /** Card RC3: a new take of the group photo ("↻ One more"). */
  | { t: 'recap-photo'; photo: RecapPhoto }
  /** Card FR1: the room's film poll changed (started, someone answered, results out) or closed (`null`). */
  | { t: 'rate'; rate: FilmRate | null }
  /** Card APP17: the round as everybody may see it, or its end. `mine`: what I said so far, only to me. `found`: the card all of them wanted; the room loads it. */
  | { t: 'both'; both: Both | null; mine?: string; found?: BothCard }
  /** Card NX2: the hand remote of the film page now in the room changed (`null`: nothing pressed yet). */
  | { t: 'hand'; hand: HandSync | null }
  /** Card CH1: an older page of the chat (oldest first); `more`: the page before it, if any. */
  | { t: 'chat-older'; page: number; messages: ChatMessage[]; more?: number }
  /** Card SH2: the room's feed changed (null: it stopped). */
  | { t: 'feed'; feed: FeedInfo | null; stopper?: string }
  /** Card SH2: the ids the room has played (only to the one who asked), oldest first. */
  | { t: 'feed-played'; ids: string[] };

/** Verilen sunucu saatinde videonun kaçıncı saniyede olması gerektiği. */
/**
 * Card SH1 (2): a Short starts this long after it is chosen (the room holds it at 0:00, silently), so every viewer has
 * loaded it and they all start from 0:00 together, instead of joining a second or two in.
 */
export const SHORT_LEAD_MS = 1500;
/**
 * Card VS1: alone, a video that starts from its beginning is held silently at 0:00 for at most this long (no "3-2-1":
 * that needs two people), so the player loads first and the room's clock starts when it can really play. It ends as
 * soon as the player says it is primed (`SHORT_START_MARGIN_MS` later); a slow player does not hold it longer.
 */
export const START_LEAD_MS = 3000;
/** Card SH1 (2): once every viewer is primed, a Short starts this long later (time for the "start" to reach them all). */
export const SHORT_START_MARGIN_MS = 250;
/** Card SH1 (2): a room that waits for someone this early in a video waits at 0:00, so nobody loses the start. */
export const WAIT_REWIND_S = 3;

/** Where the "everyone ready" wait pauses the room: at 0:00 in a video's first seconds, else where it is. */
export function waitPausePosition(state: PlaybackState, serverNow: number): number {
  const at = expectedPosition(state, serverNow);
  return at < WAIT_REWIND_S ? 0 : at;
}

export function expectedPosition(state: PlaybackState, serverNow: number): number {
  if (state.paused) return state.position;
  const elapsed = Math.max(0, serverNow - state.updatedAt) / 1000;
  return state.position + elapsed * state.rate;
}

// ---- Doğrulama ----
// Sunucu, istemciden gelen hiçbir şeye körü körüne güvenmez. Geçerli bulunan
// veriler de yeni nesnelere kopyalanır; böylece fazladan alanlar sızmaz.

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
/** TikTok video ids are long numbers; handles are letters, digits, `.` and `_`. */
export const TIKTOK_ID = /^\d{8,25}$/;
export const TIKTOK_USER = /^[A-Za-z0-9._]{1,40}$/;
/** Vimeo video ids are numbers; an unlisted video's hash is hex. */
export const VIMEO_ID = /^\d{1,12}$/;
export const VIMEO_HASH = /^[0-9a-f]{6,20}$/i;
export const SOUNDCLOUD_SLUG = /^[A-Za-z0-9_-]{1,100}$/;
export const SOUNDCLOUD_SECRET = /^s-[A-Za-z0-9]{3,32}$/;
export const TWITCH_VIDEO = /^\d{1,12}$/;
export const TWITCH_CLIP = /^[A-Za-z0-9_-]{3,100}$/;
/** A Twitch channel (4–25 letters, digits, `_`) or a Kick channel (letters, digits, `_`, `-`). */
export const LIVE_CHANNEL = /^[A-Za-z0-9_-]{1,25}$/;
/**
 * SEC8-3 (review 8, R8-3): ids the server uses as keys of plain objects never take a name `Object.prototype` has
 * (`__proto__`, `constructor`, `hasOwnProperty` …): `people['__proto__'] = …` would change every object in the isolate.
 */
const NOT_PROTO = `(?!(?:${Object.getOwnPropertyNames(Object.prototype).join('|')})$)`;
const ITEM_ID = new RegExp(`^${NOT_PROTO}[A-Za-z0-9_-]{1,32}$`);
/** Tarayıcının kalıcı kimliği (bkz. hello.cid). */
export const CLIENT_ID = new RegExp(`^${NOT_PROTO}[A-Za-z0-9_-]{8,40}$`);

// ---- TV (0.9.91.x): a TV shows the room, a paired phone is its remote ----
/** The pairing code a TV shows (typed on the phone or read from its QR). */
export const TV_CODE = /^\d{6}$/;
/** The link token a TV gets when paired (random, from the room). */
export const TV_TOKEN = /^[a-f0-9]{32}$/;
/**
 * Phone ⇄ TV operations: `unlink` (the TV leaves), `chat` (show messages on the TV: value boolean), `volume` (friends'
 * voices on the TV, 0–100), `voice` (the TV listens to voice: boolean), `play` (play / pause toggle from the remote),
 * `state` (the TV reports: value = its volume; sent when it joins and after each change).
 */
export const TV_OPS = ['unlink', 'chat', 'volume', 'voice', 'play', 'state'] as const;
export type TvOp = (typeof TV_OPS)[number];

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function isPosition(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 && x < 1e6;
}

function isTimestamp(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x > 0;
}

function isItemId(x: unknown): x is string {
  return typeof x === 'string' && ITEM_ID.test(x);
}

export function isValidRate(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x >= MIN_RATE && x <= MAX_RATE;
}

export function isReaction(x: unknown): x is Reaction {
  return typeof x === 'string' && ((REACTIONS as readonly string[]).includes(x) || (CHAT_REACTIONS as readonly string[]).includes(x) || TONED.has(x));
}

export const ROOM_NAME_MAX = 40;

const PICTO = /\p{Extended_Pictographic}/u;
/**
 * Security L1: one cleaner for every text a person types that others see (names, room names, chat, pin notes, titles,
 * guesses). Control characters become spaces; invisible format characters (zero-width spaces, right-to-left and other
 * direction marks and isolates, the BOM…) are removed, so nobody can look exactly like someone else or turn a
 * message around. Kept: the zero-width joiner between two emoji (👨‍👩‍👧) and the tag characters of a flag emoji
 * (🏴 + tags). Lone surrogates are dropped; spaces collapse; the result is cut to `max` code points.
 */
export function cleanText(x: string, max: number): string {
  const chars = Array.from(x.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, ''));
  const out: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]!;
    if (/\p{Cc}/u.test(c)) {
      out.push(' ');
      continue;
    }
    if (/\p{Cf}/u.test(c)) {
      const cp = c.codePointAt(0)!;
      const prev = out[out.length - 1] ?? '';
      const next = chars[i + 1] ?? '';
      const joiner = cp === 0x200d && PICTO.test(prev) && PICTO.test(next);
      const tag = cp >= 0xe0020 && cp <= 0xe007f && (prev === '\u{1F3F4}' || (prev.codePointAt(0) ?? 0) >= 0xe0020);
      if (joiner || tag) out.push(c);
      continue;
    }
    out.push(c);
  }
  return Array.from(out.join('').replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim();
}

/** Oda adı: boşluklar sadeleşir, en fazla ROOM_NAME_MAX karakter. */
export function cleanRoomName(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const name = cleanText(x, ROOM_NAME_MAX);
  return name.length > 0 ? name : null;
}

export function cleanName(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const name = cleanText(x, NAME_MAX_LENGTH);
  return name.length > 0 ? name : null;
}

/**
 * Özel emojiler (sticker): kullanıcının eklediği resim/GIF, `data:image/...;base64,` olarak.
 * Sadece raster biçimler (SVG yok: betik taşıyabilir). Oda başına en fazla MAX_STICKERS;
 * dolunca en eskisi gider. Kimlik verinin SHA-256 özetinin ilk 12 hanesi (iki taraf da hesaplar).
 */
export const STICKER_MAX_CHARS = 280_000;
export const MAX_STICKERS = 24;
/** Largest raw client message: an image plus a full chat text (JSON-escaped). */
const BIG_MESSAGE_MAX = STICKER_MAX_CHARS + 6 * CHAT_MAX_LENGTH + 64;
const STICKER_DATA = /^data:image\/(?:png|gif|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
const STICKER_ID = /^[0-9a-f]{12}$/;

export interface Sticker {
  id: string;
  data: string;
}

export function isStickerData(x: unknown): x is string {
  return typeof x === 'string' && x.length <= STICKER_MAX_CHARS && STICKER_DATA.test(x);
}

/**
 * Images in chat (0.9.88): the same raster formats and size limit as custom emojis (photos are scaled to ≤1024 px WebP
 * in the browser first, which also drops EXIF/GPS). Id = `stickerId(data)`. A room keeps the images of its chat history,
 * at most MAX_CHAT_IMAGES; they are deleted with the room.
 */
export const MAX_CHAT_IMAGES = 12;

export function isChatImageData(x: unknown): x is string {
  return isStickerData(x);
}

export function isStickerId(x: unknown): x is string {
  return typeof x === 'string' && STICKER_ID.test(x);
}

export async function stickerId(data: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return Array.from(new Uint8Array(digest).slice(0, 6), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Pin notu en fazla bu kadar karakter; bir videoda en fazla MAX_PINS pin. */
export const PIN_NOTE_MAX = 60;
export const MAX_PINS = 50;

/** Videonun pinlenmiş bir anı. `by` pinleyen (sadece isim/avatar; kimlik bilgisi gitmez). */
export interface Pin {
  id: string;
  /** Videonun kaçıncı saniyesi. */
  at: number;
  note?: string;
  by: { id: string; name: string; avatar?: Avatar };
}

/** Bir videonun pinleri (video değişince sıfırlanır). */
export interface PinList {
  itemId: string;
  pins: Pin[];
}

export function cleanChatText(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const text = cleanText(x, CHAT_MAX_LENGTH);
  return text.length > 0 ? text : null;
}

/**
 * A podcast episode's cover art: only from Apple's image servers. Card UI6d took the podcast search out; the optional
 * field stays so a queue or history saved before still plays with its art (no protocol change).
 */
const POSTER = /^https:\/\/[a-z0-9-]+\.mzstatic\.com\/[^\s"'<>]{1,500}$/;

export function cleanMedia(x: unknown): Media | null {
  if (!isObject(x)) return null;
  if (x.kind === 'test') return { kind: 'test' };
  if (x.kind === 'youtube') {
    if (typeof x.id !== 'string' || !YOUTUBE_ID.test(x.id)) return null;
    return x.short === true ? { kind: 'youtube', id: x.id, short: true } : { kind: 'youtube', id: x.id };
  }
  if (x.kind === 'tiktok') {
    if (typeof x.id !== 'string' || !TIKTOK_ID.test(x.id)) return null;
    return typeof x.user === 'string' && TIKTOK_USER.test(x.user) ? { kind: 'tiktok', id: x.id, user: x.user } : { kind: 'tiktok', id: x.id };
  }
  if (x.kind === 'vimeo') {
    if (typeof x.id !== 'string' || !VIMEO_ID.test(x.id)) return null;
    return typeof x.hash === 'string' && VIMEO_HASH.test(x.hash) ? { kind: 'vimeo', id: x.id, hash: x.hash } : { kind: 'vimeo', id: x.id };
  }
  if (x.kind === 'soundcloud') {
    if (typeof x.user !== 'string' || !SOUNDCLOUD_SLUG.test(x.user) || typeof x.track !== 'string' || !SOUNDCLOUD_SLUG.test(x.track)) return null;
    return typeof x.secret === 'string' && SOUNDCLOUD_SECRET.test(x.secret)
      ? { kind: 'soundcloud', user: x.user, track: x.track, secret: x.secret }
      : { kind: 'soundcloud', user: x.user, track: x.track };
  }
  if (x.kind === 'twitch') {
    if (typeof x.video === 'string' && TWITCH_VIDEO.test(x.video)) return { kind: 'twitch', video: x.video };
    return typeof x.clip === 'string' && TWITCH_CLIP.test(x.clip) ? { kind: 'twitch', clip: x.clip } : null;
  }
  if (x.kind === 'live') {
    if ((x.site !== 'twitch' && x.site !== 'kick') || typeof x.channel !== 'string' || !LIVE_CHANNEL.test(x.channel)) return null;
    return { kind: 'live', site: x.site, channel: x.channel };
  }
  if (x.kind === 'radio') {
    if (typeof x.url !== 'string' || x.url.length > 2048) return null;
    try {
      const url = new URL(x.url);
      return url.protocol === 'https:' ? { kind: 'radio', url: url.toString() } : null;
    } catch {
      return null;
    }
  }
  if (x.kind === 'html5' || x.kind === 'page') {
    if (typeof x.url !== 'string' || x.url.length > 2048) return null;
    try {
      const url = new URL(x.url);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
      if (x.kind === 'html5' && typeof x.poster === 'string' && POSTER.test(x.poster)) return { kind: 'html5', url: url.toString(), poster: x.poster };
      return { kind: x.kind, url: url.toString() };
    } catch {
      return null;
    }
  }
  return null;
}

export function cleanTitle(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const title = cleanText(x, TITLE_MAX_LENGTH);
  return title ? title : null;
}

/**
 * Security L4: a video file or film page link that every viewer's browser will open must point to the public web:
 * no user name / password in it, no IP address, no `localhost`, `.local`, `.internal` or single-label host (a device
 * on the viewer's own network). A video file must also be `https:` (an `http:` file on our https site is blocked by the
 * browser anyway). The room applies it to new `load` / `enqueue`, except on a local test server.
 */
export function isPublicMedia(media: Media): boolean {
  if (media.kind !== 'html5' && media.kind !== 'page' && media.kind !== 'radio') return true;
  let url: URL;
  try {
    url = new URL(media.url);
  } catch {
    return false;
  }
  if (url.username || url.password) return false;
  if (media.kind !== 'page' && url.protocol !== 'https:') return false;
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!host.includes('.') || host.startsWith('[') || /^[\d.]+$/.test(host)) return false;
  return !/(^|\.)(localhost|local|internal|lan|home\.arpa|intranet)$/.test(host);
}

export function isValidMedia(x: unknown): x is Media {
  return cleanMedia(x) !== null;
}

/** Ses akışının adı (istemci verir; Cloudflare'de oturum içinde benzersiz). */
export function isTrackName(x: unknown): x is string {
  return typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x);
}

function isSdp(x: unknown): x is string {
  return typeof x === 'string' && x.length <= SDP_MAX && x.startsWith('v=0');
}

function isMid(x: unknown): x is string {
  return typeof x === 'string' && /^[A-Za-z0-9]{1,8}$/.test(x);
}

/** Bağlantı mesajını doğrular ve yeni nesneye kopyalar (sadece bilinen alanlar, makul boyut). */
export function cleanSignal(x: unknown): Signal | null {
  if (!isObject(x)) return null;
  if (x.ask === true) return { ask: true };
  if (x.heal === 1 || x.heal === 2) return isConnId(x.c) ? { heal: x.heal, c: x.c } : { heal: x.heal };
  if (isObject(x.sdp)) {
    const { type, sdp } = x.sdp;
    if (!((type === 'offer' || type === 'answer') && isSdp(sdp))) return null;
    return isConnId(x.c) ? { sdp: { type, sdp }, c: x.c } : { sdp: { type, sdp } };
  }
  if (isObject(x.candidate)) {
    const { candidate, sdpMid, sdpMLineIndex } = x.candidate;
    if (typeof candidate !== 'string' || candidate.length > 1000) return null;
    const out: { candidate: string; sdpMid?: string | null; sdpMLineIndex?: number | null } = { candidate };
    if (sdpMid === null || (typeof sdpMid === 'string' && sdpMid.length <= 16)) out.sdpMid = sdpMid;
    if (sdpMLineIndex === null || (typeof sdpMLineIndex === 'number' && Number.isInteger(sdpMLineIndex) && sdpMLineIndex >= 0 && sdpMLineIndex < 64)) out.sdpMLineIndex = sdpMLineIndex;
    return isConnId(x.c) ? { candidate: out, c: x.c } : { candidate: out };
  }
  return null;
}

/** A signal's connection id (VC2): short letters and digits only. */
function isConnId(x: unknown): x is string {
  return typeof x === 'string' && /^[A-Za-z0-9]{1,16}$/.test(x);
}

function cleanRtc(m: Record<string, unknown>): ClientMessage | null {
  const id = m.id;
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || id > 1e9) return null;
  switch (m.op) {
    case 'session':
      return { t: 'rtc', id, op: 'session' };
    case 'publish':
      return isSdp(m.sdp) && isMid(m.mid) && isTrackName(m.track) ? { t: 'rtc', id, op: 'publish', sdp: m.sdp, mid: m.mid, track: m.track } : null;
    case 'pull':
      return isItemId(m.from) ? { t: 'rtc', id, op: 'pull', from: m.from } : null;
    case 'renegotiate':
      return isSdp(m.sdp) ? { t: 'rtc', id, op: 'renegotiate', sdp: m.sdp } : null;
    case 'close': {
      const mids = Array.isArray(m.mids) ? m.mids.filter(isMid).slice(0, VOICE_MAX) : [];
      return mids.length ? { t: 'rtc', id, op: 'close', mids } : null;
    }
    default:
      return null;
  }
}

/** Card MUS3: a song list from a client: 1 … SONG_LIST_MAX songs, each text cleaned (`cleanText`), lengths sane. */
function cleanSongs(x: unknown): ClientMessage | null {
  if (!Array.isArray(x) || x.length === 0 || x.length > SONG_LIST_MAX) return null;
  const list: SongLine[] = [];
  for (const entry of x) {
    if (!isObject(entry) || typeof entry.q !== 'string') return null;
    const q = cleanText(entry.q, SONG_TEXT_MAX);
    if (q.length < 2) continue;
    const len = entry.len;
    list.push(Number.isInteger(len) && (len as number) > 0 && (len as number) <= SONG_LEN_MAX ? { q, len: len as number } : { q });
  }
  return list.length ? { t: 'songs', list } : null;
}

export function parseClientMessage(raw: string): ClientMessage | null {
  // Only a custom emoji or a chat image is this big; their data length is checked again below.
  if (raw.length > BIG_MESSAGE_MAX) return null;
  let m: unknown;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(m)) return null;
  // Sadece özel emoji ve sesli sohbetin SDP'si büyük olabilir.
  if (raw.length > MAX_MESSAGE_BYTES && m.t !== 'sticker-add' && !(m.t === 'chat' && m.image !== undefined) && !((m.t === 'rtc' || m.t === 'signal' || m.t === 'live-signal') && raw.length <= RTC_MESSAGE_MAX) && !(m.t === 'songs' && raw.length <= SONGS_MESSAGE_MAX)) return null;

  switch (m.t) {
    case 'hello': {
      const name = cleanName(m.name);
      if (typeof m.v !== 'number' || name === null) return null;
      // Avatar ve kalıcı kimlik isteğe bağlı: geçersizse sessizce yok sayılır, katılım engellenmez.
      const hello: Extract<ClientMessage, { t: 'hello' }> = { t: 'hello', v: m.v, name };
      if (isAvatar(m.avatar)) hello.avatar = m.avatar;
      if (typeof m.cid === 'string' && CLIENT_ID.test(m.cid)) hello.cid = m.cid;
      if (m.client === 'web' || m.client === 'ext') hello.client = m.client;
      if (isItemId(m.prev)) hello.prev = m.prev;
      if (typeof m.tv === 'string' && TV_TOKEN.test(m.tv)) hello.tv = m.tv;
      if (m.away === true) hello.away = true;
      return hello;
    }
    case 'away':
    case 'party':
      return typeof m.on === 'boolean' ? { t: m.t, on: m.on } : null;
    case 'tv-link':
      return typeof m.code === 'string' && TV_CODE.test(m.code) ? { t: 'tv-link', code: m.code } : null;
    case 'tv': {
      if (!(TV_OPS as readonly unknown[]).includes(m.op)) return null;
      const out: Extract<ClientMessage, { t: 'tv' }> = { t: 'tv', op: m.op as TvOp };
      if (typeof m.value === 'boolean') out.value = m.value;
      else if (typeof m.value === 'number' && Number.isFinite(m.value)) out.value = Math.max(0, Math.min(100, Math.round(m.value)));
      return out;
    }
    case 'rename': {
      const name = cleanName(m.name);
      if (name === null) return null;
      return isAvatar(m.avatar) ? { t: 'rename', name, avatar: m.avatar } : { t: 'rename', name };
    }
    case 'knock-answer':
      return isItemId(m.id) && typeof m.allow === 'boolean' ? { t: 'knock-answer', id: m.id, allow: m.allow } : null;
    case 'kick':
    case 'make-host':
    case 'unban':
    case 'unpin':
    case 'chat-delete':
      return isItemId(m.id) ? { t: m.t, id: m.id } : null;
    case 'ready':
      if (typeof m.ready !== 'boolean') return null;
      return { t: 'ready', ready: m.ready, ...(typeof m.ad === 'boolean' ? { ad: m.ad } : {}), ...(isItemId(m.primed) ? { primed: m.primed } : {}) };
    case 'settings': {
      const out: Extract<ClientMessage, { t: 'settings' }> = { t: 'settings' };
      for (const key of ['waitForAll', 'hostOnly', 'lockQueue', 'autoNext', 'loop', 'loopHostOnly', 'saved', 'noReactions', 'liveHostOnly', 'feedHostOnly', 'countdown', 'knock'] as const) {
        if (typeof m[key] === 'boolean') out[key] = m[key] as boolean;
      }
      if ((REACTION_GAPS as readonly unknown[]).includes(m.reactionGap)) out.reactionGap = m.reactionGap as ReactionGap;
      const name = cleanRoomName(m.name);
      if (name) out.name = name;
      if (m.startsAt === null) out.startsAt = null;
      else if (isTimestamp(m.startsAt)) out.startsAt = m.startsAt;
      return Object.keys(out).length > 1 ? out : null;
    }
    case 'vote':
      return isItemId(m.id) && typeof m.up === 'boolean' ? { t: 'vote', id: m.id, up: m.up } : null;
    case 'chat-older':
      return Number.isInteger(m.page) && (m.page as number) >= 0 && (m.page as number) < 1e9 ? { t: 'chat-older', page: m.page as number } : null;
    case 'recap-show':
      return m.lab === true ? { t: 'recap-show', lab: true } : { t: 'recap-show' };
    case 'recap-pose':
      return isPhotoPose(m.pose) ? { t: 'recap-pose', pose: m.pose } : null;
    case 'rate-answer': {
      if (typeof m.id !== 'string' || m.id.length === 0 || m.id.length > 40) return null;
      const answer = cleanRateAnswer(m);
      return answer ? { t: 'rate-answer', id: m.id, ...answer } : null;
    }
    case 'hand': {
      if (!(HAND_OPS as readonly unknown[]).includes(m.op)) return null;
      const at = m.op === 'pause' ? cleanHandAt(m.at) : null;
      return at ? { t: 'hand', op: 'pause', at } : { t: 'hand', op: m.op as HandOp };
    }
    case 'both': {
      if (m.op === 'open') {
        const cards = cleanBothCards(m.cards);
        return cards ? { t: 'both', op: 'open', cards } : null;
      }
      if (!isItemId(m.id)) return null;
      if (m.op === 'join' || m.op === 'leave' || m.op === 'close') return { t: 'both', op: m.op, id: m.id };
      return m.op === 'say' && Number.isInteger(m.card) && (m.card as number) >= 0 && (m.card as number) < BOTH_MAX && typeof m.yes === 'boolean'
        ? { t: 'both', op: 'say', id: m.id, card: m.card as number, yes: m.yes } : null;
    }
    case 'rate-start':
    case 'rate-end':
    case 'recap':
    case 'recap-save':
    case 'recaps':
    case 'recap-end':
    case 'recap-ask':
    case 'recap-photo-again':
    case 'home':
    case 'tip':
      return { t: m.t };
    case 'gift':
      return typeof m.to === 'string' && m.to.length <= 40 && typeof m.plant === 'string' && /^[a-z][a-z-]{1,30}$/.test(m.plant) ? { t: 'gift', to: m.to, plant: m.plant } : null;
    case 'voice': {
      if (typeof m.on !== 'boolean') return null;
      const out: Extract<ClientMessage, { t: 'voice' }> = { t: 'voice', on: m.on };
      if (typeof m.mic === 'boolean') out.mic = m.mic;
      if (isTrackName(m.track)) out.track = m.track;
      if (typeof m.cam === 'boolean') out.cam = m.cam;
      if (m.switching === true) out.switching = true;
      if (m.deaf === true) out.deaf = true;
      return out;
    }
    case 'rtc':
      return cleanRtc(m);
    case 'signal':
    case 'live-signal': {
      const data = cleanSignal(m.data);
      return isItemId(m.to) && data ? { t: m.t, to: m.to, data } : null;
    }
    case 'live':
      if (typeof m.on !== 'boolean') return null;
      return m.on && (m.kind === 'screen' || m.kind === 'camera') ? { t: 'live', on: true, kind: m.kind } : { t: 'live', on: false };
    case 'live-watch':
      return typeof m.on === 'boolean' ? { t: 'live-watch', on: m.on } : null;
    case 'live-stop':
      return { t: 'live-stop' };
    case 'game':
      if (m.end === true) return { t: 'game', end: true };
      return (ROOM_GAME_KINDS as readonly unknown[]).includes(m.kind) ? { t: 'game', kind: m.kind as RoomGameKind } : null;
    case 'table':
      if ((ROOM_GAME_KINDS as readonly unknown[]).includes(m.open)) return { t: 'table', open: m.open as RoomGameKind };
      return typeof m.close === 'string' && TABLE_ID.test(m.close) ? { t: 'table', close: m.close } : null;
    case 'at':
      if (m.table === null) return { t: 'at', table: null };
      return typeof m.table === 'string' && TABLE_ID.test(m.table) ? { t: 'at', table: m.table } : null;
    case 'feed': {
      if (m.feed === null) return { t: 'feed', feed: null };
      const feed = cleanFeedIn(m.feed, cleanText);
      return feed ? { t: 'feed', feed } : null;
    }
    case 'feed-played':
      return { t: 'feed-played' };
    case 'lab':
      return m.op === 'tipjar' || m.op === 'age-images' || m.op === 'chat-fill' || m.op === 'recap-gap' || m.op === 'recap-together' || m.op === 'recap-photo' || m.op === 'song-cap' || m.op === 'age-songs' || m.op === 'idle-fast' || m.op === 'idle-now' || m.op === 'idle-past' || m.op === 'away-fast' || m.op === 'known-past' ? { t: 'lab', op: m.op } : null;
    case 'ping':
      return isTimestamp(m.c) ? { t: 'ping', c: m.c } : null;
    case 'load':
    case 'enqueue': {
      const media = cleanMedia(m.media);
      if (!media) return null;
      // A film page's tab title, a podcast episode's "show · episode" (an audio file with cover art, card P2), or a radio
      // station's name (card SRC3).
      const title = media.kind === 'page' || media.kind === 'radio' || (media.kind === 'html5' && media.poster) ? cleanTitle(m.title) : null;
      const base = title ? { t: m.t, media, title } : { t: m.t, media };
      return m.t === 'enqueue' && m.feed === true ? { ...base, t: 'enqueue', feed: true } : base;
    }
    case 'dequeue':
    case 'jump':
      return isItemId(m.id) ? { t: m.t, id: m.id } : null;
    case 'songs':
      return cleanSongs(m.list);
    case 'song':
      return isItemId(m.id) && (m.op === 'find' || m.op === 'other') ? { t: 'song', id: m.id, op: m.op } : null;
    case 'move':
      if (!isItemId(m.id) || !Number.isInteger(m.to) || (m.to as number) < 0 || (m.to as number) >= QUEUE_MAX_LENGTH) return null;
      return { t: 'move', id: m.id, to: m.to as number };
    case 'next':
      if (!isItemId(m.from)) return null;
      return { t: 'next', from: m.from, ...(m.end === true ? { end: true as const } : {}), ...(m.past === true ? { past: true as const } : {}) };
    case 'prev':
      return isItemId(m.from) ? { t: 'prev', from: m.from } : null;
    case 'play':
    case 'pause':
    case 'seek':
      if (!isPosition(m.position) || !isTimestamp(m.at)) return null;
      return { t: m.t, position: m.position, at: m.at };
    case 'hold': {
      const why = HOLD_WHYS.find((w) => w === m.why);
      return why ? { t: 'hold', why } : null;
    }
    case 'go':
    case 'expect':
      return { t: m.t };
    case 'rate':
      if (!isValidRate(m.rate) || !isPosition(m.position) || !isTimestamp(m.at)) return null;
      return { t: 'rate', rate: m.rate, position: m.position, at: m.at };
    case 'chat-react':
      if (!isItemId(m.id)) return null;
      if (isReaction(m.emoji)) return { t: 'chat-react', id: m.id, emoji: m.emoji };
      return isStickerId(m.sticker) ? { t: 'chat-react', id: m.id, sticker: m.sticker } : null;
    case 'react':
      if (isReaction(m.emoji)) return { t: 'react', emoji: m.emoji };
      return isStickerId(m.sticker) ? { t: 'react', sticker: m.sticker } : null;
    case 'sticker-add':
      return isStickerData(m.data) ? { t: 'sticker-add', data: m.data } : null;
    case 'sticker-remove':
      return isStickerId(m.id) ? { t: 'sticker-remove', id: m.id } : null;
    case 'touch':
      return typeof m.on === 'boolean' ? { t: 'touch', on: m.on } : null;
    case 'sticker-clear':
      return { t: 'sticker-clear' };
    case 'pin': {
      if (m.note === undefined) return { t: 'pin' };
      const note = typeof m.note === 'string' ? cleanText(m.note, PIN_NOTE_MAX) : '';
      return note ? { t: 'pin', note } : { t: 'pin' };
    }
    case 'chat': {
      const text = cleanChatText(m.text);
      if (m.to !== undefined) return isItemId(m.to) && text && m.image === undefined ? { t: 'chat', text, to: m.to } : null;
      if (m.image !== undefined) return isChatImageData(m.image) ? { t: 'chat', text: text ?? '', image: m.image } : null;
      return text ? { t: 'chat', text } : null;
    }
    default:
      return null;
  }
}

/** İnce hız ayarı: ±0.05 adım, MIN_RATE–MAX_RATE arası, iki basamağa yuvarlı. */
export function stepRate(rate: number, direction: 1 | -1): number {
  return Math.min(MAX_RATE, Math.max(MIN_RATE, Math.round((rate + direction * 0.05) * 100) / 100));
}

/** Card UI2: the speed picker's ready speeds, and the top of its custom range (0.25×–3× in 0.05 steps). */
export const PRESET_RATES: readonly number[] = [0.5, 1, 1.25, 1.5, 2];
export const CUSTOM_MAX_RATE = 3;
/** The only speeds YouTube's player plays (it rounds anything else itself, so we pick for it). */
export const YOUTUBE_RATES: readonly number[] = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

/** The fastest the picker offers for this media: 3× at most, less where the player can't (YouTube 2×, TikTok 1×). */
function pickerMax(media: Media | null | undefined): number {
  return Math.min(CUSTOM_MAX_RATE, maxRateFor(media));
}

/** A wanted speed made playable here: in range, on 0.05 steps; on YouTube the nearest of its own speeds. */
export function fitRate(media: Media | null | undefined, wanted: number): number {
  const top = pickerMax(media);
  const clamped = Math.min(top, Math.max(MIN_RATE, Number.isFinite(wanted) ? wanted : 1));
  if (media?.kind === 'youtube') {
    return YOUTUBE_RATES.reduce((best, r) => (Math.abs(r - clamped) < Math.abs(best - clamped) ? r : best), 1);
  }
  return Math.round(clamped * 20) / 20;
}

/** One − / + press from `current`: 0.05 on a file, YouTube's next own speed on YouTube; it stops at the ends. */
export function stepRateFor(media: Media | null | undefined, current: number, direction: 1 | -1): number {
  if (media?.kind === 'youtube') {
    const next = direction > 0 ? YOUTUBE_RATES.find((r) => r > current + 1e-6) : [...YOUTUBE_RATES].reverse().find((r) => r < current - 1e-6);
    return fitRate(media, next ?? current);
  }
  return fitRate(media, Math.round((current + direction * 0.05) * 100) / 100);
}
