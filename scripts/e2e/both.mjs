// Card APP17, "Both say yes": everybody gets the same cards and answers in secret; the first card that all who take part
// want starts for the room with 3-2-1. Nobody's answers go to anybody else, and one person leaving does not stop it.
const base = process.argv[2] ?? 'ws://localhost:8787';
const newRoom = () => 'both' + Math.random().toString(36).slice(2, 9);
const all = [];
async function client(room, name, cid = `${name}${room}cid0`) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  all.push(ws);
  const inbox = [];
  /** Everything about the round that ever reached this person, word for word. */
  const heard = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    inbox.push(m);
    if (m.t === 'both') heard.push(e.data);
  });
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid })));
  const wait = async (pred, label) => {
    for (let i = 0; i < 200; i++) {
      const at = inbox.findIndex(pred);
      if (at >= 0) return inbox.splice(at, 1)[0];
      await new Promise((r) => setTimeout(r, 50)); // wait-ok: the step of a wait for a message
    }
    throw new Error(`timeout ${label}`);
  };
  const c = { ws, inbox, heard, wait, send: (m) => ws.send(JSON.stringify({ at: Date.now(), ...m })), both: (pred, label) => wait((m) => m.t === 'both' && pred(m), label) };
  c.welcome = await wait((m) => m.t === 'welcome', `welcome ${name}`);
  c.id = c.welcome.you?.id ?? c.welcome.id;
  // An answer that everybody hears comes after whatever the room said about earlier messages.
  c.settle = async () => {
    const text = `mark ${Math.random()}`;
    c.send({ t: 'chat', text });
    await wait((m) => m.t === 'chat' && JSON.stringify(m).includes(text), `mark ${name}`);
  };
  return c;
}
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const cards = [{ id: 'M7lc1UVf-VE', title: 'One' }, { id: 'aqz-KE-bpKQ', title: 'Two' }, { id: 'jNQXAC9IVRw', title: 'Three' }];

const found = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  const kim = await client(room, 'Kim');
  alex.send({ t: 'both', op: 'open', cards });
  const [mine, seen] = await Promise.all([alex.both((m) => m.both, 'open alex'), sam.both((m) => m.both, 'open sam')]);
  ok(mine.mine === '---' && mine.both.in.length === 1 && mine.both.cards.length === 3 && mine.both.by === 'Alex', 'Who opens it takes part and gets the cards');
  ok(seen.mine === undefined && seen.both.in.length === 1, 'The others see that it runs, with the same cards');
  const id = mine.both.id;
  sam.send({ t: 'both', op: 'join', id });
  await alex.both((m) => m.both?.in.length === 2, 'sam in');
  // Somebody else opens one meanwhile: they come into this one.
  kim.send({ t: 'both', op: 'open', cards: cards.slice(1) });
  const three = await alex.both((m) => m.both?.in.length === 3, 'kim in');
  ok(three.both.id === id && three.both.cards.length === 3, 'Two open at once: the second joins the first');

  const quiet = alex.heard.length;
  alex.send({ t: 'both', op: 'say', id, card: 0, yes: true });
  sam.send({ t: 'both', op: 'say', id, card: 0, yes: false });
  kim.send({ t: 'both', op: 'say', id, card: 0, yes: true });
  alex.send({ t: 'both', op: 'say', id, card: 1, yes: true });
  sam.send({ t: 'both', op: 'say', id, card: 1, yes: true });
  await Promise.all([alex, sam, kim].map((c) => c.settle()));
  ok(alex.heard.length === quiet, 'Nobody hears that somebody answered');

  // Kim leaves the room: the other two already agree on the second card.
  kim.ws.close(4100);
  const [a, s] = await Promise.all([alex.both((m) => m.found, 'found alex'), sam.both((m) => m.found, 'found sam')]);
  ok(a.found.id === 'aqz-KE-bpKQ' && s.found.id === 'aqz-KE-bpKQ' && a.both === null, 'One leaves: the first card the others both want is found, not the one Sam said no to');
  const state = await sam.wait((m) => m.t === 'state' && m.state.item?.media.id === 'aqz-KE-bpKQ', 'state');
  ok(!state.state.paused && state.state.position < 0.1 && state.state.updatedAt - Date.now() > 1500, `It starts for the room with 3-2-1 (${state.state.updatedAt - Date.now()} ms)`);

  const words = [...alex.heard, ...sam.heard, ...kim.heard];
  ok(!words.some((w) => w.includes('cid0') || w.includes('people') || w.includes('opener')), 'No browser id and no record of the answers was ever sent');
  // What came with somebody's own letters, only their own.
  ok(!alex.heard.some((w) => /"mine":"[^"]*n/.test(w)), 'Sam\'s no is nowhere in what Alex got');
};

