// QUOTA1a: the limits that keep one client from using up the Free Durable Object quotas.
// 1. The free keepalive: the room and a game table answer `{"t":"hb"}` with `{"t":"hb"}` (the runtime's auto-response;
//    the object isn't woken, so nothing else changes).
// 2. The message ceiling: a connection that sends 300 messages at once gets `flood` and is closed with 1008; the others
//    in the room carry on.
// 3. The per-address cap: one address can hold 12 connections in a room, the 13th gets `room_ip_full` (4012). CI's local
//    server runs unpaced (every test comes from one address), so this part runs against a normal server only.
const base = process.argv[2] ?? 'ws://localhost:8787';
const local = /localhost|127\.0\.0\.1/.test(base);
const unpaced = local && process.env.SWM_E2E_UNPACED === '1';
const room = 'quota' + Math.random().toString(36).slice(2, 8);
const V = Number(process.env.SWM_V ?? 3);
const KEEPALIVE = '{"t":"hb"}';
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function socket(path) {
  const ws = new WebSocket(`${base}${path}`);
  const inbox = [];
  const raw = [];
  let closed = null;
  ws.addEventListener('message', (e) => {
    raw.push(String(e.data));
    try {
      inbox.push(JSON.parse(e.data));
    } catch {
      // not JSON
    }
  });
  ws.addEventListener('close', (e) => (closed = e.code));
  const opened = new Promise((r) => ws.addEventListener('open', r, { once: true }));
  const wait = async (pred, label, ms = 8000) => {
    for (let i = 0; i < ms / 50; i++) {
      const idx = inbox.findIndex(pred);
      if (idx >= 0) return inbox.splice(idx, 1)[0];
      await sleep(50);
    }
    throw new Error('timeout ' + label);
  };
  return { ws, inbox, raw, wait, opened, closed: () => closed, send: (m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m)) };
}
const join = async (name, cid) => {
  const c = socket(`/api/rooms/${room}/ws`);
  await c.opened;
  c.send({ t: 'hello', v: V, name, cid });
  await c.wait((m) => m.t === 'welcome', `welcome ${name}`);
  return c;
};

// 1. The free keepalive, in the room and at a game table.
const alex = await join('Alex', 'quotaAlex00001');
alex.send(KEEPALIVE);
await sleep(600);
ok(alex.raw.includes(KEEPALIVE), 'the room answers the free keepalive');
alex.send({ t: 'game', kind: 'classics' });
const game = await alex.wait((m) => m.t === 'game' && m.game, 'table');
const table = socket(`/api/games/${game.game.id}/ws`);
await table.opened;
table.send({ t: 'hello', v: 2, game: 'xox', name: 'Alex', cid: 'quotaAlex00001', classics: true });
await table.wait((m) => m.t === 'state', 'table state');
table.send(KEEPALIVE);
await sleep(600);
ok(table.raw.includes(KEEPALIVE), 'a game table answers the free keepalive');
// Old pages' real ping still gets its clock answer.
alex.send({ t: 'ping', c: 123 });
const pong = await alex.wait((m) => m.t === 'pong', 'pong');
ok(pong.c === 123 && typeof pong.s === 'number', "an old page's ping still gets the clock answer");
table.ws.close();

// 2. The message ceiling.
const sam = await join('Sam', 'quotaSam000001');
for (let i = 0; i < 300; i++) sam.send({ t: 'ping', c: i });
const flood = await sam.wait((m) => m.t === 'error' && m.code === 'flood', 'flood');
for (let i = 0; i < 40 && sam.closed() === null; i++) await sleep(100);
ok(flood && sam.closed() === 1008, 'a connection that sends 300 at once gets "flood" and is closed with 1008');
alex.send({ t: 'chat', text: 'still here' });
await alex.wait((m) => m.t === 'chat' && m.message.text === 'still here', 'chat after flood');
ok(alex.closed() === null, 'the others in the room carry on');

