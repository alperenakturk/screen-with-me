// Card APP3, "away": a phone that is locked or shows another app. The person keeps their place (ten minutes with the
// connection closed, or as long as their voice connection stays open), but
//   1. never acts as host: the person there longest does, and gives the role back on return;
//   2. a room with only away people pauses like an empty one;
//   3. nobody waits for them (a stuck video, the start of a Short);
//   4. they do not run the Shorts feed;
//   5. the host can remove them although their connection is closed.
// The invite ticket (`/info`) still shows who is inviting while their phone shows the messaging app.
// A phone's old connection that ends late, a friend at the door, a full room and a dead connection must not break these.
// The parts that need the seat to run out or the idle pause run on a local lab server only (`away-fast`, `idle-fast`).
import { rawClient } from './raw-socket.mjs';
const base = process.argv[2] ?? 'ws://localhost:8787';
const http = base.replace(/^ws/, 'http');
const lab = process.env.LAB_SERVER === '1' && /^ws:\/\/(localhost|127\.0\.0\.1)/.test(base);
const AWAY = 4101;
const LEFT = 4100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const newRoom = (what) => `away${what}` + Math.random().toString(36).slice(2, 8);
const ok = (c, m, detail) => {
  if (!c) throw new Error('FAIL: ' + m + (detail === undefined ? '' : ' ' + JSON.stringify(detail)));
  console.log('ok  ' + m);
};
const all = [];
const cidOf = (name, room) => `away${name}${room}`.slice(0, 32);
const FIRST = new Set(['welcome', 'knock-wait']);
async function client(room, name, extra = {}) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  const seen = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    inbox.push(m);
    seen.push(m);
  });
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid: cidOf(name, room), ...extra })));
  const wait = async (pred, label, ms = 10_000) => {
    for (let i = 0; i < ms / 50; i++) {
      const idx = inbox.findIndex(pred);
      if (idx >= 0) return inbox.splice(idx, 1)[0];
      await sleep(50);
    }
    throw new Error(`timeout (${name}): ${label}; last: ${JSON.stringify(seen.slice(-4)).slice(0, 700)}`);
  };
  const closed = new Promise((r) => ws.addEventListener('close', (e) => r(e.code)));
  const c = { ws, wait, inbox, seen, closed, drain: () => inbox.splice(0).length, send: (m) => ws.send(JSON.stringify(m)), close: (code) => (ws.close(code), closed) };
  all.push(c);
  c.welcome = await wait((m) => FIRST.has(m.t) || (m.t === 'error' && ['kicked', 'room_full'].includes(m.code)), 'welcome');
  c.id = c.welcome.you;
  return c;
}
const row = (m, id) => m.members.find((x) => x.id === id);
const VIDEO = { kind: 'youtube', id: 'dQw4w9WgXcQ' };
const SHORT = { kind: 'youtube', id: 'aqz-KE-bpKQ', short: true };

