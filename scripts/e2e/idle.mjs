// Card ROOM-IDLE (owner, 6 Dec 2026): a room left empty does not come back as a dead video. The owner came back to a
// room 12 hours later: "Now playing: …" on a black player that never started, even after a reload. The room had gone on
// "playing" with nobody watching (a silent connection, e.g. a frozen background tab, kept it from counting as empty),
// so its place was hours past the video's end.
//   - A reload inside the grace changes nothing (the room plays on, no idle mark).
//   - (lab server) The last person leaves; past the grace (`idle-fast`: 3 s) the room's alarm pauses it where it was,
//     marked `idle`; whoever comes back gets that paused video; a play ("▶ Continue") plays it for everyone and the
//     mark goes.
//   - `next` with `past` (a player found the room's place past the video's end): with nothing queued the room empties;
//     with something queued it plays the next one.
//   - The party lights (card PARTY1) are the evening's mood: a reload keeps them, a room left empty comes back without.
//   - Not a lab server (live): the lab's idle ops are refused.
const base = process.argv[2] ?? 'ws://localhost:8787';
const lab = process.env.LAB_SERVER === '1' && /^ws:\/\/(localhost|127\.0\.0\.1)/.test(base);
const room = 'idle' + Math.random().toString(36).slice(2, 8);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(name) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid: `idle${name}${room}`.slice(0, 32) })));
  const wait = async (pred, label, ms = 10000) => {
    for (let i = 0; i < ms / 100; i++) {
      const idx = inbox.findIndex(pred);
      if (idx >= 0) return inbox.splice(idx, 1)[0];
      await sleep(100);
    }
    throw new Error('timeout ' + label);
  };
  const closed = new Promise((r) => ws.addEventListener('close', r));
  return { ws, wait, inbox, send: (m) => ws.send(JSON.stringify(m)), close: () => (ws.close(), closed) };
}
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
/** The room's place now (seconds), from a state. */
const at = (s) => (s.paused ? s.position : s.position + ((Date.now() - s.updatedAt) / 1000) * s.rate);

console.log(lab ? 'local lab server: the idle pause runs from the alarm' : 'not a lab server: the reload part only');

// A video plays at 0:30.
const alex = client('Alex');
await alex.wait((m) => m.t === 'welcome', 'welcome');
alex.send({ t: 'load', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } });
await alex.wait((m) => m.t === 'state' && m.state.item?.media.id === 'dQw4w9WgXcQ', 'loaded');
alex.send({ t: 'seek', position: 30, at: Date.now() });
alex.send({ t: 'play', position: 30, at: Date.now() });
await alex.wait((m) => m.t === 'state' && !m.state.paused && Math.round(m.state.position) === 30, 'playing at 30');

alex.send({ t: 'party', on: true });
await alex.wait((m) => m.t === 'settings' && m.settings.party === true, 'party lights on');

// 1. A reload: gone for a second, back again: the room plays on, unmarked.
await alex.close();
// wait-ok: a reload's gap (the page gone for a second), well inside the 2-minute grace.
await sleep(1000);
const again = client('Alex');
const w1 = await again.wait((m) => m.t === 'welcome', 'welcome after a reload');
ok(!w1.state.paused && !w1.state.idle && at(w1.state) > 30, `a reload inside the grace changes nothing (still playing at ${at(w1.state).toFixed(1)} s, no idle mark)`);
ok(w1.settings.party === true, 'a reload keeps the party lights on');

if (lab) {
  // 2. Everyone leaves; past the grace the room pauses itself where it was, from its alarm.
  again.send({ t: 'lab', op: 'idle-fast' });
  await sleep(300);
  const leftAt = at(w1.state);
  await again.close();
  // wait-ok: the room is empty past its (lab) 3 s grace; its alarm pauses it meanwhile, with nobody connected.
  await sleep(5000);
  const sam = client('Sam');
  const w2 = await sam.wait((m) => m.t === 'welcome', 'welcome after the grace');
  const expected = leftAt;
  ok(w2.state.paused && w2.state.idle === true && w2.state.item?.media.id === 'dQw4w9WgXcQ', 'past the grace the room paused itself, marked idle, the same video kept');
  ok(!w2.settings.party, 'everyone had left: the party lights are off again');
  ok(Math.abs(w2.state.position - expected) < 3, `it paused where it was when the last person left (${w2.state.position.toFixed(1)} s, left at ≈ ${expected.toFixed(1)} s), not where its clock ran on to`);
  // "▶ Continue": a play plays it for everyone and the mark goes.
  sam.send({ t: 'play', position: w2.state.position, at: Date.now() });
  const played = await sam.wait((m) => m.t === 'state' && !m.state.paused, 'continue');
  ok(!played.state.idle && Math.abs(played.state.position - w2.state.position) < 1, '"Continue" plays it from there, and the idle mark is gone');

  // 3. A `past` early in the item (a wrong clock or length on one screen) is a plain "next": with nothing queued the room
  //    stops on it, as before.
  sam.send({ t: 'next', from: played.state.item.id, end: true, past: true });
  const early = await sam.wait((m) => m.t === 'state', 'early past');
  ok(early.state.item?.id === played.state.item.id && early.state.paused, 'a "past" 30 s into the video is a plain "next": the room stops on it, the video kept');
  // A player found the place past the video's end (an hour in): nothing queued → the room empties.
  sam.send({ t: 'seek', position: 3600, at: Date.now() });
  await sam.wait((m) => m.t === 'state' && Math.round(m.state.position) === 3600, 'at an hour');
  sam.send({ t: 'next', from: played.state.item.id, end: true, past: true });
  const emptied = await sam.wait((m) => m.t === 'state' && m.state.item === null, 'emptied');
  ok(emptied.state.paused, 'a place past the end with nothing queued empties the room');
  // Something queued → it plays the next one.
  sam.send({ t: 'load', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' } });
  const first = await sam.wait((m) => m.t === 'state' && m.state.item?.media.id === 'aqz-KE-bpKQ', 'loaded 2');
  sam.send({ t: 'enqueue', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } });
  await sam.wait((m) => m.t === 'queue' && m.queue.length === 1, 'queued');
  sam.send({ t: 'seek', position: 3600, at: Date.now() });
  await sam.wait((m) => m.t === 'state' && Math.round(m.state.position) === 3600, 'at an hour (2)');
  sam.send({ t: 'lab', op: 'idle-now' });
  const idleNow = await sam.wait((m) => m.t === 'state' && m.state.idle === true, 'idle-now');
  ok(idleNow.state.paused, 'the lab\'s idle-now pauses the room as its alarm would');
  sam.send({ t: 'next', from: first.state.item.id, past: true });
  const moved = await sam.wait((m) => m.t === 'state' && m.state.item?.media.id === 'dQw4w9WgXcQ', 'moved on');
  ok(!moved.state.paused && !moved.state.idle, 'past the end with something queued: the next video plays, unmarked');
  await sam.close();
} else {
  again.send({ t: 'lab', op: 'idle-now' });
  const refused = await again.wait((m) => m.t === 'error', 'refused');
  ok(refused.code === 'bad_message', 'not a lab server: the lab\'s idle ops are refused');
  await again.close();
}
console.log('✓ An empty room pauses itself and comes back paused');
process.exit(0);