// 3. The per-address cap.
if (unpaced) {
  console.log('    (CI local server runs unpaced: the per-address cap is checked on the live run)');
} else {
  const extra = [];
  // Alex is one; 11 more reach 12, the next is refused.
  for (let i = 0; i < 12; i++) {
    const s = socket(`/api/rooms/${room}/ws`);
    await s.opened;
    extra.push(s);
  }
  await sleep(800);
  const refused = extra.filter((s) => s.inbox.some((m) => m.t === 'error' && m.code === 'room_ip_full'));
  // A page sends its hello at once; the refused connection is closed on it.
  refused[0]?.send({ t: 'hello', v: V, name: 'Extra', cid: 'quotaExtra0001' });
  for (let i = 0; i < 50 && refused[0] && refused[0].closed() === null; i++) await sleep(100);
  ok(refused.length === 1 && refused[0].closed() === 4012 && refused[0] === extra[11], 'the 13th connection from one address gets "room_ip_full" (4012)');
  for (const s of extra) s.ws.close();
}
// 5. QUOTA2: the HTTP fallback counts in the same message ceiling: batches of 40 pings close it (1008). The bucket
//    refills 20 a second, so a slow live round trip can absorb a fixed count (0.9.97.112's first live run: 161
//    messages in five POSTs never flooded): keep sending until the session is closed, at most 12 batches (480
//    messages, more than the bucket can take back unless the sends spread over 18 s). The session is always closed
//    at the end, so a failure here never leaves an open lease behind for part 6 (or for this file's retry).
{
  const http = base.replace(/^ws/, 'http');
  const open = await (await fetch(`${http}/api/rooms/${room}/ws?http=open`, { method: 'POST' })).json();
  const at = (op) => `${http}/api/rooms/${room}/ws?http=${op}&sid=${open.sid}`;
  try {
    await fetch(at('send'), { method: 'POST', body: JSON.stringify([JSON.stringify({ t: 'hello', v: V, name: 'Robin', cid: 'quotaRobin0001' })]) });
    const pings = JSON.stringify(Array.from({ length: 40 }, (_, i) => JSON.stringify({ t: 'ping', c: i })));
    const started = Date.now();
    let batches = 0;
    while (batches < 12 && (await fetch(at('send'), { method: 'POST', body: pings })).status !== 410) batches++;
    const spent = Date.now() - started;
    let closed = null;
    let flood = false;
    for (let i = 0; i < 10 && closed === null; i++) {
      const r = await fetch(at('poll'));
      if (r.status === 410) closed = (await r.json()).code;
      else if (r.status === 200 && (await r.text()).includes('"flood"')) flood = true;
    }
    ok(flood && closed === 1008, `an HTTP-fallback session counts in the same ceiling: "flood", then closed with 1008 (${batches} batches of 40 in ${spent} ms)`);
  } finally {
    await fetch(at('close'), { method: 'POST' }).catch(() => {});
  }
}

