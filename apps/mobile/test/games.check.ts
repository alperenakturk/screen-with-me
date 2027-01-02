import { afterAll, describe, expect, it as test } from 'vitest';
import { movesOf } from '@swm/shared/games/bot';
import { GAME_KINDS, type GameKind } from '@swm/shared/games/protocol';
import type { Avatar } from '@swm/shared/protocol';
import { createRoomSession } from '../src/core/room-session.ts';
import type { RoomState } from '../src/core/room-store.ts';
import { createDesk, peopleAt, type Desk } from '../src/games/desk.ts';
import { botShot } from '@swm/shared/games/sea';
import { decodeWords, score } from '@swm/shared/games/five-frames';
import * as ENGLISH from '@swm/shared/games/words/en';
import type { DrawSession } from '../src/games/draw/draw-session.ts';
import type { DuelSession } from '../src/games/duel/duel-session.ts';
import { mayType, myself, rivals } from '../src/games/duel/duel-store.ts';
import type { MatchSession } from '../src/games/match/match-session.ts';
import { canPlay } from '../src/games/match/match-store.ts';
import { myTurn } from '../src/games/my-turn.ts';
import type { QuizSession } from '../src/games/quiz/quiz-session.ts';
import { canAnswer } from '../src/games/quiz/quiz-store.ts';
import type { SeaSession } from '../src/games/sea/sea-session.ts';
import { canShoot, mayFire, shipsOf } from '../src/games/sea/sea-store.ts';
import { stepped } from '../src/games/sea/touch.ts';
import { sitAt } from '../src/games/sit.ts';

/**
 * Two phones (the app's own code without its screens) in a real room on a real server: they open tables, join, play
 * every game to its end, go back to the room and leave. It looks at what each phone would show, never at messages.
 */
const SERVER = process.env.ROOM_SERVER ?? 'http://localhost:8787';
const it = test.concurrent;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const random = () => Math.random().toString(36).slice(2, 10);
const ends: (() => void)[] = [];
afterAll(() => { for (const end of ends) end(); });

async function until(what: string, ready: () => unknown, ms = 8000) {
  const began = Date.now();
  while (!ready()) {
    if (Date.now() - began > ms) throw new Error(`never happened: ${what}`);
    await sleep(20);
  }
}

interface Phone { readonly room: RoomState; desk: Desk; leave(): void; match(): MatchSession; draw(): DrawSession; quiz(): QuizSession; duel(): DuelSession; sea(): SeaSession }

function phone(roomId: string, name: string, avatar: Avatar): Phone {
  const cid = `app${name}${random()}${random()}`.slice(0, 32);
  const session = createRoomSession({ origin: SERVER, roomId, name, avatar, cid, onSeat() {} });
  const desk = createDesk({ alone: { open: () => { throw new Error('alone'); }, put: () => {}, away: () => {}, close: () => {} }, room: session, sit: sitAt(SERVER, { name, avatar, cid }) });
  const at = <T>(what: string) => {
    const { table } = desk.get();
    if (table?.what !== what) throw new Error(`${name} is at ${table?.what ?? 'no table'}`);
    return table.session as T;
  };
  ends.push(() => { desk.close(); session.leave(); });
  return { get room() { return session.store.get(); }, desk, leave: () => session.leave(), match: () => at('match'), draw: () => at('draw'), quiz: () => at('quiz'), duel: () => at('duel'), sea: () => at('sea') };
}

async function two(): Promise<[Phone, Phone]> {
  const id = `play${random()}`;
  const alex = phone(id, 'Alex', 'astronaut');
  await until('Alex is in', () => alex.room.place === 'in');
  const sam = phone(id, 'Sam', 'pirate');
  await until('both are in', () => sam.room.place === 'in' && alex.room.members.length === 2);
  return [alex, sam];
}
/** Sam sees the table Alex has opened and joins it. */
async function join(alex: Phone, sam: Phone) {
  // The table gives its first seat to whoever says hello first, so Alex has to be at it, not only on its screen.
  await until('Alex sits', () => alex.desk.get().front && alex.desk.get().table!.session.store.get().me !== null);
  await until('Sam hears of it', () => sam.room.tables.some((t) => t.id === alex.desk.get().table!.id));
  sam.desk.join(sam.room.tables.at(-1)!);
  await until('the room says who is at the table', () => peopleAt(alex.room.members, alex.desk.get().table!.id).length === 2);
}

