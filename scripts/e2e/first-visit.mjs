// Card APP18: "first time here". A saved room remembers which browsers and phones have been in it (a scrambled code and
// when it first came). On a later evening whoever it has never seen is marked, in the member list and at the door; whoever
// comes back is not, whatever name they use.
//   - Everywhere: on a room's first evening nobody is marked, and the member list carries nothing the room remembers.
//   - (lab server) A day later (`known-past`).
const base = process.argv[2] ?? 'ws://localhost:8787';
const lab = process.env.LAB_SERVER === '1' && /^ws:\/\/(localhost|127\.0\.0\.1)/.test(base);
const room = 'first' + Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(name, cid) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid })));
  const wait = async (pred, label, ms = 10000) => {
    for (let t = 0; t < ms; t += 100) {
      const i = inbox.findIndex(pred);
      if (i >= 0) return inbox.splice(i, 1)[0];
      await sleep(100);
    }
    throw new Error('timeout ' + label);
  };
  const closed = new Promise((r) => ws.addEventListener('close', r));
  return { ws, inbox, wait, send: (m) => ws.send(JSON.stringify(m)), /** Gone for good (4000): after a plain close the room keeps the seat for 10 s, as for a reload. */ close: () => (ws.close(4000), closed) };
}
const there = (name) => (m) => m.t === 'members' && m.members.some((x) => x.name === name);
const markOf = (m, name) => m.members.find((x) => x.name === name).first;

const host = client('Alex', 'firstHostAlex1');
await host.wait((m) => m.t === 'welcome', 'host welcome');
host.send({ t: 'settings', saved: true });
await host.wait((m) => m.t === 'settings' && m.settings.saved === true, 'saved');
let sam = client('Sam', 'firstSam000001');
let list = await host.wait(there('Sam'), 'sam here');
ok(list.members.every((m) => m.first === undefined), "On a room's first evening nobody is new");
await sam.close();
await host.wait((m) => m.t === 'members' && !m.members.some((x) => x.name === 'Sam'), 'sam gone');

if (lab) {
  host.send({ t: 'lab', op: 'known-past' });
  // An older list with the first Sam in it may still be there.
  host.inbox.length = 0;
  sam = client('Sammy', 'firstSam000001');
  list = await host.wait(there('Sammy'), 'sam again');
  ok(markOf(list, 'Sammy') === undefined, 'Whoever was here before is not new, under another name either');
  const other = client('Sam', 'firstOther0001');
  list = await host.wait(there('Sam'), 'the other sam');
  ok(markOf(list, 'Sam') === true && markOf(list, 'Alex') === undefined && markOf(list, 'Sammy') === undefined, 'A day later a "Sam" on a phone the room has never seen is');
  ok((await other.wait((m) => m.t === 'welcome', 'other welcome')).members.find((m) => m.name === 'Sam').first === true, 'They see it themselves too');
  await other.close();
  const again = client('Sam', 'firstOther0001');
  await sleep(300);
  list = await host.wait((m) => there('Sam')(m) && m.members.some((x) => x.name === 'Sam' && x.first), 'after a reload');
  ok(true, 'A reload on the same evening changes nothing');
  await again.close();

  // At the door the host sees it before anybody is let in.
  host.send({ t: 'settings', knock: true });
  await host.wait((m) => m.t === 'settings' && m.settings.knock === true, 'knock on');
  const max = client('Max', 'firstMax000001');
  let door = await host.wait((m) => m.t === 'knocks' && m.list.length === 1, 'max at the door');
  ok(door.list[0].first === true, 'At the door too');
  host.send({ t: 'knock-answer', id: door.list[0].id, allow: true });
  await max.wait((m) => m.t === 'welcome', 'max in');
  list = await host.wait(there('Max'), 'max here');
  ok(markOf(list, 'Max') === true, 'And once they are in');
  host.send({ t: 'settings', saved: false });
  await host.wait((m) => m.t === 'settings' && !m.settings.saved, 'not saved');
  const robin = client('Robin', 'firstRobin0001');
  door = await host.wait((m) => m.t === 'knocks' && m.list.some((x) => x.name === 'Robin'), 'robin at the door');
  ok(door.list.find((x) => x.name === 'Robin').first === undefined, 'A room that is not kept says nothing about it');
  for (const c of [max, robin]) c.ws.close();
}
ok(!JSON.stringify(list).includes('first0') && !JSON.stringify(list).includes('firstSam'), 'No browser id in what the others get');
for (const c of [host, sam]) c.ws.close();
setTimeout(() => process.exit(0), 100);
