// Card NX2 (owner's pick A, 22 Nov 2026): a film page watched without the extension. A web page can't read or control
// another site's video (same-origin rule), so each person opens the film in a window of their own beside the room and
// the room keeps a hand remote: ✅ Ready → ▶ Start together (a server-timed 3-2-1, everyone presses play on
// "Together!") → ⏸️ Pause everyone (with an optional "we're at 1:02:15"). The same remote floats over the film window in
// the Document Picture-in-Picture window (talk-window.ts) on Chrome / Edge. Extension users never see any of this:
// their overlay syncs the film itself. Rules and state: @swm/shared/hand-sync, the room's Durable Object.
import { handPhase, type HandOp, type HandSync } from "@swm/shared/hand-sync";
import type { QueueItem } from "@swm/shared/protocol";
import { openBlankFilmWindow } from "./film-window.ts";
import { debugHooks } from "../debug-lab.ts";
import { el } from "../dom.ts";
import { lang, t } from "../i18n.ts";
import { playSound } from "../sound.ts";

let filmWin: Window | null = null;
/** The film page the window was opened for (R5-7). */
let filmUrl: string | null = null;

/**
 * Opens (or brings forward) the film window. Called only from a click. The window starts blank and same-origin, loses
 * its way back to us (`opener = null`: the film site can't navigate the room tab, reverse tab-nabbing), then goes to
 * the film. We keep the handle only to see it close and to focus it. Returns false when the browser blocked it. `pre`:
 * the blank window `openBlankFilmWindow` already opened in the click (HW1).
 */
