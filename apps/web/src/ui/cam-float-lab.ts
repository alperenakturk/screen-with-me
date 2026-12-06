/**
 * The 🐞 Test Lab's commands for the camera window (`camera.grid`, `cam.layout`, `cam.arrive`, `cam.frame`,
 * `cam.tileMenu`, `cam.filmFrame`), a lazy chunk (card CAM11, the room's JS budget: they were part of the window that
 * loads with every room). `ui/cam-float.ts` hands them a kit of what they reach inside the window (`lab()`).
 */
import { el } from "../dom.ts";
import { t } from "../i18n.ts";
import type { LabText } from "../debug-lab.ts";
import { MAX_SHARE, MIN_HEIGHT, MIN_WIDTH } from "./cam-float.ts";

export interface CamFloatKit {
  box: HTMLElement;
  grid: HTMLElement;
  wrap: HTMLElement;
  theater: HTMLElement;
  frameButton: HTMLElement;
  notice: HTMLElement;
  tileMenu: HTMLElement;
  labTiles: HTMLElement[];
  tilesNow: () => HTMLElement[];
  setFrame: (on: boolean) => void;
  apply: () => void;
  layoutGrid: () => void;
  hug: (anchor: { right: boolean; bottom: boolean }) => void;
  remember: () => void;
  container: () => { w: number; h: number };
  setFolded: (on: boolean) => void;
  setStrip: (on: boolean) => void;
  tileTool: (tile: HTMLElement, tool: "pin") => void;
  tileMore: (tile: HTMLElement) => HTMLElement | null;
  closeTileMenu: () => void;
  openTileMenu: (tile: HTMLElement) => void;
  labels: () => void;
  now: () => {
    inFrame: boolean;
    folded: boolean;
    strip: boolean;
    rowsNow: number[];
    cornerNow: HTMLElement | null;
  };
  again: (fn: () => void) => void;
  filmTry: (on: boolean) => void;
}

/** A drawn camera (Test Lab): a coloured tile with a name. */
function drawn(i: number, me: boolean): HTMLElement {
  const tile = el(
    "div",
    {
      class: me ? "cam-tile lab mine" : "cam-tile lab",
      "data-person": `lab|${i}`,
    },
    el(
      "span",
      { class: "cam-name" },
      me ? `Lab (${t("voice.me")})` : `Lab ${i}`,
    ),
  );
  tile.style.background = `linear-gradient(160deg, hsl(${(i * 47) % 360} 55% 42%), hsl(${(i * 47 + 40) % 360} 50% 22%))`;
  return tile;
}

