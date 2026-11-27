// LOAD1: "what happens if very many people use it". A load test against a LOCAL server only, never live: live runs on
// Cloudflare's Free plan (100k Worker requests / 100k DO requests / 100k rows written a day) and a load test there would
// take the real site down for the day. The script refuses any address that isn't localhost.
//
//   (cd apps/server && npx wrangler dev --port 8787 --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1)
//   node --experimental-transform-types scripts/load/run.mjs costs                 # what each action costs
//   node --experimental-transform-types scripts/load/run.mjs scale 50x4 [seconds]  # N rooms × M people
//   node --experimental-transform-types scripts/load/run.mjs scale 1x100 60 --fallback 0.1 --storm
//   node --experimental-transform-types scripts/load/run.mjs scale 20x4 300 --rate 0.25   # a calmer evening
//
// Every person is a real `RoomConnection` (the page's own client: hello, keepalive, pings, reconnects). `costs` runs each
// action alone in a quiet room and reads the lab meter (`/api/lab/meter`, `apps/server/src/meter.ts`) around it, so the
// numbers are "per action". `scale` runs a whole evening's traffic (see `TRAFFIC`) in many rooms at once and prints
// latency (send → the same event at another person), errors, the meter's totals per minute and the server process's CPU.
// The findings and the capacity they give are in docs/internal/research/load-test.md.
import { readFileSync, readdirSync } from 'node:fs';
import { RoomConnection } from '../../packages/shared/src/connection.ts';
import { ServerClock } from '../../packages/shared/src/clock.ts';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true;
};
const SITE = String(flag('site', 'http://localhost:8787')).replace(/\/$/, '');
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(SITE)) {
  console.error('LOAD1: load tests run only against a local server (localhost), never live.');
  process.exit(2);
}
const WS = SITE.replace(/^http/, 'ws');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rid = () => Math.random().toString(36).slice(2, 8);
const NAMES = ['Alex', 'Sam', 'Robin', 'Kim', 'Jo', 'Max', 'Lee', 'Ari', 'Noa', 'Eli'];

async function meter(reset = false) {
  const r = await fetch(`${SITE}/api/lab/meter${reset ? '?reset=1' : ''}`);
  if (!r.ok) throw new Error(`/api/lab/meter: ${r.status} (start wrangler dev with SWM_LAB_SERVER:1)`);
  return r.json();
}

/** Sums the meter's object kinds into one line (+ Worker requests). */
function total(read) {
  const t = { worker: 0, requests: 0, messages: 0, billed: 0, rows: 0, alarms: 0, read: 0, awakeMs: 0 };
  for (const [kind, c] of Object.entries(read)) {
    if (kind === 'worker') {
      for (const n of Object.values(c)) t.worker += n;
      continue;
    }
    t.requests += c.requests;
    t.messages += c.messages;
    t.rows += c.rows;
    t.alarms += c.alarms ?? 0;
    t.read += c.read ?? 0;
    t.awakeMs += c.awakeMs;
  }
  // Billed DO requests: HTTP and alarms 1:1, incoming WebSocket messages 20:1.
  t.billed = t.requests - t.messages + t.messages / 20;
  return t;
}

/** CPU seconds the local server's processes (workerd) used so far, from /proc (Linux). */
function serverCpu() {
  let ticks = 0;
  for (const pid of readdirSync('/proc').filter((p) => /^\d+$/.test(p))) {
    try {
      const cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8');
      if (!cmd.includes('workerd')) continue;
      const stat = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ');
      ticks += Number(stat[11]) + Number(stat[12]); // utime + stime
    } catch {
      // The process ended.
    }
  }
  return ticks / 100; // USER_HZ
}

// ---------------------------------------------------------------- people

const stats = { sent: 0, errors: new Map(), closes: new Map(), latency: new Map(), joined: 0, refused: 0 };
const bump = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
/** Sent actions waiting for their echo: key → send time. */
const pending = new Map();

