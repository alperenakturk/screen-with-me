# The page of choices (24 Dec 2026)

Working demos of the app for the owner, who picks by trying. Card APP5. Not product code: nothing here is shipped.
**Answered on 27 Dec 2026** (`../../mobile-app.md` §9). The demos stay as the reference for the cards APP11 to APP23: each names its demo.

- `node build.mjs` puts everything into `dist/`; `node shot.cjs <folder> [question ids] [--w=390]` looks at it (needs Playwright, plays no sound).
- `questions.js`: the questions, in Turkish, because the page is only for the owner. A question's `id` never changes: his answers are kept under it.
- `demos/*.js`: one file per subject. `sounds/`: the sound sets.
- `../screens.html` is the source of the look: `build.mjs` turns its helpers and screens into `kit.js` / `kit.css`.

## Writing a demo

```js
(() => {
  const { demo, kit: { X, ic, av, face, stub, wide, tall, sb, hb, top, tools, composer, round, pill, beamDown, ticket, lines } } = window.MM;
  demo('my-demo', (el, api) => {
    el.innerHTML = X.room;             // an approved screen, or your own <div class="p dark">…</div>
    // api.after(ms, fn), api.every(ms, fn), api.frame((now, dt) => …) end with the demo; api.point(event) → {x, y}
    return () => {};                   // optional: what else has to stop
  });
})();
```

- The stage is **390 points wide**; the height comes from the question (`height`, normally 844; smaller when only a part matters: draw a `.p` of that height).
  Children of `.p` are placed absolutely. The shell scales it to the card.
- Start in the middle of the action and loop or invite a touch: the owner must see within two seconds what is different. Say what to touch in the picture itself, in few Turkish words, never over the video.
- Interface words inside the phone are **Turkish** (he reads faster), names are Alex and Sam, "Sen" for himself.
- **Nothing in front of a video**, ever: no reaction, face, text or gradient. It is YouTube's rule and the point of half the questions.
- Colours, type and corner sizes only from `kit.css` variables (`--top --night --raise --line --cream --gold --amber --ink --soft`; fonts `T` titles, `B` text).
  Gold light means talking. Buttons at least 48 high, text at least 14.
- Move with `transform` and `opacity`; short, springy, never nervous. With `api.calm` (reduced motion) show the end state or a plain fade.
- Pointer events, not mouse events; `touch-action:none` only on the thing that is dragged, so that the page still scrolls. Everything that can be dragged also has a button.
- No libraries, no outside files, no sound unless the owner presses something. One closure per file, no globals. Text from anywhere else never goes into `innerHTML`.
- When a question has one demo and several answers, the demo plays the pressed answer: `api.answer((id) => …)` is called now and at each change (`null`: none).