/** 1 + 5: seats, the host role, removing (rooms side by side: each has one long wait). */
async function seats() {
  const room = newRoom('s');
  const alex = await client(room, 'Alex', { avatar: 'wizard' });
  const sam = await client(room, 'Sam');
  const max = await client(room, 'Max');
  sam.drain();
  max.drain();
  await alex.close(AWAY);
  const gone = await sam.wait((m) => m.t === 'members' && row(m, alex.id)?.away, 'Alex away');
  ok(row(gone, alex.id).owner === true && gone.hostId === sam.id && gone.members.length === 3, 'the host locked the phone: still in the list as away, the room still theirs, the person there longest acts as host', gone);
  ok(gone.members.every((m) => m.id === alex.id || (!m.away && !m.owner)), 'nobody else is marked');
  ok(!JSON.stringify(gone).includes(`awayAlex`), 'no browser id in the list');

  // The stand-in has the host's day-to-day powers, but not over the host.
  sam.send({ t: 'kick', id: alex.id });
  const refused = await sam.wait((m) => m.t === 'error', 'kick refused');
  ok(refused.code === 'not_host', 'whoever stands in cannot remove the away host');
  sam.send({ t: 'settings', lockQueue: true });
  await max.wait((m) => m.t === 'settings' && m.settings.lockQueue === true, 'lockQueue');
  ok(true, 'whoever stands in can change the room rules');
  sam.send({ t: 'make-host', id: alex.id });
  max.send({ t: 'kick', id: sam.id });
  ok((await max.wait((m) => m.t === 'error', 'guest')).code === 'not_host', 'an ordinary guest still cannot');

  // Past the reload seat (10 s) and past the 20 s after which a one-time room's host loses the role; someone new joins.
  sam.drain();
  await sleep(21_500); // wait-ok: the away host must still be there and still own the room after both old limits
  const eve = await client(room, 'Eve');
  ok(row(eve.welcome, alex.id)?.away && eve.welcome.hostId === sam.id, '21 s later a newcomer sees them away; the role did not move for good');
  sam.drain();
  const back = await client(room, 'Alex', { avatar: 'wizard', prev: alex.id });
  ok(back.id === alex.id && back.welcome.hostId === alex.id && back.welcome.owner === true && !row(back.welcome, alex.id).away, 'back: the same person, host again');
  const seen = await sam.wait((m) => m.t === 'members' && m.hostId === alex.id, 'the role is back');
  ok(!row(seen, alex.id).away && !row(seen, alex.id).owner, 'the others see them present');
  ok(!sam.seen.some((m) => m.t === 'members' && !row(m, alex.id) && sam.seen.indexOf(m) > sam.seen.indexOf(gone)), 'nobody ever saw them leave');

  // 5: the host removes an away guest.
  await max.close(AWAY);
  await back.wait((m) => m.t === 'members' && row(m, max.id)?.away, 'Max away');
  back.drain();
  back.send({ t: 'kick', id: max.id });
  const kicked = await back.wait((m) => m.t === 'kicked', 'kicked line');
  ok(kicked.who.id === max.id, 'the host removes an away guest');
  await back.wait((m) => m.t === 'members' && !row(m, max.id), 'Max out of the list');
  const bans = await back.wait((m) => m.t === 'bans' && m.bans.length === 1, 'removed list');
  ok(bans.bans[0].name === 'Max', 'they are in the list of removed people');
  const maxAgain = await client(room, 'Max', { prev: max.id });
  ok(maxAgain.welcome.code === 'kicked', 'and cannot come back');

  // "Leave" leaves at once, also for someone who said "away" first.
  sam.drain();
  back.send({ t: 'away', on: true });
  await sam.wait((m) => m.t === 'members' && row(m, alex.id)?.away, 'Alex says away');
  await back.close(LEFT);
  await sam.wait((m) => m.t === 'members' && !row(m, alex.id), 'Alex left', 3000);
  ok(true, 'a real leave leaves at once');
}

/** A lost connection after "away" keeps the seat like the closing word would (the word may never arrive). */
async function lostWord() {
  const room = newRoom('l');
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  sam.send({ t: 'away', on: true });
  await alex.wait((m) => m.t === 'members' && row(m, sam.id)?.away, 'Sam away');
  alex.drain();
  await sam.close(); // no code: like a dropped connection (1005)
  await sleep(12_000); // wait-ok: nothing may arrive: past the 10 s of an ordinary reload seat
  ok(!alex.inbox.some((m) => m.t === 'members' && !row(m, sam.id)), 'away, then the connection drops without the closing word: the seat still waits');
  // In voice today's rule stays: a dropped connection is held 10 s, then they have left.
  const max = await client(room, 'Max');
  max.send({ t: 'voice', on: true, mic: true });
  max.send({ t: 'away', on: true });
  const m1 = await alex.wait((m) => m.t === 'members' && row(m, max.id)?.away && row(m, max.id).voice, 'Max away in voice');
  ok(m1.hostId === alex.id, 'away in voice: still in voice');
  await max.close();
  await alex.wait((m) => m.t === 'members' && !row(m, max.id), 'Max gone', 13_000);
  ok(true, 'in voice a dropped connection still counts as leaving after 10 s');
}

