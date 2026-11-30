# The film rating results card, redesigned (card FR3)

_Design session, 30 Nov 2026, for card FR3 (owner, 30 Nov 2026: "the Our score card is hard to read; show me cleaner
alternatives"). Status: **waiting for the owner's pick** (the Planner asks). A building session implements the pick in
`apps/web/src/ui/film-rate.ts` / `film-rate.css` (FR2's code). Mock-ups: `fr3/` (`mock.html` + `mock.js` + `mock.css`
on the real `styles.css` and `film-rate.css`; `node docs/internal/design/fr3/shots.cjs` renders `fr3/shots/*.jpg` and
fails if any card scrolls or anything sticks out)._

## What is wrong with the FR2 card
From the owner's screenshot (2 people, Turkish, "Samantha Wellingtonshire"):
- Every answer is a right-aligned paragraph ("Odanın tahmini: A (1 oy) · B (1 oy) / Aslında: A ★4 · B ★4 / 🤝 Oda
  ikiye bölündü…"), twice, so the eye has no place to land after the big 4,0.
- Long names wrap mid-line; two names in one line break the layout.
- With equal scores both people are "liked it most" **and** "liked it least", and the split line shows twice.
- The ½★…5★ histogram is ten empty bars and one block with 2–4 people.
- "Herkesin puanı" chips repeat the "Aslında" lines; the one-word cloud gets lost at the bottom.

## Rules all three keep
- **Same data:** the average and stars, everyone's own score, "liked it most / least" (the room's guess against the
  real answer), "watch again" counts, who picks next, the one-word cloud, "talk about it in chat".
- **Gone:** the histogram (everyone's own score says more with 2–8 people), the duplicate score chips.
- **New verdict "🟰 Same score for everyone"** (`Herkes aynı puanı verdi`): when every score is equal there is no most /
  least, so one calm line replaces both reveals (shots `*-same-1366`). Verdicts: 🎯 Spot on! (mint), 🙈 Nope! (rose),
  🤝 Split (lilac), 🟰 Same (lilac); colour is never the only signal (emoji + word).
- **Names never wrap:** one line, ellipsis, full name in `title`. A tie shows the first name and a "+1" pill (its
  `title` names the rest); direction C has room for both faces.
- **The card's own night gold** (FR1 ticket: gold border, notches, dashed rules) in every theme; only the primary
  button follows the theme (shots `*-balcony`, `*-neon-phone`). Text on the card's night: cream ≥ 12:1, gold ≥ 9:1,
  mint ≥ 11:1, rose ≥ 9:1, lilac ≥ 10:1 (AA everywhere); targets ≥ 44 px kept.
- **Fits without scrolling** at 1366 × 768, 1920 × 1080, iPhone 13 (390 × 664) and iPhone SE (320 × 568) with 2, 4 and
  8 people, TR and EN (checked by `shots.cjs`). On a phone the "Why?" line hides; the 💬 button stays.
- Test data uses English names and words (CLAUDE.md §3); in the product the cloud shows whatever people typed.

## The three directions

### A · Verdict tiles
`fr3/shots/a-2p-1366.jpg`, `a-4p-1366.jpg`, `a-2p-phone.jpg`, `a-4p-phone.jpg` (+ `a-8p-*`, `a-same-1366`, `a-4p-1920-en`)
> Preview: the big score and stars on top, then everyone as a row of "seats" (face, name, own ★), then two coloured
> tiles side by side, "Liked it most" and "Liked it least", each with a big verdict (🎯 Spot on! / 🙈 Nope! / 🤝 Split)
> and two short lines under it: Guess · Really. Two small boxes (Watch again 👍 🤔 👎 · Picks next), the one-word cloud,
> then Close · "Why? Tell each other in the chat" · 💬 To the chat.

- Character: the clearest hierarchy; the two verdicts are the "fun" and they are the loudest thing after the score.
- 8 people: the seats wrap into two rows of four. Weak spot: the tiles are narrow on a phone (a long name is cut hard).

### B · Scoreboard
`fr3/shots/b-2p-1366.jpg`, `b-4p-1366.jpg`, `b-2p-phone.jpg`, `b-4p-phone.jpg` (+ `b-8p-*`, `b-same-1366`, `b-4p-1920-en`)
> Preview: the score in the corner, then a ranked list: one row per person (face, full name, small stars, 4,5), the top
> row tagged gold "MOST", the bottom row lilac "LEAST". Under it two verdict lines: "Liked it most · 🎯 Spot on! · The
> room said: 🦊 Alex (3 votes)". Then Watch again · Picks next, and the cloud in one line.

- Character: a results table; the real answer is visible in the list itself, so the verdict lines only say what the
  room guessed. The most compact and the most "information", the least festive.
- 8 people: two columns on a phone (tags drop, the row colour stays).

### C · Story (one reveal per screen)
`fr3/shots/c-2p-1366.jpg`, `c-4p-1366.jpg`, `c-2p-phone.jpg`, `c-4p-phone.jpg` (step 2), all steps `c-4p-steps.jpg`,
phone steps `c-4p-step1/3/4/5-phone.jpg`
> Preview: five small screens with Back / Next and dots, like the questions: 1 the score + everyone's seats; 2 "Who
> liked it most?": The room said (faces, votes) → Really (face, ★) and a big verdict banner with one line ("The room
> knew it."); 3 the same for least; 4 Watch again as three big counts + who picks next; 5 the one-word cloud, big, with
> "Why? Tell each other in the chat" and 💬 To the chat.

- Character: the most playful, a reveal like a show; every screen is calm and big. Each person steps on their own
  (no sync needed). Cost: 4 presses to reach the chat, and nobody sees the whole result at once.

## Recommendation: **A · Verdict tiles**
It fixes every point of the owner's screenshot in one screen: one clear order (score → people → two verdicts → the
rest), short labelled lines instead of paragraphs, and the guess game, the fun part of FR2, is the loudest thing on
the card. B is a close second (best with 8 people, but reads like a table and puts the verdicts second); C is the most
fun once but slow every time and hides the whole picture.

Build notes for the pick: keep `guessVerdict` and add the "same" case (all `scores` equal → `same`, before `split`);
drop the histogram markup and `.fr-chart`; the Test Lab `rate.tie` hook keeps working (it reads `.fr-hit / .fr-miss /
.fr-split`, add `.fr-same`); a Test Lab scenario for 8 people with long names (fits, no scroll) is part of "Done when".
