// Card P-LEGAL-D (LEGAL2 review §3): a deletion request is answered at once. `POST /api/admin/wipe/<room>` with the
// Worker secret (header X-Wipe-Token) deletes a saved room now: its people are closed, its name, chat and saved state
// are gone, and a newcomer finds an empty room. Without the secret, or with a wrong one, nothing happens (403).
// The local CI server has a throwaway WIPE_TOKEN (passed to this file as env WIPE_TOKEN); live never gives the test
// one, so there only the refusals are checked.
const base = process.argv[2] ?? 'ws://localhost:8787';
const http = base.replace(/^ws/, 'http');
const room = 'wipe' + Math.random().toString(36).slice(2, 8);
const TOKEN = process.env.WIPE_TOKEN ?? '';
/** A local lab server (as in CI): the host's Test Lab may show the recap at once, to check the wipe forgets a running show. */
const LAB = process.env.LAB_SERVER === '1' && /^ws:\/\/(localhost|127\.0\.0\.1)/.test(base);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(hello) {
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
const wipe = (token) => fetch(`${http}/api/admin/wipe/${room}`, { method: 'POST', headers: token === undefined ? {} : { 'X-Wipe-Token': token } });
const info = async () => (await fetch(`${http}/api/rooms/${room}/info`)).json();

const alex = client({ name: 'Alex', cid: 'wipeAlex000001' });
await alex.wait((m) => m.t === 'welcome', 'welcome');
alex.send({ t: 'settings', saved: true, name: 'Movie club' });
await alex.wait((m) => m.t === 'settings' && m.settings.saved === true, 'saved');
alex.send({ t: 'chat', text: 'something to forget' });
await alex.wait((m) => m.t === 'chat', 'chat');
const before = await info();
ok(before.saved === true && before.name === 'Movie club' && before.online === 1, 'A saved room with a name and a chat line');

ok((await wipe(undefined)).status === 403, 'Without the key the wipe is refused (403)');
ok((await wipe('x'.repeat(40))).status === 403, 'With a wrong key the wipe is refused (403)');
ok((await info()).saved === true, 'and the room is untouched');
ok((await fetch(`${http}/api/admin/wipe/${room}`)).status !== 200, 'A GET never wipes');

if (!TOKEN) {
  console.log('(no WIPE_TOKEN here: the wipe itself is checked on the local CI server)');
  alex.ws.close();
} else {
  // SEC9-3 (review 9): a recap show running at the time of the wipe (its names and stats live in memory too).
  let showing = false;
  if (LAB) {
    alex.send({ t: 'recap-show', lab: true });
    showing = !!(await alex.wait((m) => m.t === 'recap-show', 'recap show').catch(() => null));
    ok(showing, 'The host shows the recap (Test Lab, at once)');
  }
  const res = await wipe(TOKEN);
  const body = await res.json();
  ok(res.status === 200 && body.wiped === true && body.closed >= 1, `With the key the room is deleted now (${body.closed} connection closed)`);
  for (let t = 0; t < 50 && alex.closed() === null; t++) await sleep(100);
  ok(alex.closed() === 4014, `The people in it are closed (4014 room_deleted, got ${alex.closed()})`);
  const after = await info();
  ok(after.saved === false && after.name === null && after.online === 0 && after.people.length === 0, 'Its info: not saved, no name, nobody in');
  const sam = client({ name: 'Sam', cid: 'wipeSam0000001' });
  const welcome = await sam.wait((m) => m.t === 'welcome', 'sam welcome');
  const chat = sam.inbox.filter((m) => m.t === 'chat').length + (welcome.chat?.length ?? 0);
  ok(chat === 0 && welcome.settings?.saved !== true && !welcome.settings?.name, 'A newcomer finds an empty room: no chat, not saved, no name');
  if (showing) ok(!welcome.recapShow && !sam.inbox.some((m) => m.t === 'recap-show'), 'SEC9-3: the recap show running before the wipe is gone too (no names or stats of the deleted session)');
  sam.ws.close();
}
console.log('room-wipe: all ok');
process.exit(0);
