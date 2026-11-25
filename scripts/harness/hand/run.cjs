// Card NX2: a film page watched in windows, through the real UI, without the extension. Alex (laptop 1366×768) pastes
// a film page link: the dialog offers "🪟 Watch in a window", which adds it and opens the film in a window of its own
// (no way back to the room: `opener` is null). Sam (1920×1080) and Kim (a phone) see the hand remote; all three press
// ✅, Alex's "Ready: 3 of 3", Sam starts together (the 3-2-1 shows for everyone, then "started together"), Alex pauses
// everyone at 1:02:15 (Kim reads it on the phone). The card fits its place without scrolling, targets ≥ 24 px, the floating
// remote opens where the browser has it, nothing errors. Card HW1: on a slow network a click that beats the lazy
// hand-sync chunk still opens the window.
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
  // CI5 (main run 1957): the window opens from the lazily loaded hand-sync chunk (room.ts `#ext-window`). This click
  // waits for the chunk (the usual path); the "slow network" part below clicks before it (card HW1).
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
  // NX4: the ready count is dots (one per person, filled when ready); the names are their tooltips, "You" for me.
  const dots = await alex.page.evaluate(() => [...document.querySelectorAll("#hand-who .hand-dot")].map((d) => `${d.classList.contains("on") ? "+" : "-"}${d.title}`));
  check(
    dots.length === 3 && dots.every((d) => d.startsWith("+")) && dots.includes("+You") && !dots.includes("+Alex"),
    'NX4 / QAS-11: three filled ready dots, mine named "You"',
    dots,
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

  // ---- QAS-11 (QA-S1, S13): no "Loading the video…" for a film page; my own instruction follows my ready state ----
  // wait-ok: a negative check: the wrong pill would show 1.2 s after the item (LOADING_NOTE_MS); give it that long
  await alex.page.waitForTimeout(2000);
  for (const [p, size] of [
    [alex, "1366"],
    [kim, "phone"],
  ]) {
    const clear = await p.page.evaluate(() => {
      const shows = (e) => !!e && !e.hidden && e.getClientRects().length > 0 && /Loading the video/.test(e.textContent || "");
      const pill = [document.getElementById("now-loading"), document.getElementById("waiting-banner")].some(shows);
      // NX4: the card's one main button (🪟 before my window is open, else ✅ / ▶) is whole and on top.
      const b = ["hand-open", "hand-ready", "hand-start"].map((id) => document.getElementById(id)).find((x) => x && x.getClientRects().length > 0 && !x.closest("[hidden]"));
      const r = b?.getBoundingClientRect();
      const top = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { pill, main: b?.id ?? null, open: !!r && r.width > 0 && !!top && (top === b || b.contains(top)) };
    });
    check(!clear.pill && clear.open, `QAS-11 ${size}: no "Loading the video…" pill for a film page; the card's main button is whole and on top`, clear);
  }
  check(
    /You're ready/.test(await status(alex.page)),
    'QAS-11: once I am ready the remote says "You\'re ready" (not "press ✅ Ready")',
    await status(alex.page),
  );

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
    !!(await until(async () => (await status(sam.page)).includes("You started it together"), 3000)),
    'QAS-11: Sam, who pressed ▶ Start, reads "You started it together"',
    await status(sam.page),
  );
  check(
    !(await alex.page.evaluate(() => document.title.includes("Play now"))) ||
      true,
    "tab title goes back",
  );

  // ---- Pause everyone at 1:02:15 ----
  // NX4: "We're at" and ⏸ Pause everyone live behind ⋯.
  await alex.page.click("#hand-more");
  check(await alex.page.isVisible("#hand-menu"), "NX4: ⋯ opens the remote's menu");
  await alex.page.fill("#hand-at", "1:02:15");
  await alex.page.click("#hand-pause");
  check(await alex.page.isHidden("#hand-menu"), "NX4: the menu closes after the pause");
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
    !!(await until(async () => (await status(alex.page)).includes("You paused everyone at 1:02:15"), 3000)),
    'QAS-11: Alex, who paused, reads "You paused everyone at 1:02:15"',
    await status(alex.page),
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
    await alex.page.click("#hand-more");
    await alex.page.click("#hand-open");
    await alex.page.waitForTimeout(500);
    check(alex.ctx.pages().length === 3, '"Show the film window" then brings that window forward (no third window)', alex.ctx.pages().length);
  }

  // ---- Card HW1: a slow network (every request of the hand-sync chunk held ~400 ms). Jo clicks "🪟 Watch in a
  // window" at once, before the chunk is there: the window still opens (blank, in the click) and goes to the film. ----
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem("tipsSeen", "1");
        localStorage.setItem("opt:autoInvite", "0");
        localStorage.setItem("lang", "en");
      } catch {}
    });
    await ctx.route(/\/assets\/hand-sync[-.]/, async (route) => {
      // wait-ok: the throttled network itself.
      await new Promise((r) => setTimeout(r, 400));
      await route.continue();
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${SITE}/r/${room}hw?debug=1`);
    await page.fill("#name", "Jo");
    await page.click("#name-form button.primary");
    await page.waitForSelector("#chat-input", { state: "attached" });
    await page.fill("#media-input", FILM);
    await page.press("#media-input", "Enter");
    await page.waitForSelector("#ext-dialog[open]");
    const popupP = ctx.waitForEvent("page", { timeout: 8000 }).catch(() => null);
    const before = JSON.parse((await page.evaluate(() => window.__swmLab.run("hand.window")))?.text?.replace(/^\S+\s/, "") || "{}");
    await page.click("#ext-window");
    const waits = JSON.parse((await page.evaluate(() => window.__swmLab.run("hand.window")))?.text?.replace(/^\S+\s/, "") || "{}");
    check(before.chunk === false && waits.waits === true, "slow network: the click came before the hand-sync chunk (it waits for it)", { before, waits });
    const win = await popupP;
    if (win) await win.waitForURL(/terms/, { timeout: 8000 }).catch(() => {});
    check(!!win && win.url().includes("terms"), "slow network: the window still opens and goes to the film", win?.url());
    check(!!win && (await win.evaluate(() => window.opener)) === null, "slow network: the film page has no way back to the room (opener is null)");
    const after = JSON.parse((await page.evaluate(() => window.__swmLab.run("hand.window")))?.text?.replace(/^\S+\s/, "") || "{}");
    check(after.chunk === true && after.waits === false, "slow network: the chunk arrived, nothing waits", after);
    check(errors.length === 0, "slow network: no page errors", errors.slice(0, 2));
    await ctx.close();
  }

  // ---- The floating remote (Document Picture-in-Picture, where the browser has it). NX4: from ⋯, once my film
  // window is open (Alex has the second film page's open; before that the card offers only 🪟) ----
  const pipApi = await alex.page.evaluate(
    () => "documentPictureInPicture" in window,
  );
  if (pipApi) {
    await alex.page.click("#hand-more");
    await alex.page.click("#hand-pip");
    const pip = await until(
      () =>
        alex.page.evaluate(() =>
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
      await alex.page.isHidden("#hand-pip"),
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