/** 1, 3, 4 with an open connection (in voice). */
async function voice() {
  const room = newRoom('v');
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  const max = await client(room, 'Max');
  alex.send({ t: 'voice', on: true, mic: true });
  await sam.wait((m) => m.t === 'members' && row(m, alex.id)?.voice, 'Alex in voice');
  alex.send({ t: 'feed', feed: { kind: 'shorts', label: 'space', source: { kind: 'topic', q: 'space' }, paused: false } });
  const mine = await sam.wait((m) => m.t === 'feed' && m.feed, 'feed');
  ok(mine.feed.by === alex.id, 'Alex runs the Shorts feed');
  sam.drain();
  alex.drain();
  alex.send({ t: 'away', on: true });
  const m1 = await sam.wait((m) => m.t === 'members', 'Alex away');
  ok(row(m1, alex.id).away && row(m1, alex.id).voice?.mic === true && row(m1, alex.id).owner && m1.hostId === sam.id, 'locked in voice: away, still in voice, somebody else acts as host', m1);
  const handed = await sam.wait((m) => m.t === 'feed', 'feed handed on');
  ok(handed.feed.by === sam.id && handed.feed.label === 'space', 'the feed goes on with whoever acts as host');
  alex.send({ t: 'settings', lockQueue: true });
  ok((await alex.wait((m) => m.t === 'error', 'away host')).code === 'not_host', 'an away host does not act as host');
  sam.send({ t: 'make-host', id: alex.id });

  // 3: a stuck video. Max is stuck and the room waits; Max goes away: it plays on at once.
  sam.send({ t: 'load', media: VIDEO });
  await sam.wait((m) => m.t === 'state' && m.state.item?.media.id === VIDEO.id, 'loaded');
  await sleep(300);
  max.send({ t: 'ready', ready: false });
  await sam.wait((m) => m.t === 'waiting' && m.ids.includes(max.id), 'waiting for Max');
  const t0 = Date.now();
  max.send({ t: 'away', on: true });
  await sam.wait((m) => m.t === 'waiting' && m.ids.length === 0, 'no more waiting', 3000);
  ok(Date.now() - t0 < 2500, 'nobody waits for someone who went away: the room plays on at once');
  sam.drain();
  max.send({ t: 'ready', ready: false });
  alex.send({ t: 'ready', ready: false });
  await sleep(1200); // wait-ok: nothing may arrive: an away person's stuck video pauses nobody
  ok(!sam.inbox.some((m) => m.t === 'waiting' && m.ids.length), 'a stuck video of an away person pauses nobody');

  // 3: the start of a Short. Only Sam is there: ready means start, nobody else is waited for.
  sam.send({ t: 'load', media: SHORT });
  const lead = await sam.wait((m) => m.t === 'state' && m.state.item?.media.id === SHORT.id && !m.state.paused, 'Short');
  sam.send({ t: 'ready', ready: true, primed: lead.state.item.id });
  const start = await sam.wait((m) => m.t === 'state' && m.state.item?.id === lead.state.item.id, 'Short starts', 4000);
  ok(start.state.updatedAt < lead.state.updatedAt, 'a Short starts without waiting for the away players');

  // Back: present again, host again; the feed stays with Sam (they run it well).
  sam.drain();
  alex.send({ t: 'away', on: false });
  const m2 = await sam.wait((m) => m.t === 'members', 'Alex back');
  ok(!row(m2, alex.id).away && !row(m2, alex.id).owner && m2.hostId === alex.id, 'unlocked: present, host again');
  // A phone that changes networks while locked: the new connection says it is still away.
  await alex.close(1000);
  await sam.wait((m) => m.t === 'members', 'Alex reconnecting');
  sam.drain();
  const again = await client(room, 'Alex', { prev: alex.id, away: true });
  ok(again.id === alex.id && row(again.welcome, alex.id).away && again.welcome.hostId === sam.id, 'a connection opened while away is away from its first moment');
  await sleep(300);
  ok(!sam.inbox.some((m) => m.t === 'members' && m.hostId === alex.id), 'and never took the role back for a moment');
}

