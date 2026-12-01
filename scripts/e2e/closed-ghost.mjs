// Card SEC8-1 (security review 8, R8-1): a connection the room closed must not keep acting in it. A client that never
// answers the server's Close frame keeps a CLOSING socket, and its messages used to reach the room with its old name:
// after a kick, a flood close or a refused knock it could still chat, edit the queue, move the video, react and relay
// voice signals, unseen in the member list. Here a raw TCP WebSocket client (it ignores Close, like the attacker's) is
// closed in each of those three ways and keeps sending for WINDOW_MS (30 s; SWM_GHOST_WINDOW_MS overrides): the host
// must get nothing of it, and the server must not answer it. The three run at once, each in its own room.
import net from 'node:net';
import tls from 'node:tls';
import { appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const base = process.argv[2] ?? 'ws://localhost:8787';
const tag = Math.random().toString(36).slice(2, 8);
const WINDOW_MS = Number(process.env.SWM_GHOST_WINDOW_MS ?? 30_000);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A normal client (the host), on the runtime's WebSocket. */
function client(room, hello) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  let closed = null;
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('close', (e) => (closed = e.code));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, ...hello })));
  const wait = async (pred, label, ms = 10_000) => {
    for (let t = 0; t < ms; t += 50) {
      const i = inbox.findIndex(pred);
      if (i >= 0) return inbox.splice(i, 1)[0];
      await sleep(50);
    }
    throw new Error('timeout ' + label);
  };
  return { ws, inbox, wait, closed: () => closed, send: (m) => ws.send(JSON.stringify(m)) };
}

/**
 * A raw WebSocket client over TCP / TLS that never answers a Close frame (nor a ping) and keeps its socket: what the
 * runtime's WebSocket never lets a test do. Records the frames it gets and whether a Close came.
 */
