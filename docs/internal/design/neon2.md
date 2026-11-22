# NEON2: the Neon theme redone as real cyberpunk neon (Design, 22 Nov 2026)

Card NEON2. Owner (22 Nov): today's Neon is "gridded, dark, a weird mood, especially on the home screen"; he wants real
cyberpunk neon, and Stub's headphones to sit right. Design made three options (`neon2/shots/compare.png`: A Night City,
B Signal Yellow, C Rain Street); **the owner picked A · Night City and the headphone refit (22 Nov, via the Planner).**
B and C stay in `neon2/options/` as the record; only A is built.

**What A is:** a violet-black city night. The main tube is hot magenta, the second one electric cyan. A skyline with a few
lit windows and vertical neon signs runs along the bottom of the page (a drawn scene, like the scene themes); a
magenta haze sits on its horizon and a faint cyan wash high on the left. No grid, no brick lines anywhere. The room's
cards get a thin cyan edge, the wordmark and the slogan line are magenta tubes with a white core, buttons are lit
magenta with dark ink.

Reference shots (today's build with A injected, 1366 × 768): `neon2/shots/a-home.png`, `neon2/shots/a-room.png`;
today for comparison: `neon2/shots/now-home.png`, `now-room.png`. Stub before / after: `neon2/shots/headphones.png`.

## 1. Colours (styles.css, replace the whole `:root[data-theme='neon']` block and its comment)

| Token | Value | Notes |
|---|---|---|
| `--bg` | `#0a0618` | violet-black |
| `--surface` | `rgb(20 12 42 / 0.9)` | `#140c2a` at 90 %, the scene shows faintly through |
| `--surface-2` | `rgb(29 18 56 / 0.94)` | `#1d1238` |
| `--border` | `#3a2566` | |
| `--field-border` | `#7d5fc4` | input / select / switch edge, 3.9:1 on the surface (WCAG 1.4.11 ≥ 3:1) |
| `--text` | `#f5f0ff` | 17.9:1 on bg, 16.8:1 on surface |
| `--muted` | `#b4a6d8` | 8.9:1 on bg, 8.4:1 on surface |
| `--accent` | `#ff2bd6` | magenta tube; as text on bg 6.2:1 |
| `--accent-hover` | `#ff63e2` | |
| `--on-accent` | `#1a0322` | dark ink on the magenta button: 6.1:1 (hover 7.5:1). Neon keeps dark ink (no white text on its buttons, so the "white on a button ≥ 4.5:1" rule is not in play) |
| `--ok` | `#2bffc6` | |
| `--warn` | `#ffd23f` | |
| `--danger` | `#ff4d6d` | |
| `--glow` | `0 0 0 1px rgb(255 43 214 / 0.9), 0 0 14px rgb(255 43 214 / 0.55), 0 0 32px rgb(255 43 214 / 0.25)` | the primary button's halo |
| `--art` | `linear-gradient(#05030f, #140a33)` | shown until the scene loads, and the phone's only background (§3) |
| `--art-size` | `100% 100%` | |
| `--scene` | `url('/themes/neon.svg')` | new (§3) |
| `--aura` | `none` | as today |
| `--mascot` | `url('/themes/neon-maskot.svg')` | as today (file redrawn, §4) |
| `--neon` | `#ff2bd6` | tube colour (moves from home.css to here, the room uses it too) |
| `--neon-2` | `#00f0ff` | second tube |
| `--neon-core` | `#ffe3fa` | the tube's hot white core: text in a glow is drawn in this, 16.7:1 on bg |
| `--tube` | `0 0 1px #ffe3fa, 0 0 6px rgb(255 43 214 / 0.9), 0 0 18px rgb(255 43 214 / 0.6), 0 0 42px rgb(255 43 214 / 0.35)` | text-shadow of tube letters |
| `--tube-2` | `0 0 1px #ffe3fa, 0 0 6px rgb(0 240 255 / 0.9), 0 0 18px rgb(0 240 255 / 0.55)` | the cyan version (spare, for later accents) |
| `--tube-box` | `0 0 0 1px #ff2bd6, 0 0 10px rgb(255 43 214 / 0.6), 0 0 26px rgb(255 43 214 / 0.25), inset 0 0 10px rgb(255 43 214 / 0.2)` | box-shadow of an outlined tube |

Rules beside the block (styles.css, Neon only, every one already proven in the shots):
```css
/* Neon's buttons carry dark ink: the hover gets lighter (replaces today's 88 % mix). */
:root[data-theme='neon'] .btn.primary:hover { background: color-mix(in srgb, var(--accent) 80%, #fff); }
/* The wordmark is a magenta tube on every page. */
:root[data-theme='neon'] .brand .wordmark { color: var(--neon-core); text-shadow: var(--tube); }
/* Focus: the tube's white core, so it shows on magenta, cyan and the dark wall alike (never outline: none). */
:root[data-theme='neon'] :focus-visible { outline: 2px solid var(--neon-core); outline-offset: 3px; }
```
And in **room.css** (room only):
```css
/* Neon: the room's cards are glass under signs, a thin cyan edge (no fill change). */
:root[data-theme='neon'] .room .card {
  border-color: rgb(0 240 255 / 0.35);
  box-shadow: 0 0 0 1px rgb(0 240 255 / 0.12), 0 0 22px rgb(0 240 255 / 0.08);
}
```

`themes.ts` swatch: `neon: ['#0a0618', '#ff2bd6']`.

## 2. Home (home.css, replace the whole TH3 block, lines "TH3 (Design's `home-neon-people.md` …" to the feature cards)

The tube variables now come from styles.css (§1); delete them from the home block. The rules, all scoped to
`html.in-home[data-theme='neon']` as today, static (no animation, no flicker):
```css
html.in-home[data-theme='neon'] .hm-slogan b { color: var(--neon-core); text-shadow: var(--tube); }
/* The "Free · no account · no ads" pill: an outlined cyan tube. */
html.in-home[data-theme='neon'] .hm-pill { background: transparent; border-color: var(--neon-2); color: var(--neon-core); box-shadow: 0 0 0 1px var(--neon-2), 0 0 12px rgb(0 240 255 / 0.5), inset 0 0 8px rgb(0 240 255 / 0.2); }
/* Buttons: the main one a lit magenta fill with dark ink (6.1:1) and the halo; the second an outlined cyan tube. */
html.in-home[data-theme='neon'] .hm-btn.primary { box-shadow: var(--glow); }
html.in-home[data-theme='neon'] .hm-btn:not(.primary) { border-color: var(--neon-2); box-shadow: 0 0 12px rgb(0 240 255 / 0.35), inset 0 0 8px rgb(0 240 255 / 0.15); }
/* Keep today's focus rule for .hm-btn (outline 2px var(--neon-core), offset 3px). */
/* Device frames: magenta tubes on the laptop and phone, the cyan tube on the tablet. */
html.in-home[data-theme='neon'] .hm-device > rect:first-child { stroke: var(--neon); stroke-width: 2.5; filter: drop-shadow(0 0 3px rgb(255 43 214 / 0.95)) drop-shadow(0 0 12px rgb(255 43 214 / 0.5)); }
html.in-home[data-theme='neon'] .hm-device[data-device='tablet'] > rect:first-child { stroke: var(--neon-2); filter: drop-shadow(0 0 3px rgb(0 240 255 / 0.95)) drop-shadow(0 0 12px rgb(0 240 255 / 0.45)); }
html.in-home[data-theme='neon'] .hm-device[data-device='laptop'] > path { fill: #1d1238; }
/* Stub's light: a magenta wash (the stops' colour only). */
html.in-home[data-theme='neon'] :is(#hm-light, #hm-halo) stop { stop-color: var(--neon); }
html.in-home[data-theme='neon'] .hm-beam { opacity: 0.75; }
html.in-home[data-theme='neon'] .hm-pill-art rect { fill: rgb(10 6 24 / 0.85); stroke: #2bffc6; stroke-width: 1.5; filter: drop-shadow(0 0 4px rgb(43 255 198 / 0.7)); }
html.in-home[data-theme='neon'] .hm-scene .hm-prog { filter: drop-shadow(0 0 3px rgb(255 43 214 / 0.9)); }
html.in-home[data-theme='neon'] .hm-bubble rect { filter: drop-shadow(0 0 8px rgb(255 43 214 / 0.6)); }
/* Feature cards: glass with a faint cyan edge, so the skyline behind them doesn't muddy the text. */
html.in-home[data-theme='neon'] .hm-feat > div { background: rgb(20 12 42 / 0.82); border-color: rgb(0 240 255 / 0.4); box-shadow: 0 0 16px rgb(0 240 255 / 0.12); }
```
Today's `.hm-pill-art`, `.hm-prog`, `.hm-bubble` rules are replaced by these (same selectors, new colours). The old
`--neon: #ff5a7a` / `--neon-2: #ffb347` home variables must go, or they win over §1 (higher specificity).

## 3. The scene (new file)

- **Source:** `docs/internal/design/neon2/options/a-scene.svg` (1600 × 900, `preserveAspectRatio="xMidYMax slice"`,
  9 KB, drawn by `neon2/make.mjs`, seeded so it never changes). `scripts/theme-art.mjs` copies it to
  `apps/web/public/themes/neon.svg` (add it to `files`, like the costumes are read from the design folder).
- **Placement:** `--scene` (styles.css `body::before`, fixed, bottom-anchored, cover), exactly like Lokum / Sinema.
  The skyline is only in the bottom ~30 %; the middle and top stay a calm violet gradient.
- **Phones:** Neon stays a **plain theme** (`PLAIN_THEMES` in themes.ts: offered on a phone). Scenes don't fit a phone
  (0.9.91.5), so on a phone the scene is off: `html.phone[data-theme='neon'] { --scene: none; }` (phone.css). The
  phone keeps `--art`, the violet gradient, and every colour and tube above. Tablets and computers show the scene.
- No animation in the scene (and nothing to switch off for `prefers-reduced-motion`).

## 4. Stub's costume (art, already drawn)

`docs/internal/design/mascot-3/costumes/neon.svg` is final (regenerated by `node docs/internal/design/mascot-3/draw.mjs`;
identical to `neon2/options/a-maskot.svg`). Copy with `node scripts/theme-art.mjs` → `apps/web/public/themes/neon-maskot.svg`.
- **Headphones** (`draw.mjs` `headphones()`): the band rests flat on the ticket's top edge (Stub's "head") with a pad
  on top, instead of arcing across the face; the cups sit on the upper corners above the side notches, instead of on
  them; magenta tube edges, cyan inner pads, dark violet shells (`#170c33`).
