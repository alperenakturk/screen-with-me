// Sound effects in a real Chromium: two people (separate browsers) in one room; checks which sounds really play
// (the site fires `swm-sound` for every sound it plays) for room join, reload, voice, microphone, chat, settings
// and an XOX game. The sounds themselves are not judged here, only when they play.
//
//   npm run dev   (other terminal)
//   node scripts/harness/sound/run.mjs [http://localhost:5173] [video url, default film-server.mjs's http://localhost:5300/video.webm]
import { createRequire } from 'node:module';

// Playwright is installed globally in cloud sessions (require works from anywhere, ESM import does not).
const { chromium } = createRequire(import.meta.url)('playwright');

const SITE = process.argv[2] ?? 'http://localhost:5173';
const VIDEO = process.argv[3] ?? 'http://localhost:5300/video.webm';
const room = 'snd' + Math.random().toString(36).slice(2, 8);
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
});

let failed = 0;
const check = (cond, label, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && detail ? ` → ${detail}` : ''}`);
  if (!cond) failed++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 10000) => {
  for (let i = 0; i < ms / 200; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await sleep(200);
  }
  return null;
};

async function person(name, avatar) {
  const context = await browser.newContext({ permissions: ['microphone', 'camera'] });
  await context.addInitScript(() => {
    window.__sounds = [];
    addEventListener('swm-sound', (e) => window.__sounds.push(e.detail));
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] pageerror`, e.message));
  await page.goto(`${SITE}/`);
  await page.evaluate(([n, a]) => {
    localStorage.setItem('name', n);
    localStorage.setItem('avatar', a);
    localStorage.setItem('lang', 'tr');
    localStorage.setItem('opt:ipNotice:voice', '1');
    localStorage.setItem('opt:voiceCheck', 'skip');
  }, [name, avatar]);
  await page.goto(`${SITE}/r/${room}#back`);
  await page.waitForSelector('#people-count', { state: 'attached' });
  // A real click: browsers only allow sound after the person has touched the page.
  await page.mouse.click(5, 300);
  return page;
}
const sounds = (page) => page.evaluate(() => window.__sounds.splice(0));
const count = (list, id) => list.filter((s) => s === id).length;

const alex = await person('Alex', 'wizard');
await sleep(800);
await sounds(alex);
const sam = await person('Sam', 'elf');
await until(async () => (await alex.textContent('#people-count')) === '2');
await sleep(500);
let a = await sounds(alex);
check(count(a, 'roomJoin') === 1, 'Alex hears Sam joining the room', a.join());

// A reload is not a new arrival.
await sam.reload();
await sam.waitForSelector('#people-count', { state: 'attached' });
await sam.mouse.click(5, 300);
await until(async () => (await alex.textContent('#people-count')) === '2');
await sleep(1500);
a = await sounds(alex);
check(count(a, 'roomJoin') === 0, 'a reload plays no join sound', a.join());

// A video in the room (a fresh room shows no Queue / People tabs, card 6); a local file, e.g. film-server.mjs's.
await alex.fill('#media-input', VIDEO);
await alex.press('#media-input', 'Enter');
await until(async () => (await alex.evaluate(() => document.querySelector('.room.has-item') !== null)) && (await sam.evaluate(() => document.querySelector('.room.has-item') !== null)));
await sleep(500);
await sounds(alex);
await sounds(sam);

// Voice: my own join confirms; others' join only while I'm in voice.
await alex.click('#voice-join');
await until(async () => (await alex.evaluate(() => window.__sounds.includes('meJoin'))));
a = await sounds(alex);
check(count(a, 'meJoin') === 1, 'Alex hears his own voice join', a.join());
await sounds(sam);
await sam.click('#voice-join');
await until(async () => (await alex.evaluate(() => window.__sounds.includes('voiceJoin'))));
a = await sounds(alex);
let b = await sounds(sam);
check(count(a, 'voiceJoin') === 1, 'Alex (in voice) hears Sam joining voice', a.join());
check(count(b, 'meJoin') === 1 && count(b, 'voiceJoin') === 0, 'Sam hears only her own join', b.join());

