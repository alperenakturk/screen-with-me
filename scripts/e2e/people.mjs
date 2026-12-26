// Owner's test round 1, R11: people are told apart by the server's opaque per-room person key (`pk`, from the
// browser id), not by name + avatar. Two browsers with the same name and avatar are two people; one browser's two tabs
// are one; the key never is the browser id and differs between rooms.
const base = process.argv[2] ?? 'ws://localhost:8787';
const room = 'people' + Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(hello, where = room) {
  const ws = new WebSocket(`${base}/api/rooms/${where}/ws`);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, ...hello })));
  const wait = async (pred, label, ms = 10000) => {
    for (let t = 0; t < ms; t += 100) {
      const i = inbox.findIndex(pred);
      if (i >= 0) return inbox.splice(i, 1)[0];
      await sleep(100);
    }
    throw new Error('timeout ' + label);
  };
  return { ws, inbox, wait };
}
const same = { name: 'Alex', avatar: 'wizard' };
const first = client({ ...same, cid: 'peopleAlexA001' });
await first.wait((m) => m.t === 'welcome', 'welcome first');
const twin = client({ ...same, cid: 'peopleAlexB002' });
await twin.wait((m) => m.t === 'welcome', 'welcome twin');
const tab = client({ ...same, cid: 'peopleAlexA001' });
await tab.wait((m) => m.t === 'welcome', 'welcome tab');
const list = await first.wait((m) => m.t === 'members' && m.members.length === 3, 'three connections');
const keys = list.members.map((m) => m.pk);
ok(keys.every((k) => typeof k === 'string' && /^[0-9a-f]{16}$/.test(k)), 'Every member has an opaque person key');
ok(new Set(keys).size === 2, 'Two browsers with the same name and avatar are two people; the same browser\'s two tabs are one');
// Card APP12: everybody's name has a colour, the same for the whole room.
const tints = list.members.map((m) => m.tint);
const tintOf = (key) => list.members.find((m) => m.pk === key).tint;
ok(tints.every((n) => Number.isInteger(n) && n >= 0 && n < 8), 'Every member has a colour');
ok(new Set(keys).size === new Set(tints).size && list.members.every((m) => m.tint === tintOf(m.pk)), 'Two people have two colours, one person has one in every tab');
const third = client({ name: 'Robin', cid: 'peopleRobinC3' });
const wThird = await third.wait((m) => m.t === 'welcome', 'welcome third');
const robin = wThird.members.find((m) => m.id === wThird.you);
ok(!tints.includes(robin.tint) && wThird.members.filter((m) => m.pk !== robin.pk).every((m) => m.tint === tintOf(m.pk)), 'A newcomer gets a colour nobody here has and sees the same colours');
const twinKey = keys.find((k) => list.members.filter((m) => m.pk === k).length === 1);
// A code of our own: after an ordinary close the room keeps the seat for ten seconds, as for a reloaded page.
twin.ws.close(4000);
const less = await third.wait((m) => m.t === 'members' && !m.members.some((x) => x.pk === twinKey), 'the twin left');
ok(less.members.every((m) => m.tint === (m.pk === robin.pk ? robin.tint : tintOf(m.pk))), 'Nobody changes colour when somebody leaves');
const back = client({ ...same, cid: 'peopleAlexB002' });
const wBack = await back.wait((m) => m.t === 'welcome', 'welcome back');
ok(wBack.members.find((m) => m.id === wBack.you).tint === tintOf(twinKey), 'Whoever comes back has their colour again');
third.ws.send(JSON.stringify({ t: 'rename', name: 'Robin B' }));
const renamed = await back.wait((m) => m.t === 'members' && m.members.some((x) => x.name === 'Robin B'), 'renamed');
ok(renamed.members.find((m) => m.name === 'Robin B').tint === robin.tint, 'A new name keeps the colour');
third.ws.send(JSON.stringify({ t: 'chat', text: 'hello' }));
const line = await back.wait((m) => m.t === 'chat', 'a line');
ok(line.message.by.tint === robin.tint, 'A line of the chat carries the colour');

ok(!JSON.stringify(list).includes('peopleAlex'), 'The browser ids never reach other clients');

const elsewhere = 'people' + Math.random().toString(36).slice(2, 8);
const away = client({ ...same, cid: 'peopleAlexA001' }, elsewhere);
const wAway = await away.wait((m) => m.t === 'welcome', 'welcome elsewhere');
const mine = wAway.members.find((m) => m.id === wAway.you)?.pk;
ok(typeof mine === 'string' && !keys.includes(mine), 'Another room gives the same browser another key (not linkable)');

for (const c of [first, tab, away, third, back]) c.ws.close();
console.log('people: all passed');