function lat(kind, ms) {
  let list = stats.latency.get(kind);
  if (!list) stats.latency.set(kind, (list = []));
  list.push(ms);
}

function person(roomId, i, { fallback = false } = {}) {
  const welcome = Promise.withResolvers();
  const me = { id: null, roomId, name: NAMES[i % NAMES.length] + i, members: [], game: null, conn: null, welcome: welcome.promise, open: false };
  me.conn = new RoomConnection({
    serverUrl: SITE,
    roomId,
    name: me.name,
    cid: `ld${i}${roomId}`.padEnd(14, '0').slice(0, 24),
    clock: new ServerClock(),
    handover: false,
    onStatus: (s) => {
      me.open = s === 'open';
    },
    onMessage: (m) => {
      if (m.t === 'welcome') {
        me.id = m.you;
        stats.joined++;
        welcome.resolve(true);
      }
      if (m.t === 'members') me.members = m.members;
      if (m.t === 'error') {
        bump(stats.errors, m.code);
        if (m.code === 'room_full' || m.code === 'room_ip_full') {
          stats.refused++;
          welcome.resolve(false);
          // As the room page does (`apps/web/src/room.ts`): a full room is not knocked on again and again.
          me.conn.close();
        }
        // As the room page does: a join burst's "one moment" (`join_busy`) is tried again after 2–3 s, up to 5 times.
        if (m.code === 'join_busy') {
          me.conn.close();
          me.busyTries = (me.busyTries ?? 0) + 1;
          if (me.busyTries <= 5) setTimeout(() => me.conn.connect(), 2000 + Math.random() * 1000);
          else welcome.resolve(false);
        }
      }
      // Latency: the first person to see an action's echo closes it.
      const key =
        m.t === 'chat' ? `chat:${m.message?.text}` : m.t === 'reaction' ? `react:${m.by?.id}` : m.t === 'state' ? `state:${m.state?.position?.toFixed?.(3)}` : m.t === 'queue' ? `queue:${m.queue?.length}` : m.t === 'signal' ? `signal:${m.from}` : null;
      if (key && pending.has(key)) {
        const { at, kind } = pending.get(key);
        pending.delete(key);
        lat(kind, performance.now() - at);
      }
    },
  });
  if (fallback) me.conn.labForce('http');
  else me.conn.connect();
  return me;
}

function send(me, message, echoKey, kind) {
  if (echoKey) pending.set(echoKey, { at: performance.now(), kind });
  if (me.conn.send(message)) stats.sent++;
  else bump(stats.errors, 'not_open');
}

/** Opens a room of `n` people, spread over `spreadMs`; resolves when everyone got a welcome (or was refused). */
async function openRoom(n, { fallbackShare = 0, spreadMs = 0 } = {}) {
  const roomId = 'ld' + rid();
  const people = [];
  for (let i = 0; i < n; i++) {
    people.push(person(roomId, i, { fallback: Math.random() < fallbackShare }));
    if (spreadMs) await sleep(spreadMs / n);
  }
  await Promise.race([Promise.all(people.map((p) => p.welcome)), sleep(30_000)]);
  return { roomId, people, host: people[0], t: 0 };
}

// ---------------------------------------------------------------- traffic

/**
 * One evening, per person and per minute (from the do-load "busy" room and the owner's own evenings): a chat line every
 * 90 s, a reaction every 20 s; per room a play / pause / seek every 2 min, a queue add every 5 min, and voice for half
 * the rooms (each person's signalling: an offer / answer + a few candidates to each other person on joining voice).
 */
const TRAFFIC = { chatEveryS: 90, reactEveryS: 20, playbackEveryS: 120, queueEveryS: 300 };