// Microphone toggles (button and M key).
await sam.click('#voice-mic');
await sam.mouse.click(5, 300);
await sam.keyboard.press('m');
await sleep(300);
b = await sounds(sam);
check(b.join() === 'micOff,micOn', 'mic off / on sounds', b.join());

// Chat: no sound while the chat is on screen, a sound when another tab is open.
// A fresh room shows only the chat (card 6); the video loaded above makes the Queue tab exist. Never the sync test here:
// it is 12 s long, and on a slow runner its "Video ended" card covered Settings (CI, 24 Dec 2026).
await sam.waitForSelector('.room:not(.fresh)');
await alex.waitForSelector('.room:not(.fresh)');
await sleep(600);
await sounds(sam);
await sounds(alex);
await alex.fill('#chat-input', 'merhaba');
await alex.press('#chat-input', 'Enter');
await sleep(800);
b = await sounds(sam);
check(count(b, 'chat') === 0, 'no chat sound while the chat is visible', b.join());
await sam.click('[data-tab="queue"]');
await alex.fill('#chat-input', 'nasılsın');
await alex.press('#chat-input', 'Enter');
await sleep(800);
b = await sounds(sam);
check(count(b, 'chat') === 1, 'chat sound when the chat tab is not open', b.join());
await sam.click('[data-tab="chat"]');
check(count(await sounds(alex), 'chat') === 0, 'my own message plays nothing');

// CHAT1: "@Sam" plays the mention sound (not the chat one) while the chat is on screen, and again on another tab.
await sounds(sam);
await alex.fill('#chat-input', 'hey @Sam look');
await alex.press('#chat-input', 'Enter');
await until(async () => (await sam.evaluate(() => window.__sounds.includes('mention'))));
b = await sounds(sam);
check(count(b, 'mention') === 1 && count(b, 'chat') === 0, 'a mention sounds while the chat is visible', b.join());
await sam.click('[data-tab="queue"]');
// wait-ok: the mention sound plays at most once per its 1.5 s gap (sound-policy.ts).
await sleep(1500);
await alex.fill('#chat-input', '@sam are you there?');
await alex.press('#chat-input', 'Enter');
await until(async () => (await sam.evaluate(() => window.__sounds.includes('mention'))));
b = await sounds(sam);
check(count(b, 'mention') === 1 && count(b, 'chat') === 0, 'the same mention sound with another tab open (not the chat sound)', b.join());
await sam.click('[data-tab="chat"]');
check(count(await sounds(alex), 'mention') === 0, 'my own mention of someone plays nothing for me');

// Voice leave.
await sam.click('#voice-leave');
await sleep(1200);
a = await sounds(alex);
b = await sounds(sam);
check(count(a, 'voiceLeave') === 1, 'Alex hears Sam leaving voice', a.join());
check(count(b, 'meLeave') === 1, 'Sam hears her own leave', b.join());

// Settings: switching sounds off silences everything.
await sam.evaluate(() => localStorage.setItem('opt:sounds', '0'));
await alex.click('[data-tab="queue"]');
await sam.fill('#chat-input', 'sessiz');
await sam.press('#chat-input', 'Enter');
await sleep(800);
check(count(await sounds(alex), 'chat') === 1, 'Alex still hears (his own setting)');
await alex.evaluate(() => localStorage.setItem('opt:sounds', '0'));
await sleep(4200);
await sam.fill('#chat-input', 'yine sessiz');
await sam.press('#chat-input', 'Enter');
await sleep(800);
check((await sounds(alex)).length === 0, 'no sound at all when switched off');
await alex.evaluate(() => localStorage.setItem('opt:sounds', '1'));
await sam.evaluate(() => localStorage.setItem('opt:sounds', '1'));
await alex.click('[data-tab="chat"]');
await alex.click('#voice-leave');
await sleep(300);
await sounds(alex);

