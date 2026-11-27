// LOAD1: a big group opens one room's link at the same moment. Only `MAX_UNJOINED` (30) connections may wait for their
// hello at once (security L5), so the rest used to hear "The room is full" although the room holds 50. Now they get
// `join_busy` (never `room_full` while the room has places) and come back ~2 s later like the page does; everyone gets in.
// 45 connections from one address: only on CI's unpaced local server (live caps one address at 12 per room).
const base = process.argv[2] ?? 'ws://localhost:8787';
const unpaced = /localhost|127\.0\.0\.1/.test(base) && process.env.SWM_E2E_UNPACED === '1';
if (!unpaced) {
  console.log('    (the join burst is checked on the unpaced local server)');
  process.exit(0);
}
const V = Number(process.env.SWM_V ?? 3);
const room = 'burst' + Math.random().toString(36).slice(2, 8);
const PEOPLE = 45;
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};

const seen = { room_full: 0, join_busy: 0 };
/** One person: opens, says hello, and on `join_busy` closes and tries again after 2–3 s (as the room page does). */
function person(i, tries = 0) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
    ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: V, name: `Guest${i}`, cid: `burst${i}`.padEnd(14, '0') })));
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'welcome') resolve(ws);
      if (m.t === 'error' && m.code === 'room_full') {
        seen.room_full++;
        reject(new Error(`Guest${i} was told the room is full`));
      }
      if (m.t === 'error' && m.code === 'join_busy') {
        seen.join_busy++;
        ws.close();
        if (tries >= 5) return reject(new Error(`Guest${i}: still join_busy after 5 tries`));
        setTimeout(() => person(i, tries + 1).then(resolve, reject), 2000 + Math.random() * 1000); // wait-ok: the page's own retry delay
      }
    });
  });
}

const sockets = await Promise.all(Array.from({ length: PEOPLE }, (_, i) => person(i)));
ok(seen.room_full === 0, `${PEOPLE} people opening the link at once never hear "the room is full"`);
ok(sockets.length === PEOPLE, `all ${PEOPLE} get in (${seen.join_busy} were asked to wait a moment first)`);
for (const ws of sockets) ws.close();
process.exit(0);
