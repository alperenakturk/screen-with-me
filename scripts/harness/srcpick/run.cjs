// Card SRCPICK: the compact source picker inside the room's search box ("▶ YouTube ▾" at its left edge). A laptop
// (1366×768, English, keyboard only): the button sits inside the box and the typed text starts after it; Enter opens
// the list on the current source (menuitemradio, ✓), ↓ moves, Enter picks Vimeo, the focus is back in the box, typed
// words + Enter show Vimeo's results (stubbed: the real route needs the VIMEO_TOKEN secret); Esc closes and gives the
// focus back to the button; the footer says pasting a link works too; ⠿'s big tiles are still there. A reload is back
// on YouTube (never remembered, card SET1). A phone (iPhone 13, Turkish, a tap): the list fits the screen, the box keeps
// its button, radio picked by a tap. Test Lab `search.source` agrees.
//
//   built site on wrangler dev (CI):  node scripts/harness/srcpick/run.cjs http://localhost:8787
const { chromium, devices } = require("playwright");
const { phoneReady } = require("../phone-ready.cjs");

const SITE = process.argv[2] || "http://localhost:8787";
const VIMEO_ITEMS = [
  { id: "76979871", title: "A short film about light", user: "Studio North", duration: 182, thumb: null },
  { id: "22439234", title: "Mountains at dawn", user: "Alex", duration: 3725, thumb: null },
];
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail === undefined ? "" : ` → ${JSON.stringify(detail)}`}`);
};

async function open(browser, options, lang, name) {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript((lang) => {
    try {
      localStorage.setItem("tipsSeen", "1");
      localStorage.setItem("opt:autoInvite", "0");
      localStorage.setItem("lang", lang);
    } catch {}
  }, lang);
  await ctx.route("**/api/vimeo/status", (route) => route.fulfill({ json: { on: true } }));
  await ctx.route("**/api/vimeo/search", (route) => route.fulfill({ json: { items: VIMEO_ITEMS } }));
  await ctx.route(/player\.vimeo\.com|i\.vimeocdn\.com/, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html>" }));
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const room = `pick${Math.random().toString(36).slice(2, 7)}`;
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill("#name", name);
  await page.click("#name-form button.primary");
  await page.waitForSelector("#chat-input", { state: "attached" });
  return { ctx, page, errors };
}
const lab = async (page, arg) =>
  JSON.parse((await page.evaluate(async (arg) => (await window.__swmLab.run("search.source", arg)).text, arg)).replace(/^[^{]*/, ""));
const box = (page) =>
  page.evaluate(() => {
    const b = document.getElementById("src-pick");
    const input = document.getElementById("media-input");
    const r = b.getBoundingClientRect();
    const i = input.getBoundingClientRect();
    const pop = document.querySelector(".src-pick-pop");
    const p = pop.getBoundingClientRect();
    return {
      text: b.textContent,
      label: b.getAttribute("aria-label"),
      haspopup: b.getAttribute("aria-haspopup"),
      expanded: b.getAttribute("aria-expanded"),
      inside: r.left >= i.left && r.right <= i.right && r.top >= i.top && r.bottom <= i.bottom,
      h: r.height,
      textAfter: parseFloat(getComputedStyle(input).paddingInlineStart) >= r.right - i.left,
      placeholder: input.placeholder,
      open: !pop.hidden,
      popOnScreen: pop.hidden || (p.left >= 0 && p.right <= innerWidth && p.bottom <= innerHeight),
      items: [...document.querySelectorAll("#src-pick-menu [role=menuitemradio]")].map((x) => ({ s: x.dataset.source, on: x.getAttribute("aria-checked"), h: x.getBoundingClientRect().height })),
      foot: document.querySelector(".src-pick-foot").textContent,
      footInMenu: !!document.querySelector("#src-pick-menu .src-pick-foot"),
      focus: document.activeElement?.id || document.activeElement?.dataset?.source || document.activeElement?.tagName,
      tiles: !!document.getElementById("media-sources"),
    };
  });

(async () => {
  const browser = await chromium.launch();

  // ---- A laptop, keyboard only ----
  const alex = await open(browser, { viewport: { width: 1366, height: 768 } }, "en", "Alex");
  let b = await box(alex.page);
  check(b.text.includes("YouTube") && b.text.includes("▾") && b.haspopup === "menu" && b.expanded === "false", "laptop: the box starts on ▶ YouTube ▾ (a menu button)", b);
  check(b.inside && b.textAfter && b.h >= 24, "laptop: the button sits inside the box, the typed text starts after it, ≥ 24 px", b);
  check(b.tiles, "laptop: ⠿ (the big tiles) is still there");
  await alex.page.focus("#src-pick");
  await alex.page.keyboard.press("Enter");
  b = await box(alex.page);
  check(b.open && b.expanded === "true" && b.focus === "youtube", "Enter opens the list on the current source", b);
  check(
    b.items.map((x) => x.s).join() === "youtube,vimeo,radio,web" && b.items.every((x) => x.h >= 24) && b.items[0].on === "true",
    "the list: YouTube ✓, Vimeo, Radio, Web (no podcasts), each ≥ 24 px",
    b.items,
  );
  check(b.foot === "Pasting a link from any site also works" && !b.footInMenu, "the footer: pasting a link works too (outside the menu's items)", b.foot);
  await alex.page.keyboard.press("Escape");
  b = await box(alex.page);
  check(!b.open && b.focus === "src-pick", "Esc closes the list, focus back on the button", b);
  await alex.page.keyboard.press("ArrowDown");
  await alex.page.keyboard.press("ArrowDown");
  b = await box(alex.page);
  check(b.open && b.focus === "vimeo", "↓ opens it, ↓ again moves to Vimeo", b.focus);
  await alex.page.keyboard.press("Enter");
  b = await box(alex.page);
  check(!b.open && b.text.includes("Vimeo") && b.focus === "media-input" && /Vimeo/.test(b.placeholder) && /Vimeo/.test(b.label), "Enter picks Vimeo: the button says so, the focus is back in the box", b);
  check(b.textAfter, "the typed text still starts after the (wider) button", b);
  await alex.page.keyboard.type("light");
  await alex.page.keyboard.press("Enter");
  const rows = await alex.page
    .waitForFunction(() => { const rows = [...document.querySelectorAll(".search-list li")].map((li) => li.textContent); return rows.length ? rows : null; }, null, { timeout: 8000 })
    .then((h) => h.jsonValue())
    .catch(() => []);
  check(rows.length === 2 && rows[0].includes("A short film about light"), "the words search Vimeo: Vimeo's results show", rows);
  check((await lab(alex.page)).source === "vimeo", "Test Lab search.source: vimeo");
  await alex.page.reload();
  await alex.page.waitForSelector("#src-pick");
  b = await box(alex.page);
  const after = await lab(alex.page);
  check(b.text.includes("YouTube") && after.source === "youtube", "a reload is back on YouTube (never remembered)", { text: b.text, after });

  // ---- A phone, Turkish, a tap ----
  const sam = await open(browser, { ...devices["iPhone 13"] }, "tr", "Sam");
  await phoneReady(sam.page);
  if (!(await sam.page.isVisible("#media-input"))) await sam.page.click("#ph-tab-search");
  b = await box(sam.page);
  check(b.inside && b.textAfter && b.h >= 24 && b.text.includes("YouTube"), "phone: the button sits inside the box", b);
  await sam.page.tap("#src-pick");
  b = await box(sam.page);
  check(b.open && b.popOnScreen && b.foot === "Herhangi bir siteden link yapıştırmak da olur", "phone: the list opens on screen, in Turkish", b);
  check(!(await sam.page.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1)), "phone: nothing scrolls sideways");
  await sam.page.tap('#src-pick-menu [data-source="radio"]');
  b = await box(sam.page);
  check(!b.open && b.text.includes("Radyo") && (await lab(sam.page)).source === "radio", "phone: a tap picks Radio", b.text);

  for (const [who, p] of [["Alex", alex], ["Sam", sam]]) check(p.errors.length === 0, `${who}: no page errors`, p.errors);
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : "\nall passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
