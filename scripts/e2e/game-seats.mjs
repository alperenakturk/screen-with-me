// SEC8-9 (security review 8, R8-18 to R8-20, Game Studio): a table never waits for a seated player who left, and a
// Duel newcomer never inherits the match wins of the seat's last player. Seats are freed after a grace (60 s live,
// 3 s on a local lab server), so the checks run only with `LAB_SERVER=1` against a local server (as CI's e2e job);
// elsewhere the file says so and passes. Stub playing from the alarm is covered by sea.mjs ("Stub plays a whole game")
// and classics.mjs.
//   Sea: three seated while placing, one leaves → the other two start; in battle the other one leaves → I win.
//   Duel: three seated, one leaves → the other two start; in a game without a time limit one leaves → I can still win;
//   best of three, I win game one and leave → the newcomer in my seat starts with no wins.
import { GameSocket } from './game-socket.mjs';

const base = process.argv[2] ?? 'ws://localhost:8787';
const lab = process.env.LAB_SERVER === '1' && /^ws:\/\/(localhost|127\.0\.0\.1)/.test(base);
if (!lab) {
  console.log('skip: game seats need a local lab server (LAB_SERVER=1, ws://localhost)');
  process.exit(0);
}
const tag = Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 12000) {
  for (let i = 0; i < ms / 50; i++) {
    try {
      if (fn()) return true;
    } catch {
      // not there yet
    }
    await sleep(50);
  }
  return false;
}
function client(kind, game, name, cid) {
  const ws = new GameSocket(`${base}/api/${kind}/${game}/ws`);
  setInterval(() => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ t: 'ping' })), 15_000).unref();
  const inbox = [];
  let last = null;
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    inbox.push(m);
    if (m.t === 'state') last = m;
  });
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 1, name, cid })));
  return { ws, inbox, send: (m) => ws.send(JSON.stringify(m)), close: () => ws.close(), get state() { return last; } };
}
const cid = (c) => c.repeat(32);
/** The running Duel's word (a lab server's `answer`). */
async function reveal(c) {
  c.inbox.length = 0;
  c.send({ t: 'lab', op: 'answer' });
  ok(await until(() => c.inbox.some((m) => m.t === 'reveal')), 'Duel: the lab tells the word');
  return c.inbox.find((m) => m.t === 'reveal').answer;
}

// ---- 🚢 Sea Battle ----
{
  const game = `ss${tag}`;
  const alex = client('sea', game, 'Alex', cid('a'));
  ok(await until(() => alex.state?.seat === 0), 'Sea: Alex sits');
  const sam = client('sea', game, 'Sam', cid('b'));
  ok(await until(() => sam.state?.seat === 1), 'Sea: Sam sits');
  const kim = client('sea', game, 'Kim', cid('c'));
  ok(await until(() => kim.state?.seat === -1), 'Sea: Kim watches');
  kim.send({ t: 'sit' });
  ok(await until(() => kim.state?.seat === 2 && alex.state.players.length === 3), 'Sea: Kim takes a third seat');
  kim.close();
  alex.send({ t: 'ready', on: true });
  sam.send({ t: 'ready', on: true });
  ok(await until(() => alex.state.players[2]?.online === false), 'Sea: Kim shows as gone');
  ok(alex.state.phase === 'place', 'Sea: the battle waits while Kim may come back');
  ok(await until(() => alex.state.phase === 'play' && alex.state.players[2] === null), 'Sea: after the grace Kim\'s seat is freed and the battle starts');
  // In battle, Sam leaves: after the grace Sam's fleet is out and Alex wins.
  sam.close();
  ok(await until(() => alex.state.phase === 'over' && alex.state.winner === 0), 'Sea: Sam gone past the grace → Alex wins');
  alex.close();
}

// ---- ⚔️ Five Frames Duel ----
{
  const game = `ds${tag}`;
  const alex = client('duel', game, 'Alex', cid('d'));
  ok(await until(() => alex.state?.seat === 0), 'Duel: Alex sits');
  const sam = client('duel', game, 'Sam', cid('e'));
  ok(await until(() => sam.state?.seat === 1), 'Duel: Sam sits');
  // No time limit: only a departed board could hold the game up for good.
  alex.send({ t: 'settings', time: 0, bestOf: 3 });
  ok(await until(() => alex.state.time === 0 && alex.state.bestOf === 3), 'Duel: no time limit, best of three');
  const kim = client('duel', game, 'Kim', cid('f'));
  ok(await until(() => kim.state?.seat === -1), 'Duel: Kim watches');
  kim.send({ t: 'sit' });
  ok(await until(() => alex.state.players.length === 3 && kim.state.seat === 2), 'Duel: Kim takes a third seat');
  kim.close();
  alex.send({ t: 'ready', on: true });
  sam.send({ t: 'ready', on: true });
  ok(await until(() => alex.state.phase === 'play' && alex.state.players[2] === null), 'Duel: after the grace Kim\'s seat is freed and the game starts');
  // Sam leaves mid-game (no time limit): after the grace Sam's board counts as finished; Alex can still win.
  sam.close();
  ok(await until(() => alex.state.players[1]?.online === false), 'Duel: Sam shows as gone');
  await reveal(alex).then((word) => alex.send({ t: 'guess', word }));
  ok(await until(() => alex.state.phase === 'over' && alex.state.winner === 0), 'Duel: Alex finds the word and wins');
  alex.close();
}
{
  // R8-20: a best of three at a table of two; Alex wins game one and leaves; Robin takes the seat with no wins.
  const game = `dw${tag}`;
  const alex = client('duel', game, 'Alex', cid('h'));
  ok(await until(() => alex.state?.seat === 0), 'Duel B: Alex sits');
  const sam = client('duel', game, 'Sam', cid('i'));
  ok(await until(() => sam.state?.seat === 1), 'Duel B: Sam sits');
  alex.send({ t: 'settings', bestOf: 3 });
  ok(await until(() => alex.state.bestOf === 3), 'Duel B: best of three');
  alex.send({ t: 'ready', on: true });
  sam.send({ t: 'ready', on: true });
  ok(await until(() => alex.state.phase === 'play'), 'Duel B: game one starts');
  await reveal(alex).then((word) => alex.send({ t: 'guess', word }));
  ok(await until(() => alex.state.phase === 'over' && alex.state.match.wins[0] === 1), 'Duel B: Alex wins game one of three');
  alex.close();
  const robin = client('duel', game, 'Robin', cid('j'));
  // Alex's seat is still held (Robin presses Sit) or already freed by the alarm (the lab's 3 s grace: Robin's hello
  // seats Robin there at once). Either way Robin ends up in it.
  ok(await until(() => robin.state && (robin.state.seat === 0 || robin.state.players[0]?.online === false)), 'Duel B: Robin arrives, Alex is gone');
  if (robin.state.seat !== 0) robin.send({ t: 'sit' });
  ok(await until(() => robin.state.seat === 0), 'Duel B: Robin takes the seat');
  ok(robin.state.match.wins[0] === 0 && robin.state.match.wins[1] === 0, `Duel B: Robin starts with no match wins (R8-20): ${JSON.stringify(robin.state.match.wins)}`);
  robin.close();
  sam.close();
}
console.log('✓ game seats');
process.exit(0);