export function camFloatLab(k: CamFloatKit) {
  const { box, grid, wrap, theater, labTiles, tilesNow } = k;
  /** How much of the window (or the frame) is camera right now (Test Lab, harness); my corner tile not counted twice. */
  function fill(): { fill: number; rows: number[]; window: string } {
    const { inFrame, cornerNow, rowsNow } = k.now();
    const area = tilesNow()
      .filter((tile) => tile !== cornerNow)
      .reduce((sum, tile) => sum + tile.offsetWidth * tile.offsetHeight, 0);
    const w = inFrame ? grid.clientWidth : box.offsetWidth;
    const h = inFrame ? grid.clientHeight : box.offsetHeight;
    const f = w * h ? area / (w * h) : 0;
    return {
      fill: Math.round(f * 1000) / 1000,
      rows: rowsNow,
      window: `${box.offsetWidth}×${box.offsetHeight}`,
    };
  }
  /**
   * Test Lab `camera.grid` (CAM3): `n` drawn cameras join the real ones (0 takes them away); `withMe` makes the first
   * one "me" (CAM5: my corner in the frame). Returns the rows and each tile's size.
   */
  function labGrid(
    n: number,
    again: () => void,
    withMe = false,
    frame = false,
  ): { rows: number[]; tiles: string[]; layout: string } {
    k.again(again);
    labTiles.splice(0).forEach((tile) => tile.remove());
    for (let i = 1; i <= n; i++) labTiles.push(drawn(i, withMe && i === 1));
    again();
    // Cameras that arrive go into the frame when no video plays; the window commands want them in the window.
    k.setFrame(frame);
    k.apply();
    return {
      rows: k.now().rowsNow,
      tiles: tilesNow().map(
        (tile) => `${tile.offsetWidth}×${tile.offsetHeight}`,
      ),
      layout: k.now().inFrame ? "frame" : "window",
    };
  }
  const api = {
    labGrid,
    labFill: fill,
    /**
     * Test Lab `cam.arrive` (CAM8): `n` drawn cameras come on with none before, as when someone turns a camera on (no
     * forced place): into the frame when it is empty, else a free window beside the video. Resolves after the move with
     * where they went and whether the window covers the video or its rail.
     */
    async labArrive(
      n: number,
      again: () => void,
    ): Promise<{ at: "frame" | "free"; window: string; covers: boolean }> {
      k.again(again);
      labTiles.splice(0).forEach((tile) => tile.remove());
      k.setFrame(false);
      again();
      for (let i = 1; i <= n; i++) labTiles.push(drawn(i, false));
      again();
      for (let i = 0; i < 3; i++)
        await new Promise((r) => requestAnimationFrame(r));
      const b = box.getBoundingClientRect();
      const v = wrap.getBoundingClientRect();
      const d = theater
        .querySelector<HTMLElement>("#fs-dock")
        ?.getBoundingClientRect();
      const hits = (r: DOMRect | undefined) =>
        !!r &&
        r.width > 0 &&
        r.height > 0 &&
        b.right > r.left &&
        b.left < r.right &&
        b.bottom > r.top &&
        b.top < r.bottom;
      const inFrame = k.now().inFrame;
      return {
        at: inFrame ? "frame" : "free",
        window: `${Math.round(b.width)}×${Math.round(b.height)} at ${Math.round(b.left)},${Math.round(b.top)}`,
        covers: !inFrame && (hits(v) || hits(d)),
      };
    },
    /**
     * Test Lab `cam.layout` (CAM4): `n` drawn cameras as a grid, a strip or with the first one pinned, the window
     * optionally pulled to `size` (as if from its corner, then hugging its cameras); returns how much of the window is
     * camera.
     */
    labLayout(
      n: number,
      how: "grid" | "strip" | "pin",
      size: { w: number; h: number } | null,
      again: () => void,
    ): { fill: number; rows: number[]; window: string; layout: string } {
      if (k.now().folded) k.setFolded(false);
      if (k.now().strip !== (how === "strip")) k.setStrip(how === "strip");
      labGrid(n, again);
      if (how === "pin" && labTiles[0]) k.tileTool(labTiles[0], "pin");
      if (size) {
        const c = k.container();
        box.classList.add("sized");
        box.style.width = `${Math.round(Math.min(Math.max(size.w, MIN_WIDTH), c.w * MAX_SHARE))}px`;
        box.style.height = `${Math.round(Math.min(Math.max(size.h, MIN_HEIGHT), c.h * MAX_SHARE))}px`;
        k.layoutGrid();
        k.hug({ right: false, bottom: false });
        k.remember();
        k.apply();
      }
      return {
        ...fill(),
        layout: k.now().strip ? "strip" : how === "pin" ? "pin" : "grid",
      };
    },
    /**
     * Test Lab `cam.frame` (CAM5): `n` drawn cameras (the first one me) in the frame; reports the frame, how much of
     * it is camera, the rows and my corner.
     */
    labFrame(
      n: number,
      again: () => void,
    ): {
      inFrame: boolean;
      fill: number;
      rows: number[];
      frame: string;
      corner: string;
    } {
      labGrid(n, again, true, true);
      const { inFrame, cornerNow } = k.now();
      return {
        inFrame,
        ...fill(),
        frame: `${grid.clientWidth}×${grid.clientHeight}`,
        corner: cornerNow
          ? `${cornerNow.offsetWidth}×${cornerNow.offsetHeight}`
          : "-",
      };
    },
    /**
     * Card CAM10 (Test Lab `camera.grid`, `cam.layout`, harness): are the tiles (my corner tile aside) one size (± 2 px),
     * is every row centred (± 2 px) and does no tile overlap another? `corner`: my picture is in the frame's corner.
     */
    labTiles(): {
      equal: boolean;
      centred: boolean;
      overlap: boolean;
      corner: boolean;
    } {
      const cornerNow = k.now().cornerNow;
      const boxes = tilesNow()
        .filter((tile) => tile !== cornerNow)
        .map((tile) => ({
          x: tile.offsetLeft,
          y: tile.offsetTop,
          w: tile.offsetWidth,
          h: tile.offsetHeight,
        }));
      const first = boxes[0];
      const equal =
        !!first &&
        boxes.every(
          (b) => Math.abs(b.w - first.w) <= 2 && Math.abs(b.h - first.h) <= 2,
        );
      const mids: number[] = [];
      for (const top of [...new Set(boxes.map((b) => Math.round(b.y)))]) {
        const row = boxes.filter((b) => Math.abs(b.y - top) <= 2);
        mids.push(
          (Math.min(...row.map((b) => b.x)) +
            Math.max(...row.map((b) => b.x + b.w))) /
            2,
        );
      }
      const centred = mids.every((m) => Math.abs(m - mids[0]!) <= 2);
      const overlap = boxes.some((a, i) =>
        boxes.some(
          (b, j) =>
            j > i &&
            a.x < b.x + b.w - 1 &&
            b.x < a.x + a.w - 1 &&
            a.y < b.y + b.h - 1 &&
            b.y < a.y + a.h - 1,
        ),
      );
      return { equal, centred, overlap, corner: !!cornerNow };
    },
    /**
     * Test Lab `cam.tileMenu` (CAM9c + CAM9d): each shown tile's ⋯ lies inside its own tile, is not covered (by my corner
     * tile, a neighbour's control) and no two tiles' controls overlap; then opens the first other camera's menu and
     * returns its items (it stays open, like a click).
     */
    /**
     * Test Lab `cam.rail` (CAM9a, moved from ui/voice.ts for the room's JS budget): with the cameras in the frame, every
     * rail button is clickable and the rail lies above the cameras (only the cameras count: the Test Lab's own drawer
     * may lie over the rail while this runs).
     */
    labRail(inFrame: boolean, cams: HTMLElement): { ok: boolean; text: LabText } {
      if (!inFrame) return { ok: false, text: { en: "the cameras could not take the frame", tr: "kameralar çerçeveye geçemedi" } };
      const dock = document.getElementById("fs-dock");
      const buttons = [...(dock?.querySelectorAll<HTMLElement>("button") ?? [])].filter((b) => !b.hidden && b.getBoundingClientRect().width > 0);
      const covered = buttons.filter((b) => {
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!hit && !b.contains(hit) && cams.contains(hit);
      });
      const above = !!dock && Number(getComputedStyle(dock).zIndex) > Number(getComputedStyle(cams).zIndex);
      if (covered.length || !above) {
        const ids = covered.map((b) => b.id).join(", ") || "-";
        return { ok: false, text: { en: `rail blocked: covered ${ids}, rail above the cameras: ${above}`, tr: `sütun engelli: kapalı ${ids}, sütun kameraların üstünde: ${above}` } };
      }
      return { ok: true, text: { en: `all ${buttons.length} rail buttons clickable, the rail above the cameras`, tr: `sütunun ${buttons.length} düğmesinin hepsi tıklanabilir, sütun kameraların üstünde` } };
    },
    labTileMenu(): { tiles: number; bad: string[]; items: string[] } {
      const bad: string[] = [];
      const shown = tilesNow();
      const rects = shown.map((tile) =>
        k.tileMore(tile)?.getBoundingClientRect(),
      );
      shown.forEach((tile, i) => {
        const r = rects[i];
        const name =
          tile.querySelector(".cam-name")?.textContent ?? `#${i + 1}`;
        if (!r || !r.width) return bad.push(`${name}: no ⋮`);
        const tr = tile.getBoundingClientRect();
        if (
          r.left < tr.left ||
          r.right > tr.right ||
          r.top < tr.top ||
          r.bottom > tr.bottom
        )
          bad.push(`${name}: ⋮ outside its tile`);
        const hit = document.elementFromPoint(
          r.left + r.width / 2,
          r.top + r.height / 2,
        );
        // Only the cameras count (the Test Lab's own drawer may lie over them while this runs).
        if (hit && box.contains(hit) && !k.tileMore(tile)?.contains(hit))
          bad.push(`${name}: ⋮ covered`);
        rects.forEach((o, j) => {
          if (
            j > i &&
            o &&
            r.right > o.left &&
            r.left < o.right &&
            r.bottom > o.top &&
            r.top < o.bottom
          )
            bad.push(`${name}: ⋮ overlaps another tile's`);
        });
      });
      const target =
        shown.find((tile) => !tile.classList.contains("mine")) ?? shown[0];
      if (target) {
        k.closeTileMenu();
        k.openTileMenu(target);
      }
      return {
        tiles: shown.length,
        bad,
        items: [...k.tileMenu.querySelectorAll(".cam-menu-item")].map(
          (b) => b.textContent ?? "",
        ),
      };
    },
    /**
     * Test Lab `cam.filmFrame` (CAM9f): 🖼 pressed as on the film page: the cameras stay in their window and the notice
     * shows. Returns the notice and whether they stayed out of the frame.
     */
    labFilmFrame(): { notice: string; stayedOut: boolean; button: boolean } {
      if (k.now().inFrame) k.setFrame(false);
      k.filmTry(true);
      k.labels();
      const button = !k.frameButton.hidden;
      k.frameButton.click();
      k.filmTry(false);
      k.labels();
      return {
        notice: k.notice.hidden ? "" : (k.notice.textContent ?? ""),
        stayedOut: !k.now().inFrame,
        button,
      };
    },
  };
  return {
    ...api,
    /**
     * The Test Lab commands themselves (`camera.grid`, `cam.layout`, `cam.arrive`, `cam.frame`): `renderCams` redraws
     * the voice tiles, `labFail` makes a lab error, `notHere` = the film page or a phone (no frame there).
     */
    async run(
      name: "grid" | "layout" | "arrive" | "frame" | "stick",
      arg: string | undefined,
      renderCams: () => void,
      labFail: (text: LabText) => Error,
      notHere: boolean,
    ): Promise<LabText> {
      if (name === "stick") {
        // CAM14: is the bar held under the pointer after a place button's click (and which button is under it), and
        // how far the camera count sits from the cameras' corner (it was glued to it).
        const mod = await import("./cam-place.ts");
        const b = k.box.getBoundingClientRect();
        const title = k.box.querySelector(".cam-bar-title")?.getBoundingClientRect();
        const out = JSON.stringify({
          ...mod.stickState(),
          countInset: title && title.width ? Math.round(Math.min(title.left - b.left, title.top - b.top)) : null,
        });
        return { en: out, tr: out };
      }
      if (name === "grid") {
        const parts = (arg ?? "")
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean);
        const frame = parts.includes("frame");
        const n = Math.round(Number(parts.find((p) => /^\d+$/.test(p)) ?? 4));
        if (!Number.isFinite(n) || n < 0 || n > 8)
          throw labFail({
            en: "use: [0–8] [frame]",
            tr: "kullanım: [0–8] [frame]",
          });
        if (frame && notHere)
          throw labFail({
            en: "frame: on the room page of a computer",
            tr: "frame: bilgisayarda oda sayfasında",
          });
        const out = api.labGrid(n, renderCams, frame, frame);
        await new Promise((r) => requestAnimationFrame(r));
        if (!n)
          return {
            en: "drawn cameras removed",
            tr: "çizilmiş kameralar kaldırıldı",
          };
        const c = api.labTiles();
        const en = `${out.layout}: rows ${out.rows.join(" + ") || "-"} · ${out.tiles.join(", ")} · ${c.equal ? "one size" : "SIZES DIFFER"}, ${c.centred ? "rows centred" : "ROWS OFF CENTRE"}, ${c.overlap ? "OVERLAP" : "no overlap"}${c.corner ? ", me in the corner" : ""}`;
        const tr = `${out.layout}: satırlar ${out.rows.join(" + ") || "-"} · ${out.tiles.join(", ")} · ${c.equal ? "tek boy" : "BOYLAR FARKLI"}, ${c.centred ? "satırlar ortada" : "SATIRLAR KAYMIŞ"}, ${c.overlap ? "ÜST ÜSTE" : "çakışma yok"}${c.corner ? ", köşede ben" : ""}`;
        return { en, tr };
      }
      if (name === "layout") {
        const parts = (arg ?? "")
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean);
        const n = Math.round(Number(parts.find((p) => /^\d+$/.test(p)) ?? 3));
        const how = (parts.find(
          (p) => p === "grid" || p === "strip" || p === "pin",
        ) ?? "grid") as "grid" | "strip" | "pin";
        const sizeArg = parts
          .map((p) => /^(\d+)[x×](\d+)$/.exec(p))
          .find(Boolean);
        if (!Number.isFinite(n) || n < 1 || n > 8)
          throw labFail({
            en: "use: [1–8] [grid|strip|pin] [W×H]",
            tr: "kullanım: [1–8] [grid|strip|pin] [G×Y]",
          });
        const size = sizeArg
          ? { w: Number(sizeArg[1]), h: Number(sizeArg[2]) }
          : null;
        const out = api.labLayout(n, how, size, renderCams);
        await new Promise((r) => requestAnimationFrame(r));
        const now = api.labFill();
        const pct = Math.round(now.fill * 100);
        const c = api.labTiles();
        return {
          en: `${out.layout}: ${now.window}, ${pct} % camera, rows ${now.rows.join(" + ") || "-"}, ${c.equal ? "one size" : "sizes differ"}, ${c.centred ? "rows centred" : "rows off centre"}`,
          tr: `${out.layout}: ${now.window}, %${pct} kamera, satırlar ${now.rows.join(" + ") || "-"}, ${c.equal ? "tek boy" : "boylar farklı"}, ${c.centred ? "satırlar ortada" : "satırlar kaymış"}`,
        };
      }
      if (name === "arrive") {
        const word = arg?.trim().toLowerCase() ?? "";
        if (word === "off") {
          api.labGrid(0, renderCams);
          return {
            en: "drawn cameras removed",
            tr: "çizilmiş kameralar kaldırıldı",
          };
        }
        const n = Math.round(Number(word || 2));
        if (!Number.isFinite(n) || n < 1 || n > 8)
          throw labFail({
            en: "use: [1–8] or off",
            tr: "kullanım: [1–8] ya da off",
          });
        const out = await api.labArrive(n, renderCams);
        const en =
          out.at === "frame"
            ? "in the frame"
            : `free window ${out.window}, ${out.covers ? "COVERS the video" : "beside the video"}`;
        const tr =
          out.at === "frame"
            ? "çerçevede"
            : `ayrı pencere ${out.window}, ${out.covers ? "videonun ÜSTÜNDE" : "videonun yanında"}`;
        return {
          en: `${en} ${JSON.stringify(out)}`,
          tr: `${tr} ${JSON.stringify(out)}`,
        };
      }
      if (name === "frame") {
        const word = arg?.trim().toLowerCase() ?? "";
        if (word === "off") {
          k.setFrame(false);
          return {
            en: "cameras back in their window",
            tr: "kameralar yeniden pencerelerinde",
          };
        }
        const n = Math.round(Number(word || 4));
        if (!Number.isFinite(n) || n < 1 || n > 8)
          throw labFail({
            en: "use: [1–8] or off",
            tr: "kullanım: [1–8] ya da off",
          });
        const out = api.labFrame(n, renderCams);
        await new Promise((r) => requestAnimationFrame(r));
        if (!out.inFrame)
          throw labFail({
            en: "the cameras could not take the frame",
            tr: "kameralar çerçeveye geçemedi",
          });
        const now = api.labFill();
        const pct = Math.round(now.fill * 100);
        return {
          en: `in the frame ${out.frame}: ${pct} % camera, rows ${now.rows.join(" + ") || "-"}, me in the corner ${out.corner}`,
          tr: `çerçevede ${out.frame}: %${pct} kamera, satırlar ${now.rows.join(" + ") || "-"}, köşede ben ${out.corner}`,
        };
      }
      throw labFail({ en: `no command ${name}`, tr: `komut yok: ${name}` });
    },
  };
}
