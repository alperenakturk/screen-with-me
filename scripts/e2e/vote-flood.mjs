// Card SEC8-2 (security review 8, R8-2 / R8-11). (1) A vote that changes nothing writes nothing and sends nobody the
// queue (a full queue is ~239 KB; any guest could send 4 a second to everyone). (2) The film poll can't be stuffed by
// reconnecting with a new browser id: someone who was not in the room at the start answers once per address.
const base = process.argv[2] ?? 'ws://localhost:8787';
let room = 'sec8vote' + Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(hello) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, ...hello })));
  const wait = async (pred, label, ms = 10_000) => {
    for (let t = 0; t < ms; t += 50) {
      const i = inbox.findIndex(pred);
      if (i >= 0) return inbox.splice(i, 1)[0];
      await sleep(50);
    }
    throw new Error('timeout ' + label);
  };
  const send = (m) => ws.send(JSON.stringify(m));
  const close = () => new Promise((r) => (ws.readyState === WebSocket.CLOSED ? r() : (ws.addEventListener('close', () => r()), ws.close())));
  return { ws, inbox, wait, send, close };
}

// ---- (1) Votes ----
const alex = client({ name: 'Alex', cid: 'sec8VoteAlex01' });
await alex.wait((m) => m.t === 'welcome', 'alex welcome');
const sam = client({ name: 'Sam', cid: 'sec8VoteSam001' });
await sam.wait((m) => m.t === 'welcome', 'sam welcome');
alex.send({ t: 'enqueue', media: { kind: 'youtube', id: 'M7lc1UVf-VE' } });
alex.send({ t: 'enqueue', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' } });
alex.send({ t: 'enqueue', media: { kind: 'youtube', id: 'jNQXAC9IVRw' } });
// The first one starts playing; the other two wait in the queue.
const q = await sam.wait((m) => m.t === 'queue' && m.queue.length === 2, 'two queued');
const item = q.queue[1].id;
sam.inbox.length = 0;
alex.inbox.length = 0;
for (let i = 0; i < 6; i++) sam.send({ t: 'vote', id: item, up: true });
const first = await alex.wait((m) => m.t === 'queue', 'vote queue');
await sleep(1500); // wait-ok: a check that nothing more arrives: the five repeated votes must send nothing
ok(first.queue[0].id === item && first.queue[0].votes === 1 && alex.inbox.filter((m) => m.t === 'queue').length === 0, 'Six identical votes: the queue goes out once (1 vote, item moved up), the repeats send nothing');
sam.send({ t: 'vote', id: item, up: false });
const down = await alex.wait((m) => m.t === 'queue' && m.queue.every((x) => !x.votes), 'vote taken back');
ok(!!down, 'Taking the vote back still goes out (a real change)');

// ---- (2) Film poll ----
alex.send({ t: 'rate-start' });
const poll = (await sam.wait((m) => m.t === 'rate' && m.rate && !m.rate.results, 'poll')).rate;
ok(poll.waiting === 2, 'The poll waits for the 2 people here');
// Mallory reconnects three times with a new browser id each time and answers every time.
for (let i = 0; i < 3; i++) {
  const m = client({ name: 'Mallory', cid: `sec8Stuff${i}00000` });
  await m.wait((x) => x.t === 'welcome', 'mallory welcome');
  m.send({ t: 'rate-answer', id: poll.id, stars: 0.5 });
  if (i === 0) await alex.wait((x) => x.t === 'rate' && x.rate?.answered === 1, 'first late answer');
  else await sleep(600); // wait-ok: a check that nothing arrives: a refused answer sends nothing to wait for
  await m.close();
}
ok(!alex.inbox.some((x) => x.t === 'rate' && x.rate?.answered > 1), 'Three late answers from one address with new browser ids: only the first counts');
alex.send({ t: 'rate-answer', id: poll.id, stars: 4 });
sam.send({ t: 'rate-answer', id: poll.id, stars: 5 });
const done = await alex.wait((x) => x.t === 'rate' && x.rate?.results, 'results');
ok(done.rate.results.votes === 3, `The results count 3 answers (the 2 people here + 1 late), not 5 (${done.rate.results.votes})`);
// ---- (3) Queue edits from many connections (card SEC9-1) ----
// Every queue change sends everyone the whole queue. One person with four connections and four browser ids moves an
// item back and forth and toggles a vote as fast as each connection may (4 a second each) for 22 s. The room paces
// queue changes per person and per address: once the burst is used (a pasted list's worth), Alex gets about two queue
// messages a second, not one per connection's command (~7 a second before).
const queued = alex.inbox.filter((m) => m.t === 'queue').at(-1)?.queue ?? down.queue;
const ids = queued.map((x) => x.id);
const robins = [];
for (let i = 0; i < 4; i++) {
  const r = client({ name: 'Robin', cid: `sec9Robin${i}0000` });
  await r.wait((m) => m.t === 'welcome', 'robin welcome');
  robins.push(r);
}
await sleep(300); // wait-ok: the four joins' own messages settle before counting
const arrivals = [];
alex.ws.addEventListener('message', (e) => JSON.parse(e.data).t === 'queue' && arrivals.push(Date.now()));
const from = Date.now();
const until = from + 22_000;
for (let tick = 0; Date.now() < until; tick++) {
  for (const r of robins) {
    r.send(tick % 2 ? { t: 'move', id: ids[0], to: ids.length - 1 } : { t: 'move', id: ids[0], to: 0 });
    r.send({ t: 'vote', id: ids[ids.length - 1], up: tick % 2 === 0 });
  }
  await sleep(250); // wait-ok: the flood's own pace (each connection's own limit allows 4 a second)
}
await sleep(1500); // wait-ok: the last answers arrive
const late = arrivals.filter((at) => at >= until - 10_000).length;
// The flood ran (its burst reached Alex); after the burst at most about two a second (none is fine too: many of the
// late changes that get through change nothing, so nothing is sent).
ok(arrivals.length > late && late <= 26, `Four connections editing the queue, after the burst: ${late} queue messages reach Alex in 10 s (at most 26, paced per person and address; ${arrivals.length} in all)`);
const limited = robins.some((r) => r.inbox.some((m) => m.t === 'error' && m.code === 'rate_limited'));
ok(limited, 'The extra queue changes are refused as too fast');
for (const r of robins) await r.close();
await alex.close();
await sam.close();

// ---- (4) A pasted list still goes in whole (card SEC9-1) ----
// The site sends a pasted list or a playlist (up to 50) as one add every 300 ms: in a fresh room all 50 land and none is
// refused.
room = 'sec9paste' + Math.random().toString(36).slice(2, 8);
const kim = client({ name: 'Kim', cid: 'sec9PasteKim01' });
await kim.wait((m) => m.t === 'welcome', 'kim welcome');
const vids = Array.from({ length: 50 }, (_, i) => ('sec9paste' + String(i).padStart(2, '0')).slice(-11));
for (const id of vids) {
  kim.send({ t: 'enqueue', media: { kind: 'youtube', id } });
  await sleep(300); // wait-ok: the site's own pace for a pasted list (room.ts addMany / queuePlaylistItems)
}
const full = await kim.wait((m) => m.t === 'queue' && m.queue.length === 49, 'all 50 in (one playing, 49 queued)', 8000).catch(() => null);
ok(!!full && !kim.inbox.some((m) => m.t === 'error' && m.code === 'rate_limited'), 'A pasted list of 50 links goes in whole, none refused as too fast');
await kim.close();
console.log('vote-flood: all ok');
process.exit(0);