/** The invite ticket: who is inviting, with faces, behind a door nothing. */
async function ticket() {
  const room = newRoom('t');
  const info = async () => (await fetch(`${http}/api/rooms/${room}/info`)).json();
  const alex = await client(room, 'Alex', { avatar: 'wizard' });
  const sam = await client(room, 'Sam');
  const both = await info();
  ok(JSON.stringify(both.people) === '["Alex","Sam"]' && JSON.stringify(both.faces) === '["wizard",null]' && both.count === 2, 'the ticket has the faces beside the names', both);
  await sam.close(LEFT);
  await alex.close(AWAY);
  const invited = await info();
  ok(invited.people[0] === 'Alex' && invited.faces[0] === 'wizard' && invited.count === 1 && invited.online === 1, 'sending the link puts the app in the background: the ticket still shows who invites', invited);
  const back = await client(room, 'Alex', { avatar: 'wizard', prev: alex.id });
  back.send({ t: 'settings', knock: true });
  await back.wait((m) => m.t === 'settings' && m.settings.knock === true, 'knock on');
  const door = await info();
  ok(door.people.length === 0 && door.faces.length === 0 && door.count === 1, 'with "Ask before letting people in" neither names nor faces', door);
}

/** 4 by closing the connection (no voice), and the film rating: nobody waits for an away person's answer. */
async function feedAndRating() {
  const room = newRoom('f');
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  const max = await client(room, 'Max');
  sam.send({ t: 'feed', feed: { kind: 'shorts', label: 'space', source: { kind: 'topic', q: 'space' }, paused: false } });
  await alex.wait((m) => m.t === 'feed' && m.feed?.by === sam.id, 'Sam runs the feed');
  // A vote of someone away still counts (one of someone who left does not: fallback.mjs).
  alex.send({ t: 'load', media: VIDEO });
  await alex.wait((m) => m.t === 'state' && m.state.item?.media.id === VIDEO.id, 'loaded');
  alex.send({ t: 'enqueue', media: SHORT });
  const item = (await alex.wait((m) => m.t === 'queue' && m.queue.length === 1, 'queued')).queue[0].id;
  sam.send({ t: 'vote', id: item, up: true });
  await alex.wait((m) => m.t === 'queue' && m.queue[0]?.votes === 1, "Sam's vote");
  await sam.close(AWAY);
  max.send({ t: 'vote', id: item, up: true });
  await alex.wait((m) => m.t === 'queue' && m.queue[0]?.votes === 2, 'both votes');
  ok(true, "an away person's vote still counts");
  const handed = await alex.wait((m) => m.t === 'feed', 'feed handed on');
  ok(handed.feed.by === alex.id, 'the runner locks the phone (connection closed): the host runs the feed');
  max.send({ t: 'voice', on: true, mic: false });
  max.send({ t: 'away', on: true });
  await alex.wait((m) => m.t === 'members' && row(m, max.id)?.away, 'Max away in voice');
  alex.send({ t: 'rate-start' });
  const poll = (await alex.wait((m) => m.t === 'rate' && m.rate, 'poll')).rate;
  ok(poll.waiting === 1 && poll.people.some((p) => p.id === max.id), 'the film rating waits for the people who are there; the away one can still be picked', poll);
  alex.send({ t: 'rate-answer', id: poll.id, stars: 4 });
  await alex.wait((m) => m.t === 'rate' && m.rate?.results, 'results', 3000);
  ok(true, 'everyone who is there has answered: the results come out');
  for (const how of ['goes away', 'leaves']) {
    const eve = await client(room, 'Eve');
    alex.drain();
    alex.send({ t: 'rate-start' });
    const next = (await alex.wait((m) => m.t === 'rate' && m.rate && !m.rate.results, 'next poll')).rate;
    alex.send({ t: 'rate-answer', id: next.id, stars: 4 });
    await alex.wait((m) => m.t === 'rate' && m.rate?.answered === 1, 'one answer');
    if (how === 'leaves') await eve.close(LEFT);
    else eve.send({ t: 'away', on: true });
    await alex.wait((m) => m.t === 'rate' && m.rate?.results, `results after Eve ${how}`, 3000);
    ok(true, `the last one without an answer ${how}: the results come out`);
    if (how !== 'leaves') await eve.close(LEFT);
  }
}

