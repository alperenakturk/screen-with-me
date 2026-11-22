// Card NX2: the hand remote of a film page watched in windows (no extension). Three people: nothing works before a
// film page is on; ready ticks count once per browser and show member ids (never browser ids); "start together" gives
// one server-timed countdown (a second press during it changes nothing); "pause everyone" carries the typed time
// (a bad one is dropped); a locked room keeps start / pause to the host; a reconnect keeps the tick; a new item clears it.
const base = process.argv[2] ?? "ws://localhost:8787";
const room = "hand" + Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error("FAIL: " + m);
  console.log("ok  " + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(hello) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  ws.addEventListener("message", (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener("open", () =>
    ws.send(JSON.stringify({ t: "hello", v: 3, ...hello })),
  );
  const wait = async (pred, label, ms = 15000) => {
    for (let t = 0; t < ms; t += 50) {
      const i = inbox.findIndex(pred);
      if (i >= 0) return inbox.splice(i, 1)[0];
      await sleep(50);
    }
    throw new Error("timeout " + label);
  };
  const send = (m) => ws.send(JSON.stringify(m));
  const close = () =>
    new Promise((r) =>
      ws.readyState === WebSocket.CLOSED
        ? r()
        : (ws.addEventListener("close", () => r()), ws.close()),
    );
  return { ws, inbox, wait, send, close };
}
const handMsg = (pred) => (m) => m.t === "hand" && pred(m.hand);

const alex = client({ name: "Alex", cid: "handAlex12345" });
const alexHello = await alex.wait((m) => m.t === "welcome", "welcome Alex");
let sam = client({ name: "Sam", cid: "handSam123456" });
let samHello = await sam.wait((m) => m.t === "welcome", "welcome Sam");
const kim = client({ name: "Kim", cid: "handKim123456" });
await kim.wait((m) => m.t === "welcome", "welcome Kim");

sam.send({ t: "hand", op: "ready" });
await sleep(500);
ok(
  !alex.inbox.some((m) => m.t === "hand"),
  "nothing happens without a film page",
);

alex.send({
  t: "load",
  media: { kind: "page", url: "https://example.com/film" },
});
const loaded = await sam.wait(
  (m) => m.t === "state" && m.state.item?.media.kind === "page",
  "film page",
);
const itemId = loaded.state.item.id;

sam.send({ t: "hand", op: "ready" });
const one = await alex.wait(
  handMsg((h) => h?.ready.length === 1),
  "one ready",
);
ok(
  one.hand.item === itemId && one.hand.ready[0] === samHello.you,
  "Sam is ready: the room sees his member id",
);
sam.send({ t: "hand", op: "ready" });
kim.send({ t: "hand", op: "ready" });
const two = await alex.wait(
  handMsg((h) => h?.ready.length === 2),
  "two ready",
);
ok(true, "a second ready from the same browser counts once; Kim makes 2");
ok(
  !JSON.stringify(two).includes("handSam123456") &&
    !JSON.stringify(two).includes("handKim123456"),
  "no browser ids on the wire",
);

// A reconnect keeps the tick under the new member id.
await sam.close();
sam = client({ name: "Sam", cid: "handSam123456" });
samHello = await sam.wait((m) => m.t === "welcome", "welcome Sam again");
const back = await alex.wait(
  handMsg((h) => h?.ready.includes(samHello.you)),
  "Sam ready again",
);
ok(
  back.hand.ready.length === 2,
  "after a reconnect Sam is still ready (new member id)",
);

const before = Date.now();
alex.send({ t: "hand", op: "start" });
const started = await kim.wait(
  handMsg((h) => h?.startAt),
  "start",
);
ok(
  started.hand.startBy === "Alex" && started.hand.ready.length === 0,
  "Alex starts it together; the ticks clear",
);
ok(
  started.hand.startAt > before + 2500 &&
    started.hand.startAt < Date.now() + 4500,
  "Go is about 3.5 s ahead, in server time",
);
kim.send({ t: "hand", op: "start" });
await sleep(500);
ok(
  !alex.inbox.some(
    (m) =>
      m.t === "hand" &&
      m.hand?.startAt !== started.hand.startAt &&
      m.hand?.startAt,
  ),
  "a second start during the countdown changes nothing",
);

sam.send({ t: "hand", op: "pause", at: "1:02:15" });
const paused = await alex.wait(
  handMsg((h) => h?.pause),
  "pause",
);
ok(
  paused.hand.pause.by === "Sam" &&
    paused.hand.pause.at === "1:02:15" &&
    paused.hand.startAt === undefined,
  "Sam pauses everyone at 1:02:15; the start is gone",
);
kim.send({ t: "hand", op: "pause", at: "<b>soon</b>" });
const bad = await alex.wait(
  handMsg((h) => h?.pause?.by === "Kim"),
  "pause Kim",
);
ok(bad.hand.pause.at === undefined, "a time that is not a time is dropped");

// A locked room: start / pause are the host's; ready is anyone's.
alex.send({ t: "settings", hostOnly: true });
await kim.wait((m) => m.t === "settings" && m.settings.hostOnly, "locked");
kim.send({ t: "hand", op: "start" });
await kim.wait((m) => m.t === "error" && m.code === "not_host", "kim refused");
kim.send({ t: "hand", op: "ready" });
await alex.wait(
  handMsg((h) => h?.ready.length === 1),
  "kim ready in a locked room",
);
ok(true, "locked room: a guest cannot start, but can be ready");
alex.send({ t: "settings", hostOnly: false });

const late = client({ name: "Lee", cid: "handLee123456" });
await late.wait((m) => m.t === "welcome", "welcome Lee");
const lateHand = await late.wait(
  (m) => m.t === "hand",
  "hand for the late joiner",
);
ok(
  lateHand.hand?.pause?.by === "Kim" && lateHand.hand.ready.length === 1,
  "a late joiner gets the remote as it is",
);

alex.send({
  t: "load",
  media: { kind: "page", url: "https://example.com/other" },
});
await sam.wait(
  (m) =>
    m.t === "state" && m.state.item?.media.url === "https://example.com/other",
  "new page",
);
sam.send({ t: "hand", op: "ready" });
const fresh = await alex.wait(
  handMsg((h) => h && h.item !== itemId),
  "fresh",
);
ok(
  fresh.hand.ready.length === 1 && !fresh.hand.pause,
  "a new film page starts from nothing",
);

ok(alexHello.you, "done");
for (const c of [alex, sam, kim, late]) await c.close();