// Settings dialog has the switch and the volume slider.
await alex.click('#settings-open');
// CI13: the sound rows live in Settings' own "🔊 Sound" section (the dialog opens on another one).
await alex.click('.settings-nav [data-sec="sound"]');
const ui = await alex.evaluate(() => ({
  on: document.querySelector('#opt-sounds')?.checked,
  vol: document.querySelector('#opt-soundvolume')?.value,
  visible: !!document.querySelector('#opt-soundvolume')?.offsetParent,
}));
check(ui.on === true && ui.vol === '70' && ui.visible, 'Settings → My screen: sounds on, volume 70 %', JSON.stringify(ui));
await alex.keyboard.press('Escape');
await sleep(300);

// XOX: invite, every piece, win / lose.
await sounds(sam);
// card 2: the rail holds 🎮 on a computer; while the video plays it rests until the mouse comes to the edge.
await alex.evaluate(() => document.getElementById('dock-game').click());
// Classics (0.9.97.35): XOX is a board on the Classics table's shelf, no longer its own card in the hall.
await alex.waitForSelector('#game-menu [data-kind="classics"]', { state: 'attached' });
await alex.evaluate(() => document.querySelector('#game-menu [data-kind="classics"]').click());
await alex.waitForSelector('#game-stage .cl-box[data-board="xox"]:not([disabled])');
await alex.evaluate(() => document.querySelector('#game-stage .cl-box[data-board="xox"]').click());
await until(async () => (await sam.evaluate(() => window.__sounds.includes('gameInvite'))));
b = await sounds(sam);
check(count(b, 'gameInvite') === 1, 'Sam hears the game invite', b.join());
// CI13: should the video end during the game steps, its end card covers the page: closed as a person would.
const closeEndCard = async (page) => {
  if (!(await page.$('.end-backdrop'))) return;
  await page.click('.end-backdrop .end-close').catch(() => {});
  await page.waitForSelector('.end-backdrop', { state: 'detached', timeout: 5000 }).catch(() => {});
};
// The card may come while the invite is being pressed: close it and press again until the table opens.
await until(async () => {
  await closeEndCard(sam);
  await sam.click('#game-invite .btn.primary', { timeout: 2000 }).catch(() => {});
  return sam.evaluate(() => !document.getElementById('game-stage').hidden);
}, 20000);
// BH10 (fixed): someone who joins a Classics table before the first move sees the board, never the shelf.
const seated = await until(async () => {
  const s = await alex.textContent('#xox-status');
  return s && !s.includes('…') && (await alex.$$('#xox-board .xox-cell')).length === 9 ? s : null;
}, 15000);
check(!!seated, 'both are seated', String(seated));
check(!!(await until(() => sam.evaluate(() => document.querySelector('#game-stage .xox-page')?.dataset.board === 'xox'))), 'Sam sees the XOX board (not the shelf)');
await sounds(alex);
await sounds(sam);
// Whoever starts plays 0, 1, 2 (top row); the other 3, 4.
const myTurn = (page) => page.evaluate(() => document.querySelector('#xox-board')?.classList.contains('my-turn'));
await until(async () => (await myTurn(alex)) || (await myTurn(sam)));
const first = (await alex.evaluate(() => document.querySelector('#xox-board')?.classList.contains('my-turn'))) ? alex : sam;
const second = first === alex ? sam : alex;
const move = async (page, i) => {
  await until(async () => page.evaluate(() => document.querySelector('#xox-board')?.classList.contains('my-turn')));
  // The end card can come between closing it and the click (CI flake, 15 Dec 2026): close it and click again.
  for (let tries = 0; tries < 5; tries++) {
    await closeEndCard(page);
    const clicked = await page.click(`#xox-board .xox-cell >> nth=${i}`, { timeout: 3000 }).then(() => true, () => false);
    if (clicked) break;
  }
  await sleep(400);
};
await move(first, 0);
await move(second, 3);
await move(first, 1);
await move(second, 4);
await move(first, 2);
await sleep(800);
const f = await sounds(first);
const s = await sounds(second);
check(count(f, 'place') === 5 && count(s, 'place') === 5, 'every piece plays a place sound for both', `${f.join()} | ${s.join()}`);
check(count(f, 'win') === 1 && count(s, 'lose') === 1, 'winner hears win, loser hears lose', `${f.join()} | ${s.join()}`);

await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall sound checks passed');
process.exit(failed ? 1 : 0);
