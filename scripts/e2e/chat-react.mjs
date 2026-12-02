// Card CHAT1: reactions on chat messages. Alex, Sam and Kim. A reaction is counted for everyone, `me` only on the
// giver's copy (who reacted is never sent); the same emoji again takes it back; a newcomer gets the counts after
// welcome; a custom emoji must be in the room; private and unknown messages can't get one; a deleted message loses
// them; a burst is rate-limited. A mention is plain text (each client checks its own name), so the server only carries
// it. Every step waits for state, never a fixed sleep.
const base = process.argv[2] ?? 'ws://localhost:8787';
const room = 'chatreact' + Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(hello) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, ...hello })));
  const wait = async (pred, label, ms = 15000) => {
    for (let t = 0; t < ms; t += 50) {
      const i = inbox.findIndex(pred);
      if (i >= 0) return inbox.splice(i, 1)[0];
      await sleep(50);
    }
    throw new Error('timeout ' + label);
  };
  const send = (m) => ws.send(JSON.stringify(m));
  return { ws, inbox, wait, send };
}
const say = async (who, text, others, extra = {}) => {
  who.send({ t: 'chat', text, ...extra });
  const m = await who.wait((x) => x.t === 'chat' && x.message.text === text, `own echo "${text}"`);
  for (const o of others) await o.wait((x) => x.t === 'chat' && x.message.id === m.message.id, `"${text}" arrives`);
  return m.message.id;
};
const reactsOf = (id) => (x) => x.t === 'chat-reacts' && x.list.some((one) => one.id === id);
const pick = (msg, id) => msg.list.find((one) => one.id === id).r;

const alex = client({ name: 'Alex', avatar: 'wizard', cid: 'chatreAlex000001' });
const wa = await alex.wait((m) => m.t === 'welcome', 'welcome alex');
const sam = client({ name: 'Sam', avatar: 'elf', cid: 'chatreSam0000002' });
await sam.wait((m) => m.t === 'welcome', 'welcome sam');
const kim = client({ name: 'Kim', avatar: 'pinecap', cid: 'chatreKim0000003' });
await kim.wait((m) => m.t === 'welcome', 'welcome kim');

// 1. A mention is ordinary text: everyone gets it as written.
const mention = await say(alex, 'hey @Sam look at this', [sam, kim]);
ok(!!mention, 'A message with "@Sam" reaches everyone as written');

// 2. Sam reacts 😂: everyone gets n = 1, only Sam's copy says `me`.
sam.send({ t: 'chat-react', id: mention, emoji: '😂' });
for (const [c, n, me] of [[alex, 'Alex', false], [sam, 'Sam', true], [kim, 'Kim', false]]) {
  const r = pick(await c.wait(reactsOf(mention), `${n} gets Sam's 😂`), mention);
  ok(r.length === 1 && r[0].k === '😂' && r[0].n === 1 && !!r[0].me === me, `${n} sees 😂 1${me ? ' (mine)' : ''}`);
  ok(!JSON.stringify(r).includes('chatreSam'), `${n} is not told who reacted`);
}

// 3. Kim adds 😂 too and 👍: counts add up in the order given.
kim.send({ t: 'chat-react', id: mention, emoji: '😂' });
await alex.wait(reactsOf(mention), 'Kim 😂 at Alex');
kim.send({ t: 'chat-react', id: mention, emoji: '👍' });
const after = pick(await alex.wait(reactsOf(mention), 'Kim 👍 at Alex'), mention);
ok(after.length === 2 && after[0].n === 2 && after[1].k === '👍' && after[1].n === 1, 'Alex sees 😂 2 and 👍 1');
// ❤️ is a chat-only reaction (not on the emoji bar's pages) and is accepted.
kim.send({ t: 'chat-react', id: mention, emoji: '❤️' });
const heart = pick(await alex.wait(reactsOf(mention), 'Kim ❤️ at Alex'), mention);
ok(heart.some((x) => x.k === '❤️' && x.n === 1), 'Alex sees ❤️ 1');
kim.send({ t: 'chat-react', id: mention, emoji: '❤️' });
await alex.wait((x) => reactsOf(mention)(x) && !pick(x, mention).some((y) => y.k === '❤️'), 'Kim takes ❤️ back');

// 4. Sam's 😂 again takes it back.
sam.send({ t: 'chat-react', id: mention, emoji: '😂' });
const back = pick(await sam.wait((x) => reactsOf(mention)(x) && pick(x, mention)[0].n === 1, 'Sam takes 😂 back'), mention);
ok(back[0].k === '😂' && back[0].n === 1 && !back[0].me, 'The same emoji again takes my reaction back');

// 5. A newcomer gets the counts after welcome, with `me` only for their own (none).
const nina = client({ name: 'Nina', avatar: 'elf', cid: 'chatreNina000004' });
await nina.wait((m) => m.t === 'welcome', 'welcome nina');
const late = pick(await nina.wait(reactsOf(mention), 'Nina gets reactions after welcome'), mention);
ok(late.length === 2 && late.every((x) => !x.me), 'A newcomer gets the counts, none marked as theirs');
// Kim reconnects (the same browser): her reactions are still hers.
kim.ws.close();
const kim2 = client({ name: 'Kim', avatar: 'pinecap', cid: 'chatreKim0000003' });
await kim2.wait((m) => m.t === 'welcome', 'welcome kim again');
const mine = pick(await kim2.wait(reactsOf(mention), 'Kim gets reactions again'), mention);
ok(mine.every((x) => x.me), 'The same browser after a reconnect sees its reactions as its own');

// 6. Refused quietly: a custom emoji that is not in the room, an unknown message, a private message.
const priv = await say(sam, 'just for you', [alex], { to: wa.you });
for (let i = alex.inbox.length - 1; i >= 0; i--) if (alex.inbox[i].t === 'chat-reacts') alex.inbox.splice(i, 1);
sam.send({ t: 'chat-react', id: mention, sticker: '0123456789ab' });
sam.send({ t: 'chat-react', id: 'nosuchmsg1', emoji: '😂' });
sam.send({ t: 'chat-react', id: priv, emoji: '😂' });
const marker = await say(kim2, 'Kim: marker', [alex, sam]);
ok(!alex.inbox.some((x) => x.t === 'chat-reacts'), 'Nothing changed for a missing custom emoji, an unknown or private message');

// 7. A deleted message loses its reactions (a newcomer gets none for it).
kim2.send({ t: 'chat-react', id: marker, emoji: '🔥' });
await alex.wait(reactsOf(marker), 'Kim 🔥 on her marker');
kim2.send({ t: 'chat-delete', id: marker });
await alex.wait((x) => x.t === 'chat-deleted' && x.message.id === marker, 'marker deleted');
const zed = client({ name: 'Zed', avatar: 'wizard', cid: 'chatreZed0000005' });
await zed.wait((m) => m.t === 'welcome', 'welcome zed');
const zr = await zed.wait((x) => x.t === 'chat-reacts', 'Zed gets reactions');
ok(!zr.list.some((one) => one.id === marker) && zr.list.some((one) => one.id === mention), 'A deleted message keeps no reactions');

// 8. Rate limit: a burst of reactions is cut off.
for (let i = 0; i < 16; i++) alex.send({ t: 'chat-react', id: mention, emoji: '🎉' });
const limited = await alex.wait((m) => m.t === 'error' && m.code === 'rate_limited', 'a reaction burst is rate-limited');
ok(limited.code === 'rate_limited', 'Reactions are rate-limited');

for (const c of [alex, sam, kim2, nina, zed]) c.ws.close();
console.log('\nchat-react: all passed');
process.exit(0);
