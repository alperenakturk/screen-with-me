// 🐞 Test Lab, games part (card DL3, Game Studio). The hall's commands (open any game, side-game time ×10, "pretend the
// film plays", restore my real saves) and the sandbox the side games' own lab commands use: before the first cheat a
// game's real save is copied aside, and "Restore my real saves" puts every copy back. Nothing here talks to the server.
// With the lab off, `debugHooks.register` only stores the factory; it runs only while the lab is open.

import { ROOM_GAME_KINDS, type ClientMessage, type RoomGame, type RoomGameKind } from '@swm/shared/protocol';
import { SOLO_KINDS, type SoloKind, type SoloRoom } from '@swm/shared/games/catalog';
import { debugHooks, type LabCommand, type LabText } from '../debug-lab.ts';
import { LOCAL_ONLY, labServerHere } from './lab-server.ts';
import { tableAnswered } from './answered.ts';
import { watchSteady } from './steady.ts';
import { load, save } from '../storage.ts';

/** Side games: how fast their clock runs, and whether they act as if the room's film played. */
export const labClock = { speed: 1, playing: false };
/** The fake film "pretend the film plays" gives the side games (an hour long, its position moving with time). */
const LAB_FILM = 'lab-film';
let labFilmStart = 0;

/** The save keys the side games keep (the sandbox copies only these). */
export const SIDE_SAVES = ['snackBar', 'windowGarden', 'fiveFrames'] as const;
const REAL = 'lab:real:';
/** The event an open side game listens to: its save was put back, read it again. */
export const RESTORE_EVENT = 'swm-lab-restore';

function realCopy(key: string): string | null {
  try {
    return localStorage.getItem(REAL + key);
  } catch {
    return null;
  }
}

/** Before a game's first lab cheat: keep its real save aside (once; later cheats change only the sandbox). */
export function sandbox(key: string): void {
  if (realCopy(key) !== null) return;
  try {
    localStorage.setItem(REAL + key, load(key) ?? '');
  } catch {
    /* storage blocked: the cheat still works, there is just nothing to restore */
  }
}

export const sandboxed = (): string[] => SIDE_SAVES.filter((key) => realCopy(key) !== null);

/** Puts every real save back (through `save`, so the extension's copy follows) and tells open games to reload. */
export function restoreSaves(): string[] {
  const done: string[] = [];
  for (const key of SIDE_SAVES) {
    const real = realCopy(key);
    if (real === null) continue;
    save(key, real);
    try {
      localStorage.removeItem(REAL + key);
    } catch {
      /* ignore */
    }
    done.push(key);
  }
  if (done.length) dispatchEvent(new CustomEvent(RESTORE_EVENT, { detail: done }));
  return done;
}

/** The room as the side games see it, with the lab's "pretend the film plays". */
export function labRoom(r: SoloRoom): SoloRoom {
  if (!labClock.playing || r.playing) return r;
  const position = (Date.now() - labFilmStart) / 1000;
  return { ...r, playing: true, item: r.item ?? { id: LAB_FILM, duration: 3600, position, title: 'Lab film' } };
}

/** How many ticks a side game runs for one real tick (×10 time). */
export const labTicks = (): number => labClock.speed;

const SOLO_NAMES: Record<SoloKind, { en: string; tr: string }> = {
  snack: { en: 'Snack Bar', tr: 'Büfe' },
  garden: { en: 'Window Garden', tr: 'Pencere Bahçesi' },
  word: { en: 'Five Frames', tr: 'Beş Kare' },
};
const IN_ROOM = { en: 'in a room', tr: 'odada' };
/**
 * CI10: before a 🤖 friend sits, this tab's own page must be at the table (its connection answered). A friend that
 * connects first becomes the table's host and never presses Start, so the person could not start the game. Waits up
 * to 10 s, then sits anyway (a table page that never connects is the bug to see, not a reason to hang the command).
 */
async function myConnection(kind: string): Promise<void> {
  for (const end = Date.now() + 10_000; !tableAnswered(kind) && Date.now() < end; ) await new Promise((r) => setTimeout(r, 100));
}
/** LAB2: the tables by name (the owner reads the Turkish list, never an id). */
const TABLE_NAMES: Record<RoomGameKind, { en: string; tr: string }> = {
  classics: { en: 'Classics', tr: 'Klasikler' },
  xox: { en: 'Tic-tac-toe', tr: 'XOX' },
  four: { en: 'Four in a Row', tr: 'Dört Taş' },
  draw: { en: 'Draw & Guess', tr: 'Çiz-Bil' },
  quiz: { en: 'Quiz', tr: 'Bilgi yarışması' },
  poker: { en: 'Last Heart', tr: 'Son Kalp' },
  sea: { en: 'Sea Battle', tr: 'Amiral Battı' },
  duel: { en: 'Five Frames Duel', tr: 'Beş Kare Düellosu' },
};

/** The video's and the side panel's boxes (screen px), for GW4's check. */
function roomRects(): { video: number[] | null; side: number[] | null } {
  const box = (sel: string): number[] | null => {
    const r = document.querySelector(sel)?.getBoundingClientRect();
    return r ? [r.left, r.top, r.width, r.height].map(Math.round) : null;
  };
  return { video: box('.player-wrap'), side: box('.room > .side') };
}