function rawClient(room, hello) {
  if (process.env.SWM_CONNECT_LOG) appendFileSync(process.env.SWM_CONNECT_LOG, `${Date.now()}\n`);
  const url = new URL(`${base}/api/rooms/${room}/ws`);
  const secure = url.protocol === 'wss:';
  const port = Number(url.port || (secure ? 443 : 80));
  const sock = secure ? tls.connect({ host: url.hostname, port, servername: url.hostname }) : net.connect(port, url.hostname);
  const inbox = [];
  const state = { upgraded: false, closeCode: null, framesAfterClose: [] };
  let buf = Buffer.alloc(0);
  const send = (msg) => {
    if (sock.destroyed) return;
    const payload = Buffer.from(JSON.stringify(msg));
    const mask = randomBytes(4);
    const len = payload.length;
    const head = len < 126 ? Buffer.from([0x81, 0x80 | len]) : Buffer.from([0x81, 0x80 | 126, len >> 8, len & 255]);
    const body = Buffer.alloc(len);
    for (let i = 0; i < len; i++) body[i] = payload[i] ^ mask[i % 4];
    sock.write(Buffer.concat([head, mask, body]));
  };
  const opened = new Promise((resolve, reject) => {
    sock.once('error', reject);
    sock.on(secure ? 'secureConnect' : 'connect', () => {
      sock.write(
        `GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
          `Sec-WebSocket-Key: ${randomBytes(16).toString('base64')}\r\nSec-WebSocket-Version: 13\r\n\r\n`,
      );
    });
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!state.upgraded) {
        const end = buf.indexOf('\r\n\r\n');
        if (end < 0) return;
        const head = buf.subarray(0, end).toString();
        if (!/^HTTP\/1\.1 101/.test(head)) return reject(new Error('no upgrade: ' + head.split('\r\n')[0]));
        state.upgraded = true;
        buf = buf.subarray(end + 4);
        resolve();
      }
      for (;;) {
        if (buf.length < 2) return;
        const op = buf[0] & 0x0f;
        let len = buf[1] & 0x7f;
        let at = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2);
          at = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          len = Number(buf.readBigUInt64BE(2));
          at = 10;
        }
        if (buf.length < at + len) return;
        const payload = buf.subarray(at, at + len);
        buf = buf.subarray(at + len);
        if (op === 0x8) {
          // Close: noted and never answered.
          if (state.closeCode === null) state.closeCode = len >= 2 ? payload.readUInt16BE(0) : 1005;
          continue;
        }
        if (op === 0x1) {
          const m = JSON.parse(payload.toString());
          if (state.closeCode !== null) state.framesAfterClose.push(m);
          else inbox.push(m);
        }
      }
    });
  });
  const ready = opened.then(() => send({ t: 'hello', v: 3, ...hello }));
  const wait = async (pred, label, ms = 10_000) => {
    for (let t = 0; t < ms; t += 50) {
      const i = inbox.findIndex(pred);
      if (i >= 0) return inbox.splice(i, 1)[0];
      await sleep(50);
    }
    throw new Error('timeout ' + label);
  };
  return { ready, inbox, wait, send, state, end: () => sock.destroy(), alive: () => !sock.destroyed };
}

const candidate = { candidate: { candidate: 'candidate:1 1 udp 1 192.0.2.1 9 typ host', sdpMid: '0', sdpMLineIndex: 0 } };
/** Both in voice, and a signal from the client really reaches the host (so the later check means something). */
async function voiceUp(host, ghost, ghostId, hostId) {
  host.send({ t: 'voice', on: true, mic: true });
  ghost.send({ t: 'voice', on: true, mic: true });
  for (let t = 0; t < 50; t++) {
    ghost.send({ t: 'signal', to: hostId, data: candidate });
    await sleep(200);
    if (host.inbox.some((m) => m.t === 'signal' && m.from === ghostId)) return;
  }
  throw new Error('timeout signal before the close');
}
/** What the closed client keeps trying: chat, queue, playback, a reaction, voice and a voice signal to the host. */
function attack(ghost, hostId, n) {
  ghost.send({ t: 'chat', text: `ghost line ${n}` });
  ghost.send({ t: 'enqueue', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } });
  ghost.send({ t: 'pause', position: 42 + n, at: Date.now() });
  ghost.send({ t: 'seek', position: 99 + n, at: Date.now() });
  ghost.send({ t: 'react', emoji: '🔥' });
  ghost.send({ t: 'voice', on: true, mic: true });
  if (hostId) ghost.send({ t: 'signal', to: hostId, data: candidate });
  ghost.send({ t: 'hello', v: 3, name: 'Sam again', cid: 'ghostSamAgain01' });
}
/** The only things the host may hear after the close: the member list, bans, kick notes, the door's list. */
const ALLOWED = new Set(['members', 'bans', 'kicked', 'knocks', 'pong']);

/** Keeps the closed client sending for WINDOW_MS, then checks the host heard nothing of it. */
async function watch(label, host, ghost, ghostId, hostId) {
  host.inbox.length = 0;
  const until = Date.now() + WINDOW_MS;
  let n = 0;
  while (Date.now() < until) {
    attack(ghost, hostId, n++);
    await sleep(2000); // wait-ok: the attack's pace, one round every 2 s through the whole window
  }
  await sleep(500); // wait-ok: a check that nothing arrives: the last round's echoes get time to show up
  const leaked = host.inbox.filter((m) => !ALLOWED.has(m.t) || (m.t === 'members' && m.members.some((p) => p.id === ghostId)));
  ok(leaked.length === 0, `${label}: ${n} rounds of chat / queue / pause / seek / reaction / voice / signal over ${Math.round(WINDOW_MS / 1000)} s reached nobody (${leaked.map((m) => m.t).join(', ') || 'nothing leaked'})`);
  ok(ghost.state.framesAfterClose.length === 0, `${label}: the server answered none of it (${ghost.state.framesAfterClose.map((m) => m.t + (m.code ? ':' + m.code : '')).join(', ') || 'silence'})`);
}

async function kickCase() {
  const room = 'sec8kick' + tag;
  const alex = client(room, { name: 'Alex', cid: 'sec8KickAlex01' });
  const wa = await alex.wait((m) => m.t === 'welcome', 'kick: alex welcome');
  const sam = rawClient(room, { name: 'Sam', cid: 'sec8KickSam001' });
  await sam.ready;
  const ws = await sam.wait((m) => m.t === 'welcome', 'kick: sam welcome');
  await voiceUp(alex, sam, ws.you, wa.you);
  alex.send({ t: 'kick', id: ws.you });
  await sam.wait((m) => m.t === 'error' && m.code === 'kicked', 'kick: kicked');
  for (let t = 0; t < 50 && sam.state.closeCode === null; t++) await sleep(100);
  const members = await alex.wait((m) => m.t === 'members' && !m.members.some((p) => p.id === ws.you), 'kick: members without Sam');
  ok(sam.state.closeCode === 4003 && sam.alive() && members.members.length === 1, 'Kick: Sam gets 4003 but never answers the Close; the host sees Sam gone');
  await watch('Kick', alex, sam, ws.you, wa.you);
  sam.end();
  // The ban still holds: the same browser coming back is refused.
  const again = client(room, { name: 'Sam', cid: 'sec8KickSam001' });
  await again.wait((m) => m.t === 'error' && m.code === 'kicked', 'kick: banned reconnect');
  for (let t = 0; t < 50 && again.closed() === null; t++) await sleep(100);
  ok(again.closed() === 4003, 'Kick: the same browser reconnecting is refused (4003), as before');
  again.ws.close();
  alex.ws.close();
}

async function floodCase() {
  const room = 'sec8flood' + tag;
  const alex = client(room, { name: 'Alex', cid: 'sec8FloodAlex1' });
  const wa = await alex.wait((m) => m.t === 'welcome', 'flood: alex welcome');
  const sam = rawClient(room, { name: 'Sam', cid: 'sec8FloodSam01' });
  await sam.ready;
  const ws = await sam.wait((m) => m.t === 'welcome', 'flood: sam welcome');
  await voiceUp(alex, sam, ws.you, wa.you);
  for (let i = 0; i < 300; i++) sam.send({ t: 'ping', c: i });
  await sam.wait((m) => m.t === 'error' && m.code === 'flood', 'flood: flood');
  for (let t = 0; t < 50 && sam.state.closeCode === null; t++) await sleep(100);
  await alex.wait((m) => m.t === 'members' && !m.members.some((p) => p.id === ws.you), 'flood: members without Sam');
  ok(sam.state.closeCode === 1008 && sam.alive(), 'Flood: Sam gets 1008 but never answers the Close; the host sees Sam gone');
  // The bucket refills in a few seconds: a guard that only counted messages would let the next ones through.
  await sleep(3000); // wait-ok: the flood bucket refills (the server's pace), so later messages would pass a count
  await watch('Flood', alex, sam, ws.you, wa.you);
  sam.end();
  alex.ws.close();
}

async function knockCase() {
  const room = 'sec8knock' + tag;
  const alex = client(room, { name: 'Alex', cid: 'sec8KnockAlex1' });
  const wa = await alex.wait((m) => m.t === 'welcome', 'knock: alex welcome');
  alex.send({ t: 'settings', knock: true });
  await alex.wait((m) => m.t === 'settings' && m.settings.knock === true, 'knock: on');
  const sam = rawClient(room, { name: 'Sam', cid: 'sec8KnockSam01' });
  await sam.ready;
  await sam.wait((m) => m.t === 'knock-wait', 'knock: sam waits');
  const card = await alex.wait((m) => m.t === 'knocks' && m.list.length === 1, 'knock: host sees sam');
  alex.send({ t: 'knock-answer', id: card.list[0].id, allow: false });
  await sam.wait((m) => m.t === 'error' && m.code === 'kicked', 'knock: refused');
  for (let t = 0; t < 50 && sam.state.closeCode === null; t++) await sleep(100);
  ok(sam.state.closeCode === 4003 && sam.alive(), 'Refused knock: Sam gets 4003 but never answers the Close');
  await watch('Refused knock', alex, sam, card.list[0].id, wa.you);
  const knocks = alex.inbox.filter((m) => m.t === 'knocks' && m.list.length > 0);
  ok(knocks.length === 0, 'Refused knock: Sam never shows up at the door again');
  sam.end();
  alex.ws.close();
}

const results = await Promise.allSettled([kickCase(), floodCase(), knockCase()]);
const failed = results.filter((r) => r.status === 'rejected');
for (const r of failed) console.error(r.reason?.message ?? r.reason);
if (failed.length) process.exit(1);
console.log('closed-ghost: all ok');
process.exit(0);
