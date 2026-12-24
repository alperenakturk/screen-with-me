# Three sound sets for the phone app

For the owner to listen to and pick one. All of it is made in code (struck resonators, sines, seeded noise): no samples, no borrowed melodies.

```bash
node make.mjs    # writes <set>/<event>.wav (mono, 16 bit, 32 kHz) and sounds.json
node check.mjs   # the numbers of every sound, how alike the sets are, and the rules; exit code 1 when one is broken
```

The files are built, never committed. `sounds.json` = `{ set: { event: { ms, peakDb, rmsDb, wav } } }`, `wav` as a data address. Neither script plays anything.

- **`foyer`, the cinema foyer.** The minute before the film: a ticket is punched, there is a brass bell on the counter, the curtain moves, a gong calls. Paper, brass and velvet in a small dark hall.
- **`wood`, wood and felt.** Everything happens on one small table: bars, blocks, a knuckle. Dry and short, 2.5 dB quieter than the other two.
- **`glow`, light.** One lamp in a dark room. It never strikes, it swells: warm tones first, bright ones after; going out, the bright ones leave first. Kept as the third idea because it is the app's own picture ("one warm light") and the only set without a stroke.

| Event | `foyer` | `wood` | `glow` |
|---|---|---|---|
| `join` | The punch, then two brass notes up | Two bars, a step up | Three tones light one after another |
| `leave` | The same two notes down, the velvet falls shut | The same bars, a step down | The same tones go out from the top |
| `message` | A slip of paper pushed across the counter | One felt tap | A small glint |
| `reaction` | A kernel of popcorn pops, a smaller one answers | A wooden button drops and bounces | A firefly blinks |
| `next_short` | The next ticket is pulled off the roll | A bead rolls one place on | A beam of light passes over |
| `mic_on` | A brass switch goes up | A peg is tipped up: low, high | A dimmer slides up |
| `mic_off` | The switch goes down | The peg is tipped back: high, low | The dimmer slides down |
| `invite_tear` | The ticket tears along its holes, faster and faster | A thumb runs along a wooden comb | The ticket opens and light falls out |
| `film_start` | The curtain opens, a soft gong | Three knocks on the stage floor, then a rolled chord | The projector lamp comes up to full |
| `your_turn` | The counter bell, twice | Knock, knock, and one bright bar | A glow, then a brighter one |
| `win` | Three brass notes up, paper confetti | Two bars take turns and land on a third | Two flashes, then every lamp is on |
| `error` | The ticket is crumpled, a hand stops the gong | A peg that does not fit slips down | The lamp flickers and sags |

**Rules in `check.mjs`:** peak at most -9 dBFS; first and last sample under 1 % of full scale; 60 to 500 ms (`film_start` up to 1.8 s); `message`, `reaction` and `next_short` at least 6 dB under `film_start`, on earphones, on a phone's speaker and as plain RMS; at most 25 % of the energy above 6 kHz; at most 7 dB lost on a phone's speaker (modelled as a fall of 12 dB per octave below 700 Hz); `join` and `mic_on` rise, `leave` and `mic_off` fall; `sounds.json` under 1.6 MB.

All sets stay in F, like the website's own sounds, because a phone and a computer often play in the same room. Nobody has judged them by ear yet; the numbers only rule out what is certainly wrong.
