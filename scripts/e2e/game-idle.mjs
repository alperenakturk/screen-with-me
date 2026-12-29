// G9-5 (security review 9; the owner's pick of 28 Dec 2026: one minute): a player who stays connected but does not play
// never holds a table up for good.
//   Sea Battle: the turn's clock runs only while another person waits; when it runs out the turn passes; when
//   everybody's turn ran out in a row it sleeps until somebody asks for it ("wake"); against Stub there is none.
//   Duel without a time limit: the clock starts when somebody has finished, and a guess starts it again.
// The first part (the minute itself is only read, not waited for) runs everywhere; "the minute is over" needs the lab
// server (`LAB_SERVER=1`, ws://localhost), as in CI's e2e job.
import { GameSocket } from './game-socket.mjs';

const base = process.argv[2] ?? 'ws://localhost:8787';
const lab = process.env.LAB_SERVER === '1' && /^ws:\/\/(localhost|127\.0\.0\.1)/.test(base);
const tag = Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 8000) {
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
const aMinute = (ms) => ms > 50_000 && ms <= 60_000;

// ---- 🚢 Sea Battle ----
{
  const game = `gi${tag}`;
  const alex = client('sea', game, 'Alex', cid('a'));
  ok(await until(() => alex.state?.seat === 0), 'Sea: Alex sits');
  const sam = client('sea', game, 'Sam', cid('b'));
  ok(await until(() => sam.state?.seat === 1), 'Sea: Sam sits');
  ok(alex.state.turnLeft === undefined, 'Sea: no clock while the ships are placed');
  alex.send({ t: 'ready', on: true });
  sam.send({ t: 'ready', on: true });
  ok(await until(() => alex.state.phase === 'play' && sam.state.phase === 'play'), 'Sea: the battle starts');
  ok(aMinute(alex.state.turnLeft) && aMinute(sam.state.turnLeft), `Sea: both see the turn's minute (${alex.state.turnLeft} ms)`);
  // Somebody who comes to watch does not start it again.
  await sleep(1200); // wait-ok: time has to pass before the clock can show less
  const kim = client('sea', game, 'Kim', cid('c'));
  ok(await until(() => kim.state?.seat === -1), 'Sea: Kim watches');
  ok(kim.state.turnLeft < 59_000 && kim.state.turnLeft > 45_000, `Sea: the minute goes on, a watcher sees the same one (${kim.state.turnLeft} ms)`);
  // Alex misses: Sam's own minute.
  const seaOfSam = kim.state.seas[1].ships.flat();
  const water = Array.from({ length: 100 }, (_, i) => i).filter((c) => !seaOfSam.includes(c));
  alex.send({ t: 'shot', cell: water[0], target: 1 });
  ok(await until(() => sam.state.turn === 1 && sam.state.last?.result === 'miss'), 'Sea: Alex misses, Sam\'s turn');
  ok(sam.state.turnLeft > 58_000, 'Sea: a new turn has a whole minute');
  // A hit goes on with a new minute too.
  await sleep(1200); // wait-ok: time has to pass before the clock can show less
  const seaOfAlex = kim.state.seas[0].ships;
  sam.send({ t: 'shot', cell: seaOfAlex[0][0], target: 0 });
  ok(await until(() => sam.state.last?.result === 'hit'), 'Sea: Sam hits');
  ok(sam.state.turn === 1 && sam.state.turnLeft > 58_000, 'Sea: after a hit the minute starts again');
  if (lab) {
    sam.send({ t: 'lab', op: 'idle' });
    ok(await until(() => alex.state.turn === 0 && alex.state.late === 1), 'Sea: Sam\'s minute is over → Alex\'s turn, and the table says whose ran out');
    ok(aMinute(alex.state.turnLeft) && alex.state.last?.result === 'hit', 'Sea: Alex has a whole minute; the last shot is still the last shot');
    alex.send({ t: 'lab', op: 'idle' });
    ok(await until(() => sam.state.asleep === true), 'Sea: Alex\'s runs out as well → the clock sleeps');
    ok(sam.state.turn === 1 && sam.state.turnLeft === undefined, 'Sea: it stays Sam\'s turn, without a clock');
    kim.send({ t: 'wake' });
    ok(await until(() => kim.inbox.some((m) => m.t === 'error' && m.code === 'not_player')), 'Sea: a watcher cannot start it');
    alex.send({ t: 'wake' });
    ok(await until(() => alex.state.asleep === undefined && aMinute(alex.state.turnLeft) && alex.state.turn === 1), 'Sea: Alex starts the clock again for Sam\'s turn');
    sam.send({ t: 'shot', cell: water[1], target: 0 });
    ok(await until(() => alex.state.late === undefined && alex.state.last?.by === 1), 'Sea: a shot, and nobody was late any more');
  }
  // Nobody waits any more: no clock.
  const [here, gone] = alex.state.turn === 0 ? [alex, sam] : [sam, alex];
  gone.close();
  ok(await until(() => here.state.turnLeft === undefined && here.state.phase === 'play'), 'Sea: the other one has left → nobody waits, no clock');
  here.close();
  kim.close();
}
{
  const alex = client('sea', `gb${tag}`, 'Alex', cid('d'));
  ok(await until(() => alex.state?.seat === 0), 'Sea B: Alex sits');
  alex.send({ t: 'bot', level: 2 });
  ok(await until(() => alex.state.players[1]?.bot === 2), 'Sea B: Stub sits');
  alex.send({ t: 'ready', on: true });
  ok(await until(() => alex.state.phase === 'play'), 'Sea B: the battle starts');
  ok(alex.state.turnLeft === undefined && alex.state.asleep === undefined, 'Sea B: Stub has all the time in the world');
  alex.close();
}

// ---- ⚔️ Five Frames Duel ----
if (lab) {
  const game = `gd${tag}`;
  const alex = client('duel', game, 'Alex', cid('e'));
  ok(await until(() => alex.state?.seat === 0), 'Duel: Alex sits');
  const sam = client('duel', game, 'Sam', cid('f'));
  ok(await until(() => sam.state?.seat === 1), 'Duel: Sam sits');
  const kim = client('duel', game, 'Kim', cid('g'));
  ok(await until(() => kim.state?.seat === -1), 'Duel: Kim comes');
  kim.send({ t: 'sit' });
  ok(await until(() => kim.state.seat === 2), 'Duel: Kim takes a third seat');
  alex.send({ t: 'settings', time: 0 });
  ok(await until(() => alex.state.time === 0), 'Duel: no time limit');
  for (const c of [alex, sam, kim]) c.send({ t: 'ready', on: true });
  ok(await until(() => [alex, sam, kim].every((c) => c.state.phase === 'play')), 'Duel: the game starts');
  ok(alex.state.left === undefined, 'Duel: while everybody guesses there is no clock');
  alex.send({ t: 'lab', op: 'answer' });
  ok(await until(() => alex.inbox.some((m) => m.t === 'reveal')), 'Duel: the lab tells the word');
  alex.send({ t: 'guess', word: alex.inbox.find((m) => m.t === 'reveal').answer });
  ok(await until(() => sam.state.players[0].solved), 'Duel: Alex has found it');
  ok(aMinute(sam.state.left) && aMinute(alex.state.left), 'Duel: Alex waits now: the others have a minute');
  await sleep(1200); // wait-ok: time has to pass before the clock can show less
  const word = ['house', 'plant'].find((w) => w !== alex.inbox.find((m) => m.t === 'reveal').answer);
  sam.send({ t: 'guess', word });
  ok(await until(() => sam.state.players[1].marks.length === 1), 'Duel: Sam guesses');
  ok(sam.state.left > 58_000, 'Duel: a guess starts Sam\'s minute again');
  ok(kim.state.left < 59_000, `Duel: Kim's goes on (${kim.state.left} ms)`);
  ok(alex.state.left > 58_000, 'Duel: whoever waits sees the longest one');
  kim.send({ t: 'lab', op: 'idle' });
  ok(await until(() => alex.state.phase === 'over'), 'Duel: the minute is over for both → the game is over');
  ok(alex.state.winner === 0 && alex.state.players[1].timeUp && alex.state.players[2].timeUp, 'Duel: Alex wins, the others\' time ran out');
  for (const c of [alex, sam, kim]) c.close();
}
console.log(`✓ idle turns${lab ? '' : ' (without the lab part)'}`);
process.exit(0);