// 6. QUOTA2: one address holds at most 12 HTTP-fallback sessions across all rooms (a paced server; CI's local one skips it).
if (!unpaced) {
  const http = base.replace(/^ws/, 'http');
  const sids = [];
  try {
    // Open until the address is full. The live shards run at the same time and can leave through one shared address,
    // so a game's own fallback session elsewhere may hold a place: the cap is checked as "never more than 12, and
    // full means refused", with at most 3 places allowed to be someone else's (the 16 Nov red run: 11 + 2 refused).
    let refused = 0;
    for (let i = 0; i < 13 && !refused; i++) {
      const r = await fetch(`${http}/api/rooms/${room}x${i}/ws?http=open`, { method: 'POST' });
      if (r.status === 429) refused++;
      else if (r.ok) sids.push([`${room}x${i}`, (await r.json()).sid]);
    }
    const elsewhere = 12 - sids.length;
    if (elsewhere > 0) console.log(`  (${elsewhere} of the address's 12 places were held elsewhere, e.g. a parallel shard)`);
    ok(refused === 1 && sids.length <= 12 && sids.length >= 9, `one address holds at most 12 HTTP-fallback sessions across rooms, then gets 429 (${sids.length} opened here, ${refused} refused)`);
    const more = await fetch(`${http}/api/rooms/${room}z/ws?http=open`, { method: 'POST' });
    if (more.ok) sids.push([`${room}z`, (await more.json()).sid]);
    ok(more.status === 429 || (elsewhere > 0 && more.ok), 'a full address stays full (another try in another room is refused too)');
    // Closing one gives its place back (a parallel shard may take a freed place first: a few tries).
    const [first, sid] = sids.shift();
    await fetch(`${http}/api/rooms/${first}/ws?http=close&sid=${sid}`, { method: 'POST' });
    let again;
    for (let i = 0; i < 3; i++) {
      again = await fetch(`${http}/api/rooms/${room}y${i}/ws?http=open`, { method: 'POST' });
      if (again.ok) {
        sids.push([`${room}y${i}`, (await again.json()).sid]);
        break;
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    ok(again.ok, 'a closed session gives its place back');
  } finally {
    // Also on a failure: the leases go back at once instead of after 45 s (the retry would count them).
    for (const [r, s] of sids) await fetch(`${http}/api/rooms/${r}/ws?http=close&sid=${s}`, { method: 'POST' }).catch(() => {});
  }
}

// 7. ERR1: a request that fails inside the Worker gets small JSON (503), never Cloudflare's HTML error page.
if (local && process.env.LAB_SERVER === '1') {
  const r = await fetch(`${base.replace(/^ws/, 'http')}/api/lab/fail`);
  const body = await r.text();
  ok(r.status === 503 && body === JSON.stringify({ error: 'unavailable' }) && !body.includes('lab: a failure'), 'a failing request gets {"error":"unavailable"} (503), no details');
}

// 4. IMG2: chat images run out (1 day in a one-time room): the lab server ages them at once; the message stays, a newcomer
//    gets no image data for it.
if (local && process.env.LAB_SERVER === '1') {
  const PIC = 'data:image/webp;base64,' + 'UklGRg'.repeat(2_000);
  alex.send({ t: 'chat', text: 'look', image: PIC });
  const shown = await alex.wait((m) => m.t === 'chat' && m.message.text === 'look', 'image chat');
  alex.send({ t: 'lab', op: 'age-images' });
  await sleep(500);
  const kim = await join('Kim', 'quotaKim000001');
  await sleep(800);
  const welcome = kim.raw.map((r) => JSON.parse(r)).find((m) => m.t === 'welcome');
  ok(welcome.chat.some((m) => m.id === shown.message.id) && !kim.inbox.some((m) => m.t === 'chat-image'), 'a chat image runs out: its message stays, its data is gone');
  kim.ws.close();
} else {
  console.log('    (image expiry is checked on a local lab server)');
}
// 8. LOAD1: a "ready" that changes nothing and a leave while nobody is waited for write no storage row (the lab meter
//    counts rows; quota.mjs runs alone, so the rooms' count is only this file's).
if (local && process.env.LAB_SERVER === '1') {
  const http = base.replace(/^ws/, 'http');
  const rows = async () => (await (await fetch(`${http}/api/lab/meter?reset=1`)).json()).room?.rows ?? 0;
  /**
   * The rows `act` writes. The meter counts every room of the server, and a room that has just emptied (an earlier file's
   * too) still writes a few rows some 10 s later: up to three tries, and the quietest counts. What `act` itself writes is
   * there every time.
   */
  const rowsOf = async (act) => {
    let least = Infinity;
    for (let i = 0; i < 3 && least; i++) {
      await rows();
      await act();
      least = Math.min(least, await rows());
    }
    return least;
  };
  const robin = await join('Robin', 'quotaRobin0001');
  await sleep(500); // wait-ok: the join's own writes land before the meter is read
  const readyRows = await rowsOf(async () => {
    for (let i = 0; i < 5; i++) robin.send({ t: 'ready', ready: true });
    robin.send({ t: 'ping', c: 1 });
    await robin.wait((m) => m.t === 'pong', 'pong after ready');
  });
  ok(readyRows === 0, `a "ready" that changes nothing writes no row (${readyRows})`);
  await rows();
  robin.ws.close();
  await alex.wait((m) => m.t === 'members' && !m.members.some((x) => x.name === 'Robin'), 'Robin gone', 15000);
  // Card QA27a: the leave holds the seat 10 s (one 'seats' row) and lets it go (one more); nothing else is written.
  const leaveRows = await rows();
  ok(leaveRows <= 2, `a person leaving while nobody is waited for writes only the held seat (${leaveRows} rows)`);

  // 9. Review 9 (S9-2): a look at a room nobody ever opened, and a fallback step with a made-up session, store nothing.
  const nobody = () => 'nobody' + Math.random().toString(36).slice(2, 8);
  let look, made;
  const lookRows = await rowsOf(async () => (look = await (await fetch(`${http}/api/rooms/${nobody()}/info`)).json()));
  ok(look.saved === false && look.count === 0 && lookRows === 0, `a look at a room nobody opened: "nobody here", and no row written (${lookRows})`);
  const madeRows = await rowsOf(async () => (made = (await fetch(`${http}/api/rooms/${nobody()}/ws?http=poll&sid=${'ab'.repeat(16)}`)).status));
  ok(made === 410 && madeRows === 0, `a made-up fallback session is unknown (${made}), and no row written (${madeRows})`);

  // 10. Review 9 (S9-4): the same setting again writes nothing and tells nobody else; the sender still gets an answer.
  const lee = await join('Lee', 'quotaLee000001');
  lee.send({ t: 'settings', autoNext: false });
  await alex.wait((m) => m.t === 'settings' && m.settings.autoNext === false, 'autoNext off');
  await lee.wait((m) => m.t === 'settings', 'own echo');
  ok(true, 'a guest turns "Play the next one by itself" off for everyone');
  await sleep(500); // wait-ok: the join's own writes land before the meter is read
  const sameRows = await rowsOf(async () => {
    for (let i = 0; i < 3; i++) lee.send({ t: 'settings', autoNext: false });
    await lee.wait((m) => m.t === 'settings', 'answer to a repeated setting');
    lee.send({ t: 'ping', c: 2 });
    await lee.wait((m) => m.t === 'pong', 'pong after the settings');
    alex.send({ t: 'ping', c: 3 });
    await alex.wait((m) => m.t === 'pong', 'pong for the other person');
  });
  ok(sameRows === 0, `the same setting again and again writes no row (${sameRows})`);
  ok(!alex.inbox.some((m) => m.t === 'settings'), 'and the others hear nothing of it');
  lee.ws.close();
} else {
  console.log('    (storage rows are checked on a local lab server)');
}
alex.ws.close();
process.exit(0);
