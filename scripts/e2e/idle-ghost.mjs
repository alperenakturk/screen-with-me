// Card ROOM-IDLE, the cause: a playing room whose only connection went silent (a frozen background tab, a phone asleep:
// the socket stays open, nothing more is heard) never counted as empty. Stale connections were only dropped when
// someone else sent a message or joined, so the room "played" on for hours and whoever came back found its place far
// past the video's end. Now the room's alarm drops silent connections while it plays (every STALE_MS = 150 s) and the
// empty room pauses where it was when that connection was last heard, marked idle.
//   Alex starts a video and goes silent (the socket stays open). ~170 s later Sam opens the room: it is paused near
//   where Alex left it (not 155 s on), marked idle, and Alex is gone from the members.
// Local only (it waits 155 s; live runs skip it).
const base = process.argv[2] ?? 'ws://localhost:8787';
if (!/^ws:\/\/(localhost|127\.0\.0\.1)/.test(base)) {
  console.log('skipped on live (it waits out the 150 s silence)');
  process.exit(0);
}
const room = 'ighost' + Math.random().toString(36).slice(2, 8);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(name) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid: `ig${name}${room}`.slice(0, 32) })));
  const wait = async (pred, label, ms = 10000) => {
    for (let i = 0; i < ms / 100; i++) {
      const idx = inbox.findIndex(pred);
      if (idx >= 0) return inbox.splice(idx, 1)[0];
      await sleep(100);
    }
    throw new Error('timeout ' + label);
  };
  return { ws, wait, send: (m) => ws.send(JSON.stringify(m)) };
}
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};

const alex = client('Alex');
await alex.wait((m) => m.t === 'welcome', 'welcome');
alex.send({ t: 'load', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } });
await alex.wait((m) => m.t === 'state' && m.state.item, 'loaded');
alex.send({ t: 'play', position: 30, at: Date.now() });
await alex.wait((m) => m.t === 'state' && !m.state.paused, 'playing');
const silentFrom = Date.now();
// Alex sends nothing more (no pings): a frozen tab. The socket stays open.
// wait-ok: the server's own silence limit (STALE_MS 150 s) plus its alarm's margin; nothing to poll without joining.
await sleep(170_000);
const sam = client('Sam');
const w = await sam.wait((m) => m.t === 'welcome', 'welcome');
const ranOn = 30 + (Date.now() - silentFrom) / 1000;
ok(w.state.paused && w.state.idle === true, 'the room with only a silent connection in it paused itself, marked idle');
ok(w.state.position < 35, `it paused near where Alex was last heard (${w.state.position.toFixed(1)} s), not where its clock ran on to (≈ ${ranOn.toFixed(0)} s)`);
ok(!w.members.some((m) => m.name === 'Alex'), 'the silent connection is gone from the room');
console.log('✓ A silent connection no longer keeps an empty room playing');
process.exit(0);
