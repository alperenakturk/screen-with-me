// 🐞 Test Lab, 🧪 Scenarios (card DL5, lane B): one-click scripted checks of two-person flows, run with the fake friends
// (DL2) and the 🎬 accidents (DL4). Each step says ✓ or ✗ (with why); a scenario stops at its first ✗ and always cleans
// up after itself (its friends leave, a setting it changed goes back). Everything goes through the room's own paths
// (`DebugRoom.lab`, the friends' ordinary connections) and the page as it shows; nothing here is a server power. Part of
// the lab chunk (lazy, never loaded with the lab off).
import { el } from '../dom.ts';
import { debugRoom, labFail, type LabCommand, type LabText, type RoomLab } from '../debug-lab.ts';
import { errorText, say } from './lab-text.ts';
import { MAX_FRIENDS, type FakeFriend } from './lab-friends.ts';

export interface ScenarioFriends {
  list(): readonly FakeFriend[];
  add(count: number): LabText;
  removeAll(): LabText;
}

type Mark = 'ok' | 'fail' | 'skip';
export interface StepResult {
  title: LabText;
  mark: Mark;
  ms: number;
  note?: string;
}
export interface ScenarioResult {
  id: string;
  ok: boolean;
  steps: StepResult[];
  at: number;
}

interface Ctx {
  room: RoomLab;
  friends: ScenarioFriends;
  /** The fake friends in the room now (index 0 = the first one added). */
  inRoom(): FakeFriend[];
  /** Polls `fn` until it gives something truthy (then returned) or `ms` pass (then throws `why`). */
  until<T>(fn: () => T | null | undefined | false, why: LabText, ms?: number): Promise<T>;
  /** One lab command by id (the 🎬 ones), as the command box runs it. */
  command(id: string, arg?: string): Promise<unknown>;
  /** Puts something back when the scenario ends, whatever happened. */
  cleanup(fn: () => void): void;
  /** Values one step leaves for the next. */
  memo: Record<string, string | null>;
}
interface Step {
  title: LabText;
  run: (ctx: Ctx) => Promise<string | void> | string | void;
}
interface Scenario {
  id: string;
  title: LabText;
  help: LabText;
  /** True when it can run now, otherwise why not. */
  needs?: (room: RoomLab) => true | LabText;
  steps: Step[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
interface SongLabState {
  queued: number;
  toFind: number;
  misses: string[];
  playing: { pick: number } | null;
}
/** MUS3: the lab songs' state (`songs.state`). */
const songState = async (ctx: Ctx) => JSON.parse(String(await ctx.command('songs.state')).replace(/^[^{]*/, '')) as SongLabState;
/** MUS3: polls the lab songs' state until `ok` (`ctx.until` takes no promises). */
async function songsUntil(ctx: Ctx, ok: (s: SongLabState) => boolean, why: LabText, ms: number): Promise<SongLabState> {
  const end = Date.now() + ms;
  for (;;) {
    const s = await songState(ctx);
    if (ok(s)) return s;
    if (Date.now() > end) throw labFail(why);
    await sleep(200);
  }
}
const chatHas = (text: string) => [...document.querySelectorAll('#chat-list .chat-line, .chat-panel .chat-line')].some((l) => l.textContent?.includes(text));
const shown = (selector: string) => {
  const e = document.querySelector<HTMLElement>(selector);
  return !!e && !e.hidden && e.getClientRects().length > 0;
};
const stamp = () => Math.random().toString(36).slice(2, 6);

/** How many "joined / left / host changed" lines my chat wrote so far (`members.lines`, without the log's mark). */
const memberLines = async (ctx: Ctx) => String(await ctx.command('members.lines')).replace(/^[^{]*/, '');

/** Friends join and the room shows them; resolves with the new ones. */
async function addFriends(ctx: Ctx, count: number): Promise<FakeFriend[]> {
  // LAB2: a scenario's friends are its own; fake friends added before (at most MAX_FRIENDS) leave first when there is no
  // place for them (the scenario's cleanup sends every fake friend away anyway).
  if (ctx.friends.list().length + count > MAX_FRIENDS) {
    ctx.friends.removeAll();
    await ctx.until(() => !ctx.room.members().some((m) => m.name.startsWith('🤖')), { en: 'the earlier fake friends did not leave', tr: 'önceki sahte arkadaşlar çıkmadı' }, 8000);
  }
  const before = ctx.inRoom().length;
  ctx.friends.add(count);
  ctx.cleanup(() => ctx.friends.removeAll());
  await ctx.until(() => ctx.inRoom().length >= before + count, { en: `${count} fake friend(s) did not get in (after many new connections in the last minute, e.g. 🎬 "Open 12 more connections" or many reloads, the server lets one address open only 60 a minute: wait a minute and run it again)`, tr: `${count} sahte arkadaş içeri giremedi (son bir dakikada çok yeni bağlantı açıldıysa, ör. 🎬 "Bu odaya 12 bağlantı daha aç" ya da çok yenileme, sunucu bir adresin dakikada sadece 60 bağlantı açmasına izin verir: bir dakika bekleyip yeniden çalıştır)` }, 12_000);
  return ctx.inRoom().slice(before);
}
/** Seconds of the 12 s sync test a scenario needs ahead of it (a stall, a pause, then playing on). */
const TEST_RUNWAY_S = 8;

async function withVideo(ctx: Ctx): Promise<string> {
  // A sync test near (or past) its end can't play on: the commands before took its 12 s. A fresh one starts instead
  // (the phone sweep's `scenario.wait` stayed "still waiting" when the room was played past the test's end).
  const left = ctx.room.playback().left;
  if (left !== null && left < TEST_RUNWAY_S) {
    ctx.room.syncTest();
    await ctx.until(() => (ctx.room.playback().left ?? 0) > TEST_RUNWAY_S && !ctx.room.playback().paused, { en: 'the sync test did not start again', tr: 'senkron testi yeniden başlamadı' }, 8000);
    return say({ en: 'sync test playing again from the start', tr: 'senkron testi baştan yeniden oynuyor' });
  }
  if (ctx.room.playback().item) {
    if (!ctx.room.playback().paused) return say({ en: 'a video is already playing', tr: 'zaten bir video oynuyor' });
    // LAB2: a video that is there but paused (an earlier command paused it) plays again, by the fake friend.
    const friend = ctx.inRoom()[0];
    if (!friend) throw labFail({ en: 'the video is paused: press play first', tr: 'video duruyor: önce oynat' });
    friend.play();
    await ctx.until(() => !ctx.room.playback().paused, { en: 'the paused video did not play again', tr: 'duran video yeniden oynamadı' }, 8000);
    return say({ en: 'the paused video plays again', tr: 'duran video yeniden oynuyor' });
  }
  ctx.room.syncTest();
  await ctx.until(() => ctx.room.playback().item && !ctx.room.playback().paused, { en: 'the sync test did not start', tr: 'senkron testi başlamadı' }, 8000);
  return say({ en: 'sync test playing', tr: 'senkron testi oynuyor' });
}

/** Card NX5: the film page card without the extension (Test Lab command `film.noext`). */
interface NoextLab {
  shown: boolean;
  installable: boolean;
  text: string;
  button: boolean;
  open: boolean;
}
async function noext(ctx: Ctx): Promise<NoextLab> {
  // The command's log text starts with "▶ " (the lab's mark for a command that ran).
  return JSON.parse(String(await ctx.command('film.noext')).replace(/^[^{]*/, '')) as NoextLab;
}

/** RAIL-ALWAYS: `rail.sweep` in the state my frame is in now must find nothing over the rail. */
async function railOk(ctx: Ctx, frame: string): Promise<string> {
  const line = String(await ctx.command('rail.sweep', 'json'));
  const json = JSON.parse(line.slice(line.indexOf('{'))) as { frame: string; bad: string[]; buttons: unknown[] };
  if (json.frame !== frame) throw labFail({ en: `the frame is "${json.frame}", not "${frame}"`, tr: `çerçeve "${frame}" değil, "${json.frame}"` });
  if (json.bad.length) throw labFail({ en: `covered: ${json.bad.join(', ')}`, tr: `örtülü: ${json.bad.join(', ')}` });
  return say({ en: `${json.buttons.length} buttons`, tr: `${json.buttons.length} düğme` });
}

/** QUIET-START: the page's own report (`start.quiet` reads the same). */
function quietNow(): { quiet: boolean; frame: string | null; waiting: string | null; countdown: boolean; joinIn: boolean } {
  const html = document.documentElement;
  const full = !!(document.fullscreenElement || document.querySelector('.fake-fs'));
  const frame = html.dataset.frame ?? null;
  return { quiet: full && (frame === 'stream' || frame === 'camera' || (frame === 'game' && !document.querySelector('.video-dock'))), frame, waiting: html.dataset.quiet ?? null, countdown: !!document.querySelector('.player-wrap .countdown'), joinIn: document.getElementById('frame-join')?.hidden === false };
}

/** The scenario whose ▶ Run button is being clicked right now (only during that click). */
let ranByClick: string | null = null;

const A_FRIEND_JOINS = { en: 'a fake friend joins', tr: 'sahte bir arkadaş girer' };
const A_VIDEO_PLAYS = { en: 'a video plays', tr: 'bir video oynar' };

const SCENARIOS: Scenario[] = [
  {
    id: 'basics',
    title: { en: 'Two people: join, chat, pause / play, leave', tr: 'İki kişi: gir, yaz, durdur / oynat, çık' },
    help: {
      en: 'A fake friend joins, writes, pauses and plays the room (the sync test), then leaves: each step must show on my screen.',
      tr: 'Sahte bir arkadaş girer, yazar, odayı durdurur ve oynatır (senkron testi), sonra çıkar: her adım benim ekranımda görünmeli.',
    },
    steps: [
      { title: A_FRIEND_JOINS, run: async (ctx) => (await addFriends(ctx, 1))[0]!.name },
      {
        title: { en: 'their message shows in my chat', tr: 'mesajı benim sohbetimde görünür' },
        run: async (ctx) => {
          const text = `hello ${stamp()}`;
          ctx.inRoom()[0]!.say(text);
          await ctx.until(() => chatHas(text), { en: 'the message never showed', tr: 'mesaj hiç görünmedi' });
        },
      },
      { title: A_VIDEO_PLAYS, run: (ctx) => withVideo(ctx) },
      {
        title: { en: 'they pause: the room pauses for me', tr: 'durdurur: oda bende de durur' },
        run: async (ctx) => {
          ctx.inRoom()[0]!.pause();
          await ctx.until(() => ctx.room.playback().paused, { en: 'still playing', tr: 'hâlâ oynuyor' });
        },
      },
      {
        title: { en: 'they play: the room plays for me', tr: 'oynatır: oda bende de oynar' },
        run: async (ctx) => {
          ctx.inRoom()[0]!.play();
          await ctx.until(() => !ctx.room.playback().paused, { en: 'still paused', tr: 'hâlâ duruyor' });
        },
      },
      {
        title: { en: 'they leave: only I am in the room', tr: 'çıkar: odada sadece ben kalırım' },
        run: async (ctx) => {
          const name = ctx.inRoom()[0]!.name;
          ctx.inRoom()[0]!.leave();
          await ctx.until(() => !ctx.room.members().some((m) => m.name === name), { en: `${name} is still listed`, tr: `${name} hâlâ listede` });
        },
      },
    ],
  },
  {
    id: 'wait',
    title: { en: 'Everyone ready: the room waits for a stuck friend', tr: 'Herkes hazır: oda takılan arkadaşı bekler' },
    help: {
      en: 'A fake friend\'s video gets stuck for 5 s: the room pauses with the waiting note, then plays on by itself.',
      tr: 'Sahte bir arkadaşın videosu 5 sn takılır: oda bekleme notuyla durur, sonra kendiliğinden devam eder.',
    },
    steps: [
      { title: A_FRIEND_JOINS, run: async (ctx) => (await addFriends(ctx, 1))[0]!.name },
      { title: A_VIDEO_PLAYS, run: (ctx) => withVideo(ctx) },
      {
        title: { en: 'they get stuck: the room waits (the note shows)', tr: 'takılır: oda bekler (not görünür)' },
        run: async (ctx) => {
          ctx.inRoom()[0]!.stallFor(5);
          await ctx.until(() => shown('#waiting-banner') && ctx.room.playback().paused, { en: 'the room did not wait', tr: 'oda beklemedi' }, 6000);
        },
      },
      {
        title: { en: 'it plays on by itself once they are ready', tr: 'hazır olunca kendiliğinden devam eder' },
        run: async (ctx) => {
          await ctx.until(() => !shown('#waiting-banner') && !ctx.room.playback().paused, { en: 'still waiting', tr: 'hâlâ bekliyor' }, 15_000);
        },
      },
    ],
  },
  {
    id: 'knock',
    title: { en: 'Knock: a newcomer waits at the door until I let them in', tr: 'Kapı: yeni gelen ben içeri alana kadar kapıda bekler' },
    help: {
      en: 'With "Ask before letting people in" on (I must be the host), a fake friend knocks, I press Let in on their card and they are in. The setting goes back afterwards.',
      tr: '"İçeri almadan önce sor" açıkken (yönetici ben olmalıyım) sahte bir arkadaş kapıyı çalar, kartında İçeri al\'a basarım ve içeri girer. Ayar sonra eski haline döner.',
    },
    needs: (room) => (room.isHost() ? true : { en: 'only the host can', tr: 'sadece yönetici yapabilir' }),
    steps: [
      {
        title: { en: 'the door is on', tr: 'kapı açık' },
        run: async (ctx) => {
          const was = ctx.room.knockOn();
          ctx.cleanup(() => ctx.room.knock(was));
          if (!ctx.room.knock(true)) throw labFail({ en: 'only the host can', tr: 'sadece yönetici yapabilir' });
          await ctx.until(() => ctx.room.knockOn(), { en: 'the setting did not change', tr: 'ayar değişmedi' });
        },
      },
      {
        title: { en: 'a fake friend knocks and waits at the door', tr: 'sahte bir arkadaş kapıyı çalar ve bekler' },
        run: async (ctx) => {
          ctx.friends.add(1);
          ctx.cleanup(() => ctx.friends.removeAll());
          const friend = await ctx.until(() => ctx.friends.list().find((f) => f.status === 'door'), { en: 'nobody waited at the door', tr: 'kapıda kimse beklemedi' }, 10_000);
          return friend.name;
        },
      },
      {
        title: { en: 'their card shows on my screen', tr: 'kartı benim ekranımda görünür' },
        run: async (ctx) => {
          await ctx.until(() => document.querySelector('#knock-cards .knock-card .knock-allow'), { en: 'no knock card', tr: 'kapı kartı yok' });
        },
      },
      {
        title: { en: 'Let in: they are in the room', tr: 'İçeri al: odaya girer' },
        run: async (ctx) => {
          document.querySelector<HTMLButtonElement>('#knock-cards .knock-card .knock-allow')!.click();
          await ctx.until(() => ctx.inRoom().length === 1, { en: 'they are still at the door', tr: 'hâlâ kapıda' }, 8000);
        },
      },
    ],
  },
  {
    id: 'private',
    title: { en: 'A private message reaches one person only', tr: 'Özel mesaj sadece bir kişiye gider' },
    help: {
      en: 'Two fake friends; I write privately to the first (the person menu\'s way): my bubble says private, the first gets it, the second never does.',
      tr: 'İki sahte arkadaş; ilkine özel yazarım (kişi menüsündeki yoldan): balonumda özel yazar, ilki alır, ikincisi hiç almaz.',
    },
    steps: [
      { title: { en: 'two fake friends join', tr: 'iki sahte arkadaş girer' }, run: async (ctx) => (await addFriends(ctx, 2)).map((f) => f.name).join(', ') },
      {
        title: { en: 'I write privately to the first', tr: 'ilkine özel yazarım' },
        run: async (ctx) => {
          const [first] = ctx.inRoom();
          if (!ctx.room.openPrivate(first!.memberId!)) throw labFail({ en: 'no such person in the room', tr: 'odada böyle biri yok' });
          const text = `secret ${stamp()}`;
          ctx.room.write(text);
          ctx.memo.text = text;
          await ctx.until(() => [...document.querySelectorAll('.chat-line.private')].some((l) => l.textContent?.includes(text)), { en: 'my private bubble never showed', tr: 'özel balonum hiç görünmedi' });
        },
      },
      {
        title: { en: 'the first fake friend got it, marked private', tr: 'ilk sahte arkadaş özel olarak aldı' },
        run: async (ctx) => {
          const text = ctx.memo.text!;
          await ctx.until(() => ctx.inRoom()[0]!.heard.find((h) => h.text === text && h.private), { en: 'it never arrived', tr: 'hiç gelmedi' });
        },
      },
      {
        title: { en: 'the second fake friend never got it', tr: 'ikinci sahte arkadaş hiç almadı' },
        run: async (ctx) => {
          const text = ctx.memo.text!;
          await sleep(1200);
          if (ctx.inRoom()[1]!.heard.some((h) => h.text === text)) throw labFail({ en: 'the second friend got it', tr: 'ikinci arkadaş da aldı' });
        },
      },
    ],
  },
  {
    id: 'reconnect',
    title: { en: 'My connection drops while a friend writes', tr: 'Arkadaşım yazarken bağlantım kopar' },
    help: {
      en: 'My connection is down for 4 s while a fake friend writes: I come back as the same person, still with them, and their message reaches me.',
      tr: 'Sahte bir arkadaş yazarken bağlantım 4 sn kopar: aynı kişi olarak geri dönerim, hâlâ onunlayım ve mesajı bana ulaşır.',
    },
    steps: [
      { title: A_FRIEND_JOINS, run: async (ctx) => (await addFriends(ctx, 1))[0]!.name },
      {
        title: { en: 'my connection drops', tr: 'bağlantım kopar' },
        run: async (ctx) => {
          const id = ctx.room.memberId();
          ctx.memo.id = id;
          await ctx.command('net.drop', '4');
          await ctx.until(() => ctx.room.transport() === null, { en: 'still connected', tr: 'hâlâ bağlı' }, 3000);
        },
      },
      {
        title: { en: 'they write while I am away', tr: 'ben yokken yazar' },
        run: async (ctx) => {
          const text = `while away ${stamp()}`;
          ctx.inRoom()[0]!.say(text);
          ctx.memo.text = text;
        },
      },
      {
        title: { en: 'I am back as the same person', tr: 'aynı kişi olarak geri dönerim' },
        run: async (ctx) => {
          await ctx.until(() => ctx.room.transport() !== null && ctx.room.memberId() !== null, { en: 'not back', tr: 'geri dönmedi' }, 15_000);
          const before = ctx.memo.id;
          const now = ctx.room.memberId();
          if (now !== before) throw labFail({ en: `came back as someone new (${before} → ${now})`, tr: `yeni biri olarak döndü (${before} → ${now})` });
        },
      },
      {
        title: { en: 'their message reached me and they are still here', tr: 'mesajı bana ulaştı ve hâlâ burada' },
        run: async (ctx) => {
          const text = ctx.memo.text!;
          await ctx.until(() => chatHas(text), { en: 'the message is missing', tr: 'mesaj eksik' });
          const n = () => ctx.room.members().length;
          await ctx.until(() => n() === 2, { en: `${n()} people`, tr: `${n()} kişi` });
        },
      },
    ],
  },
  {
    id: 'filmNoext',
    title: { en: 'Film page without the extension: the card (2 people)', tr: 'Eklentisiz film sayfası: kart (2 kişi)' },
    help: {
      en: 'A fake friend joins and adds a film page. Without the extension I see one card: the site, one line and 🧩 Get the extension (a phone, Firefox or Safari: "needs a computer" and a small "Open the site" link). With the extension the "Go to the film" card shows instead.',
      tr: 'Sahte bir arkadaş girer ve bir film sayfası ekler. Eklentisizsem tek bir kart görürüm: site, tek satır ve 🧩 Eklentiyi kur (telefon, Firefox ya da Safari: "bilgisayar gerekir" ve küçük bir "Siteyi aç" linki). Eklentiyle onun yerine "Filme git" kartı çıkar.',
    },
    steps: [
      { title: { en: 'a fake friend joins', tr: 'sahte bir arkadaş girer' }, run: async (ctx) => (await addFriends(ctx, 1)).map((f) => f.name).join(', ') },
      {
        title: { en: 'the friend adds a film page', tr: 'arkadaş bir film sayfası ekler' },
        run: async (ctx) => {
          ctx.inRoom()[0]!.send({ t: 'load', media: { kind: 'page', url: `https://example.com/film-${stamp()}` } });
          await ctx.until(() => shown('#external'), { en: 'the film page card never showed', tr: 'film sayfası kartı hiç görünmedi' });
        },
      },
      {
        title: { en: 'the card says one thing', tr: 'kart tek bir şey söyler' },
        run: async (ctx) => {
          const card = await noext(ctx);
          if (!card.shown) return say({ en: 'extension here: "Go to the film" card (right)', tr: 'eklenti var: "Filme git" kartı (doğru)' });
          if (card.installable && (!card.button || card.open || card.text !== 'noext.text')) throw labFail({ en: 'the card should show 🧩 only', tr: 'kart yalnızca 🧩 göstermeli' });
          if (!card.installable && (card.button || !card.open || card.text !== 'noext.cant')) throw labFail({ en: 'the card should show "Open the site" only', tr: 'kart yalnızca "Siteyi aç" göstermeli' });
          return card.installable ? say({ en: '🧩 Get the extension', tr: '🧩 Eklentiyi kur' }) : say({ en: 'needs a computer + Open the site', tr: 'bilgisayar gerekir + Siteyi aç' });
        },
      },
    ],
  },
  {
    id: 'songList',
    title: { en: 'Song list: ten songs, two wrong matches fixed', tr: 'Şarkı listesi: on şarkı, iki yanlış eşleşme düzeltilir' },
    help: {
      en: 'Pastes ten songs (card MUS3): the first is found ahead and plays (skipped to when something else played), the next one is found ahead, "Wrong song?" twice plays the third result. A local lab server answers made-up matches; live searches two songs for real; a server without YouTube search says so.',
      tr: 'On şarkı yapıştırır (MUS3): ilki önden bulunup çalar (başka bir şey çalıyorsa ona geçilir), sıradaki önden bulunur, iki kez "Yanlış şarkı mı?" üçüncü sonucu çalar. Yerel test sunucusu uydurma sonuç verir; canlıda iki şarkı gerçekten aranır; YouTube araması olmayan sunucu bunu söyler.',
    },
    steps: [
      {
        title: { en: 'ten songs pasted: the first is found', tr: 'on şarkı yapıştırılır: ilki bulunur' },
        run: async (ctx) => {
          ctx.cleanup(() => void ctx.command('songs.clear'));
          await ctx.command('songs.paste', '10');
          const s = await songsUntil(ctx, (s) => s.playing !== null || (s.queued === 10 && (s.toFind < 10 || s.misses.length > 0)), { en: 'no song was found', tr: 'hiç şarkı bulunmadı' }, 15000);
          if (s.misses.length) ctx.memo.songsOff = s.misses.join(',');
          return say(ctx.memo.songsOff ? { en: `not found (${ctx.memo.songsOff}): this server can't search, the rest is skipped`, tr: `bulunamadı (${ctx.memo.songsOff}): bu sunucu arayamıyor, kalanı atlanır` } : { en: JSON.stringify(s), tr: JSON.stringify(s) });
        },
      },
      {
        title: { en: 'it plays, the next song is found ahead, the rest wait', tr: 'çalar, sıradaki önden bulunur, kalanlar bekler' },
        run: async (ctx) => {
          if (ctx.memo.songsOff) return say({ en: 'skipped', tr: 'atlandı' });
          if ((await songState(ctx)).playing === null) await ctx.command('songs.skip');
          return JSON.stringify(await songsUntil(ctx, (s) => s.playing !== null && s.queued === 9 && s.toFind === 8, { en: 'the next song was not found ahead', tr: 'sıradaki önden bulunmadı' }, 15000));
        },
      },
      {
        title: { en: '"Wrong song?" twice: the third result plays', tr: 'iki kez "Yanlış şarkı mı?": üçüncü sonuç çalar' },
        run: async (ctx) => {
          if (ctx.memo.songsOff) return say({ en: 'skipped', tr: 'atlandı' });
          for (const pick of [1, 2]) {
            await ctx.command('songs.wrong');
            await songsUntil(ctx, (s) => s.playing?.pick === pick, { en: `result ${pick + 1} never played`, tr: `${pick + 1}. sonuç hiç çalmadı` }, 10000);
          }
        },
      },
    ],
  },
  {
    id: 'songNoise',
    title: { en: 'Song list: random text queues nothing', tr: 'Şarkı listesi: rastgele metin sıraya bir şey eklemez' },
    help: {
      en: 'Pastes chat-like lines, a link and one single line through the song list paste step (card MUS3): none is a song list, the queue stays as it was.',
      tr: 'Sohbet gibi satırları, bir linki ve tek bir satırı şarkı listesi yapıştırma adımından geçirir (MUS3): hiçbiri şarkı listesi değildir, sıra olduğu gibi kalır.',
    },
    steps: [
      {
        title: { en: 'random text is not taken as songs', tr: 'rastgele metin şarkı sayılmaz' },
        run: async (ctx) => {
          const out = JSON.parse(String(await ctx.command('songs.noise')).replace(/^[^{]*/, '')) as { added: number; queued: number };
          if (out.added !== 0 || out.queued !== 0) throw labFail({ en: `sent ${out.added}, in the queue ${out.queued}`, tr: `${out.added} gönderildi, sırada ${out.queued}` });
          return say({ en: 'nothing queued', tr: 'sıraya bir şey girmedi' });
        },
      },
    ],
  },
  {
    id: 'sourcesDock',
    title: { en: 'Sources picker over a playing video: the video goes to the side panel', tr: 'Oynayan videonun üstünde kaynak seçici: video yan panele geçer' },
    help: {
      en: 'A fake friend joins and the sync test plays; ⠿ opens "What are we watching?" in the video\'s place (card SRC-DOCK): the video plays on in the side panel (the same player, nothing over it), still in sync with the friend; closing the picker puts it back in its place.',
      tr: 'Sahte bir arkadaş girer ve senkron testi oynar; ⠿ "Ne izliyoruz?"u videonun yerinde açar (SRC-DOCK): video yan panelde oynamaya devam eder (aynı oynatıcı, üstünde hiçbir şey yok), arkadaşla hâlâ senkron; seçici kapanınca yerine döner.',
    },
    // A phone shows the picker as a sheet, a film page keeps the side panel's place: nothing docks there.
    // An item with nothing in our frame (a film page, a link card) has no player to dock either.
    needs: (room) =>
      document.documentElement.classList.contains('ph-room') || document.documentElement.classList.contains('shell')
        ? { en: 'only on a computer or tablet room page', tr: 'yalnızca bilgisayar ya da tablet oda sayfasında' }
        : room.playback().item && !document.querySelector('#player .slot:not(.spare) > *')
          ? { en: 'what is loaded has no player in the frame to move', tr: 'yüklü olanın çerçevede taşınacak oynatıcısı yok' }
          : true,
    steps: [
      { title: A_FRIEND_JOINS, run: async (ctx) => (await addFriends(ctx, 1))[0]!.name },
      { title: A_VIDEO_PLAYS, run: (ctx) => withVideo(ctx) },
      {
        title: { en: 'the picker opens in the video\'s place, the video in the side panel', tr: 'seçici videonun yerinde açılır, video yan panelde' },
        run: async (ctx) => {
          ctx.cleanup(() => document.querySelector<HTMLButtonElement>('#srcp-close')?.click());
          const s = JSON.parse(String(await ctx.command('sources.dock', 'open')).replace(/^[^{]*/, '')) as { placement: string; sameNode: boolean; dock: { docked: boolean; spot: { w: number; h: number } | null; player: { x: number; y: number; w: number; h: number } | null } };
          const p = s.dock.player;
          if (s.placement !== 'video' || !s.dock.docked || !s.sameNode || !p || !s.dock.spot || Math.abs(p.w - s.dock.spot.w) > 1)
            throw labFail({ en: `not docked: ${JSON.stringify(s)}`, tr: `yan panele geçmedi: ${JSON.stringify(s)}` });
          // Nothing of ours over the docked player (its middle is the player itself).
          const top = document.elementFromPoint(p.x + p.w / 2, p.y + p.h / 2);
          if (!top?.closest('#player')) throw labFail({ en: `covered by ${top?.className}`, tr: `üstünde ${top?.className} var` });
          return `${p.w}×${p.h}`;
        },
      },
      {
        title: { en: 'it plays on, in sync with the friend', tr: 'oynamaya devam eder, arkadaşla senkron' },
        run: async (ctx) => {
          await sleep(2500);
          await ctx.until(() => !ctx.room.playback().paused && !document.querySelector('#sync-badge.bad'), { en: 'not playing in sync while docked', tr: 'yan paneldeyken senkron oynamıyor' }, 6000);
          // The sync test's badge says how far apart we are (another video: playing is the check).
          return shown('#sync-badge') ? (document.querySelector('#sync-badge')?.textContent ?? '') : say({ en: 'playing', tr: 'oynuyor' });
        },
      },
      {
        title: { en: 'closing the picker puts the video back', tr: 'seçici kapanınca video yerine döner' },
        run: async (ctx) => {
          document.querySelector<HTMLButtonElement>('#srcp-close')?.click();
          await ctx.until(() => {
            const p = document.getElementById('player')?.getBoundingClientRect();
            const t = document.getElementById('theater')?.getBoundingClientRect();
            return !document.querySelector('.video-dock') && p && t && p.left >= t.left - 1 && p.right <= t.right + 1;
          }, { en: 'the video stayed in the side panel', tr: 'video yan panelde kaldı' }, 3000);
        },
      },
    ],
  },
  {
    id: 'away',
    title: { en: "A friend's phone locks and unlocks", tr: 'Arkadaşımın telefonu kilitlenir ve açılır' },
    help: {
      en: 'A fake friend goes away like the phone app does when the screen locks: People shows "🌙 Away", the chat stays quiet, and after 4 s they are back as the same person.',
      tr: 'Sahte bir arkadaş, ekranı kilitlenen telefon uygulaması gibi uzaklaşır: Kişiler "🌙 Uzakta" yazar, sohbet sessiz kalır, 4 sn sonra aynı kişi olarak döner.',
    },
    steps: [
      {
        title: A_FRIEND_JOINS,
        run: async (ctx) => {
          const f = (await addFriends(ctx, 1))[0]!;
          ctx.memo.id = f.memberId!;
          return f.name;
        },
      },
      {
        title: { en: 'their phone locks: "🌙 Away", still in the list', tr: 'telefonu kilitlenir: "🌙 Uzakta", hâlâ listede' },
        run: async (ctx) => {
          ctx.memo.lines = await memberLines(ctx);
          const friend = ctx.inRoom().find((f) => f.memberId === ctx.memo.id);
          if (!friend) throw labFail({ en: 'the fake friend is gone', tr: 'sahte arkadaş yok' });
          friend.awayFor(4);
          await ctx.until(() => !!document.querySelector(`#members .person.away[data-id="${ctx.memo.id}"] .where-away`), { en: 'People does not say "away"', tr: 'Kişiler "uzakta" demiyor' }, 3000);
          if (!ctx.room.members().some((m) => m.id === ctx.memo.id)) throw labFail({ en: 'they left the list', tr: 'listeden çıktı' });
        },
      },
      {
        title: { en: 'back as the same person, the chat stayed quiet', tr: 'aynı kişi olarak döner, sohbet sessiz kaldı' },
        run: async (ctx) => {
          await ctx.until(() => !document.querySelector('#members .person.away'), { en: 'still away', tr: 'hâlâ uzakta' }, 10_000);
          if (!ctx.inRoom().some((f) => f.memberId === ctx.memo.id)) throw labFail({ en: 'came back as someone new', tr: 'yeni biri olarak döndü' });
          const lines = await memberLines(ctx);
          if (lines !== ctx.memo.lines) throw labFail({ en: `the chat spoke: ${lines}`, tr: `sohbete yazıldı: ${lines}` });
        },
      },
    ],
  },
  {
    // RAIL-ALWAYS (owner, 6 Dec 2026): the rail works in every frame state (`rail.sweep` in each one).
    id: 'railSweep',
    title: { en: 'The rail works in every frame state', tr: 'Ray, çerçevenin her hâlinde çalışır' },
    help: {
      en: 'With a video playing, puts my video\'s place through its states (the video, "Join in?", the cameras, a table) and runs "Rail: does every button take its click" in each; then gives the video back.',
      tr: 'Bir video oynarken videonun yerini hâllerinden geçirir (video, "Katılır mısın?", kameralar, masa) ve her birinde "Ray: her düğme tıklamayı alıyor mu"yu çalıştırır; sonra videoyu geri verir.',
    },
    needs: () => (document.getElementById('fs-dock') && getComputedStyle(document.getElementById('fs-dock')!).display !== 'none' ? true : { en: 'on the room page of a computer or tablet', tr: 'bilgisayar ya da tablette oda sayfasında' }),
    steps: [
      { title: A_VIDEO_PLAYS, run: (ctx) => withVideo(ctx) },
      { title: { en: 'the video: every rail button works', tr: 'video: raydaki her düğme çalışır' }, run: (ctx) => railOk(ctx, 'video') },
      {
        title: { en: '"Join in?": every rail button works', tr: '"Katılır mısın?": raydaki her düğme çalışır' },
        run: async (ctx) => {
          ctx.cleanup(() => void ctx.command('frame.join'));
          await ctx.command('frame.close');
          await ctx.until(() => shown('#frame-join'), { en: '"Join in?" did not show', tr: '"Katılır mısın?" görünmedi' }, 4000);
          return railOk(ctx, 'none');
        },
      },
      {
        title: { en: 'the cameras in the frame: every rail button works', tr: 'çerçevede kameralar: raydaki her düğme çalışır' },
        run: async (ctx) => {
          ctx.cleanup(() => void ctx.command('cam.frame', 'off').then(() => ctx.command('cam.arrive', 'off')));
          await ctx.command('cam.frame', '2');
          await ctx.until(() => document.documentElement.dataset.frame === 'camera', { en: 'the cameras did not take the frame', tr: 'kameralar çerçeveye geçmedi' }, 4000);
          const out = await railOk(ctx, 'camera');
          await ctx.command('cam.frame', 'off');
          await ctx.command('cam.arrive', 'off');
          await ctx.command('frame.join');
          await ctx.until(() => document.documentElement.dataset.frame === 'video', { en: 'the video did not come back', tr: 'video geri gelmedi' }, 6000);
          return out;
        },
      },
      {
        title: { en: 'a table in the video\'s place: every rail button works', tr: 'videonun yerinde masa: raydaki her düğme çalışır' },
        run: async (ctx) => {
          // The table is closed for good afterwards (⏹ Close table, confirmed): the room is left as it was.
          ctx.cleanup(() => {
            document.querySelector<HTMLElement>('#game-stage .game-end')?.click();
            setTimeout(() => {
              document.querySelector<HTMLElement>('.confirm-dialog [data-confirm="yes"]')?.click();
              void ctx.command('frame.join');
            }, 300);
          });
          await ctx.command('games.open.classics');
          await ctx.until(() => document.documentElement.dataset.frame === 'game' && !document.querySelector('#game-stage .game-stage-loading'), { en: 'the table did not take the frame', tr: 'masa çerçeveye geçmedi' }, 12_000);
          document.querySelector<HTMLElement>('#game-stage .htp:not([hidden]) .htp-skip')?.click();
          return railOk(ctx, 'game');
        },
      },
    ],
  },
  {
    // QUIET-START (owner, 6 Dec 2026): a video someone starts does not interrupt my full screen.
    id: 'startQuiet',
    title: { en: 'A new video waits while I am in full screen', tr: 'Tam ekrandayken yeni video bekler' },
    help: {
      en: 'With a video playing: the room goes full screen and my cameras go into the frame (run it with its ▶ button: the browser wants a click); a fake friend starts the sync test: it waits, nothing takes my frame; leaving full screen, my cameras go to their window and the frame asks "Join in?".',
      tr: 'Bir video oynarken: oda tam ekran olur ve kameralarım çerçeveye girer (▶ düğmesiyle çalıştır: tarayıcı bir tıklama ister); sahte bir arkadaş senkron testini başlatır: bekler, çerçevemi hiçbir şey almaz; tam ekrandan çıkınca kameralarım penceresine geçer ve çerçeve "Katılır mısın?" diye sorar.',
    },
    needs: (room) => {
      if (!document.getElementById('dock-exit') || getComputedStyle(document.getElementById('fs-dock')!).display === 'none') return { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' };
      // ⛶ needs a video playing in my frame (it is the video's full screen).
      if (!room.playback().item) return { en: 'start a video first (⛶ is the video\'s full screen)', tr: 'önce bir video başlat (⛶ videonun tam ekranı)' };
      // Full screen needs my click: its own ▶ Run button's (a command typed or run by a script has none).
      return ranByClick === 'startQuiet' ? true : { en: 'run it with its ▶ Run button (full screen needs a click)', tr: '▶ Çalıştır düğmesiyle çalıştır (tam ekran bir tıklama ister)' };
    },
    steps: [
      {
        title: { en: 'full screen with my cameras in the frame', tr: 'çerçevede kameralarımla tam ekran' },
        run: async (ctx) => {
          // Full screen first, while the Run click still counts as my gesture.
          document.getElementById('dock-exit')!.click();
          ctx.cleanup(() => void (document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : document.querySelector('.fake-fs') && document.getElementById('dock-exit')!.click()));
          ctx.cleanup(() => void ctx.command('cam.frame', 'off').then(() => ctx.command('cam.arrive', 'off')).then(() => ctx.command('frame.join')));
          await ctx.command('cam.frame', '2');
          await ctx.until(() => !!document.fullscreenElement || !!document.querySelector('.fake-fs'), { en: 'the browser refused full screen (run the scenario with a click)', tr: 'tarayıcı tam ekranı reddetti (senaryoyu tıklayarak çalıştır)' }, 4000);
          await ctx.until(() => quietNow().quiet, { en: 'my cameras did not take the frame in full screen', tr: 'kameralarım tam ekranda çerçeveye geçmedi' }, 4000);
        },
      },
      { title: A_FRIEND_JOINS, run: async (ctx) => (await addFriends(ctx, 1))[0]!.name },
      {
        // (The sync test never counts down anyway; the harness quiet-start checks the countdown with a video file.)
        title: { en: 'they start a video: my frame keeps my cameras, nothing over them', tr: 'bir video başlatır: çerçevem kameralarımda kalır, üstlerinde bir şey yok' },
        run: async (ctx) => {
          ctx.inRoom()[0]!.send({ t: 'load', media: { kind: 'test' } });
          const q = await ctx.until(() => (quietNow().waiting ? quietNow() : null), { en: 'the new video did not wait for me', tr: 'yeni video beni beklemedi' }, 8000);
          await sleep(1500);
          const after = quietNow();
          if (after.frame !== 'camera' || after.countdown) throw labFail({ en: `frame ${after.frame}, countdown ${after.countdown}`, tr: `çerçeve ${after.frame}, geri sayım ${after.countdown}` });
          return say({ en: `waits: ${q.waiting}`, tr: `bekliyor: ${q.waiting}` });
        },
      },
      {
        title: { en: 'leaving full screen: "Join in?", my cameras in their window', tr: 'tam ekrandan çıkınca: "Katılır mısın?", kameralarım penceresinde' },
        run: async (ctx) => {
          if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
          else document.getElementById('dock-exit')!.click();
          await ctx.until(() => quietNow().frame === 'none' && quietNow().joinIn, { en: '"Join in?" did not show', tr: '"Katılır mısın?" görünmedi' }, 5000);
          if (!document.querySelector('#voice-cams:not([hidden]):not(.in-frame)')) throw labFail({ en: 'my cameras are not in their window', tr: 'kameralarım penceresinde değil' });
        },
      },
    ],
  },
  {
    id: 'selfTest',
    title: { en: 'Lab self-test: a scenario that fails on purpose', tr: 'Pano kendini dener: bilerek bozulan senaryo' },
    help: {
      en: 'Its second step fails on purpose: it must show ✗ with the reason and skip the rest (–), and the room keeps working.',
      tr: 'İkinci adımı bilerek bozulur: nedeniyle birlikte ✗ göstermeli, kalanları atlamalı (–) ve oda çalışmaya devam etmeli.',
    },
    steps: [
      { title: { en: 'a step that passes', tr: 'geçen bir adım' }, run: () => say({ en: 'fine', tr: 'tamam' }) },
      {
        title: { en: 'a step that fails on purpose', tr: 'bilerek bozulan bir adım' },
        run: () => {
          throw labFail({ en: 'self-test: this failure is expected', tr: 'kendini deneme: bu hata bekleniyor' });
        },
      },
      { title: { en: 'a step after the failure', tr: 'hatadan sonraki adım' }, run: () => say({ en: 'never runs', tr: 'hiç çalışmaz' }) },
    ],
  },
];

export function createScenarios(friends: ScenarioFriends, command: (id: string, arg?: string) => Promise<unknown>) {
  const results = new Map<string, ScenarioResult>();
  const listeners = new Set<() => void>();
  let running: string | null = null;
  const changed = () => {
    for (const fn of listeners) fn();
  };

  async function play(scenario: Scenario): Promise<ScenarioResult> {
    const room = debugRoom()?.lab;
    if (!room) throw labFail({ en: 'not in a room', tr: 'odada değilsin' });
    if (running) throw labFail({ en: `"${running}" is still running`, tr: `"${running}" hâlâ çalışıyor` });
    running = scenario.id;
    const cleanups: (() => void)[] = [];
    const ctx: Ctx = {
      room,
      friends,
      inRoom: () => friends.list().filter((f) => f.inRoom),
      until: async (fn, why, ms = 8000) => {
        const end = Date.now() + ms;
        for (;;) {
          const v = fn();
          if (v) return v as never;
          if (Date.now() > end) throw labFail(why);
          await sleep(150);
        }
      },
      command,
      cleanup: (fn) => cleanups.push(fn),
      memo: {},
    };
    const steps: StepResult[] = [];
    const result: ScenarioResult = { id: scenario.id, ok: true, steps, at: Date.now() };
    results.set(scenario.id, result);
    try {
      for (const step of scenario.steps) {
        if (!result.ok) {
          steps.push({ title: step.title, mark: 'skip', ms: 0 });
          continue;
        }
        const start = performance.now();
        try {
          const note = await step.run(ctx);
          steps.push({ title: step.title, mark: 'ok', ms: Math.round(performance.now() - start), ...(note ? { note } : {}) });
        } catch (error) {
          result.ok = false;
          steps.push({ title: step.title, mark: 'fail', ms: Math.round(performance.now() - start), note: errorText(error) });
        }
        changed();
      }
    } finally {
      // Put back what it changed, newest first; a cleanup that throws never hides the result.
      for (const fn of cleanups.reverse()) {
        try {
          fn();
        } catch {
          // Nothing to put back.
        }
      }
      running = null;
      changed();
    }
    return result;
  }

  const summary = (r: ScenarioResult) => {
    const passed = r.steps.filter((s) => s.mark === 'ok').length;
    const failed = r.steps.find((s) => s.mark === 'fail');
    return `${r.ok ? '✓' : '✗'} ${passed}/${r.steps.length}${failed ? ` · ✗ ${say(failed.title)}: ${failed.note ?? ''}` : ''}`;
  };

  const commands: LabCommand[] = SCENARIOS.map((s) => ({
    id: `scenario.${s.id}`,
    title: typeof s.title === 'string' ? s.title : { en: `Scenario: ${s.title.en}`, tr: `Senaryo: ${s.title.tr}` },
    help: s.help,
    tab: 'scenarios',
    where: { en: 'in a room', tr: 'odada' },
    available: () => {
      const room = debugRoom()?.lab;
      if (!room) return { en: 'not in a room', tr: 'odada değilsin' };
      if (running) return { en: `"${running}" is running`, tr: `"${running}" çalışıyor` };
      return s.needs ? s.needs(room) : true;
    },
    run: async () => {
      const r = await play(s);
      // A failed check is a red line in the log (the command "failed"), with the step that broke.
      if (!r.ok) throw labFail(summary(r));
      return summary(r);
    },
  }));

  /** The 🧪 tab's list: each scenario with its last result, step by step. */
  function view(run: (id: string) => void): HTMLElement {
    const box = el('div', { class: 'lab-scenarios' });
    for (const s of SCENARIOS) {
      const r = results.get(s.id);
      const button = el('button', { type: 'button', class: 'btn debug-small lab-scenario-run', 'data-scenario': s.id }, running === s.id ? '…' : say({ en: '▶ Run', tr: '▶ Çalıştır' }));
      (button as HTMLButtonElement).disabled = running !== null;
      button.addEventListener('click', () => {
        // QUIET-START: the scenarios that need my gesture (full screen) run only from this click.
        ranByClick = s.id;
        run(`scenario.${s.id}`);
        ranByClick = null;
      });
      box.append(
        el(
          'section',
          { class: `lab-scenario${r ? (r.ok ? ' ok' : ' fail') : ''}`, 'data-scenario': s.id },
          el('div', { class: 'lab-scenario-head' }, el('strong', {}, say(s.title)), button),
          el('p', { class: 'muted small' }, say(s.help)),
          r
            ? el(
                'ol',
                { class: 'lab-steps' },
                ...r.steps.map((step) =>
                  el('li', { class: `lab-step ${step.mark}` }, `${step.mark === 'ok' ? '✓' : step.mark === 'fail' ? '✗' : '–'} ${say(step.title)}`, step.note ? el('small', {}, ` · ${step.note}`) : null, step.ms ? el('small', { class: 'muted' }, ` ${step.ms} ms`) : null),
                ),
              )
            : null,
        ),
      );
    }
    return box;
  }

  return {
    commands,
    view,
    results: () => [...results.values()],
    onChange: (fn: () => void) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
