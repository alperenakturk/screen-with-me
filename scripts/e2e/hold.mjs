// Card APP16. (1) "Starts when you arrive": alone, right after an invitation (`expect`), a new video stands at its start
// until a friend is in and everybody's player has loaded it, then 3-2-1. (2) "One minute": a pause with a reason
// (`hold`), and `go` starts from the same second with 3-2-1.
const base = process.argv[2] ?? 'ws://localhost:8787';
const http = base.replace(/^ws/, 'http');
const newRoom = () => 'hold' + Math.random().toString(36).slice(2, 9);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const all = [];
async function client(room, name) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  all.push(ws);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid: `${name}${room}cid0` })));
  const wait = async (pred, label) => {
    for (let i = 0; i < 200; i++) {
      const at = inbox.findIndex(pred);
      if (at >= 0) return inbox.splice(at, 1)[0];
      await sleep(50);
    }
    throw new Error(`timeout ${label}`);
  };
  const c = { ws, inbox, wait, send: (m) => ws.send(JSON.stringify({ at: Date.now(), ...m })), state: (pred, label) => wait((m) => m.t === 'state' && pred(m.state), label) };
  c.welcome = await wait((m) => m.t === 'welcome', `welcome ${name}`);
  return c;
}
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const video = (id) => ({ kind: 'youtube', id });
const ahead = (state) => state.updatedAt - Date.now();

// (1) Waiting for the friend.
const waiting = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  alex.send({ t: 'expect' });
  alex.send({ t: 'load', media: video('M7lc1UVf-VE') });
  const held = await alex.state((s) => s.item, 'held');
  ok(held.state.paused && held.state.position === 0 && held.state.hold?.why === 'friend' && held.state.hold.by === 'Alex', 'Alone after an invitation: the new video stands at its start and says why');
  const info = await (await fetch(`${http}/api/rooms/${room}/info`)).json();
  ok(info.waits === true, 'The preview of the link says that the video waits');

  const sam = await client(room, 'Sam');
  ok(!sam.welcome.state.paused && ahead(sam.welcome.state) > 5000 && !sam.welcome.state.hold, `The friend is in: the room is about to start, with time to load (${ahead(sam.welcome.state)} ms)`);
  const id = sam.welcome.state.item.id;
  alex.send({ t: 'ready', ready: true, primed: id });
  await sleep(300);
  ok(!alex.inbox.some((m) => m.t === 'state' && ahead(m.state) < 4000), 'One of two players loaded: nothing starts yet');
  sam.send({ t: 'ready', ready: true, primed: id });
  const [a, b] = await Promise.all([alex.state((s) => ahead(s) < 3200 && !s.paused, 'count alex'), sam.state((s) => ahead(s) < 3200 && !s.paused, 'count sam')]);
  ok(ahead(a.state) > 2300 && a.state.updatedAt === b.state.updatedAt && a.state.position === 0, `Both loaded: 3-2-1 for both at the same moment (${ahead(a.state)} ms)`);

  // The invitation is used up: alone again, a new video starts as always.
  // 4100 = "I left": any other close keeps the seat for ten seconds.
  sam.ws.close(4100);
  await alex.wait((m) => m.t === 'members' && m.members.length === 1, 'sam left');
  alex.send({ t: 'load', media: video('aqz-KE-bpKQ') });
  const next = await alex.state((s) => s.item?.media.id === 'aqz-KE-bpKQ', 'next');
  ok(!next.state.paused && !next.state.hold, 'The friend was there: the next video does not wait any more');
};

const nobody = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  alex.send({ t: 'expect' });
  alex.send({ t: 'load', media: video('M7lc1UVf-VE') });
  await alex.state((s) => s.hold, 'held');
  alex.send({ t: 'go' });
  const started = await alex.state((s) => !s.paused, 'start now');
  ok(ahead(started.state) < 500 && !started.state.hold, '"Start now": alone it starts at once');
  alex.send({ t: 'load', media: video('aqz-KE-bpKQ') });
  const next = await alex.state((s) => s.item?.media.id === 'aqz-KE-bpKQ', 'next');
  ok(!next.state.paused, 'After "Start now" the next video does not wait either');
  alex.send({ t: 'expect' });
  alex.send({ t: 'load', media: { kind: 'youtube', id: 'dQw4w9WgXcQ', short: true } });
  const short = await alex.state((s) => s.item?.media.short, 'short');
  ok(!short.state.paused, 'A Short does not wait');
};

// The one who sent the invitation is in the messaging app when the friend comes in: nothing starts without them.
const invitesAway = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  alex.send({ t: 'expect' });
  alex.send({ t: 'load', media: video('M7lc1UVf-VE') });
  await alex.state((s) => s.hold, 'held');
  alex.send({ t: 'away', on: true });
  await sleep(200);
  const sam = await client(room, 'Sam');
  ok(sam.welcome.state.paused && sam.welcome.state.hold?.why === 'friend', 'The inviter is in another app: the video goes on waiting');
  alex.send({ t: 'away', on: false });
  const back = await sam.state((s) => !s.paused, 'both there');
  ok(ahead(back.state) > 5000, 'They are back: now it starts for both');
};

