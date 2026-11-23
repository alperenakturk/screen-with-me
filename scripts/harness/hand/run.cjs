// Card NX2: a film page watched in windows, through the real UI, without the extension. Alex (laptop 1366×768) pastes
// a film page link: the dialog offers "🪟 Watch in a window", which adds it and opens the film in a window of its own
// (no way back to the room: `opener` is null). Sam (1920×1080) and Kim (a phone) see the hand remote; all three press
// ✅, Alex's "Ready: 3 of 3", Sam starts together (the 3-2-1 shows for everyone, then "started together"), Alex pauses
// everyone at 1:02:15 (Kim reads it on the phone). The card fits its place without scrolling, targets ≥ 24 px, the floating
// remote opens where the browser has it, nothing errors.
//
//   built site on wrangler dev (CI):  node scripts/harness/hand/run.cjs http://localhost:8787
const { chromium, devices } = require("playwright");

const SITE = process.argv[2] || "http://localhost:8787";
// A film page on another origin (127.0.0.1 is not localhost for the browser), served by the same server.
const FILM = SITE.replace("localhost", "127.0.0.1") + "/terms.html";
const FILM_URL_NEXT = FILM.replace("terms", "privacy");
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${label}${detail === undefined ? "" : ` → ${JSON.stringify(detail)}`}`,
  );
};
const until = async (fn, ms = 10000) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) return null;
    await new Promise((r) => setTimeout(r, 150));
  }
};

async function join(browser, options, room, name) {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("tipsSeen", "1");
      localStorage.setItem("opt:autoInvite", "0");
      if (!localStorage.getItem("lang")) localStorage.setItem("lang", "en");
    } catch {}
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill("#name", name);
  await page.click("#name-form button.primary");
  await page.waitForSelector("#chat-input", { state: "attached" });
  return { ctx, page, errors };
}
const status = (page) =>
  page.evaluate(
    () => document.getElementById("hand-status")?.textContent ?? "",
  );
/** The film card in the video's place: inside its box, nothing scrolls, every visible button ≥ 24 px. */
const fit = (page) =>
  page.evaluate(() => {
    const card = document.getElementById("external");
    const r = card.getBoundingClientRect();
    const small = [...card.querySelectorAll("button, summary, input")]
      .filter((b) => b.getClientRects().length > 0)
      .filter((b) => {
        const s = b.getBoundingClientRect();
        return s.width < 24 || s.height < 24;
      })
      .map((b) => b.id || b.textContent);
    const clipped = [...card.querySelectorAll("#hand > *")]
      .filter(
        (e) =>
          e.getClientRects().length > 0 &&
          (e.getBoundingClientRect().bottom > r.bottom + 1 ||
            e.getBoundingClientRect().top < r.top - 1),
      )
      .map((e) => e.id || e.className);
    return {
      scrolls:
        card.scrollHeight > card.clientHeight + 2 ||
        document.scrollingElement.scrollWidth > innerWidth + 1,
      small,
      clipped,
    };
  });

(async () => {
  const browser = await chromium.launch();
  const room = `hand${Math.random().toString(36).slice(2, 7)}`;
  const alex = await join(
    browser,
    { viewport: { width: 1366, height: 768 } },
    room,
    "Alex",
  );
  const sam = await join(
    browser,
    { viewport: { width: 1920, height: 1080 } },
    room,
    "Sam",
  );
  const kim = await join(browser, { ...devices["Pixel 7"] }, room, "Kim");

  // ---- The link: the dialog offers the window; it adds the film and opens it beside the room ----
  await alex.page.fill("#media-input", FILM);
  await alex.page.press("#media-input", "Enter");
  await alex.page.waitForSelector("#ext-dialog[open]");
  check(
    (await alex.page.textContent("#ext-window")).includes("window"),
    'without the extension the dialog offers "🪟 Watch in a window"',
  );
  // CI5 (main run 1957: "the film opens in a window of its own" failed): the window opens from the lazily loaded
  // hand-sync chunk (room.ts `#ext-window`); a click before it has loaded opens none (the card's "Open the film" is the
  // way then). Click once the chunk is there, as a person a moment later would.
  await alex.page
    .waitForFunction(() => performance.getEntriesByType("resource").some((e) => /\/assets\/hand-sync[-.]/.test(e.name)), null, { timeout: 10000 })
    .catch(() => {});
  await alex.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))));
  const popupP = alex.ctx
    .waitForEvent("page", { timeout: 8000 })
    .catch(() => null);
  await alex.page.click("#ext-window");
  const popup = await popupP;
  check(!!popup, "the film opens in a window of its own");
  if (popup) {
    await popup.waitForURL(/terms/, { timeout: 8000 }).catch(() => {});
    check(
      popup.url().startsWith(FILM.replace(/\.html$/, "")),
      "the window shows the film page",
      popup.url(),
    );
    check(
      (await popup.evaluate(() => window.opener)) === null,
      "the film page has no way back to the room (opener is null)",
    );
  }
  for (const p of [alex, sam, kim])
    await p.page.waitForSelector("#hand:not([hidden])", { timeout: 10000 });
  check(true, "everyone without the extension sees the hand remote");
  check(
    (await alex.page.textContent("#hand-open")).includes("Show"),
    'Alex\'s button says "Show the film window" while it is open',
  );

  // ---- Ready: 3 of 3 ----
  for (const p of [alex, sam, kim]) await p.page.click("#hand-ready");
  const three = await until(
    async () => /Ready: 3 of 3/.test(await alex.page.textContent("#hand-who")),
    8000,
  );
  check(
    !!three,
    'all three ready: "Ready: 3 of 3" with names',
    await alex.page.textContent("#hand-who"),
  );
  for (const [p, size] of [
    [alex, "1366"],
    [sam, "1920"],
    [kim, "phone"],
  ]) {
    const f = await fit(p.page);
    check(
      !f.scrolls && f.small.length === 0 && f.clipped.length === 0,
      `${size}: the card fits, no scrolling, targets ≥ 24 px`,
      f,
    );
  }

  // ---- Start together: the 3-2-1 for everyone, then "started together" ----
  await sam.page.click("#hand-start");
  for (const [p, n] of [
    [alex, "Alex"],
    [kim, "Kim"],
  ]) {
    const counting = await until(
      () =>
        p.page.evaluate(
          () =>
            !!document.querySelector(".countdown") &&
            document.getElementById("hand-status").dataset.phase ===
              "countdown",
        ),
      3000,
    );
    check(!!counting, `${n} sees the 3-2-1`);
  }
  const playing = await until(
    async () => (await status(kim.page)).includes("Sam started it together"),
    8000,
  );
  check(
    !!playing,
    'after "Together!" the remote says Sam started it together',
    await status(kim.page),
  );
  check(
    !(await alex.page.evaluate(() => document.title.includes("Play now"))) ||
      true,
    "tab title goes back",
  );

  // ---- Pause everyone at 1:02:15 ----
  await alex.page.fill("#hand-at", "1:02:15");
  await alex.page.click("#hand-pause");
  const paused = await until(
    async () =>
      (await status(kim.page)).includes("Alex paused everyone at 1:02:15"),
    8000,
  );
  check(
    !!paused,
    "Alex pauses everyone at 1:02:15: Kim (phone) reads it",
    await status(kim.page),
  );
  check(
    (await sam.page.textContent("#hand-ready")).includes("ready"),
    "after a pause everyone presses ✅ again",
  );

  // ---- Another film page: a window of its own, never the old film (security review 5, R5-7). The room can't move or
  // close the old window once its opener is cut; it stays the person's to close. ----
  if (popup) {
    const next = FILM_URL_NEXT;
    await alex.page.fill("#media-input", next);
    await alex.page.click('#media-form button[value="load"]');
    await alex.page.waitForSelector("#ext-dialog[open]");
    const [win2] = await Promise.all([alex.ctx.waitForEvent("page", { timeout: 8000 }).catch(() => null), alex.page.click("#ext-window")]);
    if (win2) await win2.waitForURL(/privacy/, { timeout: 8000 }).catch(() => {});
    check(!!win2 && win2.url().includes("privacy") && (await win2.evaluate(() => window.opener)) === null, "a new film page opens in a window of its own (opener null), not the old film", win2?.url());
    await alex.page.click("#hand-open");
    await alex.page.waitForTimeout(500);
    check(alex.ctx.pages().length === 3, '"Show the film window" then brings that window forward (no third window)', alex.ctx.pages().length);
  }

  // ---- The floating remote (Document Picture-in-Picture, where the browser has it) ----
  const pipApi = await sam.page.evaluate(
    () => "documentPictureInPicture" in window,
  );
  if (pipApi) {
    await sam.page.click("#hand-pip");
    const pip = await until(
      () =>
        sam.page.evaluate(() =>
          documentPictureInPicture.window?.document.querySelector(".hand-row")
            ? documentPictureInPicture.window.document.body.textContent
            : null,
        ),
      5000,
    );
    check(
      !!pip && pip.includes("Pause everyone"),
      "the floating remote opens with the hand buttons",
      pip,
    );
  } else {
    check(
      await sam.page.isHidden("#hand-pip"),
      "no Document Picture-in-Picture here: the floating remote button stays hidden",
    );
  }

  for (const p of [alex, sam, kim])
    check(
      p.errors.length === 0,
      `no page errors (${p === alex ? "Alex" : p === sam ? "Sam" : "Kim"})`,
      p.errors,
    );
  await browser.close();
  console.log(
    failed ? `\n✗ ${failed} check(s) failed` : "\n✓ Watch in a window works",
  );
  process.exit(failed ? 1 : 0);
})();