/** Both play what the rules allow, as fast as a table lets them, until somebody wins or `most` moves are made. */
async function playOut(phones: readonly MatchSession[], kind: GameKind, most: number) {
  let moves = 0;
  while (moves < most) {
    await until(`${kind}: somebody can move (after ${moves})`, () => phones.some((p) => canPlay(p.store.get())) || phones[0]!.store.get().game?.winner);
    const next = phones.find((p) => canPlay(p.store.get()));
    if (!next) break;
    const can = movesOf(kind, next.store.get().game!);
    // Not always the same one, but the same in every run.
    if (!next.play(can[(moves * 7) % can.length]!)) throw new Error(`${kind}: a move the rules allow was refused`);
    moves++;
    await sleep(70);
  }
  await until(`${kind}: both see the same board`, () => !phones[0]!.store.get().ahead && !phones[1]!.store.get().ahead && JSON.stringify(phones[0]!.store.get().game) === JSON.stringify(phones[1]!.store.get().game));
  return moves;
}

describe('two phones at a table', () => {
  it('chess: open, join, go back to the room, mate, again, another board, leave', async () => {
    const [alex, sam] = await two();
    alex.desk.start({ game: 'chess' });
    await join(alex, sam);
    const [a, s] = [alex.match(), sam.match()];
    await until('the board stands for both', () => [a, s].every((p) => p.store.get().kind === 'chess' && p.store.get().seats.every(Boolean)));
    const square = (name: string) => 'abcdefgh'.indexOf(name[0]!) + (8 - Number(name[1])) * 8;
    const move = async (who: MatchSession, from: string, to: string) => {
      await until(`${from}${to}`, () => canPlay(who.store.get()));
      expect(who.play(square(from) * 64 + square(to))).toBe(true);
    };
    await move(a, 'e2', 'e4');
    alex.desk.back();
    expect(myTurn(alex.desk.get().table!)).toMatchObject({ turn: false });
    await move(s, 'e7', 'e5');
    await until('the room tells Alex it is his turn', () => myTurn(alex.desk.get().table!).turn);
    alex.desk.front();
    for (const [who, from, to] of [[a, 'f1', 'c4'], [s, 'b8', 'c6'], [a, 'd1', 'h5'], [s, 'g8', 'f6'], [a, 'h5', 'f7']] as const) await move(who, from, to);
    await until('mate for both', () => [a, s].every((p) => p.store.get().game?.winner === 'X'));
    expect(s.store.get().score).toMatchObject({ X: 1, O: 0 });
    s.again();
    await until('a new game', () => a.store.get().game?.winner === null);
    a.change('reversi', true);
    await until('another board for both', () => [a, s].every((p) => p.store.get().kind === 'reversi'));
    sam.desk.leave();
    await until('Sam is up', () => peopleAt(alex.room.members, alex.desk.get().table!.id).length === 1);
    alex.desk.leave();
    await until('an empty table is cleared away', () => sam.room.tables.length === 0);
  });

  it.each(GAME_KINDS.filter((kind) => kind !== 'chess'))('%s is played by the rules, and both see the same', async (kind) => {
    const [alex, sam] = await two();
    alex.desk.start({ game: kind });
    await join(alex, sam);
    const both = [alex.match(), sam.match()];
    await until('the board stands for both', () => both.every((p) => p.store.get().kind === kind && p.store.get().seats.every(Boolean)));
    const moves = await playOut(both, kind, 160);
    expect(moves).toBeGreaterThan(4);
    if (kind !== 'backgammon' && kind !== 'dama') expect(both[1]!.store.get().game!.winner).not.toBeNull();
  });

  it('alone against Stub', async () => {
    const [alex] = await two();
    alex.desk.start({ game: 'four', bot: 1 });
    await until('Stub sits there', () => alex.desk.get().table && alex.match().store.get().seats.some((seat) => seat?.bot === 1));
    const table = alex.match();
    for (let i = 0; i < 3; i++) {
      await until('my turn', () => canPlay(table.store.get()));
      table.play(i);
      await until('my move stands', () => !table.store.get().ahead);
    }
    await until('Stub has answered', () => table.store.get().game!.board.filter((cell) => cell === 'O').length === 3);
  });

  it('Draw & Guess: a word, a drawing, a guess, points', async () => {
    const [alex, sam] = await two();
    alex.desk.start({ game: 'draw' });
    await join(alex, sam);
    const both = [alex.draw(), sam.draw()];
    await until('both are at it', () => both.every((p) => p.store.get().players.length === 2));
    both[0]!.start();
    await until('somebody chooses', () => both.some((p) => p.store.get().choices.length > 0));
    const [draws, guesses] = both[0]!.store.get().choices.length > 0 ? both : [both[1]!, both[0]!];
    draws!.choose(0);
    await until('the paper is there', () => both.every((p) => p.store.get().phase === 'draw'));
    draws!.mark({ t: 'stroke', s: { c: 1, w: 2, p: [100, 100, 300, 200, 500, 100] } });
    const drawn = (p: DrawSession) => { const { done, open } = p.store.get().picture; return [...done, ...(open ? [open] : [])].map(({ path, color, width }) => [path, color, width]); };
    await until('the line is on the other phone', () => drawn(guesses!).length === 1 && String(drawn(guesses!)) === String(drawn(draws!)));
    expect(guesses!.store.get().word).toBeNull();
    expect(guesses!.guess(draws!.store.get().word!)).toBe(true);
    await until('the turn is over and both have points', () => both.every((p) => p.store.get().phase === 'reveal' && p.store.get().players.every((player) => player.score > 0)));
  });

  it('Quiz: five questions, the same end on both phones', async () => {
    const [alex, sam] = await two();
    alex.desk.start({ game: 'quiz' });
    await join(alex, sam);
    const both = [alex.quiz(), sam.quiz()];
    await until('both are at it', () => both.every((p) => p.store.get().table?.players.length === 2));
    both[0]!.set({ count: 5 });
    both[0]!.start();
    while (both[0]!.store.get().table!.phase !== 'over') {
      await until('a question or the end', () => both.some((p) => canAnswer(p.store.get())) || both[0]!.store.get().table!.phase === 'over', 15_000);
      for (const [i, p] of both.entries()) if (canAnswer(p.store.get())) p.store.get().table!.guess ? p.guess(10 + i) : p.answer(i);
      await sleep(60);
    }
    const players = both.map((p) => p.store.get().table!.players.map((player) => [player.name, player.score]));
    await until('the same points', () => both[1]!.store.get().table!.phase === 'over');
    expect(players[0]).toEqual(both[1]!.store.get().table!.players.map((player) => [player.name, player.score]));
  });

  it('Five Frames Duel: marks lead to the word, nobody sees the other\'s letters', async () => {
    const [alex, sam] = await two();
    alex.desk.start({ game: 'duel' });
    await join(alex, sam);
    const both = [alex.duel(), sam.duel()];
    await until('both sit', () => both.every((p) => p.store.get().table?.players.filter(Boolean).length === 2));
    // The game asks for words in the phone's language and for time; one ready person is not enough.
    both[0]!.set({ time: 60, level: 'easy' });
    await until('Sam sees what Alex has chosen', () => both[1]!.store.get().table!.time === 60 && both[1]!.store.get().table!.level === 'easy');
    both[0]!.ready(true);
    await until('Sam sees that Alex is ready', () => rivals(both[1]!.store.get())[0]!.ready);
    expect(both[0]!.store.get().table!.phase).toBe('wait');
    both[1]!.ready(true);
    await until('it begins for both', () => both.every((p) => mayType(p.store.get())));
    expect(both[0]!.left()).toBeGreaterThan(55_000);
    const write = async (p: DuelSession, word: string) => {
      const rows = myself(p.store.get())!.marks.length;
      for (const letter of word) p.type(letter);
      p.enter();
      await until(`${word} is judged`, () => p.store.get().table!.phase === 'over' || myself(p.store.get())!.marks.length > rows);
    };
    for (const letter of 'qqqqq') both[0]!.type(letter);
    both[0]!.enter();
    await until('no such word', () => both[0]!.store.get().no?.code === 'unknown');
    for (let i = 0; i < 5; i++) both[0]!.back();
    await write(both[1]!, 'crane');
    await until('Alex sees Sam\'s marks', () => rivals(both[0]!.store.get())[0]!.marks.length === 1);
    expect(rivals(both[0]!.store.get())[0]!.words).toBeUndefined();
    let words = decodeWords(ENGLISH.WORDS, ENGLISH.ANSWERS).answers;
    for (let turn = 0; turn < 7 && both[0]!.store.get().table!.phase === 'play'; turn++) {
      const word = turn === 0 ? 'slate' : words[Math.floor(words.length / 2)]!;
      await write(both[0]!, word);
      const seen = myself(both[0]!.store.get())!.marks.at(-1)!.join();
      words = words.filter((w) => score(word, w).join() === seen);
    }
    await until('the end for both', () => both.every((p) => p.store.get().table!.phase === 'over'), 70_000);
    const [a, s] = both.map((p) => p.store.get().table!);
    expect([a!.answer, a!.winner, a!.match]).toEqual([s!.answer, s!.winner, s!.match]);
    expect(rivals(both[0]!.store.get())[0]!.words).toEqual(['crane']);
    for (const p of both) p.again();
    await until('a new game with empty boards', () => both.every((p) => mayType(p.store.get()) && p.store.get().table!.round === 2 && myself(p.store.get())!.marks.length === 0));
  });

  it('Sea Battle: my ships stand where I put them, nobody sees them, and both see every shot', async () => {
    const [alex, sam] = await two();
    alex.desk.start({ game: 'sea' });
    await join(alex, sam);
    const [a, s] = [alex.sea(), sam.sea()];
    const both = [a, s];
    await until('both place their ships', () => both.every((p) => p.store.get().fleet !== null && p.store.get().table!.players.filter(Boolean).length === 2));
    // The last ship one square on, whichever way has room.
    const { rules, places } = a.store.get().table!;
    const moved = ([[0, 1], [0, -1], [1, 0], [-1, 0]] as const).map(([down, right]) => stepped(rules, places!, 4, down, right)).find((fleet) => fleet !== null)!;
    a.place(moved);
    expect(a.store.get().fleet).toEqual(moved);
    await until('the table says so too', () => !a.store.get().moved);
    expect(a.store.get().table!.places).toEqual(moved);
    a.ready(true);
    await until('Sam sees that Alex is ready', () => s.store.get().table!.players[0]!.ready);
    s.ready(true);
    await until('it begins for both', () => both.every((p) => p.store.get().table!.phase === 'play'));
    expect(shipsOf(a.store.get(), 0).map((ship) => ship.cells[0])).toEqual(moved.map((place) => place.at));
    for (const [i, p] of both.entries()) expect(p.store.get().table!.seas[1 - i]!.ships).toBeUndefined();
    let shots = 0;
    while (a.store.get().table!.phase === 'play') {
      await until(`somebody can shoot (after ${shots})`, () => both.some((p) => mayFire(p.store.get())) || a.store.get().table!.phase === 'over');
      const i = both.findIndex((p) => mayFire(p.store.get()));
      if (i < 0) break;
      const cell = botShot(rules, both[i]!.store.get().table!.seas[1 - i]!, 2);
      expect(canShoot(both[i]!.store.get()).has(cell)).toBe(true);
      expect(both[i]!.fire(cell)).toBe(true);
      expect(both[i]!.fire(cell)).toBe(false);
      await until('both see it', () => both.every((p) => p.store.get().table!.seas[1 - i]!.shots.some(([c]) => c === cell)));
      if (++shots > 200) throw new Error('more shots than two seas have squares');
      // The table takes eight messages a second from one person.
      await sleep(130);
    }
    await until('the end for both', () => both.every((p) => p.store.get().table!.phase === 'over'));
    const [x, y] = both.map((p) => p.store.get().table!);
    expect(x!.winner).toBe(y!.winner);
    expect(x!.players[1 - x!.winner!]!.left).toBe(0);
    expect(x!.seas.every((one) => one.ships?.length === 5)).toBe(true);
    s.again();
    await until('new ships to place', () => both.every((p) => p.store.get().table!.phase === 'place' && p.store.get().fleet !== null));
  });

  it('Sea Battle against Stub: it sits down, is ready and shoots back', async () => {
    const id = `play${random()}`;
    const alex = phone(id, 'Alex', 'astronaut');
    await until('Alex is in', () => alex.room.place === 'in');
    alex.desk.start({ game: 'sea', bot: 1 });
    await until('Stub sits', () => alex.desk.get().table?.what === 'sea' && alex.sea().store.get().table?.players[1]?.bot === 1);
    const a = alex.sea();
    a.ready(true);
    await until('it begins', () => a.store.get().table!.phase === 'play');
    for (let i = 0; i < 40 && a.store.get().table!.seas[0]!.shots.length === 0; i++) {
      await until('my turn, or Stub has shot', () => mayFire(a.store.get()) || a.store.get().table!.seas[0]!.shots.length > 0);
      if (mayFire(a.store.get())) a.fire([...canShoot(a.store.get())][0]!);
    }
    expect(a.store.get().table!.seas[0]!.shots.length).toBeGreaterThan(0);
  });

  it('the opener leaves the room: whoever stays keeps the table', async () => {
    const [alex, sam] = await two();
    alex.desk.start({ game: 'xox' });
    await join(alex, sam);
    alex.desk.close();
    alex.leave();
    await until('Alex is gone', () => sam.room.members.length === 1);
    expect(sam.desk.get().table).not.toBeNull();
    expect(sam.room.tables).toHaveLength(1);
  });
});