export function openFilmWindow(url: string, pre?: Window | null): boolean {
  // Only web pages (the server allows nothing else either): never a `javascript:` or `data:` address.
  if (!/^https?:\/\//i.test(url)) return false;
  // Security review 5, R5-7: only the window of *this* film page is brought forward. Once its `opener` is cut, this
  // page may neither navigate nor close that window (the browser refuses), so another film page opens a window of
  // its own; the old one stays the person's to close.
  if (filmWin && !filmWin.closed && filmUrl === url) {
    try {
      filmWin.focus();
    } catch {
      // Focus is a wish; the window is open either way.
    }
    return true;
  }
  // HW1: the room may have opened the blank window already, in the click, while this chunk was still loading.
  const w = pre && !pre.closed ? pre : openBlankFilmWindow(url);
  if (!w) return false;
  let blank = false;
  try {
    // Ours and blank: a new window. Reading it throws when it's our earlier film window (on the film site now).
    blank = w.location.href === "about:blank";
  } catch {
    blank = false;
  }
  if (blank) {
    try {
      w.opener = null;
    } catch {
      // Older browsers: the film site could still see `opener`; the room never trusts anything from it anyway.
    }
    w.location.href = url;
  }
  filmWin = w;
  filmUrl = url;
  try {
    w.focus();
  } catch {
    // As above.
  }
  return true;
}

function filmWindowOpen(): boolean {
  return !!filmWin && !filmWin.closed;
}

/** The film remote's look inside the talk window (talk-window.ts holds the shared button look). */
const PIP_CSS = `
:root { color-scheme: dark; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #14121c; color: #f4f1ff;
  font: 14px/1.3 system-ui, sans-serif; user-select: none; overflow: hidden; }
.box { display: grid; gap: 8px; justify-items: center; padding: 10px; text-align: center; }
button { padding: 10px 16px; border-radius: 14px; border: 2px solid #5b5378; background: #2a2540; color: inherit;
  font: 600 16px/1.2 system-ui, sans-serif; cursor: pointer; }
button:focus-visible { outline: 3px solid #ffd479; outline-offset: 2px; }
button.on { background: #1f7a4a; border-color: #43d18a; }
button:disabled { opacity: 0.55; cursor: default; }
.hand-status { font-size: 15px; font-weight: 600; margin: 0; max-width: 260px; }
.hand-n { font-size: 44px; font-weight: 800; line-height: 1; color: #ffd479; }
.hand-row { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
.hand-row button { min-width: 0; min-height: 44px; padding: 8px 12px; font-size: 14px; }
`;

const TEXT = {
  en: {
    intro: "Plays on its own site. Open it next to the room and start together.",
    open: "🪟 Open the film",
    show: "🪟 Show the film window",
    blocked:
      "The window did not open. Allow pop-ups for this site, then press again.",
    idle: "Find the start (or your spot), pause there, then press ✅ Ready.",
    readyCount: "Ready: {n} of {total}",
    ready: "✅ I'm ready",
    unready: "↩ Not ready yet",
    start: "▶ Start together",
    pause: "⏸️ Pause everyone",
    at: "We're at",
    countdown: 'Get ready: press play on your film at "Together!" ({n})',
    playing:
      "▶ {name} started it together. Someone behind? ⏸️ Pause everyone, then Ready → Start.",
    paused: "⏸️ {name} paused everyone: pause yours too.",
    pausedAt: "⏸️ {name} paused everyone at {at}: pause yours and go to {at}.",
    idleReady: "You're ready. When everyone is, press ▶ Start together.",
    playingMe:
      "▶ You started it together. Someone behind? ⏸️ Pause everyone, then Ready → Start.",
    pausedMe: "⏸️ You paused everyone: pause your film window too.",
    pausedAtMe: "⏸️ You paused everyone at {at}: pause your film window there too.",
    you: "You",
    more: "More",
    info: "How it works",
    logStartMe: "You started the film together",
    pip: "📌 Floating remote",
    pipHelp: "A small remote that stays on top of the film window",
    pipTitle: "Film remote",
    accuracy:
      "Starting by hand is good to about a second; an ad or a slow load can put someone behind. Pause everyone → Ready → Start fixes it.",
    tabGo: "▶ Play now!",
    logStart: "{name} started the film together",
  },
  tr: {
    intro: "Kendi sitesinde oynatılır. Odanın yanında aç, birlikte başlatın.",
    open: "🪟 Filmi aç",
    show: "🪟 Film penceresini göster",
    blocked:
      "Pencere açılmadı. Bu sitenin açılır pencerelerine izin ver, sonra yeniden bas.",
    idle: "Başlangıcı (ya da kaldığın yeri) bul, orada durdur, sonra ✅ Hazırım'a bas.",
    readyCount: "Hazır: {n} / {total}",
    ready: "✅ Hazırım",
    unready: "↩ Henüz değil",
    start: "▶ Birlikte başlat",
    pause: "⏸️ Herkesi durdur",
    at: "Neredeyiz",
    countdown: 'Hazır ol: "Birlikte!" yazınca filminde oynat\'a bas ({n})',
    playing:
      "▶ {name} birlikte başlattı. Biri geride mi? ⏸️ Herkesi durdur, sonra Hazırım → Başlat.",
    paused: "⏸️ {name} herkesi durdurdu: sen de durdur.",
    pausedAt:
      "⏸️ {name} herkesi durdurdu ({at}): sen de durdur ve {at} anına git.",
    idleReady: "Hazırsın. Herkes hazır olunca ▶ Birlikte başlat'a bas.",
    playingMe:
      "▶ Birlikte sen başlattın. Biri geride mi? ⏸️ Herkesi durdur, sonra Hazırım → Başlat.",
    pausedMe: "⏸️ Herkesi sen durdurdun: kendi film pencereni de durdur.",
    pausedAtMe:
      "⏸️ Herkesi {at} anında sen durdurdun: kendi film pencereni de orada durdur.",
    you: "Sen",
    more: "Diğer",
    info: "Nasıl çalışır",
    logStartMe: "Filmi birlikte sen başlattın",
    pip: "📌 Yüzen kumanda",
    pipHelp: "Film penceresinin üstünde duran küçük bir kumanda",
    pipTitle: "Film kumandası",
    accuracy:
      "Elle başlatmak yaklaşık bir saniye içinde tutar; bir reklam ya da yavaş yükleme birini geride bırakabilir. Herkesi durdur → Hazırım → Başlat düzeltir.",
    tabGo: "▶ Şimdi oynat!",
    logStart: "{name} filmi birlikte başlattı",
  },
};
type TextKey = keyof typeof TEXT.en;
function tx(
  key: TextKey,
  params: Record<string, string | number> = {},
): string {
  return TEXT[lang() === "tr" ? "tr" : "en"][key].replace(
    /\{(\w+)\}/g,
    (all, name: string) => (name in params ? String(params[name]) : all),
  );
}

/** Document Picture-in-Picture (Chrome / Edge 116+ on a computer, a top-level page only). */
interface PipApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
}
function pipApi(): PipApi | null {
  const api = (window as unknown as { documentPictureInPicture?: PipApi })
    .documentPictureInPicture;
  return api && window.top === window ? api : null;
}