/** The same words over the HTTP fallback (a network where WebSockets never open): the close request carries the code. */
async function overHttp() {
  const room = newRoom('h');
  const alex = await client(room, 'Alex');
  const at = (op, sid = '') => `${http}/api/rooms/${room}/ws?http=${op}${sid && `&sid=${sid}`}`;
  const join = async (name) => {
    const { sid } = await (await fetch(at('open'), { method: 'POST' })).json();
    await fetch(at('send', sid), { method: 'POST', body: JSON.stringify([JSON.stringify({ t: 'hello', v: 3, name, cid: cidOf(name, room) })]) });
    const m = await alex.wait((x) => x.t === 'members' && x.members.some((p) => p.name === name), `${name} in`);
    return { sid, id: m.members.find((p) => p.name === name).id };
  };
  const [sam, max, eve] = [await join('Sam'), await join('Max'), await join('Eve')];
  const close = (who, code) => fetch(at('close', who.sid) + (code ? `&code=${code}` : ''), { method: 'POST' });
  await close(sam, AWAY);
  await alex.wait((m) => m.t === 'members' && row(m, sam.id)?.away, 'Sam away over HTTP');
  ok(true, 'plain requests: "away" keeps the seat');
  await close(max, LEFT);
  await alex.wait((m) => m.t === 'members' && !row(m, max.id), 'Max left over HTTP', 3000);
  ok(true, 'plain requests: a real leave leaves at once');
  // A code nobody may give themselves (4003 = removed by the host) counts as an ordinary close: a reload's seat.
  alex.drain();
  await close(eve, 4003);
  await sleep(1500); // wait-ok: nothing may arrive: the seat is held 10 s
  ok(!alex.inbox.some((m) => m.t === 'members' && !row(m, eve.id)), 'plain requests: any other code is an ordinary close');
}

/** A burst of other commands must not cost the word "away" (or "back"): the phone says it once. */
async function afterBurst() {
  const room = newRoom('b');
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  for (let i = 0; i < 25; i++) alex.send({ t: 'ready', ready: true });
  alex.send({ t: 'away', on: true });
  await sam.wait((m) => m.t === 'members' && row(m, alex.id)?.away, 'away after a burst', 3000);
  for (let i = 0; i < 25; i++) alex.send({ t: 'ready', ready: true });
  alex.send({ t: 'away', on: false });
  await sam.wait((m) => m.t === 'members' && !row(m, alex.id)?.away, 'back after a burst', 3000);
  ok(true, 'after a burst of other commands "away" and "back" still count');
}

/** Local: Wi-Fi drops, the phone connects again and is locked; only then does the old connection end. */
async function lateEnd(how) {
  const room = newRoom('w');
  const old = await rawClient(base, room, { name: 'Alex', cid: cidOf('Alex', room) });
  const sam = await client(room, 'Sam');
  const alex = await client(room, 'Alex', { prev: old.id });
  ok(alex.id === old.id && alex.welcome.hostId === old.id, `(${how}) the phone changed networks: same person, still host`);
  await alex.close(AWAY);
  await sam.wait((m) => m.t === 'members' && row(m, alex.id)?.away, 'Alex away');
  sam.drain();
  if (how === 'drop') old.drop();
  else old.echo(4005);
  await sleep(21_500); // wait-ok: past the reload seat (10 s) and the 20 s after which a one-time room's host loses the role
  ok(!sam.inbox.some((m) => m.t === 'members' && !row(m, alex.id)?.away), `(${how}) the old connection ends late: the seat is untouched`);
  const eve = await client(room, 'Eve');
  const back = await client(room, 'Alex', { prev: alex.id });
  ok(row(eve.welcome, alex.id)?.away && back.welcome.owner && back.welcome.hostId === alex.id, `(${how}) and the room is still theirs`);
  old.drop();
}