let position = 0;
/** `--quiet`: everyone only watches (no chat, reactions, playback or queue after the start). */
const QUIET = Boolean(flag('quiet', false));
/** `--rate <factor>`: chat and reactions this many times as often as `TRAFFIC` (0.25 = a calmer evening). */
const RATE = Number(flag('rate', 1));
function tick(room, dtS) {
  if (QUIET) return;
  const live = room.people.filter((p) => p.id && p.open);
  if (!live.length) return;
  const pick = () => live[Math.floor(Math.random() * live.length)];
  const chance = (everyS) => Math.random() < (dtS * live.length * RATE) / everyS;
  if (chance(TRAFFIC.chatEveryS)) {
    const text = `line ${rid()}`;
    send(pick(), { t: 'chat', text }, `chat:${text}`, 'chat');
  }
  if (chance(TRAFFIC.reactEveryS)) {
    const p = pick();
    send(p, { t: 'react', emoji: '😂' }, `react:${p.id}`, 'react');
  }
  if (Math.random() < dtS / TRAFFIC.playbackEveryS) {
    position += 1.25;
    const op = ['play', 'pause', 'seek'][Math.floor(Math.random() * 3)];
    send(room.host, { t: op, position, at: Date.now() }, `state:${position.toFixed(3)}`, op);
  }
  if (Math.random() < dtS / TRAFFIC.queueEveryS) {
    room.queued = (room.queued ?? 0) + 1;
    send(room.host, { t: 'enqueue', media: { kind: 'test' }, title: `Clip ${rid()}` }, null, 'enqueue');
  }
}

/** Voice: everyone joins voice and sends an offer / answer and 4 candidates to each other person (a mesh). */
function voice(room) {
  const live = room.people.filter((p) => p.id);
  for (const p of live) {
    send(p, { t: 'voice', on: true, mic: true }, null, 'voice');
    for (const q of live) {
      if (q === p || !q.id) continue;
      send(p, { t: 'signal', to: q.id, data: { sdp: { type: 'offer', sdp: 'v=0 ' + 'x'.repeat(1500) } } }, `signal:${p.id}`, 'signal');
      for (let c = 0; c < 4; c++) send(p, { t: 'signal', to: q.id, data: { candidate: { candidate: 'candidate:1 1 udp 1 1.2.3.4 5 typ host', sdpMid: '0', sdpMLineIndex: 0 } } }, null, 'signal');
    }
  }
}

// ---------------------------------------------------------------- costs

async function measure(label, reps, fn, settleMs = 700) {
  await sleep(settleMs);
  await meter(true);
  const cpu0 = serverCpu();
  for (let i = 0; i < reps; i++) {
    await fn(i);
    await sleep(150);
  }
  await sleep(settleMs);
  const t = total(await meter(true));
  const cpu = serverCpu() - cpu0;
  const per = (v) => (v / reps).toFixed(2);
  console.log(
    `| ${label} | ${per(t.worker)} | ${per(t.requests)} | ${per(t.messages)} | ${per(t.billed)} | ${per(t.rows)} | ${per(t.alarms)} | ${per(t.read)} | ${((cpu / reps) * 1000).toFixed(1)} |`,
  );
  return t;
}