/** GW4: opens a game, then minimizes it, and compares the room's boxes before, during and after. */
async function layoutStable(kind: string, openTable: (kind: RoomGameKind) => void, openSolo: (kind: SoloKind) => Promise<void>): Promise<unknown> {
  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const before = roomRects();
  if ((SOLO_KINDS as readonly string[]).includes(kind)) await openSolo(kind as SoloKind);
  else if ((ROOM_GAME_KINDS as readonly string[]).includes(kind)) openTable(kind as RoomGameKind);
  else throw new Error(`no game "${kind}"`);
  await pause(1500);
  const during = roomRects();
  document.querySelector<HTMLButtonElement>('#game-stage .game-minimize')?.click();
  await pause(800);
  const after = roomRects();
  const same = (a: number[] | null, b: number[] | null) => !!a && !!b && a.every((v, i) => Math.abs(v - b[i]!) <= 1);
  // PH2: a phone's Games tab turns the video into a strip on purpose; there only the panel is judged.
  const phone = document.documentElement.classList.contains('ph-room');
  const stable = (phone || (same(before.video, during.video) && same(before.video, after.video))) && same(before.side, during.side) && same(before.side, after.side);
  return { kind, stable, phone, before, during, after };
}

/** GPH1: the open game on a phone, judged as the games sweep does: is it drawn at its own size (not scaled down), does
 * every control get 44 px, is any control covered by another block, and is any text under 13 px. */
