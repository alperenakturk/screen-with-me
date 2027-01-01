// Size budget for what a phone downloads to open a room (phone speed, 0.9.93.6): the site's entry script and
// stylesheet plus everything the room page imports statically, gzipped. Chunks loaded later (games, recap, invite
// window, TV, image tools) are not counted. Run after `npm run build`; fails when a budget is exceeded, so a change that
// makes the room heavier has to raise the budget on purpose.
//   node scripts/size-budget.mjs [apps/web/dist]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = process.argv[2] ?? 'apps/web/dist';
const assets = join(dist, 'assets');
// Budgets in kB (gzip). Measured 2 Nov 2026 after the lazy split: JS 135.6, CSS 35.0.
// JS raised to 145 by card T (tablets, 3 Nov 2026; the Planner's rule): the upright-tablet check has to run before the
// room lays out (device.ts), and the split chat / tabs and the game placement live in modules the room loads anyway,
// so JS reached 140.1. The tablet styles themselves are a lazy stylesheet (tablet.css) and are not counted.
// Card PERF1b (8 Nov 2026): the room's styles moved out of the entry stylesheet into room.css (`room-*.css`, loaded with
// the room chunk). The room page still counts both; `entryCss` is what every page (home, /connection) downloads first
// and blocks its first paint on: ≈ 9 kB, so a room rule that drifts back into styles.css shows here.
// The room page's CSS budget went 37 → 38 with it: two gzipped files instead of one, and phone.css's few home rules are
// in both files so phone rules still come last on the room page (36.9 → 37.3 kB); the home page gains 31.5 kB.
// The games window (games/stage.ts) became a lazy chunk (16 Nov 2026): JS 139.1 → 124.8 kB; the budget stays 145, the
// room has room again for the next features.
// Card SRC3 (22 Nov 2026): 145 → 146.5 kB for the link parsing and validation of five new sources (audio files,
// SoundCloud, Twitch, Kick, HLS, web radio) in the room's entry; their players are lazy chunks.
// Card CAM4 (22 Nov 2026): the camera window's fill layout, strip, tile buttons and its lab hook live in the room chunk
// (the camera window is built when the room opens): +2.2 kB, 147.7 kB with SRC3; the budget goes 146.5 → 149.
// Card KB1 (22 Nov 2026, the Planner's pick A: its own step): the room's one key router (ui/keys.ts, +0.86 kB) loads
// with the room because it is heard before every other key listener; 149.3 kB with SHW1 and the radio; 149 → 150.
// Card SET1 (22 Nov 2026): "YouTube search ready when the room opens" (sources.ts `ready`, keys.ts handing the focus
// to a game) and the About row + lab hook of "Reset this browser's Moviemigo data" (the reset itself is a lazy chunk):
// +0.4 kB, 150.0 kB; 150 → 151.
// Card CAM5 (23 Nov 2026): the cameras' frame and fullscreen, the bar's ⋯ menu, click-to-hide, the camera coming back
// after a page switch and their lab hooks (the free layout's code went, the pop-out window is a lazy chunk): +0.7 kB,
// 151.3 kB with main's changes of the day; 151 → 152.
// Card VS2 (23 Nov 2026): the Shorts spare player lives in a lazy chunk (ui/shorts-spare.ts); the room keeps its hooks
// (the swap in applyState, the next Short's id, the loader), the start timeline's `go` mark and the early YouTube
// player-code fetch: +0.3 kB, 151.7 kB with CAM5 (both raised it to 152 the same day; still within).
// Card EXT9 (23 Nov 2026): following a film that moved (`via`, `onRoomPage`, the update notes) +0.6 kB and who is on
// the film page (EXT9-3) +0.2 kB, on top of CAM5 + VS2's 151.7 kB; 152 → 153. The "Not the film?" card is a lazy chunk.
// EXT9-3 (who is on the film page) landed after EXT9-1 and main's other changes of the night: 153.0 kB; 153 → 154.
// Card VC2 (23 Nov 2026): the voice rejoin fix (connection ids, the answerer's ask, the connect watchdog) +0.4 kB and
// camera quality per people count (each friend's encoding set from `cam-quality.ts`; reading the links is the lazy
// `cam-links.ts`, both lab commands the lazy `ui/voice-lab.ts`) +0.6 kB: 154.5 kB; 154 → 155.
// SLOT1 (23 Nov 2026): the per-person frame owner ("Join in?", "Close the video", unloading my video for a game or
// stream in the video's place): +0.7 kB, 155.3 kB with VC2; 155 → 156.
// CAM7 (camera 480×360 floor + the "weak connection" chip and its link notices): +0.3 kB, 156.3 kB; 156 → 157.
// Card AP1 (23 Nov 2026): the muted start when the browser refuses sound (the engine's fallback, the "Tap for sound"
// pill, the room's one gesture listener): +0.2 kB on top of CAM7, 157.2 kB; 157 → 158.
// CAM8 (cameras that come on open beside a busy frame, off the video, and the `cam.arrive` lab hook): +0.4 kB on
// top of AP1, 158.1 kB; 158 → 159.
// Card group CAM9 (owner's hand tests, 23 Nov 2026): the rail above the cameras, cameras beside an open game, each
// camera's own menu (pin, mute for me, hide for me) with one ⋮ per tile, the film page's 🖼 notice, the phone camera
// coming back when the page shows, and their lab hooks: +1.9 kB on top of main's 158.2 kB, 160.1 kB; 159 → 161.
// Card SRCPICK (26 Nov 2026): the compact source picker inside the search box (ui/source-pick.ts: its menu, keys and lab
// hook) has to be there when the room opens (the box shows it at once): +0.4 kB; with NX5's removals 161.0 kB; 161 → 162.
// Card ALT2 (26 Nov 2026): the Alt extensions' film window has the full overlay, whose voice card drives the room tab's
// one voice connection (voice.ts `remote` / `mirror`, room.ts `voice-cmd` / `voice-state`, People counted per person,
// Test Lab ext.altLayer): +0.9 kB, 162.9 kB; 162 → 163.
// Card ALT3 (27 Nov 2026): the Alt film layer's side panel without games (`alt-shell`), the ask before opening (its
// dialog and lab hook are the lazy `ui/first-steps.ts`): +0.2 kB, 163.1 kB; 163 → 164. Then the in-place overlay's
// removal (its voice relay, "Back to the room", the home question): −1.0 kB, 162.1 kB; 164 → 163.
// Card ALT4 (the floating camera window while the film plays in its own tab: the room tab's note, "Put faces on top"
// in both tabs, the open-on-click hooks; its lab hook is the lazy `ui/first-steps.ts`): 163.3 kB; 163 → 164.
// Card FR2 (the end-of-film rating offer: its check and Test Lab hooks run in the lazy `ui/film-rate.ts`) and THEME10
// together with it on main: 164.2 kB; 164 → 165.
// Card QA5 (30 Nov 2026, JS1's first step): the feed runner (ui/shorts-feed.ts behind ui/feed-lazy.ts) and the "Video
// ended" card (ui/end-card.ts) became lazy chunks: 165.0 → 162.9 kB; QA5's four fixes on top: 163.2 kB. Budget stays 165.
// Card VC6 (30 Nov 2026: a frozen camera heals by itself: the ICE restart / heal / in-place renegotiation in
// `voice-p2p.ts`, the "reconnecting the camera…" note, two Test Lab hooks; the ladder's rules ride in the lazy
// `cam-links.ts`): +1.3 kB, 164.5 kB. Budget stays 165.
// Cards VC6 (a frozen camera heals itself) and CAM12 (the call window: its switch, the room-side hooks; the window
// itself is the lazy ui/cam-pip.ts) each fit alone and met on main at 165.8 kB (30 Nov 2026); 165 → 166. JS1 (Test Lab
// hooks into lazy chunks) is the way back down.
// Card CAM11 (the Planner's ask: net smaller): the camera window's Test Lab commands (`camera.grid`, `cam.layout`,
// `cam.arrive`, `cam.frame` and the window's lab methods) moved into the lazy ui/cam-float-lab.ts and the call window's
// own texts into ui/cam-pip.ts; with the mirror itself 164.2 kB (30 Nov 2026); 166 → 165.
// Card EXT-FIX2 (1 Dec 2026): the blocked film tab note and its texts are the lazy ui/film-blocked.ts; 165.0 kB.
// Card JS1 (7 Dec 2026): cold paths out of the first download, no behaviour change: the English texts only lazy chunks
// use (i18n-more.ts, −8.3 kB), the voice / camera and room Test Lab hooks (voice-lab-hooks.ts, lab-hooks-room.ts behind
// debug-lab.ts `lazyLabHooks`, −4.6 kB), the mascot's drawing (shared/mascot.ts, −1.3 kB), the confirm dialog, the
// extension version check, the phone's turn note and the dialog focus trap (−2.4 kB): 164.3 → 147.9 kB; 165 → 148.
// The room stylesheet's rules that only style a lazy chunk's own elements (the game window, Classics, Quiz, Draw &
// Guess, the recap) moved into those chunks' stylesheets where no later rule could override them, and unused
// selectors went: 37.7 → 35.2 kB; the CSS budget stays 38 (2.8 kB free).
// Night 17 Dec 2026: the night's bug fixes (the microphone's reasons, the phone's mic button, one row per person,
// arrow-key seeks adding up, the Vimeo sound pill, the tablet chat beside a docked video) took main just past 148.0 kB;
// 148 → 149. JS1's way (cold paths into lazy chunks) is the way back down.
// Card SYNC2 (24 Dec 2026): the 5 % steps that keep YouTube together live in the sync engine, which runs from the first
// frame and cannot load later: +0.6 kB on a main that was full (149.0 kB), 149.6 kB; 149 → 150.
// Card PARTY1 (25 Dec 2026): the party lights are a lazy chunk (ui/party.ts + party.css); the room keeps their switch (⋯ More
// row, Settings row, two texts) and the hook that loads them: +0.4 kB on a full main (149.6 kB), 150.0 kB; 150 → 151.
// Card APP31 (28 Dec 2026): "Pick together" and a held hand on the site are lazy chunks (ui/both.ts, ui/hand.ts, ui/drawer.ts);
// the room keeps the Queue's button, two texts, the two messages and what the chunks ask it: +0.6 kB on a main that was
// full (150.6 kB), 151.2 kB; 151 → 152.
// Card CHAT-KEEP (1 Jan 2027): words the room did not take come back into their box, a private box stays closed once its
// reader has left: +0.5 kB in the chat itself. Sending and enlarging a picture became a lazy chunk (ui/chat-picture.ts,
// −0.2 kB) on a main that was full (151.8 kB): 152.1 kB; 152 → 153.
const BUDGET = { js: 153, css: 38, entryCss: 12 };