async function costs() {
  console.log('Per action, 4 people in the room (meter deltas / reps; CPU = local workerd ms per action, all processes):\n');
  console.log('| Action | Worker req | DO req | of them WS msg | DO billed | rows written | alarms set | rows read | server CPU ms |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  // Join: a new room each time (the first join wakes and loads the object), then a 2nd..4th person.
  const rooms = [];
  await measure('open a new room (1st person joins)', 5, async () => {
    const r = await openRoom(1);
    rooms.push(r);
  });
  const room = rooms[0];
  await measure('another person joins', 3, async (i) => {
    const p = person(room.roomId, 10 + i);
    room.people.push(p);
    await p.welcome;
  });
  const [a, b] = room.people;
  await measure('load a video (host)', 3, async () => send(a, { t: 'load', media: { kind: 'test' }, title: 'Clip' }));
  for (const op of ['play', 'pause', 'seek']) {
    await measure(op, 10, async (i) => send(a, { t: op, position: 10 + i, at: Date.now() }));
  }
  await measure('ready: true when already ready', 10, async (i) => send(room.people[i % room.people.length], { t: 'ready', ready: true }));
  await measure('ready: false then true (buffering)', 4, async (i) => {
    send(room.people[i % room.people.length], { t: 'ready', ready: false });
    await sleep(200);
    send(room.people[i % room.people.length], { t: 'ready', ready: true });
  });
  await measure('chat line', 10, async (i) => send(b, { t: 'chat', text: `hello ${i}` }));
  await measure('reaction', 10, async () => send(b, { t: 'react', emoji: '😂' }));
  await measure('queue add', 5, async () => send(b, { t: 'enqueue', media: { kind: 'test' }, title: `Clip ${rid()}` }));
  await measure('ping (clock sample)', 10, async () => send(b, { t: 'ping', c: Date.now() }));
  await measure('voice on + off', 3, async () => {
    send(b, { t: 'voice', on: true, mic: true });
    await sleep(100);
    send(b, { t: 'voice', on: false });
  });
  await measure('voice signal (one offer / candidate)', 20, async () => send(a, { t: 'signal', to: b.id ?? 'x', data: { candidate: { candidate: 'candidate:1 1 udp 1 1.2.3.4 5 typ host', sdpMid: '0', sdpMLineIndex: 0 } } }));
  await measure('rename', 3, async (i) => send(b, { t: 'rename', name: `Sam${i}` }));
  await measure('pin', 3, async (i) => send(b, { t: 'pin', note: `pin ${i}` }));
  await measure('person leaves', 3, async (i) => room.people[room.people.length - 1 - i].conn.close());
  // A game table: open one, two players connect and play a few moves.
  let gameId = null;
  await measure('open a Classics table', 1, async () => {
    send(a, { t: 'game', kind: 'classics' });
    for (let i = 0; i < 30 && !gameId; i++) await sleep(100);
  });
  const sockets = [];
  if (!gameId) gameId = await new Promise((resolve) => {
    const probe = person(room.roomId, 30);
    const orig = probe.conn.options.onMessage;
    probe.conn.options.onMessage = (m) => {
      orig(m);
      const g = m.game ?? m.tables?.[0];
      if (g?.id) resolve(g.id);
    };
    setTimeout(() => resolve(null), 5000);
  });
  if (gameId) {
    await measure('player opens the table socket', 2, async (i) => {
      const ws = new WebSocket(`${WS}/api/games/${gameId}/ws`);
      sockets.push(ws);
      await new Promise((r) => ws.addEventListener('open', r));
      ws.send(JSON.stringify({ t: 'hello', v: 2, game: 'xox', name: `P${i}`, cid: `ldg${i}${rid()}`.padEnd(14, '0'), classics: true }));
      await sleep(300);
    });
    let cell = 0;
    await measure('game move', 6, async (i) => sockets[i % 2].send(JSON.stringify({ t: 'move', cell: cell++ })));
  } else console.log('| (no game table id seen: skipped) |');
  // HTTP fallback: one person on polls, idle for 30 s (what the polls alone cost).
  const fb = person(room.roomId, 40, { fallback: true });
  await fb.welcome;
  await sleep(20_000); // past the pings and the first poll that follow an open: the steady state
  await measure('fallback person idle, per 60 s (+ the room\'s WebSocket people)', 1, () => sleep(60_000), 300);
  fb.conn.close();
  await measure('only WebSocket people idle, per 60 s', 1, () => sleep(60_000), 300);
  for (const s of sockets) s.close();
  for (const r of rooms) for (const p of r.people) p.conn.close();
}

// ---------------------------------------------------------------- scale

function pct(list, p) {
  if (!list.length) return '-';
  const s = [...list].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))].toFixed(0);
}