const nothing = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  alex.send({ t: 'both', op: 'open', cards: cards.slice(0, 2) });
  const { both: { id } } = await sam.both((m) => m.both, 'open');
  sam.send({ t: 'both', op: 'join', id });
  await alex.both((m) => m.both?.in.length === 2, 'in');
  for (const [who, card, yes] of [[alex, 0, true], [alex, 1, false], [sam, 0, false]]) who.send({ t: 'both', op: 'say', id, card, yes });
  // Sam reloads the page: what they said is still theirs.
  await sam.settle();
  sam.ws.close(1000);
  const again = await client(room, 'Sam');
  const back = await again.both((m) => m.both, 'back');
  ok(back.mine === 'n-', 'After a reload my own answers are still there, only for me');
  again.send({ t: 'both', op: 'say', id, card: 1, yes: true });
  const over = await alex.both((m) => m.both?.over, 'over');
  ok(over.both.in.length === 2 && over.mine === 'yn', 'All answered and nothing in common: both are told so');
  ok(!alex.inbox.some((m) => m.t === 'state' && m.state.item), 'Nothing started');

  // "New cards" in the app and on the site: they leave the old round first. It is not picked up again by that.
  alex.inbox.length = 0;
  again.send({ t: 'both', op: 'leave', id });
  const left = await alex.both((m) => m.both?.id === id && m.both.in.length === 1, 'left');
  ok(left.both.over === true, 'One of them leaves the round that found nothing: it stays over');

  // A new one after that, by the other person; an old answer does not count in it.
  again.send({ t: 'both', op: 'open', cards });
  const next = await alex.both((m) => m.both && m.both.id !== id, 'new');
  ok(next.both.by === 'Sam' && next.mine === undefined, 'A new round starts empty');
  alex.send({ t: 'both', op: 'say', id, card: 0, yes: true });
  await alex.both((m) => m.both?.id === next.both.id, 'told');
  ok(true, 'An answer to the old round is not taken; the new one is told');
  again.send({ t: 'both', op: 'leave', id: next.both.id });
  await alex.both((m) => m.both === null && !m.found, 'end');
  ok(true, 'The last one leaves the round: it is over and forgotten');
};

const rules = async () => {
  const room = newRoom();
  const alex = await client(room, 'Alex');
  const sam = await client(room, 'Sam');
  alex.send({ t: 'settings', hostOnly: true });
  await sam.wait((m) => m.t === 'settings' && m.settings.hostOnly, 'locked');
  sam.send({ t: 'both', op: 'open', cards });
  await sam.wait((m) => m.t === 'error' && m.code === 'not_host', 'refused');
  ok(true, 'Only the host chooses videos: a guest cannot lay out cards either');
  alex.send({ t: 'both', op: 'open', cards });
  const { both: { id } } = await sam.both((m) => m.both, 'open');
  sam.send({ t: 'both', op: 'join', id });
  await alex.both((m) => m.both?.in.length === 2, 'in');
  sam.send({ t: 'both', op: 'close', id });
  await sam.settle();
  ok(!alex.inbox.some((m) => m.t === 'both' && m.both === null), 'A guest cannot close it for everyone');
  alex.send({ t: 'both', op: 'say', id, card: 2, yes: true });
  sam.send({ t: 'both', op: 'say', id, card: 2, yes: true });
  const hit = await alex.both((m) => m.found, 'found');
  ok(hit.found.id === 'jNQXAC9IVRw', 'The host laid out the cards: the guests\' yes counts');
};

try {
  await Promise.all([found(), nothing(), rules()]);
  console.log('both: all passed');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
for (const ws of all) ws.close(4100);