/** Local: with every place taken, the away host's place stays theirs. */
async function fullRoom() {
  const room = newRoom('p');
  const alex = await client(room, 'Alex');
  const join = async (from, to) => {
    for (let i = from; i < to; i += 8) await Promise.all(Array.from({ length: Math.min(8, to - i) }, (_, k) => client(room, `P${i + k}`)));
  };
  await join(0, 40);
  await alex.close(AWAY);
  await join(40, 49);
  const extra = await client(room, 'Extra');
  ok(extra.welcome.code === 'room_full', '49 people and an away host: the room is full for a newcomer', extra.welcome.t);
  const back = await client(room, 'Alex', { prev: alex.id });
  ok(back.id === alex.id && back.welcome.owner === true && back.welcome.members.length === 50, 'the away host comes back to their place');
}

/** Lab: a friend waiting at the door is not somebody watching. */
async function atTheDoor(order) {
  const room = newRoom('d');
  const alex = await client(room, 'Alex');
  alex.send({ t: 'lab', op: 'idle-fast' });
  alex.send({ t: 'settings', knock: true });
  alex.send({ t: 'load', media: VIDEO });
  await alex.wait((m) => m.t === 'state' && m.state.item, 'loaded');
  alex.send({ t: 'seek', position: 40, at: Date.now() });
  alex.send({ t: 'play', position: 40, at: Date.now() });
  await alex.wait((m) => m.t === 'state' && !m.state.paused && Math.round(m.state.position) === 40, 'playing');
  if (order === 'before') await client(room, 'Sam');
  await alex.close(AWAY);
  if (order === 'after') await client(room, 'Sam');
  await sleep(6000); // wait-ok: twice the lab's 3 s grace: the room must have paused itself
  const s = (await client(room, 'Alex', { prev: alex.id })).welcome.state;
  ok(s.paused && s.idle && s.position < 42, `(lab) a friend knocks ${order} the only person locks the phone: the video still pauses where it was`, s);
}

/** Lab: an away phone in voice whose network died goes, also from a paused room (else the room would never be deleted). */
async function deadAway() {
  const room = newRoom('n');
  const alex = await client(room, 'Alex');
  const sam = await rawClient(base, room, { name: 'Sam', cid: cidOf('Sam', room) });
  const online = async () => (await (await fetch(`${http}/api/rooms/${room}/info`)).json()).count;
  alex.send({ t: 'lab', op: 'away-fast' });
  sam.send({ t: 'voice', on: true, mic: true });
  sam.send({ t: 'away', on: true });
  await alex.wait((m) => m.t === 'members' && row(m, sam.id)?.away, 'Sam away');
  await alex.close(LEFT);
  ok((await online()) === 1, '(lab) only an away phone in voice is left');
  await sleep(8000); // wait-ok: past the lab's 5 s of silence
  ok((await online()) === 0, '(lab) it has been silent for too long: it has left, also from a paused room');
  sam.drop();
}