async function scale(shape, seconds) {
  const [N, M] = shape.split('x').map(Number);
  const fallbackShare = Number(flag('fallback', 0));
  const storm = flag('storm', false);
  const voiceShare = Number(flag('voice', 0.5));
  console.log(`scale ${N} rooms × ${M} people, ${seconds} s${fallbackShare ? `, ${fallbackShare * 100}% on the HTTP fallback` : ''}${storm ? ', reconnect storm half way' : ''}`);
  const t0 = performance.now();
  await meter(true);
  const cpu0 = serverCpu();
  const rooms = [];
  // Rooms open in waves of 25 (an evening doesn't start in one millisecond; 25 is still a burst).
  for (let i = 0; i < N; i += 25) rooms.push(...(await Promise.all(Array.from({ length: Math.min(25, N - i) }, () => openRoom(M, { fallbackShare })))));
  const joinS = (performance.now() - t0) / 1000;
  const joinMeter = total(await meter(true));
  const joinCpu = serverCpu() - cpu0;
  console.log(`joined ${stats.joined} of ${N * M} in ${joinS.toFixed(1)} s (refused ${stats.refused}); join cost: ${joinMeter.worker} Worker req, ${joinMeter.requests} DO req, ${joinMeter.rows} rows written, ${joinMeter.read} read, ${joinCpu.toFixed(1)} s CPU`);
  for (const r of rooms) {
    r.host.conn.send({ t: 'load', media: { kind: 'test' }, title: 'Clip' });
    if (Math.random() < voiceShare) voice(r);
  }
  const cpu1 = serverCpu();
  const start = performance.now();
  const dt = 1;
  let stormed = false;
  while (performance.now() - start < seconds * 1000) {
    await sleep(dt * 1000);
    for (const r of rooms) tick(r, dt);
    if (storm && !stormed && performance.now() - start > (seconds * 1000) / 2) {
      stormed = true;
      // Everyone's network drops at once (a Wi-Fi router restarting under a whole dorm): all reconnect.
      for (const r of rooms) for (const p of r.people) p.conn.labDrop(0);
      console.log('  storm: every connection dropped');
    }
  }
  const runS = (performance.now() - start) / 1000;
  const cpu = serverCpu() - cpu1;
  const t = total(await meter(true));
  const perMin = (v) => ((v / runS) * 60).toFixed(0);
  console.log(`\nper minute over ${runS.toFixed(0)} s, all ${N} rooms: ${perMin(t.worker)} Worker req, ${perMin(t.requests)} DO req (${perMin(t.messages)} WS msg, ≈ ${perMin(t.billed)} billed), ${perMin(t.rows)} rows written, ${perMin(t.alarms)} alarms, ${perMin(t.read)} rows read, ${perMin(t.awakeMs / 1000)} s awake`);
  console.log(`per room-hour: ${((t.billed / runS) * 3600 / N).toFixed(0)} billed DO req, ${((t.rows / runS) * 3600 / N).toFixed(0)} rows written, ${((t.worker / runS) * 3600 / N).toFixed(1)} Worker req, ${((t.awakeMs / 1000 / runS) * 3600 / N / 3600 * 0.125 * 3600).toFixed(0)} GB-s`);
  console.log(`server CPU: ${cpu.toFixed(1)} s over ${runS.toFixed(0)} s = ${((cpu / runS) * 100).toFixed(0)}% of one core; ${((cpu * 1000) / Math.max(1, t.requests)).toFixed(2)} ms per DO request`);
  console.log(`sent ${stats.sent} actions; unanswered ${pending.size}`);
  console.log('latency ms (send → first other person sees it): ' + [...stats.latency].map(([k, l]) => `${k} p50 ${pct(l, 50)} p95 ${pct(l, 95)} p99 ${pct(l, 99)} (n=${l.length})`).join(' · '));
  console.log('errors: ' + ([...stats.errors].map(([k, n]) => `${k} ${n}`).join(', ') || 'none'));
  for (const r of rooms) for (const p of r.people) p.conn.close();
}

const mode = args[0] ?? 'costs';
if (mode === 'costs') await costs();
else if (mode === 'scale') await scale(args[1] ?? '50x4', Number(args[2] ?? 60));
else {
  console.error('usage: run.mjs costs | scale NxM [seconds] [--fallback share] [--voice share] [--storm]');
  process.exit(2);
}
await sleep(500);
process.exit(0);