export interface HandRemoteHooks {
  send: (op: HandOp, at?: string) => void;
  /** Server time (ServerClock). */
  now: () => number;
  people: () => { id: string; name: string }[];
  myId: () => string | null;
  /** A locked room (host only) and I'm not the host: start / pause are the host's. */
  locked: () => boolean;
  /** The room's 3-2-1 over the video's place (`left`: ms to "Together!"). */
  countdown: (left: () => number) => void;
  /** A grey activity line in the chat. */
  log: (text: () => string) => void;
}

export interface HandRemote {
  /** The room's item now (a film page shows the remote; anything else hides it). */
  item: (item: QueueItem | null) => void;
  set: (hand: HandSync | null) => void;
  render: () => void;
  /** For the Test Lab. */
  state: () => Record<string, unknown>;
}

export function createHandRemote(
  root: HTMLElement,
  hooks: HandRemoteHooks,
): HandRemote {
  const button = (id: string, cls = "btn") =>
    el("button", { id, type: "button", class: cls });
  // NX4 (owner, 25 Nov 2026: "tasteless, crowded, unclear"): two clear states. Before: one line, one 🪟 button (the
  // room card shows the site once, room.ts). Once my film window is open, or the room has started with it: a compact
  // remote: the ready dots, ONE button that follows the state (✅ I'm ready → ▶ Start together; ⏸ Pause everyone while
  // it plays), ⋯ for the rest (pause at a time, the floating remote, the film window, not ready yet), ⓘ for the note.
  const openBtn = button("hand-open", "btn primary big");
  const openNote = el("p", {
    id: "hand-open-note",
    class: "hand-note",
    role: "alert",
  });
  openNote.hidden = true;
  const status = el("p", {
    id: "hand-status",
    class: "hand-status",
    role: "status",
    "aria-live": "polite",
  });
  const dots = el("span", { class: "hand-dots", "aria-hidden": "true" });
  const whoText = el("span");
  const who = el("p", { id: "hand-who", class: "hand-who" }, dots, whoText);
  const readyBtn = button("hand-ready", "btn primary");
  const startBtn = button("hand-start", "btn primary");
  const pauseMainBtn = button("hand-pause-now", "btn primary");
  const moreBtn = button("hand-more", "btn hand-icon");
  moreBtn.textContent = "⋯";
  moreBtn.setAttribute("aria-haspopup", "menu");
  moreBtn.setAttribute("aria-expanded", "false");
  const infoBtn = button("hand-info", "btn hand-icon");
  infoBtn.textContent = "ⓘ";
  infoBtn.setAttribute("aria-expanded", "false");
  const pauseBtn = button("hand-pause", "btn small-btn");
  const atInput = el("input", {
    id: "hand-at",
    type: "text",
    inputmode: "numeric",
    maxlength: "8",
    placeholder: "h:mm:ss",
    autocomplete: "off",
  });
  const atText = el("span");
  const pipBtn = button("hand-pip", "btn small-btn hand-item desktop-only");
  const unreadyBtn = button("hand-unready", "btn small-btn hand-item");
  const intro = el("p", { class: "hand-intro" });
  const accuracy = el("p", { id: "hand-info-note", class: "hand-note", hidden: "" });
  const menu = el(
    "div",
    { id: "hand-menu", class: "hand-menu", role: "menu", hidden: "" },
    el("div", { class: "hand-row hand-item" }, el("label", { class: "hand-at" }, atText, " ", atInput), pauseBtn),
    pipBtn,
    unreadyBtn,
  );
  const remote = el(
    "div",
    { class: "hand-remote" },
    who,
    el("div", { class: "hand-row hand-main" }, readyBtn, startBtn, pauseMainBtn, el("span", { class: "hand-more-wrap" }, moreBtn, menu), infoBtn),
    accuracy,
  );
  root.replaceChildren(intro, openBtn, openNote, status, remote);
  const closeMenu = () => {
    menu.hidden = true;
    moreBtn.setAttribute("aria-expanded", "false");
  };
  moreBtn.addEventListener("click", () => {
    menu.hidden = !menu.hidden;
    moreBtn.setAttribute("aria-expanded", String(!menu.hidden));
    if (!menu.hidden) menu.querySelector<HTMLElement>("input, button:not([hidden])")?.focus();
  });
  infoBtn.addEventListener("click", () => {
    accuracy.hidden = !accuracy.hidden;
    infoBtn.setAttribute("aria-expanded", String(!accuracy.hidden));
  });
  document.addEventListener("pointerdown", (event) => {
    const target = event.target as Node | null;
    if (!menu.hidden && target && !menu.contains(target) && !moreBtn.contains(target)) closeMenu();
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeMenu();
    moreBtn.focus();
  });

  let item: QueueItem | null = null;
  let hand: HandSync | null = null;
  /** The countdown / pause I already reacted to (a re-sent state must not ring twice). */
  let seenStart: number | null = null;
  let seenPause: number | null = null;
  let tick: ReturnType<typeof setInterval> | null = null;
  let closedTimer: ReturnType<typeof setInterval> | null = null;
  const titleBefore = { text: "", flashing: false };
  // QAS-11 (QA-S13): my own ▶ Start / ⏸️ Pause say "You" (the room only sends the presser's name). A press of mine and
  // the next start / pause under my name within PRESS_MS are mine; kept by their start time / pause stamp.
  const PRESS_MS = 15000;
  const pressed: { start?: number; pause?: number } = {};
  let startMine: number | null = null;
  let pauseMine: number | null = null;
  const send = (op: HandOp, at?: string) => {
    if (op === "start" || op === "pause") pressed[op] = Date.now();
    hooks.send(op, at);
  };
  const myName = () => {
    const me = hooks.myId();
    return hooks.people().find((p) => p.id === me)?.name ?? null;
  };
  const byMe = (name: string | undefined, op: "start" | "pause") =>
    !!name && name === myName() && Date.now() - (pressed[op] ?? 0) < PRESS_MS;
  const pausedText = (p: NonNullable<HandSync["pause"]>) =>
    p.ts === pauseMine
      ? p.at
        ? tx("pausedAtMe", { at: p.at })
        : tx("pausedMe")
      : p.at
        ? tx("pausedAt", { name: p.by, at: p.at })
        : tx("paused", { name: p.by });

  const url = () => (item?.media.kind === "page" ? item.media.url : null);
  const mine = () => (hand && item && hand.item === item.id ? hand : null);
  const here = () => {
    const people = hooks.people();
    const ids = new Set(people.map((p) => p.id));
    const ready = (mine()?.ready ?? []).filter((id) => ids.has(id));
    return { people, ready };
  };
  const amReady = () => {
    const me = hooks.myId();
    return !!me && here().ready.includes(me);
  };
  const left = () => {
    const h = mine();
    return h?.startAt !== undefined ? h.startAt - hooks.now() : 0;
  };

  function statusText(): string {
    const h = mine();
    const phase = handPhase(h, hooks.now());
    if (phase === "paused") return pausedText(h!.pause!);
    if (phase === "countdown")
      return tx("countdown", { n: Math.max(1, Math.ceil(left() / 1000)) });
    if (phase === "playing")
      return h!.startAt === startMine
        ? tx("playingMe")
        : tx("playing", { name: h!.startBy ?? "" });
    return tx(amReady() ? "idleReady" : "idle");
  }

  function render(): void {
    const u = url();
    root.hidden = u === null;
    if (u === null) return;
    const open = filmWindowOpen();
    intro.textContent = tx("intro");
    accuracy.textContent = tx("accuracy");
    openNote.textContent = tx("blocked");
    atText.textContent = tx("at");
    startBtn.textContent = tx("start");
    pauseBtn.textContent = tx("pause");
    pauseMainBtn.textContent = tx("pause");
    pipBtn.textContent = tx("pip");
    pipBtn.title = tx("pipHelp");
    unreadyBtn.textContent = tx("unready");
    moreBtn.title = tx("more");
    moreBtn.setAttribute("aria-label", tx("more"));
    infoBtn.title = tx("info");
    infoBtn.setAttribute("aria-label", tx("info"));
    openBtn.textContent = tx(open ? "show" : "open");
    const { people, ready } = here();
    const phase = handPhase(mine(), hooks.now());
    const started = phase !== "idle" || ready.length > 0;
    // Before: only the card's line and 🪟 (and what the room is doing, once it does something).
    const remoteOn = open || started;
    remote.hidden = !remoteOn;
    intro.hidden = open;
    status.hidden = !remoteOn;
    root.dataset.state = open ? "open" : remoteOn ? "room" : "before";
    // Open: 🪟 goes into ⋯ as "Show the film window"; before that it is the card's one big button.
    if (open && openBtn.parentElement !== menu) {
      openBtn.className = "btn small-btn hand-item";
      menu.prepend(openBtn);
    } else if (!open && openBtn.parentElement === menu) {
      openBtn.className = "btn primary big";
      intro.after(openBtn);
    }
    status.textContent = statusText();
    status.dataset.phase = phase;
    const me = hooks.myId();
    whoText.textContent = tx("readyCount", { n: ready.length, total: people.length });
    dots.replaceChildren(
      ...people.map((p) =>
        el("span", { class: `hand-dot${ready.includes(p.id) ? " on" : ""}`, title: p.id === me ? tx("you") : p.name }),
      ),
    );
    who.title = people.filter((p) => ready.includes(p.id)).map((p) => (p.id === me ? tx("you") : p.name)).join(", ");
    who.hidden = phase === "playing" || phase === "countdown";
    const meReady = amReady();
    readyBtn.textContent = tx("ready");
    readyBtn.setAttribute("aria-pressed", String(meReady));
    const locked = hooks.locked();
    // The one button: ✅ until I'm ready, then ▶ Start together; ⏸ Pause everyone while it plays; none in the 3-2-1.
    readyBtn.hidden = meReady || phase === "playing" || phase === "countdown";
    startBtn.hidden = !meReady || phase === "playing" || phase === "countdown";
    startBtn.disabled = locked;
    pauseMainBtn.hidden = phase !== "playing";
    pauseMainBtn.disabled = locked;
    unreadyBtn.hidden = !meReady || phase === "playing" || phase === "countdown";
    pauseBtn.disabled =
      locked ||
      phase === "idle" ||
      (phase === "paused" && !atInput.value.trim());
    startBtn.title = pauseBtn.title = pauseMainBtn.title = locked ? t("error.not_host") : "";
    pipBtn.hidden = !pipApi();
    pipBtn.setAttribute("aria-pressed", String(!!pipWin));
    updatePip();
  }

  // Cross-origin film window: only "is it closed" can be read. A light poll flips the button back.
  function watchClosed(): void {
    if (closedTimer !== null) return;
    closedTimer = setInterval(() => {
      if (filmWindowOpen() && url()) return;
      if (closedTimer !== null) clearInterval(closedTimer);
      closedTimer = null;
      render();
    }, 1000);
  }

  openBtn.addEventListener("click", () => {
    closeMenu();
    const u = url();
    if (!u) return;
    const ok = openFilmWindow(u);
    openNote.hidden = ok;
    if (ok) watchClosed();
    render();
  });
  readyBtn.addEventListener("click", () =>
    send(amReady() ? "unready" : "ready"),
  );
  unreadyBtn.addEventListener("click", () => {
    closeMenu();
    send("unready");
  });
  pauseMainBtn.addEventListener("click", () => send("pause"));
  startBtn.addEventListener("click", () => send("start"));
  pauseBtn.addEventListener("click", () => {
    const at = atInput.value.trim();
    send("pause", at || undefined);
    atInput.value = "";
    closeMenu();
  });
  atInput.addEventListener("input", render);
  pipBtn.addEventListener("click", () => {
    closeMenu();
    if (pipWin) {
      pipWin.close();
      pipWin = null;
      return render();
    }
    void openPip().then(render);
  });

  // ---- The floating film remote (one part of the talk window) ----
  let pip: {
    status: HTMLElement;
    n: HTMLElement;
    ready: HTMLButtonElement;
    start: HTMLButtonElement;
    pause: HTMLButtonElement;
  } | null = null;
  /** The floating remote: its own small always-on-top window (one per page; it replaces the talk window if open). */
  let pipWin: Window | null = null;
  async function openPip(): Promise<void> {
    const api = pipApi();
    if (!api || pipWin) return;
    let w: Window;
    try {
      w = await api.requestWindow({ width: 300, height: 200 });
    } catch {
      return;
    }
    pipWin = w;
    const doc = w.document;
    doc.documentElement.lang = document.documentElement.lang;
    doc.body.append(buildPip(doc));
    w.addEventListener("pagehide", () => {
      if (pipWin === w) pipWin = null;
      pip = null;
      render();
    });
    updatePip();
  }
  function buildPip(doc: Document): HTMLElement {
    const make = (text: string, onClick: () => void) => {
      const b = doc.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", onClick);
      return b;
    };
    const n = doc.createElement("div");
    n.className = "hand-n";
    const s = doc.createElement("p");
    s.className = "hand-status";
    s.setAttribute("role", "status");
    const ready = make("", () => readyBtn.click());
    const start = make("", () => startBtn.click());
    const pause = make("", () => send("pause"));
    const row = doc.createElement("div");
    row.className = "hand-row";
    row.append(ready, start, pause);
    pip = { status: s, n, ready, start, pause };
    const style = doc.createElement("style");
    style.textContent = PIP_CSS;
    const box = doc.createElement("div");
    box.className = "box";
    box.append(style, n, s, row);
    return box;
  }
  function updatePip(): void {
    if (!pip) return;
    const phase = handPhase(mine(), hooks.now());
    const ms = left();
    pip.n.textContent =
      phase === "countdown" ? String(Math.max(1, Math.ceil(ms / 1000))) : "";
    pip.n.hidden = phase !== "countdown";
    pip.status.textContent = statusText();
    pip.ready.textContent = readyBtn.textContent;
    pip.ready.hidden = readyBtn.hidden;
    pip.ready.classList.toggle("on", amReady());
    pip.start.textContent = tx("start");
    pip.start.hidden = startBtn.hidden;
    pip.start.disabled = startBtn.disabled;
    pip.pause.textContent = tx("pause");
    pip.pause.hidden = phase === "countdown";
    pip.pause.disabled =
      hooks.locked() || phase === "idle" || phase === "paused";
    const doc = pip.status.ownerDocument;
    doc.title = tx("pipTitle");
  }

  // ---- The moment: sound, tab title, vibration (eyes are on the film window, not on this tab) ----
  /** The tab's title says the count (`text`), or goes back to what it was (`null`). */
  function flashTitle(text: string | null): void {
    if (text !== null && !titleBefore.flashing) {
      titleBefore.text = document.title;
      titleBefore.flashing = true;
    }
    if (text !== null) document.title = `${text} · ${titleBefore.text}`;
    else if (titleBefore.flashing) {
      document.title = titleBefore.text;
      titleBefore.flashing = false;
    }
  }

  function runCountdown(): void {
    if (tick !== null) clearInterval(tick);
    hooks.countdown(left);
    try {
      navigator.vibrate?.([80, 920, 80, 920, 80, 920, 400]);
    } catch {
      // No vibration here.
    }
    let lastN = -1;
    const step = () => {
      const ms = left();
      const n = ms > 0 ? Math.ceil(ms / 1000) : 0;
      if (n !== lastN) {
        lastN = n;
        playSound(n > 0 ? "tick" : "filmTime");
        flashTitle(n > 0 ? `${n}…` : tx("tabGo"));
      }
      render();
      if (ms <= -1500) {
        if (tick !== null) clearInterval(tick);
        tick = null;
        flashTitle(null);
        render();
      }
    };
    step();
    tick = setInterval(step, 100);
  }

  function set(next: HandSync | null): void {
    hand = next;
    const h = mine();
    if (h?.startAt !== undefined && h.startAt !== seenStart) {
      seenStart = h.startAt;
      if (byMe(h.startBy, "start")) startMine = h.startAt;
      if (h.startAt - hooks.now() > 0) runCountdown();
      if (h.startAt - hooks.now() > -2000 && h.startBy) {
        const by = h.startBy;
        const me = startMine === h.startAt;
        hooks.log(() => (me ? tx("logStartMe") : tx("logStart", { name: by })));
      }
    }
    if (h?.pause && h.pause.ts !== seenPause) {
      const fresh = seenPause !== null || hooks.now() - h.pause.ts < 5000;
      seenPause = h.pause.ts;
      if (byMe(h.pause.by, "pause")) pauseMine = h.pause.ts;
      if (fresh) {
        if (tick !== null) clearInterval(tick);
        tick = null;
        hooks.countdown(() => 0);
        flashTitle(null);
        playSound("homeCall");
        const p = h.pause;
        hooks.log(() => pausedText(p));
      }
    }
    render();
  }

  function state(): Record<string, unknown> {
    const { people, ready } = here();
    return {
      shown: root.getClientRects().length > 0,
      view: root.dataset.state ?? null,
      phase: handPhase(mine(), hooks.now()),
      ready: ready.length,
      people: people.length,
      me: amReady(),
      window: filmWindowOpen(),
      pip: !!pipWin,
      status: status.textContent,
      startIn: mine()?.startAt !== undefined ? Math.round(left()) : null,
      pausedAt: mine()?.pause?.at ?? null,
    };
  }

  addEventListener("langchange", render);

  // 🐞 Test Lab (🧪 scenario "Hand-sync room" drives these too); texts in ui/lab-texts.ts.
  const handHere = () => (url() ? true : "no film page in the room");
  debugHooks.register("hand-sync", () => ({
    commands: [
      { id: "hand.state", tab: "status", run: () => JSON.stringify(state()) },
      {
        id: "hand.ready",
        tab: "screen",
        available: handHere,
        run: () => send(amReady() ? "unready" : "ready"),
      },
      {
        id: "hand.start",
        tab: "screen",
        available: handHere,
        run: () => send("start"),
      },
      {
        id: "hand.pause",
        tab: "screen",
        available: handHere,
        run: (arg) => send("pause", arg?.trim() || undefined),
      },
    ],
  }));

  return {
    item: (next) => {
      if (next?.id !== item?.id) {
        seenStart = seenPause = null;
        openNote.hidden = true;
      }
      item = next?.media.kind === "page" ? next : null;
      render();
      if (filmWindowOpen()) watchClosed();
    },
    set,
    render,
    state,
  };
}
