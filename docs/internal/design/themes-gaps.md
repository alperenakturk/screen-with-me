# Theme gaps (card THEME9, 27 Nov 2026)

What each existing theme was missing, found by:

- `scripts/shots.cjs` for all ten themes: home, room with a video playing, the Invite window, a Classics table in the
  video's place and the games hall, at 1366, 1920 and a phone; two fresh reviewers read the pictures (five themes each).
- `scripts/harness/contrast/run.cjs` (`REPORT_ONLY=1`), extended in this card with the Queue and People tabs, the Invite
  window and a table: every theme's text passes WCAG AA on every page it covers.
- A token check (each theme's `--on-accent` on its button and the button's hover, `--muted`, `--accent`, `--danger`,
  `--ok`, `--warn` on the surface, `--field-border`).

Status: **fixed** (with the PR), **left** (why). A second review covered the dialogs (end card, shortcuts, kick, "Join in?", sources) in all ten themes.

PRs: #768 (hover, Lokum's red, harness pages), #770 (rail, What's new, Ocean's light), #773 (scene in the room), #779 (Matinee Join in, dim, keycaps).

## All themes

| Gap | Status |
|---|---|
| The primary button's hover darkens the accent even where the ink is dark: Ocean's ink fell from 8.1:1 to 6.0:1 and the hover read as "pressed" | fixed: dark-ink themes (all but Night and Matinee) hover to their own `--accent-hover` (THEME9 PR 1) |
| Chat send button (➤) on `--accent`: Night's white arrow on `#8b6cff` was 3.7:1, its hover lighter still | fixed: `--accent-btn` like my chat bubble, darker hover; dark-ink themes hover to `--accent-hover` (PR 1) |
| The contrast harness never looked at the Queue / People tabs, the Invite window or a game table | fixed: four more pages (PR 1); all pass |
| The rail beside the video is the same blue-black glass in every theme | fixed: `--rail-ink`, the theme's `--bg` toward black (#770) |
| The games hall's "What's new" box keeps Night's gold edge and brown fill in every theme | fixed: `--accent` instead of `--warn` (#770) |
| Scene themes: in the room the scene shows only as slivers in the gaps between the cards (a cut moon, half a clock tower), which looks like a drawing error | fixed: blurred and dimmed in the room, sharp on the home (#773) |
| Shortcut keycaps had the same slate edge in every theme | fixed: 30 % accent in the edge (#779) |
| The kick dialog's "Remove" uses the accent (mint, cyan, gold), so it reads as a safe action | left: the same rule in every theme (Night too), a room UI choice outside this card; sent to the Planner as an idea |
| The Invite window's secondary buttons (WhatsApp) look the same in every theme | left: they use `--surface-2`, which is per theme; the difference is small on the dark themes by design |

## Night (`gece`, reference)
Nothing theme-specific. The chat's empty-state line is small but passes AA (left).

## Matinee (`matinee`, the light theme)
| Gap | Status |
|---|---|
| The rail is a near-black slab inside the paper theme, most visible with a game table in the video's place | fixed: `--rail-ink` `#2e251d` (#770) |
| "Next ⏭" in the video card's head is faint | left: it is the disabled state (no next item), exempt from AA |
| The dim behind dialogs is a muddy grey on the paper | fixed: warm umber for `.dialog` (#779) and the shared `.dialog-backdrop` (end card, settings; not the image viewer) |
| "The room is watching X. Join in?" was dark ink on the umber screen, unreadable | fixed: the screen's light palette (#779) |

## Ocean (`okyanus`)
| Gap | Status |
|---|---|
| Home: the light behind the mascot and the devices is Night's gold; on teal it turns muddy olive | fixed: aqua `#9eeeff` (#770) |
| "What's new" box gold (see all) | fixed (#770) |

## Sunset (`gunbatimi`)
| Gap | Status |
|---|---|
| The sun's halo shows banding (stepped rings) at 1920 | left: a CSS radial gradient; a noise layer would cost a picture download on a plain theme |
| Invite window: the active "Link" tab is dark maroon | left: it is `--surface-2` with the accent edge, as in the other themes |

## Neon (`neon`)
| Gap | Status |
|---|---|
| Home 1366: two tubes of the skyline poke up between the feature cards | left: the cards are opaque enough to read (AA passes); moving the scene's tubes is Design's art |
| In the room the skyline hides behind the panels (only slivers) | fixed (#773) |

## Moonlit Nights (`lokum`)
| Gap | Status |
|---|---|
| `--danger` `#d8442e` was 4.1:1 on the see-through card (kick, errors, the red dot) | fixed: `#f0664d`, 5.7:1 (PR 1) |
| Room 1920: the moon and the red kandil are cut into thin slices in the gap between the side cards | fixed (#773) |

## 1001 Nights (`binbirgece`)
| Gap | Status |
|---|---|
| Room: half a moon between the two side cards, a camel's leg cut at the right edge | fixed (#773) |
| Home 1366: the palm grove hides behind the Shorts card | left: art position (Design) |

## Cinema Palace (`sinema`)
| Gap | Status |
|---|---|
| Home 1366: a glowing sconce sits under the "this part!" bubble | left: art position (Design) |
| Games hall: Sea Battle and Five Frames tiles are navy on the black-and-gold hall | left: the tiles are the games' own art (Game Studio) |
| Room: sharp slivers of the scene in the gaps | fixed: soft light (#773); the full scene stays on the home |
| Dialogs' surfaces are navy, not black | left: they match the scene's own navy hall (`sinema.svg`) |

## Drive-In (`acikhava`, the default for new visitors)
| Gap | Status |
|---|---|
| Home 1366: the drive-in screen is cut at the right edge behind the tablet and phone | left: the scene is cover-scaled from the bottom centre; reworking it is Design's art |
| Room: a moon sliver and a pale strip of the screen in the gaps | fixed (#773) |

## Night Express (`tren`)
| Gap | Status |
|---|---|
| Room: the clock tower fills the narrow gap between the player and the side panel (the most visible clash) | fixed (#773) |
| Home 1920: the clock face hides between the laptop and the tablet | left: art position (Design) |
