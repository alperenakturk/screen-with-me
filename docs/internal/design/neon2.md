# NEON2: the Neon theme redone as real cyberpunk neon (Design, 22 Nov 2026)

Card NEON2. Owner (22 Nov): today's Neon is "gridded, dark, a weird mood, especially on the home screen"; he wants real
cyberpunk neon, and Stub's headphones to sit right. **Status: three options sent to the Planner; waiting for the
owner's pick.** The build spec is written here once he picks.

## Options (real shots of today's build with each option injected: `neon2/shots/`)
- `neon2/shots/compare.png`: today + A / B / C, home and empty room at 1366 × 768.
- `neon2/shots/headphones.png`: Stub's Neon costume before / after the headphone refit, in each option's colours.
- **A · Night City**: violet-black night, hot magenta tube + electric cyan, a skyline with sparse lit windows and
  vertical signs along the bottom. Buttons magenta with dark ink (6.1:1).
- **B · Signal Yellow**: true black, signal-yellow tube + cyan, two bent tubes in opposite corners, red pin lights.
  Buttons yellow with near-black ink (15.6:1).
- **C · Rain Street**: blue-black street, ice-cyan tube + pink, the signs' light pooling as reflections on wet ground,
  faint rain at the edges. Buttons cyan with dark ink (11.8:1).

What changes in every option: no brick / grid lines; the page sits on a drawn scene (`--scene`, like the drawn themes);
the room's cards get a thin lit edge in the second colour; the wordmark and the slogan line are lit tubes; inputs' edges
≥ 3:1 (`--field-border`); focus ring = the tube's white core, 2 px, offset 3 px.

## Headphones (all options)
`mascot-3/draw.mjs` `headphones()`: the band rests flat on the ticket's top edge (Stub's "head") with a pad on top, the
cups sit on the upper corners above the side notches, and the left hand holds the left cup (`LEFT.cup`), so no arm runs
through a cup. `mascot-3/costumes/neon.svg` is regenerated in option A's colours until the pick.

## Files
`neon2/make.mjs` (options' CSS, scenes, Stubs + contrast print), `neon2/shoot.cjs` (shots), `neon2/sheet.cjs` (sheets).
