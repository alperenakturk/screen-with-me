// Card NX5: a film page without the extension, through the real UI. "Watch in a window" is gone: Alex (laptop
// 1366×768, Chrome) pastes a film page link, the dialog offers 🧩 Get the extension / Add anyway / Cancel (no 🪟),
// "Add anyway" puts it in the room and the frame shows one clean card: the site once, one line, ONE button
// (🧩 Get the extension → /extension.html). Sam (1920×1080, Turkish) sees the same card in Turkish. Kim (a phone) and
// Lee (Firefox on a computer) can't install the extension: "needs the extension on a computer", no button, a small
// "Open the site" link (new tab). Every card fits its place without scrolling, targets ≥ 24 px, the Test Lab hook
// `film.noext` reports the same, nothing errors.
//
//   built site on wrangler dev (CI):  node scripts/harness/noext/run.cjs http://localhost:8787
const { chromium, devices } = require("playwright");

const SITE = process.argv[2] || "http://localhost:8787";
const FILM = "https://example.com/films/demo-night.html";
const FIREFOX_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0";
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail === undefined ? "" : ` → ${JSON.stringify(detail)}`}`);
};

async function join(browser, options, room, name, lang = "en") {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript((lang) => {
    try {
      localStorage.setItem("tipsSeen", "1");
      localStorage.setItem("opt:autoInvite", "0");
      localStorage.setItem("lang", lang);
    } catch {}
  }, lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill("#name", name);
  await page.click("#name-form button.primary");
  await page.waitForSelector("#chat-input", { state: "attached" });
  return { ctx, page, errors, name };
}

/** The card as a person sees it: what shows, whether it fits its place, buttons and links ≥ 24 px. */
const card = (page) =>
  page.evaluate(() => {
    const box = document.getElementById("external");
    const seen = (id) => {
      const el = document.getElementById(id);
      return !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0;
    };
    const small = [...box.querySelectorAll("button, a")]
      .filter((b) => b.getClientRects().length > 0)
      .filter((b) => {
        const s = b.getBoundingClientRect();
        return s.width < 24 || s.height < 24;
      })
      .map((b) => b.id || b.textContent);
    return {
      shown: !box.hidden,
      label: seen("external-label"),
      host: document.getElementById("external-host").textContent,
      text: document.getElementById("external-noext-text").textContent,
      get: seen("external-get") ? document.getElementById("external-get").getAttribute("href") : null,
      open: seen("external-open")
        ? { href: document.getElementById("external-open").getAttribute("href"), target: document.getElementById("external-open").target }
        : null,
      buttons: [...box.querySelectorAll(".btn")].filter((b) => b.getClientRects().length > 0).length,
      scrolls: box.scrollHeight > box.clientHeight + 2 || document.scrollingElement.scrollWidth > innerWidth + 1,
      small,
      window: /Watch in a window|Pencerede izle/.test(document.body.innerText),
    };
  });
const lab = async (page) => JSON.parse((await page.evaluate(async () => (await window.__swmLab.run("film.noext")).text)).replace(/^[^{]*/, ""));

(async () => {
  const browser = await chromium.launch();
  const room = `noext${Math.random().toString(36).slice(2, 7)}`;
  const alex = await join(browser, { viewport: { width: 1366, height: 768 } }, room, "Alex");
  const sam = await join(browser, { viewport: { width: 1920, height: 1080 } }, room, "Sam", "tr");
  const kim = await join(browser, { ...devices["Pixel 7"] }, room, "Kim");
  const lee = await join(browser, { viewport: { width: 1366, height: 768 }, userAgent: FIREFOX_UA }, room, "Lee");

  // ---- The link: the dialog has no "Watch in a window" ----
  await alex.page.fill("#media-input", FILM);
  await alex.page.press("#media-input", "Enter");
  await alex.page.waitForSelector("#ext-dialog[open]");
  const dialog = await alex.page.evaluate(() => ({
    window: !!document.getElementById("ext-window"),
    buttons: [...document.querySelectorAll("#ext-dialog .dialog-actions > *")].map((b) => b.textContent.trim()),
    text: document.querySelector("#ext-dialog p").textContent,
    rows: new Set([...document.querySelectorAll("#ext-dialog .dialog-actions > *")].map((b) => Math.round(b.getBoundingClientRect().top))).size,
  }));
  // QA26 (27 Nov sweep): on a computer the three buttons share one row ("Cancel" used to drop alone to a second line).
  check(dialog.rows === 1, "computer: the dialog's three buttons are on one row", dialog.rows);
  check(!dialog.window && dialog.buttons.length === 3 && /extension/.test(dialog.buttons[0]), "the dialog: 🧩 Get the extension, Add anyway, Cancel (no 🪟)", dialog);
  check(!/window|by hand/.test(dialog.text), "the dialog's text promises no window or hand sync", dialog.text);
  await alex.page.click("#ext-add");
  // First look: on a phone the dialog offers no install it can't do.
  await kim.page.click("#ph-tab-search").catch(() => {});
  await kim.page.fill("#media-input", FILM + "?b");
  await kim.page.press("#media-input", "Enter");
  await kim.page.waitForSelector("#ext-dialog[open]");
  const phoneDialog = await kim.page.evaluate(() => ({
    install: document.querySelector('#ext-dialog a[href="/extension.html"]').getClientRects().length > 0,
    text: document.querySelector("#ext-dialog p").textContent,
  }));
  check(!phoneDialog.install && /on a computer/.test(phoneDialog.text), "phone: the dialog says it needs a computer, no install button", phoneDialog);
  await kim.page.click("#ext-cancel");
  await kim.page.click("#ph-tab-room").catch(() => {});

  for (const p of [alex, sam, kim, lee]) await p.page.waitForSelector("#external:not([hidden]) #external-noext:not([hidden])", { timeout: 10000 });
  check(true, "everyone without the extension sees the film card");

  // ---- A computer with Chrome: one line, one button ----
  for (const p of [alex, sam]) {
    const c = await card(p.page);
    const en = p === alex;
    check(c.host === "🌐 example.com" && !c.label, `${p.name}: the site shows once (no "on another site" label)`, c);
    check(
      en ? c.text === "This video plays on its own site. Get the Moviemigo extension to watch it together in sync." : /kendi sitesinde oynar/.test(c.text),
      `${p.name}: the one line (${en ? "EN" : "TR"})`,
      c.text,
    );
    check(c.get === "/extension.html" && c.open === null && c.buttons === 1, `${p.name}: one button, 🧩 Get the extension`, c);
    check(!c.scrolls && c.small.length === 0 && !c.window, `${p.name}: fits, targets ≥ 24 px, no "Watch in a window" anywhere`, c);
    const l = await lab(p.page);
    check(l.shown && l.installable && l.button && !l.open && l.text === "noext.text", `${p.name}: Test Lab film.noext agrees`, l);
  }

  // ---- Where the extension can't be installed: a plain line, no button, "Open the site" ----
  for (const p of [kim, lee]) {
    const c = await card(p.page);
    check(c.text === "This site needs the Moviemigo extension on a computer (Chrome, Edge or Brave).", `${p.name}: "needs the extension on a computer"`, c.text);
    check(c.get === null && c.buttons === 0, `${p.name}: no button`, c);
    check(c.open && c.open.href === FILM && c.open.target === "_blank", `${p.name}: a small "Open the site" link (new tab)`, c.open);
    check(!c.scrolls && c.small.length === 0 && !c.window, `${p.name}: fits, targets ≥ 24 px`, c);
    const l = await lab(p.page);
    check(l.shown && !l.installable && !l.button && l.open && l.text === "noext.cant", `${p.name}: Test Lab film.noext agrees`, l);
  }

  // ---- A short laptop window still fits ----
  await alex.page.setViewportSize({ width: 1024, height: 600 });
  await alex.page.waitForTimeout(300);
  const short = await card(alex.page);
  check(!short.scrolls && short.get === "/extension.html", "Alex at 1024×600: the card still fits with its button", short);

  for (const p of [alex, sam, kim, lee]) check(p.errors.length === 0, `${p.name}: no page errors`, p.errors);
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : "\nall passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
