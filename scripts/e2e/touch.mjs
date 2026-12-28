// Card APP20, "Hold a hand": in a room of exactly two, one holds the other's face and their phone hums. The room only passes
// it on: it keeps nothing, and a third person ends it.
const base = process.argv[2] ?? 'ws://localhost:8787';
const newRoom = () => 'touch' + Math.random().toString(36).slice(2, 9);
const all = [];
async function client(room, name, more = {}) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  all.push(ws);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid: `${name}${room}cid0`, ...more })));
  const wait = async (pred, label) => {
    for (let i = 0; i < 200; i++) {
      const at = inbox.findIndex(pred);
      if (at >= 0) return inbox.splice(at, 1)[0];
      await new Promise((r) => setTimeout(r, 50)); // wait-ok: the step of a wait for a message
    }
    throw new Error(`timeout ${label}`);
  };
  const c = { ws, inbox, wait, send: (m) => ws.send(JSON.stringify({ at: Date.now(), ...m })), touches: () => inbox.filter((m) => m.t === 'touch') };
  const welcome = await wait((m) => m.t === 'welcome', `welcome ${name}`);
  c.id = welcome.you?.id ?? welcome.you;
  // An answer that everybody hears comes after whatever the room said about earlier messages.
  c.settle = async (others) => {
    const text = `mark ${Math.random()}`;
    c.send({ t: 'chat', text });
    await Promise.all([c, ...others].map((one) => one.wait((m) => m.t === 'chat' && JSON.stringify(m).includes(text), `mark ${name}`)));
  };
  return c;
}
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};

try {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  alex.send({ t: 'touch', on: true });
  const held = await sam.wait((m) => m.t === 'touch', 'held');
  ok(held.on === true && held.by === alex.id, 'The other one feels it, and knows from whom');
  alex.send({ t: 'touch', on: false });
  ok((await sam.wait((m) => m.t === 'touch', 'let go')).on === false, 'It ends with the finger');
  await alex.settle([sam]);
  ok(alex.touches().length === 0, 'Whoever holds gets no echo');
  sam.send({ t: 'touch', on: 'yes' });
  sam.send({ t: 'touch' });
  await sam.settle([alex]);
  ok(alex.touches().length === 0, 'Anything else than on or off is not passed on');
  for (let i = 0; i < 60; i++) alex.send({ t: 'touch', on: i % 2 === 0 });
  await new Promise((r) => setTimeout(r, 6000)); // wait-ok: the limits fill up again, so what comes next counts
  await alex.settle([sam]);
  ok(sam.touches().length > 0 && sam.touches().length < 25, `Tapping wildly is not passed on every time (${sam.touches().length} of 60)`);
  sam.inbox.length = 0;
  const kim = await client(room, 'Kim');
  alex.send({ t: 'touch', on: true });
  await alex.settle([sam, kim]);
  ok(sam.touches().length === 0 && kim.touches().length === 0, 'With a third person in the room nobody holds a hand');
  alex.inbox.length = 0;
  // Gone for good (4000): after a plain close the room keeps the seat for 10 s, as for a reload.
  kim.ws.close(4000);
  await alex.wait((m) => m.t === 'members' && m.members.length === 2, 'two again');
  alex.send({ t: 'touch', on: true });
  ok((await sam.wait((m) => m.t === 'touch', 'again')).on === true, 'Two again, and it works again');
  // The same person on two pages is one person.
  const second = await client(room, 'Sam');
  alex.send({ t: 'touch', on: true });
  await Promise.all([sam, second].map((one) => one.wait((m) => m.t === 'touch', 'both pages')));
  ok(true, 'Somebody with two pages open is still one person');
} catch (error) {
  console.error(String(error.message ?? error));
  process.exitCode = 1;
} finally {
  for (const ws of all) ws.close();
}