function phoneSweep(): unknown {
  const stage = document.getElementById('game-stage');
  if (!stage || stage.hidden) throw new Error('no game open');
  const inner = stage.firstElementChild as HTMLElement | null;
  const scale = inner && inner.offsetWidth ? +(inner.getBoundingClientRect().width / inner.offsetWidth).toFixed(3) : 1;
  const label = (el: Element) => (el.id ? `#${el.id}` : `.${[...el.classList].slice(0, 2).join('.')}`) || el.tagName.toLowerCase();
  const tiny: string[] = [];
  const covered: string[] = [];
  const small: string[] = [];
  for (const el of stage.querySelectorAll<HTMLElement>('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || el.closest('[aria-hidden="true"], svg, [hidden]')) continue;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    if (el.matches('button, [role="button"], input, select, a[href]') && !(el as HTMLButtonElement).disabled) {
      // The sweep's three exceptions: Five Frames' keys (a phone keyboard's shape), Sea Battle's cells (tap aims, a
      // second tap fires) and backgammon's tall, narrow points (a near miss snaps).
      const keyOk = el.matches('.ff-key') && r.height >= 43.5 && r.width >= 26;
      const pointOk = el.matches('.bg-point') && r.height >= 87.5 && r.width >= 22;
      if (!keyOk && !pointOk && !el.matches('.sea-cell') && Math.min(r.width, r.height) < 43.5) tiny.push(`${label(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (hit && !el.contains(hit) && !hit.contains(el) && style.pointerEvents !== 'none') covered.push(`${label(el)} under ${label(hit)}`);
    }
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim());
    if (own && parseFloat(style.fontSize) * scale < 12.8 && !el.closest('.dama-board, .chess-board, .bg-board, .xox-board, .sea-grid')) small.push(`${label(el)} ${(parseFloat(style.fontSize) * scale).toFixed(1)}px`);
  }
  const ok = scale > 0.99 && !tiny.length && !covered.length && !small.length;
  return { ok, scale, tiny: tiny.slice(0, 8), covered: covered.slice(0, 8), small: small.slice(0, 8) };
}

/** The hall's commands, registered once by the games stage. */
/** LAB2: the tables a 🤖 friend can sit at (`lab-table-friend.ts`, loaded only when one sits down). */
const FRIEND_KINDS: readonly RoomGameKind[] = ['quiz', 'draw', 'poker', 'duel', 'sea'];
let friendsAtTables = 0;

export function registerGamesLab(
  openTable: (kind: RoomGameKind) => void,
  openSolo: (kind: SoloKind) => Promise<void>,
  send: (message: ClientMessage) => unknown,
  table: () => RoomGame | null = () => null,
  switchTable?: (kind: RoomGameKind) => Promise<string>,
): () => void {
  return debugHooks.register('games', () => {
    const commands: LabCommand[] = [
      {
        // GN2 (owner, 23 Nov 2026): picking another game in the hall while my own table is open asks first.
        id: 'game.switch',
        title: { en: 'Games hall: pick another game while my table is open', tr: 'Oyun salonu: masam açıkken başka bir oyun seç' },
        help: {
          en: 'Picks a table game (a name such as "quiz", "sea"; Quiz when empty) as the games hall does. While a table I opened is open, the page asks "Close it and open …?": Close and open ends my table for everyone and opens the new one; Keep playing changes nothing. With no table of mine it just opens.',
          tr: 'Bir masa oyununu (quiz, sea gibi bir ad; boşsa Bilgi yarışması) oyun salonundaki gibi seçer. Açtığım bir masa açıkken sayfa "Kapatıp … açalım mı?" diye sorar: Kapat ve aç masamı herkes için kapatıp yenisini açar; Oynamaya devam hiçbir şeyi değiştirmez. Masam yoksa doğrudan açar.',
        },
        tab: 'games',
        where: IN_ROOM,
        available: () => (switchTable ? true : { en: 'not in this room', tr: 'bu odada değil' }),
        run: async (arg?: string) => {
          const kind = (arg?.trim() || 'quiz') as RoomGameKind;
          if (!ROOM_GAME_KINDS.includes(kind)) return { en: `no table game "${kind}"`, tr: `"${kind}" adında masa oyunu yok` };
          return (await switchTable!(kind)) ?? '';
        },
      },
      ...ROOM_GAME_KINDS.map((kind): LabCommand => ({
        id: `games.open.${kind}`,
        title: { en: `Open a table: ${TABLE_NAMES[kind]?.en ?? kind}`, tr: `Masa aç: ${TABLE_NAMES[kind]?.tr ?? kind}` },
        help: { en: 'Opens this game as a table in the room, the same as from the games hall; the others get the invite.', tr: 'Bu oyunu odada masa olarak açar, oyun salonundan açmakla aynı; diğerlerine davet gider.' },
        tab: 'games',
        where: IN_ROOM,
        run: () => openTable(kind),
      })),
      ...SOLO_KINDS.map((kind): LabCommand => ({
        id: `games.open.${kind}`,
        title: { en: `Open on the side: ${SOLO_NAMES[kind].en}`, tr: `Yanda aç: ${SOLO_NAMES[kind].tr}` },
        help: { en: 'Opens this side game in the game window.', tr: 'Bu yan oyunu oyun penceresinde açar.' },
        tab: 'games',
        where: IN_ROOM,
        run: () => void openSolo(kind),
      })),
      {
        // GPH1 (owner, 19 Nov 2026): games on a phone: its own size, 44 px targets, nothing covering a control.
        id: 'games.phoneSweep',
        title: { en: 'Games: check the open game on this phone', tr: 'Oyunlar: açık oyunu bu telefonda denetle' },
        help: {
          en: 'Looks at the open game as the games sweep does and writes whether it is drawn at its own size (not shrunk), which controls are under 44 px, which are covered by another block, and which texts are under 13 px.',
          tr: 'Açık oyuna oyun taramasının baktığı gibi bakar; kendi boyunda mı çizildiğini (küçültülmeden), hangi düğmelerin 44 px altında, hangilerinin başka bir bloğun altında kaldığını ve hangi yazıların 13 px altında olduğunu yazar.',
        },
        tab: 'games',
        where: IN_ROOM,
        available: () => !!document.querySelector('#game-stage:not([hidden])') || { en: 'open a game first', tr: 'önce bir oyun aç' },
        run: () => JSON.stringify(phoneSweep()),
      },
      {
        // GW4 (owner, 17 Nov 2026): opening, playing and closing a game never moves the video or the side panel.
        id: 'games.layoutStable',
        title: { en: 'Games: the room stays put when a game opens', tr: 'Oyunlar: oyun açılınca oda yerinde kalır' },
        help: {
          en: 'Opens a game (a name such as "word", "snack", "sea"; Five Frames when empty), waits, minimizes it, and writes where the video and the side panel were before, during and after, and whether they stayed within 1 px.',
          tr: 'Bir oyun açar (word, snack, sea gibi bir ad; boşsa Beş Kare), bekler, küçültür; video ile yan panelin önce, sırasında ve sonra nerede durduğunu ve 1 px içinde kalıp kalmadığını yazar.',
        },
        tab: 'games',
        where: IN_ROOM,
        run: async (arg?: string) => JSON.stringify(await layoutStable(arg?.trim() || 'word', openTable, openSolo)),
      },
      {
        // GL2 (owner, 28 Nov 2026): a game's first painted layout is its final one (Five Frames shrank and jumped).
        id: 'games.openSteady',
        title: { en: 'Games: the game does not jump while it opens', tr: 'Oyunlar: oyun açılırken zıplamaz' },
        help: {
          en: 'Opens a game (a name such as "word", "duel", "sea"; Five Frames when empty; with nothing to open if it is already open) and watches its first 3 seconds frame by frame. Writes when it first showed and every part that moved, resized, came or went after that (none = steady).',
          tr: 'Bir oyun açar (word, duel, sea gibi bir ad; boşsa Beş Kare; zaten açıksa yeniden açmaz) ve ilk 3 saniyesini kare kare izler. İlk ne zaman göründüğünü ve sonra yer değiştiren, boyu değişen, gelip giden her parçayı yazar (hiç yoksa sabit).',
        },
        tab: 'games',
        where: IN_ROOM,
        run: async (arg?: string) => {
          const kind = arg?.trim() || 'word';
          const watch = watchSteady();
          if (!document.querySelector('#game-stage:not([hidden]) .game-fit > :not(.game-stage-loading)')) {
            if ((SOLO_KINDS as readonly string[]).includes(kind)) void openSolo(kind as SoloKind);
            else if ((ROOM_GAME_KINDS as readonly string[]).includes(kind)) openTable(kind as RoomGameKind);
            else return { en: `no game "${kind}"`, tr: `"${kind}" adında oyun yok` };
          }
          return JSON.stringify({ kind, ...(await watch) });
        },
      },
      {
        // Card GT1: the open game's "How to play" cards, the same as its ❓ (the first-time cards stay off in tests).
        id: 'games.tutorial',
        title: { en: 'Show "How to play" of the open game', tr: 'Açık oyunun "Nasıl oynanır" kartlarını göster' },
        help: { en: 'Opens the picture cards of the game in the game window, as its ❓ does; ✕ / Skip closes them.', tr: 'Oyun penceresindeki oyunun resimli kartlarını açar, ❓ gibi; ✕ / Geç kapatır.' },
        tab: 'games',
        where: IN_ROOM,
        available: () => !!document.querySelector('#game-stage:not([hidden]) .htp-open') || { en: 'no game open', tr: 'açık oyun yok' },
        run: () => {
          if (!document.querySelector('#game-stage .htp:not([hidden])')) document.querySelector<HTMLButtonElement>('#game-stage .htp-open')?.click();
          return document.querySelector('#game-stage .htp:not([hidden]) .htp-title')?.textContent ?? '';
        },
      },
      {
        // GL7: the "How to play" cards never cover a result card or a running round (Quiz: a category pick, a question,
        // its reveal).
        id: 'games.tutorialYields',
        title: { en: '"How to play": does it cover a result or a round?', tr: '"Nasıl oynanır": bir sonucu ya da turu örtüyor mu?' },
        help: {
          en: 'Writes whether the open game’s "How to play" cards show, whether a result card shows, and the Quiz’s phase. The cards must never show over a result or a running round: they close, and first-time cards come back when the game is calm.',
          tr: 'Açık oyunun "Nasıl oynanır" kartları görünüyor mu, sonuç kartı görünüyor mu ve Bilgi yarışmasının aşamasını yazar. Kartlar bir sonucun ya da süren bir turun üstünde asla görünmemeli: kapanırlar, ilk kez açılan kartlar oyun sakinleşince geri gelir.',
        },
        tab: 'games',
        where: IN_ROOM,
        available: () => !!document.querySelector('#game-stage:not([hidden]) .htp') || { en: 'no table open', tr: 'açık masa yok' },
        run: () => {
          const cards = !!document.querySelector('#game-stage .htp:not([hidden])');
          const result = !!document.querySelector('#game-stage .gr-layer:not([hidden])');
          const phase = document.querySelector<HTMLElement>('#game-stage .quiz-page')?.dataset.phase ?? null;
          const round = !!phase && phase !== 'lobby' && phase !== 'over';
          return `${cards && (result || round) ? 'FAIL' : 'ok'}: ${JSON.stringify({ cards, result, phase })}`;
        },
      },
      {
        // GL7: a phone's Games tab was blank for about a second before the hall drew: the hall (or its placeholder) must
        // paint within a few frames of the press.
        id: 'games.hallPaint',
        title: { en: 'Games hall: how soon does it paint?', tr: 'Oyun salonu: ne kadar çabuk çiziliyor?' },
        help: {
          en: 'Closes the games hall, presses the Games tab (a phone) or 🎮 (a computer) and writes how many milliseconds passed before something showed in the hall (its grey placeholder or the hall itself). Under 300 ms is ok.',
          tr: 'Oyun salonunu kapatır, Oyunlar sekmesine (telefon) ya da 🎮 düğmesine (bilgisayar) basar ve salonda bir şey görünene kadar (gri yer tutucusu ya da salonun kendisi) kaç milisaniye geçtiğini yazar. 300 ms altı iyi.',
        },
        tab: 'games',
        where: IN_ROOM,
        run: async () => {
          const menu = document.getElementById('game-menu');
          if (!menu) return { en: 'no games hall on this page', tr: 'bu sayfada oyun salonu yok' };
          const phoneTab = document.getElementById('ph-tab-games');
          const roomTab = document.getElementById('ph-tab-room');
          if (phoneTab?.getClientRects().length) roomTab?.click();
          else if (!menu.hidden) document.getElementById('game-btn')?.click();
          await new Promise((r) => setTimeout(r, 300));
          const t0 = performance.now();
          (phoneTab?.getClientRects().length ? phoneTab : document.getElementById('game-btn'))?.click();
          const shown = (): string | null => {
            // On the screen and on top (not merely laid out): the middle of the shape is the hall's own.
            const visible = (sel: string) =>
              [...menu.querySelectorAll<HTMLElement>(sel)].some((e) => {
                const r = e.getBoundingClientRect();
                if (r.height < 8 || r.bottom < 0 || r.top > innerHeight) return false;
                return menu.contains(document.elementFromPoint(r.left + r.width / 2, Math.max(0, r.top) + Math.min(r.height, innerHeight - r.top) / 2));
              });
            if (menu.hidden) return null;
            if (visible('.hub-cards, .hub-card')) return 'hall';
            if (visible('.hub-wait-card')) return 'placeholder';
            return null;
          };
          let first: string | null = null;
          let at = 0;
          while (performance.now() - t0 < 3000 && !(first = shown())) await new Promise((r) => requestAnimationFrame(r));
          at = Math.round(performance.now() - t0);
          return `${first && at < 300 ? 'ok' : 'FAIL'}: ${JSON.stringify({ first, ms: at })}`;
        },
      },
      {
        id: 'games.speed',
        title: labClock.speed > 1 ? { en: 'Side games: normal time', tr: 'Yan oyunlar: zaman normal aksın' } : { en: 'Side games: time ×10', tr: 'Yan oyunlar: zaman 10 kat hızlı aksın' },
        help: { en: 'Snack Bar and Window Garden run ten times faster: coins and plants grow quickly (a number 1–30 sets the speed).', tr: 'Büfe ve Pencere Bahçesi 10 kat hızlı işler: jetonlar ve bitkiler çabuk büyür (1–30 arası bir sayı hızı belirler).' },
        tab: 'games',
        run: (arg) => {
          const was = labClock.speed;
          const asked = Number(arg);
          labClock.speed = Number.isFinite(asked) && asked >= 1 ? Math.min(30, Math.round(asked)) : was > 1 ? 1 : 10;
          return `×${labClock.speed}`;
        },
        undo: () => {
          labClock.speed = 1;
        },
      },
      {
        // Card PROP: the same game in both placements, to compare (the head's switch does the same).
        id: 'games.place',
        title: { en: "Game window: switch between the video's place and the free window", tr: 'Oyun penceresi: videonun yeri ile serbest pencere arasında geç' },
        help: {
          en: "Moves the open game to the other placement (in the video's place / a free window), so you can see it is well proportioned in both.",
          tr: 'Açık oyunu öbür yerleşime taşır (videonun yeri / serbest pencere); iki yerde de orantılı göründüğünü karşılaştırırsın.',
        },
        tab: 'games',
        where: IN_ROOM,
        available: () => {
          const stage = document.getElementById('game-stage');
          if (!stage || stage.hidden) return { en: 'open a game first', tr: 'önce bir oyun aç' };
          if (!stage.classList.contains('float') && !stage.classList.contains('stage')) return { en: 'not on a narrow screen (a phone has one placement)', tr: 'dar ekranda değil (telefonda tek yerleşim var)' };
          const toggle = stage.querySelector<HTMLElement>('.game-place');
          return toggle && !toggle.hidden ? true : { en: "a table always plays in the video's place (side games only)", tr: 'masa hep videonun yerinde oynanır (sadece yan oyunlar)' };
        },
        run: () => {
          const stage = document.getElementById('game-stage');
          const to = stage?.classList.contains('stage') ? 'float' : 'stage';
          const button = stage?.querySelector<HTMLButtonElement>(`.game-place-btn.place-${to}`);
          if (!button || button.disabled) return to === 'stage' ? { en: "the video's place is not offered here (a YouTube video plays)", tr: 'burada videonun yeri sunulmuyor (YouTube videosu oynuyor)' } : { en: 'no free window here', tr: 'burada serbest pencere yok' };
          button.click();
          return to === 'stage' ? { en: "in the video's place", tr: 'videonun yerinde' } : { en: 'a free window', tr: 'serbest pencere' };
        },
      },
      {
        id: 'games.playing',
        title: labClock.playing ? { en: 'Side games: stop pretending', tr: 'Yan oyunlar: rol yapmayı bırak' } : { en: 'Side games: pretend the film plays', tr: 'Yan oyunlar: film oynuyormuş gibi yap' },
        help: { en: 'The side games act as if the room played an hour-long film, so they earn and grow; the room itself gets nothing.', tr: 'Yan oyunlar odada bir saatlik film oynuyormuş gibi davranır, kazanır ve büyür; odaya hiçbir şey gitmez.' },
        tab: 'games',
        run: () => {
          labClock.playing = !labClock.playing;
          if (labClock.playing) labFilmStart = Date.now();
          return labClock.playing ? { en: 'pretending', tr: 'rol yapıyor' } : { en: 'off', tr: 'kapalı' };
        },
        undo: () => {
          labClock.playing = false;
        },
      },
      {
        id: 'games.tipjar',
        title: { en: 'Fill the tip jar now', tr: 'Bahşiş kavanozunu hemen doldur' },
        help: { en: 'Local lab server only: the room\'s tip jar fills for the film playing (+10 % for everyone this film).', tr: 'Sadece yerel test sunucusunda: odanın bahşiş kavanozu oynayan film için dolar (bu film boyunca herkese +%10).' },
        tab: 'games',
        where: { en: 'in a room with a film', tr: 'film oynayan bir odada' },
        available: () => labServerHere() || LOCAL_ONLY,
        run: () => void send({ t: 'lab', op: 'tipjar' }),
      },
      {
        id: 'games.friend',
        title: { en: 'A 🤖 friend sits at this table', tr: 'Bu masaya 🤖 bir arkadaş otursun' },
        help: {
          en: 'A pretend player joins the open table and plays along: answers the quiz, draws and guesses, checks or calls in Last Heart, presses Ready and guesses words in the Duel, places a fleet and shoots in Sea Battle. It never presses Start: you do. Classics: play Stub instead. Undo: it leaves.',
          tr: 'Açık masaya sahte bir oyuncu oturur ve oynar: bilgi yarışmasını cevaplar, çizer ve tahmin eder, Son Kalp’te bekler ya da görür, Düello’da Hazır’a basıp kelime dener, Amiral Battı’da filosunu dizip atış yapar. Başlat’a hiç basmaz: sen basarsın. Klasikler: onun yerine Stub’a karşı oyna. Geri al: kalkar.',
        },
        tab: 'games',
        where: { en: 'at a Quiz, Draw & Guess, Last Heart, Duel or Sea Battle table', tr: 'Bilgi yarışması, Çiz-Bil, Son Kalp, Düello ya da Amiral Battı masasında' },
        available: () => {
          const open = table();
          if (!open) return { en: 'open a table first', tr: 'önce bir masa aç' };
          return FRIEND_KINDS.includes(open.kind) || { en: 'at the Classics play Stub instead (Easy / Medium)', tr: 'Klasiklerde onun yerine Stub’a karşı oyna (Kolay / Orta)' };
        },
        run: async () => {
          const open = table()!;
          const m = await import('./lab-table-friend.ts');
          if (!m.canSit(open.kind)) return '';
          await myConnection(open.kind);
          const name = m.sitFriend(open.kind, open.id);
          friendsAtTables = m.tableFriends().length;
          return name;
        },
        undo: async () => {
          const m = await import('./lab-table-friend.ts');
          m.leaveFriends();
          friendsAtTables = 0;
        },
      },
      {
        // GMP2: a bigger table without five other people (Sea Battle and the Duel seat up to six).
        id: 'games.seats',
        title: { en: 'Three 🤖 friends sit at this table (four players)', tr: 'Bu masaya üç 🤖 arkadaş otursun (dört oyuncu)' },
        help: {
          en: 'Three pretend players join the open Sea Battle or Duel table, so it has four players with me: they take seats, press Ready and play (in Sea Battle they shoot at any fleet still afloat). Start the game yourself. Undo: they leave.',
          tr: 'Açık Amiral Battı ya da Düello masasına üç sahte oyuncu oturur, benimle dört kişi olur: yer alır, Hazır’a basar ve oynar (Amiral Battı’da batmamış herhangi bir filoya atış yapar). Oyunu sen başlat. Geri al: kalkar.',
        },
        tab: 'games',
        where: { en: 'at a Sea Battle or Duel table, before it starts', tr: 'başlamadan önce Amiral Battı ya da Düello masasında' },
        available: () => {
          const open = table();
          if (!open) return { en: 'open a table first', tr: 'önce bir masa aç' };
          return open.kind === 'sea' || open.kind === 'duel' || { en: 'only Sea Battle and the Duel seat up to six', tr: 'sadece Amiral Battı ve Düello altı kişiye kadar oturur' };
        },
        run: async () => {
          const open = table()!;
          const m = await import('./lab-table-friend.ts');
          if (!m.canSit(open.kind)) return '';
          await myConnection(open.kind);
          const names = [0, 1, 2].map(() => m.sitFriend(open.kind as 'sea' | 'duel', open.id));
          friendsAtTables = m.tableFriends().length;
          return names.join(', ');
        },
        undo: async () => {
          const m = await import('./lab-table-friend.ts');
          m.leaveFriends();
          friendsAtTables = 0;
        },
      },
      {
        // LAB2 (hand test G10): a friend's network drops in the middle of a game.
        id: 'games.friendQuiet',
        title: { en: 'The 🤖 friend loses the connection for 2 minutes', tr: '🤖 arkadaşın bağlantısı 2 dakika kopsun' },
        help: {
          en: 'The friend at the table sends nothing for 2 minutes, as if its phone lost data: after about 1.5 minutes the table shows it offline, the game goes on without it; then it comes back.',
          tr: 'Masadaki arkadaş 2 dakika hiçbir şey göndermez, telefonunun interneti gitmiş gibi: yaklaşık 1,5 dakika sonra masa onu çevrimdışı gösterir, oyun onsuz sürer; sonra geri gelir.',
        },
        tab: 'games',
        available: () => friendsAtTables > 0 || { en: 'no 🤖 friend sits at a table', tr: 'masada oturan 🤖 arkadaş yok' },
        run: async () => {
          const m = await import('./lab-table-friend.ts');
          return { en: `${m.quietFriends(120_000)} quiet for 2 min`, tr: `${m.quietFriends(120_000)} kişi 2 dk sessiz` };
        },
      },
      {
        id: 'games.friendLeave',
        title: { en: 'The 🤖 friends leave the tables', tr: '🤖 arkadaşlar masalardan kalksın' },
        help: { en: 'Every pretend player at a table leaves (as if they closed their tab).', tr: 'Masadaki bütün sahte oyuncular kalkar (sekmelerini kapatmış gibi).' },
        tab: 'games',
        available: () => friendsAtTables > 0 || { en: 'no 🤖 friend sits at a table', tr: 'masada oturan 🤖 arkadaş yok' },
        run: async () => {
          const m = await import('./lab-table-friend.ts');
          const n = m.leaveFriends();
          friendsAtTables = 0;
          return { en: `${n} left`, tr: `${n} kişi kalktı` };
        },
      },
      {
        id: 'games.restore',
        title: { en: 'Restore my real saves', tr: 'Gerçek kayıtlarımı geri getir' },
        help: { en: 'Puts back the side-game saves the lab kept aside before its first cheat: my real coins and plants come back.', tr: 'Lab\'ın ilk hileden önce kenara ayırdığı yan oyun kayıtlarını geri koyar: gerçek jetonlarım ve bitkilerim geri gelir.' },
        tab: 'games',
        available: () => sandboxed().length > 0 || { en: 'no lab cheat used yet: the saves are the real ones', tr: 'henüz Test Panosu hilesi kullanılmadı: kayıtlar zaten gerçek' },
        run: () => restoreSaves().join(', '),
      },
    ];
    return {
      commands,
      status: (): [LabText, LabText][] => [
        [{ en: 'Side-game time', tr: 'Yan oyun zamanı' }, { en: `×${labClock.speed}${labClock.playing ? ' · pretending the film plays' : ''}`, tr: `×${labClock.speed}${labClock.playing ? ' · film oynuyormuş gibi' : ''}` }],
        [{ en: 'Saves kept aside', tr: 'Kenara ayrılan kayıtlar' }, sandboxed().join(', ') || { en: 'none', tr: 'yok' }],
        [{ en: '🤖 friends at tables', tr: 'Masadaki 🤖 arkadaşlar' }, String(friendsAtTables)],
      ],
    };
  });
}

/** For a side game: register its own commands while its window is open; each run is sandboxed first. */
export function registerSideLab(name: string, key: (typeof SIDE_SAVES)[number], commands: () => LabCommand[], status?: () => [LabText, LabText][]): () => void {
  return debugHooks.register(name, () => ({
    commands: commands().map((c) => ({
      ...c,
      run: (arg?: string) => {
        sandbox(key);
        return c.run(arg);
      },
    })),
    status,
  }));
}

/** What the games stage lends the lab's game-window commands (bug W1–W5, GW2, GP1). */
export interface WindowLab {
  kind: () => string | null | undefined;
  place: () => string;
  table: () => boolean;
  reset: () => void;
  autoPause: () => void;
  /** GW-BIG: where my table's window is (it switches nothing any more). */
  setMode: () => unknown;
  lastOpen: () => unknown;
  /** GC2a: why the game last went off my screen ('' none yet). */
  lastExit: () => string;
  scaleTo: (arg?: string) => unknown;
  /** GL5: how the open game fits its box (scale, box, laid out at its own size, the smallest text on screen). */
  fit: () => unknown;
  shown: () => boolean;
  hall: () => void;
  moreShown: () => boolean;
  more: () => void;
  phoneTab: () => boolean;
  phoneState: () => unknown;
  /** One line for the lab's status ('' with no game shown). */
  status: () => string;
}

/** The game window's commands and status line, registered by the games stage while the lab is on. */
export function registerWindowLab(w: WindowLab): () => void {
  return debugHooks.register('gameWindow', () => ({
    commands: [
      {
        // QA7 (first look): the side panel's Chat / Queue / People tabs and the message box stay in view and uncovered
        // beside a side game's window, and its corner resize grip keeps clear of the game's buttons (Five Frames' Enter).
        id: 'gameWindow.clear',
        title: { en: 'Game window: tabs and grip clear', tr: 'Oyun penceresi: sekmeler ve tutamaç açıkta' },
        help: {
          en: 'Writes whether the side panel’s Chat / Queue / People tabs show and the open game’s window covers them or the message box, and the gap in px between the window’s corner resize grip and the nearest button of the game (negative: they touch). ok is true when the tabs show, nothing is covered and the gap is at least 2 px.',
          tr: 'Yan paneldeki Sohbet / Sıra / Kişiler sekmelerinin görünüp görünmediğini, açık oyunun penceresinin onları ya da mesaj kutusunu örtüp örtmediğini ve pencerenin köşesindeki boyut tutamacıyla oyunun en yakın düğmesi arasındaki boşluğu piksel olarak yazar (eksi: değiyorlar). Sekmeler görünüyor, hiçbir şey örtülmüyor ve boşluk en az 2 piksel ise ok true olur.',
        },
        tab: 'games',
        available: () => (w.shown() ? true : { en: 'no game open', tr: 'açık oyun yok' }),
        run: () => {
          const rect = (sel: string) => {
            const r = document.querySelector<HTMLElement>(sel)?.getBoundingClientRect();
            return r && r.width > 0 && r.height > 0 ? r : null;
          };
          const stage = rect('#game-stage');
          const over = (r: DOMRect | null) => !!stage && !!r && r.left < stage.right - 1 && r.right > stage.left + 1 && r.top < stage.bottom - 1 && r.bottom > stage.top + 1;
          const tabs = rect('.room .side .tabs');
          const form = rect('#chat-form');
          const grip = rect('#game-stage .game-resize');
          let gap: number | null = null;
          if (grip) {
            for (const b of document.querySelectorAll<HTMLElement>('#game-stage .game-fit button')) {
              const r = b.getBoundingClientRect();
              if (!r.width || !r.height) continue;
              const d = Math.max(grip.left - r.right, r.left - grip.right, grip.top - r.bottom, r.top - grip.bottom);
              gap = gap === null ? d : Math.min(gap, d);
            }
          }
          const tabsCovered = over(tabs);
          const formCovered = over(form);
          const ok = !!tabs && !tabsCovered && !formCovered && (gap === null || gap >= 2);
          return JSON.stringify({ ok, kind: w.kind(), tabs: !!tabs, tabsCovered, formCovered, grip: !!grip, gap: gap === null ? null : Math.round(gap) });
        },
      },
      {
        // GC2a: "the game threw me out": says what took it off my screen last (a button, a key, the table closing …).
        id: 'game.lastExit',
        title: { en: 'Game: why did it go away?', tr: 'Oyun: neden kapandı?' },
        help: { en: 'Writes why the game last left my screen (Leave table, ✕ Back to video, the table closed by someone, cinema mode or fullscreen putting it away …), when, and whether a key or a pointer did it (with the focused button for a key).', tr: 'Oyunun ekranımdan en son neden gittiğini (Masadan kalk, ✕ Videoya dön, masayı birinin kapatması, sinema modu ya da tam ekranın onu kaldırması …), ne zaman ve bunu bir tuşun mu yoksa farenin mi yaptığını (tuşta odaktaki düğmeyle) yazar.' },
        tab: 'games',
        run: () => w.lastExit() || 'nothing yet: no game has left my screen in this tab',
      },
      {
        // GL6 (owner's hand tests round 4): Esc never moves a table out of the video's place; only the head's button does.
        id: 'games.escKeeps',
        title: { en: 'Table: Esc keeps it in the video’s place', tr: 'Masa: Esc onu videonun yerinde tutar' },
        help: {
          en: 'With my table in the video’s place, presses Esc three ways (on the page body, on the game’s first button, on the game itself) and writes where the table was before and after each. Every "after" must still be "stage" (the video’s place).',
          tr: 'Masam videonun yerindeyken Esc’e üç yoldan basar (sayfanın gövdesinde, oyunun ilk düğmesinde, oyunun kendisinde) ve her birinden önce ve sonra masanın nerede olduğunu yazar. Her "sonra" yine "stage" (videonun yeri) olmalı.',
        },
        tab: 'games',
        available: () => (w.table() && w.place() === 'stage' ? true : { en: 'no table open in the video’s place', tr: 'videonun yerinde açık masa yok' }),
        run: () => {
          const game = document.querySelector<HTMLElement>('#game-stage .game-fit');
          const button = game?.querySelector<HTMLElement>('button:not(:disabled)') ?? null;
          const targets: [string, HTMLElement | null][] = [['body', document.body], ['button', button], ['game', game]];
          const steps = targets.map(([name, el]) => {
            const before = w.place();
            (document.activeElement as HTMLElement | null)?.blur?.();
            if (el && el !== document.body) el.focus?.();
            (el ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            return { on: name, before, after: w.place() };
          });
          return JSON.stringify({ kept: steps.every((s) => s.after === 'stage'), steps });
        },
      },
      {
        id: 'gameWindow.reset',
        title: { en: 'Game window: back to its home beside the video', tr: 'Oyun penceresi: videonun yanındaki yerine' },
        help: { en: 'The same as a double click on the free window’s head: the open game’s window forgets where I put it and goes back to the column right of the video (never over the video).', tr: 'Serbest pencerenin başlığına çift tıklamakla aynı: açık oyunun penceresi koyduğum yeri unutur, videonun sağındaki sütuna döner (videonun üstüne hiç çıkmaz).' },
        tab: 'games',
        available: () => (w.kind() ? true : { en: 'no game open', tr: 'açık oyun yok' }),
        run: w.reset,
      },
      {
        id: 'gameWindow.autoPause',
        title: { en: 'Game window: pause as a table would', tr: 'Oyun penceresi: masa açılınca olduğu gibi durdur' },
        help: { en: 'Runs what opening a table in the video’s place does: if the video plays, it pauses for everyone and a short note says why.', tr: 'Bir masa videonun yerinde açılınca olanı yapar: video oynuyorsa herkes için durur ve kısa bir not nedenini söyler.' },
        tab: 'games',
        available: () => (w.table() && w.place() === 'stage' ? true : { en: 'no table open in the video’s place', tr: 'videonun yerinde açık masa yok' }),
        run: w.autoPause,
      },
      {
        // GW3 → GW-BIG: what my table's window is doing (since GW-BIG always the video's place on a computer or tablet;
        // big mode, a phone's below / full, Shorts), for the harnesses and a hand check. It switches nothing any more.
        id: 'games.frame',
        title: { en: 'Table: where its window is', tr: 'Masa: penceresi nerede' },
        help: {
          en: 'Writes where my open table plays (since GW-BIG always the video’s place on a computer or tablet; there is no 🪟 frame any more), whether big mode is on, whether anything of the game is in the browser’s full screen (it never should be), whether the video was paused for it, and where the window stands.',
          tr: 'Açık masamın nerede oynadığını (GW-BIG’den beri bilgisayar ve tablette hep videonun yeri; artık 🪟 çerçeve yok), büyük modun açık olup olmadığını, oyunun bir parçasının tarayıcının tam ekranında olup olmadığını (hiç olmamalı), video bunun için durdu mu ve pencerenin nerede durduğunu yazar.',
        },
        tab: 'games',
        available: () => (w.table() ? true : { en: 'no table open', tr: 'açık masa yok' }),
        run: () => JSON.stringify(w.setMode()),
      },
      {
        // GL5: why a game's text is small: its scale, its box, `snug` (a side game laid out at its own size in a window
        // smaller than its design) and the smallest text on screen (the owner's rule: never under 13 px).
        id: 'games.fit',
        title: { en: 'Game: how it fits its box', tr: 'Oyun: kutusuna nasıl sığıyor' },
        help: {
          en: 'Writes the open game’s scale (1 = its own size), its box, whether a side game lays out at its own size in a window smaller than its design (snug), and its smallest text in screen pixels (never under 13).',
          tr: 'Açık oyunun ölçeğini (1 = kendi boyu), kutusunu, bir yan oyunun tasarımından küçük bir pencerede kendi boyunda dizilip dizilmediğini (snug) ve ekrandaki en küçük yazısını piksel olarak yazar (13’ün altında olmamalı).',
        },
        tab: 'games',
        available: () => (w.shown() ? true : { en: 'no game open', tr: 'açık oyun yok' }),
        run: () => JSON.stringify(w.fit()),
      },
      {
        // GP1: the open time of the last game I opened from the hall (the card's budget: ≤ 300 ms for Classics and Snack Bar).
        id: 'games.openTime',
        title: { en: 'Games: how fast the last game opened', tr: 'Oyunlar: son oyun ne kadar hızlı açıldı' },
        help: {
          en: 'Writes which game I opened last and how many milliseconds passed from the click in the hall to its first frame.',
          tr: 'En son açtığım oyunu ve salondaki tıklamadan ilk karesine kadar kaç milisaniye geçtiğini yazar.',
        },
        tab: 'games',
        available: () => (w.lastOpen() ? true : { en: 'open a game from the hall first', tr: 'önce salondan bir oyun aç' }),
        run: () => JSON.stringify(w.lastOpen()),
      },
      {
        // GW5 (owner, 17 Nov 2026): every game looks the same at any size, only bigger or smaller.
        id: 'games.scaleCheck',
        title: { en: 'Game window: smallest / middle / largest', tr: 'Oyun penceresi: en küçük / orta / en büyük' },
        help: {
          en: 'With "min", "mid" or "max" sets the open game’s free window to that size (as far as the screen allows) and writes its size, its shape against the game’s own, the scale, and a fingerprint of the game’s layout that must be the same at every size.',
          tr: '"min", "mid" ya da "max" ile açık oyunun serbest penceresini o boyuta getirir (ekranın izin verdiği kadar) ve boyutunu, oyunun kendi biçimine göre oranını, ölçeği ve her boyutta aynı kalması gereken yerleşim izini yazar.',
        },
        tab: 'games',
        available: () => (w.kind() && w.place() === 'float' ? true : { en: 'no game in a free window', tr: 'serbest pencerede oyun yok' }),
        run: (arg?: string) => JSON.stringify(w.scaleTo(arg?.trim())),
      },
      {
        id: 'gameWindow.hall',
        title: { en: 'Game window: open the hall from its 🎮', tr: 'Oyun penceresi: 🎮 ile salonu aç' },
        help: { en: 'Presses the 🎮 in the open game window’s head: the games hall opens right under it.', tr: 'Açık oyun penceresinin başındaki 🎮’ya basar: oyun salonu hemen altında açılır.' },
        tab: 'games',
        available: () => (w.shown() ? true : { en: 'no game window on screen', tr: 'ekranda oyun penceresi yok' }),
        run: w.hall,
      },
      {
        id: 'gameWindow.more',
        title: { en: 'Game window: the phone head’s ⋯ menu', tr: 'Oyun penceresi: telefon başlığının ⋯ menüsü' },
        help: { en: 'On an upright phone with a table open: presses ⋯ in the head, which holds “Leave table” and “Close table” (each asks first where it did before).', tr: 'Dik telefonda bir masa açıkken başlıktaki ⋯’ya basar: içinde “Masadan kalk” ve “Masayı kapat” var (önceden sorduklarında yine sorarlar).' },
        tab: 'games',
        available: () => (w.moreShown() && w.shown() ? true : { en: 'no ⋯ in the head (an upright phone with a table only)', tr: 'başlıkta ⋯ yok (yalnız dik telefonda, masa açıkken)' }),
        run: w.more,
      },
      {
        id: 'phoneGames.state',
        tab: 'games',
        title: { en: 'Phone games: the tab, the game and its fit', tr: 'Telefonda oyunlar: sekme, oyun ve sığması' },
        help: {
          en: 'Writes the open tab, the game in the Games tab, whether it fits the panel (its scale, anything cut off) and whether the room is held upright into the log.',
          tr: 'Açık sekmeyi, Oyunlar sekmesindeki oyunu, panele sığıp sığmadığını (ölçeği, kesilen bir şey) ve odanın dik tutulup tutulmadığını kayda yazar.',
        },
        available: () => w.phoneTab() || { en: 'not the phone room', tr: 'telefon odası değil' },
        run: () => JSON.stringify(w.phoneState()),
      },
    ],
    status: (): [LabText, LabText][] => {
      const line = w.status();
      return line ? [[{ en: 'Game window', tr: 'Oyun penceresi' }, line]] : [];
    },
  }));
}
