// Card SEC8-3 (security review 8, R8-3): a browser id named like a property of `Object.prototype` (`__proto__`,
// `constructor`) is never used as a key. Before, a hello with `cid: '__proto__'` made Poker / Sea / Duel / Quiz / Draw
// write the name onto `Object.prototype` and seat the player with no id (`welcome.you` undefined). Now the id is dropped
// (the player gets this connection's own key) and they join like anyone else.
import { GameSocket } from './game-socket.mjs';
const base = process.argv[2] ?? 'ws://localhost:8787';
const tag = Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};

function client(path, hello) {
  const ws = new GameSocket(`${base}${path}`);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', ...hello })));
  const wait = async (pred, label, ms = 8000) => {
    for (let i = 0; i < ms / 50; i++) {
      const idx = inbox.findIndex(pred);
      if (idx >= 0) return inbox.splice(idx, 1)[0];
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error(`timeout ${label}`);
  };
  return { ws, wait };
}

const TABLES = [
  ['Poker', 'poker', 1],
  ['Sea Battle', 'sea', 1],
  ['Duel', 'duel', 1],
  ['Quiz', 'quiz', 4],
  ['Draw & Guess', 'draw', 3],
];
for (const [label, kind, v] of TABLES) {
  const path = `/api/${kind}/protocid${tag}/ws`;
  const mallory = client(path, { v, name: 'Mallory', cid: '__proto__' });
  const wm = await mallory.wait((m) => m.t === 'welcome', `${label} mallory welcome`);
  const other = client(path, { v, name: 'Alex', cid: 'constructor' });
  const wo = await other.wait((m) => m.t === 'welcome', `${label} alex welcome`);
  ok(typeof wm.you === 'string' && wm.you.length > 0 && typeof wo.you === 'string' && wo.you !== wm.you, `${label}: "__proto__" and "constructor" as browser ids join as two people with their own ids`);
  mallory.ws.close();
  other.ws.close();
}
console.log('proto-cid: all ok');
process.exit(0);