- **Pose:** the left hand holds the left cup (`LEFT.cup`, new arm pose); the old raised arm ran through the cup. The
  right hand keeps the usher's torch, so the home art's light source (`LAMP_FRACTION`) is unchanged.
- **Sign:** the music-note sign behind Stub turns magenta (frame) and cyan (note).
- The home page lifts Stub's group out of this file (home.ts `costume()`), so the home hero updates with it.

## 5. Also change

- `apps/web/src/ui/lab-round.ts` round N2's Neon line: "the coral and amber look …" → "the magenta and cyan look reads
  well on the home page and in the room" / "magenta ve camgöbeği görünüm ana sayfada ve odada rahat okunur".
- Comments that call Neon "a warm neon sign on a dark brick wall" (styles.css, home.css): rewrite to "Night City (NEON2)".
- `docs/internal/design/home-neon-people.md` and `mascot-3/neon.css` describe the old look: leave them (history); the
  reference section of themes points to this file.

## 6. Done when (for the developer's card)

- Home and room in Neon match `neon2/shots/a-home.png` / `a-room.png` at 1366 × 768 (first-look shots, QA1:
  `scripts/shots.cjs --themes neon --screens home,room,room-video`), plus 1920, tablet and phone (phone: no scene,
  everything readable).
- `scripts/harness/contrast/run.cjs` green for Neon (it already sweeps every theme).
- No grid or brick line left (`--art` has no repeating line gradient).
- Test Lab: round N2's Neon step (`themeCycle(['neon'], …)`) with the new text is the hook.
- Owner's hand test: "Neon on the home page and in a room: feels like a neon city at night; Stub's headphones sit on
  his head."

## Files

`neon2/make.mjs` (the options' CSS, scenes and Stubs + a contrast print), `neon2/shoot.cjs` (shots of the build with an
option injected), `neon2/sheet.cjs` (the two review sheets), `neon2/options/` (A, B, C), `neon2/shots/`.