/** Lab: the seat runs out; the host's 20 s start only then. */
async function seatEnds() {
  const room = newRoom('e');
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  alex.send({ t: 'lab', op: 'away-fast' });
  await sleep(200);
  await alex.close(AWAY);
  await sam.wait((m) => m.t === 'members' && row(m, alex.id)?.away, 'away');
  const left = await sam.wait((m) => m.t === 'members' && !row(m, alex.id), 'the seat ran out', 8000);
  ok(left.hostId === sam.id, '(lab) the seat ran out: they have left');
  await sleep(1500); // wait-ok: some of the 20 s the host has after the seat ended
  const back = await client(room, 'Alex', { prev: alex.id });
  ok(back.welcome.hostId === back.id, '(lab) the 20 s after which the role is lost start when the seat ends');
  await back.close(AWAY);
  await sam.wait((m) => m.t === 'members' && !row(m, back.id), 'the seat ran out again', 8000);
  await sleep(21_000); // wait-ok: past the 20 s: the role goes to Sam at the next join
  const late = await client(room, 'Alex', { prev: alex.id });
  ok(late.welcome.hostId === sam.id && !late.welcome.owner, '(lab) later than that a one-time room has a new host, as before');
}

/** Lab, 2: only away people: the video waits where the last present person left it. */
async function onlyAway() {
  const room = newRoom('o');
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  alex.send({ t: 'lab', op: 'idle-fast' });
  alex.send({ t: 'load', media: VIDEO });
  await alex.wait((m) => m.t === 'state' && m.state.item, 'loaded');
  alex.send({ t: 'seek', position: 40, at: Date.now() });
  alex.send({ t: 'play', position: 40, at: Date.now() });
  await alex.wait((m) => m.t === 'state' && !m.state.paused && Math.round(m.state.position) === 40, 'playing');
  sam.send({ t: 'voice', on: true, mic: true });
  sam.send({ t: 'away', on: true });
  await alex.wait((m) => m.t === 'members' && row(m, sam.id)?.away, 'Sam away');
  sam.drain();
  await sleep(4000); // wait-ok: longer than the lab's 3 s grace: one person is still there, so nothing may pause
  ok(!sam.inbox.some((m) => m.t === 'state' && m.state.paused), '(lab) one person away, one there: the video plays on');
  const left = Date.now();
  await alex.close(AWAY);
  const paused = await sam.wait((m) => m.t === 'state' && m.state.paused, 'idle pause', 9000);
  const place = paused.state.position;
  ok(paused.state.idle === true && place > 43 && place < 47, `(lab) only away people left: the room pauses itself where it was (${place.toFixed(1)} s), and the open connection hears it`, { place, after: Date.now() - left });
  await sleep(2500); // wait-ok: nothing may arrive: the pause happens once, the alarm does not run in circles
  ok(!sam.inbox.some((m) => m.t === 'state'), '(lab) once, not again and again');
  sam.send({ t: 'away', on: false });
  await sleep(300);
  sam.send({ t: 'play', position: place, at: Date.now() });
  const on = await sam.wait((m) => m.t === 'state' && !m.state.paused, 'play on');
  ok(!on.state.idle && Math.abs(on.state.position - place) < 1, '(lab) back: it plays on from there');
}

try {
  const parts = [seats(), lostWord(), voice(), ticket(), overHttp(), feedAndRating(), afterBurst(), ...(lab ? [seatEnds(), onlyAway(), lateEnd('drop'), lateEnd('echo'), fullRoom(), atTheDoor('before'), atTheDoor('after'), deadAway()] : [])];
  console.log(lab ? 'local lab server: with the parts that need the seat to run out' : 'not a lab server: without the parts that need the seat to run out');
  const failed = (await Promise.allSettled(parts)).filter((p) => p.status === 'rejected').map((p) => p.reason);
  if (failed.length) throw new AggregateError(failed, failed.map((e) => e.message).join('\n'));
  if (!lab) {
    const room = newRoom('x');
    const alex = await client(room, 'Alex');
    alex.send({ t: 'lab', op: 'away-fast' });
    ok((await alex.wait((m) => m.t === 'error', 'refused')).code === 'bad_message', "not a lab server: the lab's away op is refused");
  }
  console.log('✓ Away: the place is kept, the role comes back, nobody waits');
} finally {
  for (const c of all) c.ws.close();
}
process.exit(0);