// (2) One minute.
const minute = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  alex.send({ t: 'load', media: video('M7lc1UVf-VE') });
  await sam.state((s) => s.item, 'loaded');
  alex.send({ t: 'seek', position: 100 });
  await sam.state((s) => s.position === 100, 'seek');
  sam.send({ t: 'hold', why: 'tea' });
  const held = await alex.state((s) => s.paused, 'held');
  ok(held.state.hold?.why === 'tea' && held.state.hold.by === 'Sam' && held.state.position >= 100 && held.state.position < 104 && held.action === 'pause', 'A pause with a reason: everybody sees why and who');
  sam.send({ t: 'go' });
  const after = (s) => !s.paused && s.position >= 100 && s.updatedAt > held.state.updatedAt;
  const [a, b] = await Promise.all([alex.state(after, 'go alex'), sam.state(after, 'go sam')]);
  ok(ahead(a.state) > 2300 && ahead(a.state) < 3200 && a.state.updatedAt === b.state.updatedAt && a.state.position === held.state.position && !a.state.hold, `"I'm back": 3-2-1 from the same second (${ahead(a.state)} ms)`);
  sam.send({ t: 'hold', why: 'door' });
  await alex.state((s) => s.hold?.why === 'door', 'door');
  alex.send({ t: 'play', position: 100 });
  const play = await sam.state((s) => !s.paused && ahead(s) < 500, 'plain play');
  ok(!play.state.hold, 'A plain play ends it at once');
  alex.send({ t: 'settings', hostOnly: true });
  await sam.wait((m) => m.t === 'settings' && m.settings.hostOnly, 'host only');
  for (const m of [{ t: 'hold', why: 'tea' }, { t: 'go' }]) {
    sam.send(m);
    ok((await sam.wait((x) => x.t === 'error', 'refused')).code === 'not_host', `Only the host moves the room: "${m.t}" of a guest is refused`);
  }
};

// A film time is set after the invitation: the friend who comes early waits with us, nothing starts by itself before it.
const filmTime = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  alex.send({ t: 'expect' });
  alex.send({ t: 'load', media: video('M7lc1UVf-VE') });
  await alex.state((s) => s.hold, 'held');
  alex.send({ t: 'settings', startsAt: Date.now() + 3_600_000 });
  await alex.wait((m) => m.t === 'settings' && m.settings.startsAt, 'film time');
  const sam = await client(room, 'Sam');
  ok(sam.welcome.state.paused && !sam.welcome.state.hold, 'A film time counts more than "when you are in": the room stands still until then');
};

// Only a video somebody chooses waits; what follows by itself in a list does not.
const list = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  alex.send({ t: 'load', media: video('M7lc1UVf-VE') });
  const first = await alex.state((s) => s.item, 'first');
  alex.send({ t: 'enqueue', media: video('aqz-KE-bpKQ') });
  await alex.wait((m) => m.t === 'queue' && m.queue.length === 1, 'queued');
  alex.send({ t: 'expect' });
  alex.send({ t: 'next', from: first.state.item.id, end: true });
  const next = await alex.state((s) => s.item?.media.id === 'aqz-KE-bpKQ', 'next');
  ok(!next.state.paused && !next.state.hold, 'What follows by itself in a list does not wait');
};

// Nobody's player says that it has loaded, and the countdown is switched off: the friend holds nobody up.
const slow = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  alex.send({ t: 'expect' });
  alex.send({ t: 'load', media: video('M7lc1UVf-VE') });
  await alex.state((s) => s.hold, 'held');
  alex.send({ t: 'settings', countdown: false });
  await alex.wait((m) => m.t === 'settings' && m.settings.countdown === false, 'no countdown');
  const sam = await client(room, 'Sam');
  const left = ahead(sam.welcome.state);
  ok(!sam.welcome.state.paused && left > 1000 && left < 3200, `Without a countdown the friend gets a moment to load, no more (${left} ms)`);
};

const gone = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  alex.send({ t: 'expect' });
  alex.send({ t: 'load', media: video('M7lc1UVf-VE') });
  const held = await alex.state((s) => s.hold, 'held');
  const me = alex.welcome.members.find((m) => m.id === alex.welcome.you);
  ok(held.state.hold.pk !== undefined && held.state.hold.pk === me.pk, 'The reason carries the person, not only a name (two people can have the same)');
  alex.ws.close();
  let info;
  do info = await (await fetch(`${http}/api/rooms/${room}/info`)).json();
  while (info.online > 0);
  ok(info.waits === undefined, 'Nobody is there any more: the preview does not promise that the video starts');
};

await Promise.all([waiting(), nobody(), invitesAway(), minute(), filmTime(), list(), slow(), gone()]);
for (const ws of all) ws.close();
setTimeout(() => process.exit(0), 100);
