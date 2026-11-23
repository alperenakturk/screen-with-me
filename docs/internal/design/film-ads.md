# An ad in the film's place on the film page (card EXT9-2)

**Report (owner's evening with friends, 23 Nov 2026):** on a film page, even with an ad blocker, a big betting banner
filled the film's place in the room view. Friends only got out with 👁 Show page / 🎯 Pick video in the top bar, which
nobody noticed at first.

**Why it happens:** the extension picks the best video on the page by itself (size, visible, playing, not in a known ad
frame: `scoreVideo`, `AD_HOSTS`). A banner that is a big video (or a player whose first video is an ad) wins that pick,
and the hole shows it. The extension must not get its own ad-block list, ad skipping or `window.open` wrapper
(CLAUDE.md §7, Web Store single purpose), so the fix is the way out, not a smarter blocker.

## Options

| | (a) "Not the film?" button on the film | (b) a "Pick the video" step for everyone first |
|---|---|---|
| What the person does | Nothing when the pick is right (most films). When it's wrong, one press on the card that sits over the wrong picture | Every person, every film: the page shows with "Sync this" buttons, press one, then the room view comes |
| First-time user | Sees the film at once; the card explains itself ("Not the film? An ad may be showing in its place.") in the place they are looking | A strange step before anything plays; on a page with one video they still have to press |
| Friends joining later | Same as above | Each one repeats the step |
| Wrong pick later (the player swaps to an ad mid-film) | The top bar's 🎯 / 👁 are still there; the card comes back while no video is found | The first pick is stale; same problem as (a) without the card |
| Cost | Small: one island card, no extension change | Extension flow change for every film, a new first-run state to test and explain |

**Pick: (a).** The automatic pick is right for most pages; (b) puts a chore in front of every film for every friend to
fix the minority, and it doesn't cover an ad that arrives later. (a) puts the existing ways out where the eye is, at the
moment they matter.

## What was built

- A small card over the film's top-left corner on the film page (`#film-help`, an island of the overlay, so it is seen
  and clicked through the hole): "Not the film? An ad may be showing in its place." + **🎯 Pick video** (the video pick:
  "Sync this" buttons over every video on the page) + **👁 Show page** (the page as it is, to close a pop-up) + ✕.
- When: the first 20 s of every film (`FILM_HELP_MS`), and again while no video is found after 10 s (it replaced the
  old one-time 👁 hint bubble). Not while the page or the pick is open.
- Gone for this film once any of the four is used (the card's or the top bar's 🎯 / 👁, or ✕).
- Test Lab `ext.filmHelp`; harness `scripts/harness/embed/film-help.mjs` (film-server `/two`: the big video wins the
  automatic pick, the card's 🎯 picks the film).
