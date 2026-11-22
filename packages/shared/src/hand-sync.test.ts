import { describe, expect, it } from "vitest";
import {
  applyHand,
  HAND_READY_MAX,
  cleanHandAt,
  HAND_LEAD_MS,
  handPhase,
  publicHand,
  type HandState,
} from "./hand-sync.ts";
import { parseClientMessage } from "./protocol.ts";

const press = (
  op: "ready" | "unready" | "start" | "pause",
  extra: Partial<{ key: string; item: string; now: number; at: string }> = {},
) => ({
  op,
  key: "k1",
  name: "Alex",
  item: "film",
  now: 1000,
  ...extra,
});

describe("hand sync (card NX2)", () => {
  it("ticks ready once per browser and undoes it", () => {
    let s = applyHand(null, press("ready"))!;
    expect(s.ready).toEqual(["k1"]);
    expect(applyHand(s, press("ready"))).toBeNull();
    s = applyHand(s, press("ready", { key: "k2" }))!;
    expect(s.ready).toEqual(["k1", "k2"]);
    s = applyHand(s, press("unready"))!;
    expect(s.ready).toEqual(["k2"]);
    expect(applyHand(s, press("unready"))).toBeNull();
  });

  it("starts a server-timed countdown, once at a time, and clears the ticks and the pause", () => {
    let s: HandState = {
      item: "film",
      ready: ["k1"],
      pause: { by: "Sam", ts: 500 },
    };
    s = applyHand(s, press("start", { now: 2000 }))!;
    expect(s).toEqual({
      item: "film",
      ready: [],
      startAt: 2000 + HAND_LEAD_MS,
      startBy: "Alex",
    });
    // A second press during the countdown changes nothing.
    expect(applyHand(s, press("start", { now: 2500, key: "k2" }))).toBeNull();
    // After "Go" a new start is allowed.
    expect(
      applyHand(s, press("start", { now: 2000 + HAND_LEAD_MS + 1 }))!.startAt,
    ).toBe(2000 + 2 * HAND_LEAD_MS + 1);
  });

  it("pause stops the countdown and keeps the typed time", () => {
    const started = applyHand(null, press("start"))!;
    const paused = applyHand(
      started,
      press("pause", { now: 1500, at: "1:02:15" }),
    )!;
    expect(paused).toEqual({
      item: "film",
      ready: [],
      pause: { by: "Alex", ts: 1500, at: "1:02:15" },
    });
    expect(handPhase(publicHand(paused, []), 1600)).toBe("paused");
  });

  it("a new film page starts from nothing", () => {
    const old: HandState = {
      item: "old",
      ready: ["k1"],
      startAt: 5000,
      startBy: "Sam",
    };
    expect(applyHand(old, press("ready", { item: "film" }))).toEqual({
      item: "film",
      ready: ["k1"],
    });
    // Even a press that changes nothing returns the fresh state (the old item's state must go).
    expect(
      applyHand({ item: "old", ready: [] }, press("unready", { item: "film" })),
    ).toEqual({ item: "film", ready: [] });
  });

  it("shows member ids of people here only, never browser keys", () => {
    const s: HandState = {
      item: "film",
      ready: ["k1", "gone"],
      startAt: 9000,
      startBy: "Alex",
    };
    const pub = publicHand(s, [
      { id: "m1", key: "k1" },
      { id: "m1b", key: "k1" },
      { id: "m2", key: "k2" },
    ]);
    expect(pub).toEqual({
      item: "film",
      ready: ["m1", "m1b"],
      startAt: 9000,
      startBy: "Alex",
    });
    expect(JSON.stringify(pub)).not.toContain("k1");
  });

  it("phases follow server time", () => {
    const pub = { item: "film", ready: [], startAt: 5000 };
    expect(handPhase(null, 0)).toBe("idle");
    expect(handPhase(pub, 4999)).toBe("countdown");
    expect(handPhase(pub, 5000)).toBe("playing");
  });

  it("accepts only plain film times", () => {
    expect(cleanHandAt("1:02:15")).toBe("1:02:15");
    expect(cleanHandAt(" 42:10 ")).toBe("42:10");
    expect(cleanHandAt("0:05")).toBe("0:05");
    for (const bad of [
      "",
      "1:2",
      "1:60",
      "61",
      "abc",
      "<b>1:00</b>",
      "1:02:15:00",
      "123:00:00",
      12,
      null,
    ])
      expect(cleanHandAt(bad)).toBeNull();
  });

  it("the protocol copies only known ops and a clean time", () => {
    expect(
      parseClientMessage(JSON.stringify({ t: "hand", op: "ready", extra: 1 })),
    ).toEqual({ t: "hand", op: "ready" });
    expect(
      parseClientMessage(
        JSON.stringify({ t: "hand", op: "pause", at: "1:02:15" }),
      ),
    ).toEqual({ t: "hand", op: "pause", at: "1:02:15" });
    expect(
      parseClientMessage(
        JSON.stringify({ t: "hand", op: "pause", at: "<script>" }),
      ),
    ).toEqual({ t: "hand", op: "pause" });
    expect(
      parseClientMessage(
        JSON.stringify({ t: "hand", op: "start", at: "1:00" }),
      ),
    ).toEqual({ t: "hand", op: "start" });
    expect(
      parseClientMessage(JSON.stringify({ t: "hand", op: "play" })),
    ).toBeNull();
  });
  it("drops ticks of people who left and caps the list (security review 5, R5-3)", () => {
    const s0: HandState = { item: "film", ready: ["gone", "k2"] };
    expect(
      applyHand(s0, { ...press("ready"), present: ["k1", "k2"] })!.ready,
    ).toEqual(["k2", "k1"]);
    // Nothing new from me, but a stale tick went: the cleaned state is returned.
    expect(
      applyHand(
        { item: "film", ready: ["k1", "gone"] },
        { ...press("ready"), present: ["k1"] },
      )!.ready,
    ).toEqual(["k1"]);
    let big: HandState = {
      item: "film",
      ready: Array.from({ length: HAND_READY_MAX }, (_, i) => `x${i}`),
    };
    big = applyHand(big, press("ready", { key: "new" }))!;
    expect(big.ready.length).toBe(HAND_READY_MAX);
    expect(big.ready.at(-1)).toBe("new");
  });
});