const gz = (file) => gzipSync(readFileSync(join(assets, file))).length / 1024;
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const entry = html.match(/src="\/assets\/([^"]+\.js)"/)?.[1];
const css = [...html.matchAll(/href="\/assets\/([^"]+\.css)"/g)].map((m) => m[1]);
const room = readdirSync(assets).find((f) => /^room-[\w-]+\.js$/.test(f) && !f.startsWith('room-id'));
const roomCss = readdirSync(assets).filter((f) => /^room-[\w-]+\.css$/.test(f));
if (!entry || !room || !roomCss.length) throw new Error('entry, room chunk or room stylesheet not found');

// Static imports only (`from"./x.js"` / `import"./x.js"`); dynamic `import("./x.js")` chunks load later.
const seen = new Set();
function walk(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const code = readFileSync(join(assets, file), 'utf8');
  for (const m of code.matchAll(/(?:from|import)\s*"\.\/([\w.-]+\.js)"/g)) walk(m[1]);
}
walk(entry);
walk(room);

const js = [...seen].reduce((sum, f) => sum + gz(f), 0);
const entryCss = css.reduce((sum, f) => sum + gz(f), 0);
const cssSize = entryCss + roomCss.reduce((sum, f) => sum + gz(f), 0);
console.log(`Room page, gzipped: JS ${js.toFixed(1)} kB (${seen.size} files, budget ${BUDGET.js}) · CSS ${cssSize.toFixed(1)} kB (budget ${BUDGET.css})`);
console.log(`Every page's first stylesheet: ${entryCss.toFixed(1)} kB (budget ${BUDGET.entryCss})`);
for (const f of [...seen].sort((a, b) => gz(b) - gz(a))) console.log(`  ${gz(f).toFixed(1).padStart(6)} kB  ${f}`);
const over = [
  js > BUDGET.js && `JS ${js.toFixed(1)} > ${BUDGET.js}`,
  cssSize > BUDGET.css && `CSS ${cssSize.toFixed(1)} > ${BUDGET.css}`,
  entryCss > BUDGET.entryCss && `the first stylesheet ${entryCss.toFixed(1)} > ${BUDGET.entryCss} (a room rule in styles.css? it belongs in room.css)`,
].filter(Boolean);
if (over.length) {
  console.error(`✗ Over the room page budget: ${over.join(', ')}`);
  process.exit(1);
}
console.log('✓ Room page within its budget');
