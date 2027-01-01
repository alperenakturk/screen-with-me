import { afterAll, describe, expect, it as test } from 'vitest';
import { RoomConnection } from '@swm/shared/connection';
import { ServerClock } from '@swm/shared/clock';
import { expectedPosition, type ClientMessage, type ServerMessage } from '@swm/shared/protocol';
import { createBlocks } from '../src/core/blocks.ts';
import { letGo } from '../src/core/forget.ts';
import { momentsOf } from '../src/core/moments.ts';
import { partOf, stageOf } from '../src/core/recap.ts';
import { createRoomSession, type RoomSession, type RoomSessionOptions } from '../src/core/room-session.ts';
import { pinsNow, type RoomState } from '../src/core/room-store.ts';
import { FakePage } from './fake-page.ts';

/**
 * Phones (the app's own code, only YouTube's page is played by a stand-in) and a friend on the website in real rooms on
 * a real server. It looks at what each of them sees, never at messages.
 */
const SERVER = process.env.ROOM_SERVER ?? 'http://localhost:8787';
const A = 'aqz-KE-bpKQ';
const B = 'M7lc1UVf-VE';
const C = 'dQw4w9WgXcQ';
const it = test.concurrent;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const random = () => Math.random().toString(36).slice(2, 10);
const ends: (() => void)[] = [];
afterAll(() => { for (const end of ends) end(); });

async function until(what: string, ready: () => unknown, ms = 8000) {
  const began = Date.now();
  while (!ready()) {
    if (Date.now() - began > ms) throw new Error(`never happened: ${what}`);
    await sleep(25);
  }
  return Date.now() - began;
}

interface Phone {
  session: RoomSession;
  readonly room: RoomState;
  page: FakePage | null;
  seat: string;
  cid: string;
  /** A game's table takes the place of the video: YouTube's page goes, and comes back new. */
  rest(on: boolean): void;
  /** Seconds between this phone's video and where the room is. */
  readonly gap: number;
  lines(): string[];
}

function phone(roomId: string, name: string, { up = 500, ...how }: { up?: number } & Partial<Pick<FakePage, 'delay' | 'there' | 'back' | 'inner'>> & Partial<RoomSessionOptions> = {}): Phone {
  const { delay = 300, there = 30, back = 20, inner = 30, ...extra } = how;
  const cid = extra.cid ?? `app${name}${random()}${random()}`.slice(0, 32);
  const p = { page: null as FakePage | null, seat: '', cid } as Phone;
  let clock!: ServerClock;
  let resting = false;
  const session = createRoomSession({
    origin: SERVER, roomId, name, avatar: 'chef', cid, onSeat: (id) => { p.seat = id; },
    connect: (options) => { clock = options.clock; return new RoomConnection(options); }, ...extra,
  });
  p.session = session;
  Object.defineProperty(p, 'room', { get: () => session.store.get() });
  Object.defineProperty(p, 'gap', { get: () => Math.abs((p.page?.time ?? NaN) - expectedPosition(session.store.get().playback!, clock.now())) });
  p.lines = () => p.room.lines.map((l) => (l.kind === 'said' ? `${l.who.name}: ${l.text}` : `${l.kind} ${('who' in l && l.who?.name) || ''}`.trim()));
  // The screen: YouTube's page stands as long as a YouTube video is on. It needs half a second to load, or `up`.
  const look = () => {
    const first = session.store.get().place === 'in' && !resting ? session.first() : null;
    if (first && !p.page) {
      const page = Object.assign(new FakePage((m) => session.message(m), first.videoId, first.start), { delay, there, back, inner });
      p.page = page;
      session.view(page, first.videoId, first.start);
      setTimeout(() => page.ready(), up);
    } else if (!first && p.page) { p.page.close(); p.page = null; session.view(null); }
  };
  session.store.subscribe(look);
  p.rest = (on) => { resting = on; look(); };
  ends.push(() => { p.page?.close(); session.leave(); });
  return p;
}

/** A friend on the website. */
function site(roomId: string, name: string) {
  const got: ServerMessage[] = [];
  const line = new RoomConnection({ serverUrl: SERVER, roomId, name, cid: `web${name}${random()}${random()}`.slice(0, 32), client: 'web', clock: new ServerClock(), handover: false, onMessage: (m) => got.push(m) });
  line.connect();
  ends.push(() => line.close(4100));
  return {
    got, send: (m: ClientMessage) => line.send(m),
    /** What the room did, as this friend saw it. */
    saw: () => got.filter((m) => m.t === 'state').map((m) => `${m.action} by ${m.by.name || 'the room'}`),
    id: () => (got.find((m) => m.t === 'welcome') as Extract<ServerMessage, { t: 'welcome' }> | undefined)?.you ?? '',
    last: <T extends ServerMessage['t']>(t: T) => got.filter((m): m is Extract<ServerMessage, { t: T }> => m.t === t).at(-1),
  };
}
const inside = (...phones: Phone[]) => until('everybody is in', () => phones.every((p) => p.room.place === 'in'));
const youtube = (id: string) => ({ kind: 'youtube' as const, id });

describe('phones in a room', () => {
  it('a new room, chat, a private word, reactions, somebody leaves', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex', { create: 'Friday crew' });
    await inside(alex);
    await until('the room is saved with its name', () => alex.room.settings.saved && alex.room.settings.name === 'Friday crew');
    expect([alex.room.owner, alex.room.hostId]).toEqual([true, alex.seat]);
    const kim = phone(id, 'Kim');
    await inside(kim);
    const sam = site(id, 'Sam');
    await until('three people', () => alex.room.members.length === 3 && kim.room.members.length === 3);
    expect([kim.room.owner, kim.room.hostId]).toEqual([false, alex.seat]);
    kim.session.send({ t: 'chat', text: 'hello 🍿' });
    await until('hello', () => alex.lines().includes('Kim: hello 🍿') && kim.lines().includes('Kim: hello 🍿'));
    sam.send({ t: 'chat', text: 'only you', to: kim.seat });
    await until('the private word', () => kim.lines().includes('Sam: only you'));
    expect(kim.room.lines.at(-1)).toMatchObject({ kind: 'said', to: { id: kim.seat } });
    sam.send({ t: 'react', emoji: '😂' });
    await until('the laugh', () => alex.room.reactions.some((r) => r.emoji === '😂' && r.by === sam.id()));
    expect(alex.lines()).not.toContain('Sam: only you');
    kim.session.leave();
    await until('Kim is gone at once', () => alex.room.members.length === 2, 2000);
    expect(alex.lines().at(-1)).toBe('left Kim');
  });

  // Needs a server with the lab's powers: two hours together would be too long for a test.
  it('the evening\'s recap: asked for, shown to everybody with the same scenes, with a photo on the room\'s clock, and kept', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex');
    await inside(alex);
    const kim = phone(id, 'Kim');
    await inside(kim);
    const sam = site(id, 'Sam');
    await until('three people', () => alex.room.members.length === 3 && kim.room.members.length === 3);
    for (const text of ['one', 'two', 'three']) sam.send({ t: 'chat', text });
    await until('the chat', () => kim.lines().includes('Sam: three'));
    kim.session.send({ t: 'chat', text: 'four' });
    await until('Kim too', () => alex.lines().includes('Kim: four'));
    kim.session.send({ t: 'recap-ask' });
    await until('the host hears it, nobody else', () => alex.room.asked?.name === 'Kim');
    expect(kim.room.asked).toBeNull();
    alex.session.send({ t: 'recap-show' });
    // The answer itself: two people's messages may arrive in the other order, and then the recap starts at once.
    await until('too early', () => alex.room.notice?.code === 'recap_not_ready');
    expect(alex.room.recap).toBeNull();
    sam.send({ t: 'lab', op: 'recap-together' } as ClientMessage);
    await until('two hours together', () => stageOf(kim.room, Date.now()).is === 'ready');
    alex.session.send({ t: 'recap-show' });
    await until('it runs for both', () => alex.room.recap && kim.room.recap);
    expect(kim.room.recap!.facts).toEqual(alex.room.recap!.facts);
    expect([kim.room.recap!.by, kim.room.recap!.facts.at(-1)!.kind, stageOf(kim.room, Date.now()).is]).toEqual([alex.seat, 'summary', 'runs']);
    expect(momentsOf(kim.room.recap!.facts, [])).toContainEqual({ kind: 'talker', name: 'Sam', n: 3 });
    sam.send({ t: 'lab', op: 'recap-photo' } as ClientMessage);
    kim.session.send({ t: 'recap-pose', pose: 'out' });
    await until('Kim does not want to be in it', () => alex.room.recap?.photo?.poses?.[kim.seat] === 'out');
    const now = (p: Phone) => Date.now() + p.session.facts().offset;
    const part = (p: Phone) => partOf(p.room.recap!, { now: now(p), mine: null, crowd: 3 });
    await until('everybody is asked', () => part(alex).kind === 'ready' && part(kim).kind === 'ready');
    await until('the click', () => part(alex).kind === 'photo' && part(kim).kind === 'photo', 16_000);
    alex.session.send({ t: 'recap-end' });
    await until('over', () => !alex.room.recap && !kim.room.recap);
    expect(stageOf(kim.room, Date.now()).is).toBe('shown');
    expect(kim.room.earlier).toEqual([]);
    // Four hours without a word: the next one begins a new evening, and this one is among the earlier ones.
    sam.send({ t: 'lab', op: 'recap-gap' } as ClientMessage);
    sam.send({ t: 'chat', text: 'good morning' });
    await until('it is kept', () => kim.room.earlier.length === 1 && alex.room.earlier.length === 1);
    expect(kim.room.earlier[0]).toMatchObject({ chat: 4, shown: true });
  });

  it('a pinned moment is one for everybody, and at film time the room starts by itself', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex');
    await inside(alex);
    const sam = site(id, 'Sam');
    await until('Sam is in', () => alex.room.members.length === 2);
    alex.session.send({ t: 'load', media: youtube('aqz-KE-bpKQ'), title: 'Big Buck Bunny' });
    await until('it plays', () => alex.room.playback?.item && !alex.room.playback.paused);
    alex.session.jump(100);
    await until('everybody is at 1:40', () => sam.saw().includes('seek by Alex'));
    sam.send({ t: 'pin', note: 'the squirrel' });
    await until('the pin', () => pinsNow(alex.room).length === 1);
    const [pin] = pinsNow(alex.room);
    expect([pin!.note, pin!.at >= 98 && pin!.at < 110, alex.lines().at(-1)]).toEqual(['the squirrel', true, 'pin Sam']);
    alex.session.pause();
    await until('the pause', () => alex.room.playback!.paused);
    alex.session.jump(pin!.at);
    await until('back at the pin', () => Math.abs(alex.room.playback!.position - pin!.at) < 0.01);
    alex.session.send({ t: 'settings', startsAt: Math.round(Date.now() + alex.session.facts().offset + 2500) });
    await until('the film time', () => alex.room.settings.startsAt !== undefined && sam.last('settings')?.settings.startsAt !== undefined);
    expect(alex.room.playback!.paused).toBe(true);
    await until('the room starts', () => !alex.room.playback!.paused, 6000);
    expect(sam.saw().at(-1)).toMatch(/^play by /);
    expect([alex.room.settings.startsAt, alex.room.lines.filter((l) => l.kind === 'film').map((l) => l.kind === 'film' && l.begun)]).toEqual([undefined, [false, true]]);
  });

  it('a private word reaches one person, a block hides everything, whoever is removed stays out', async () => {
    const id = `app${random()}`;
    const kept = new Map<string, string>();
    const blocks = createBlocks({ get: (k) => kept.get(k) ?? null, set: (k, v) => void kept.set(k, v), clear: () => kept.clear() }).room(id);
    const alex = phone(id, 'Alex', { blocks });
    await inside(alex);
    const kim = phone(id, 'Kim');
    const sam = site(id, 'Sam');
    await inside(kim);
    await until('Sam is in', () => alex.room.members.length === 3);
    const samHere = () => alex.room.members.find((m) => m.name === 'Sam')!;

    alex.session.send({ t: 'chat', text: 'only you, Sam', to: samHere().id });
    await until('Sam has it, and Alex sees their own words', () => sam.got.some((m) => m.t === 'chat' && m.message.text === 'only you, Sam') && alex.lines().includes('Alex: only you, Sam'));
    sam.send({ t: 'chat', text: 'hello all' });
    await until('hello', () => alex.lines().includes('Sam: hello all') && kim.lines().includes('Sam: hello all'));
    expect(kim.lines()).not.toContain('Alex: only you, Sam');

    blocks.add(samHere());
    expect(alex.lines()).not.toContain('Sam: hello all');
    sam.send({ t: 'chat', text: 'and now?' });
    sam.send({ t: 'react', emoji: '😂' });
    sam.send({ t: 'rename', name: 'Nobody' } as ClientMessage);
    await until('Kim sees Nobody', () => kim.room.members.some((m) => m.name === 'Nobody') && kim.lines().includes('Sam: and now?'));
    sam.send({ t: 'chat', text: 'me again' });
    await until('Kim hears Nobody', () => kim.lines().includes('Nobody: me again'));
    kim.session.send({ t: 'chat', text: 'after that' });
    await until('Alex hears Kim', () => alex.lines().includes('Kim: after that'));
    expect(alex.lines().filter((l) => /and now|me again/.test(l))).toEqual([]);
    expect([alex.room.reactions, kim.room.reactions.length]).toEqual([[], 1]);

    // Whoever is not host cannot remove anybody.
    kim.session.send({ t: 'kick', id: alex.seat });
    await until('the room says no', () => kim.room.notice?.code === 'not_host');
    alex.session.send({ t: 'kick', id: kim.seat });
    await until('Kim is out', () => kim.room.place === 'ended' && kim.room.ended === 'removed');
    await until('the others read it', () => alex.lines().includes('removed Kim'));
    const again = phone(id, 'Kim', { cid: kim.cid });
    await until('and stays out', () => again.room.place === 'ended' && again.room.ended === 'removed');
  });

  it('the host\'s rules: who steers, the queue, the door, who comes back, handing over', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex');
    await inside(alex);
    const kim = phone(id, 'Kim');
    await inside(kim);
    const refused = async (what: string, act: () => void) => {
      const before = kim.room.notice?.key;
      act();
      await until(`no: ${what}`, () => kim.room.notice?.key !== before && kim.room.notice?.code === 'not_host');
    };

    alex.session.send({ t: 'settings', hostOnly: true, lockQueue: true });
    await until('Kim reads the rules', () => kim.room.settings.hostOnly === true && kim.room.settings.lockQueue === true);
    await refused('a video', () => kim.session.send({ t: 'load', media: youtube(A) }));
    await refused('the queue', () => kim.session.send({ t: 'enqueue', media: youtube(A) }));
    await refused('the rules', () => kim.session.send({ t: 'settings', hostOnly: false }));

    alex.session.send({ t: 'settings', knock: true });
    await until('the door is shut', () => alex.room.settings.knock === true);
    const max = phone(id, 'Max');
    await until('Max waits', () => max.room.place === 'door' && alex.room.knocks.length === 1);
    const pat = phone(id, 'Pat');
    await until('Pat too', () => pat.room.place === 'door' && alex.room.knocks.length === 2);
    expect([alex.room.knocks.map((k) => k.name), kim.room.knocks, kim.room.bans]).toEqual([['Max', 'Pat'], [], []]);
    alex.session.send({ t: 'knock-answer', id: alex.room.knocks[0]!.id, allow: false });
    await until('Max is turned away', () => max.room.place === 'ended' && max.room.ended === 'removed' && alex.room.bans.length === 1);
    alex.session.send({ t: 'knock-answer', id: alex.room.knocks[0]!.id, allow: true });
    await inside(pat);

    const early = phone(id, 'Max', { cid: max.cid });
    await until('not without a word', () => early.room.place === 'ended');
    alex.session.send({ t: 'unban', id: alex.room.bans[0]!.id });
    await until('nobody is out', () => alex.room.bans.length === 0);
    const later = phone(id, 'Max', { cid: max.cid });
    await until('Max may knock again', () => later.room.place === 'door' && alex.room.knocks.length === 1);

    alex.session.send({ t: 'kick', id: pat.seat });
    await until('Pat is out', () => alex.room.bans.length === 1);
    alex.session.send({ t: 'make-host', id: kim.seat });
    await until('Kim is host, with everything that belongs to it', () => kim.room.owner && kim.room.hostId === kim.seat && kim.room.bans.length === 1 && kim.room.knocks.length === 1);
    expect([alex.room.owner, alex.room.hostId]).toEqual([false, kim.seat]);
    kim.session.send({ t: 'knock-answer', id: kim.room.knocks[0]!.id, allow: true });
    await inside(later);
  });

  it('"delete my data" stops keeping the rooms I host, and touches nobody else\'s', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex', { create: 'Cozy Couch' });
    await until('the room is kept', () => alex.room.settings.saved === true);
    const kim = phone(id, 'Kim');
    await inside(kim);
    kim.session.leave();
    expect(await letGo(id, { origin: SERVER, cid: kim.cid, name: 'Kim', avatar: 'fairy' })).toBe(true);
    expect(alex.room.settings.saved).toBe(true);
    const sam = site(id, 'Sam');
    await until('Sam is in', () => sam.id() !== '');
    alex.session.leave();
    expect(await letGo(id, { origin: SERVER, cid: alex.cid, name: 'Alex', avatar: 'chef' })).toBe(true);
    await until('Sam hears it', () => sam.got.some((m) => m.t === 'settings' && m.settings.saved === false));
  });

  it('watching: phones and the website stay together through play, pause, a jump and the next video', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex');
    await inside(alex);
    const kim = phone(id, 'Kim');
    const sam = site(id, 'Sam');
    await inside(kim);
    await until('Sam is in', () => sam.id());
    const together = (what: string) => until(what, () => [alex, kim].every((p) => p.page?.state === 1 && p.gap < 1), 12_000);

    kim.session.send({ t: 'enqueue', media: youtube(A) });
    await together('the first video plays everywhere');
    expect(alex.lines()).toContain('opened Kim');
    await sleep(3000);
    expect([alex.gap < 1, kim.gap < 1]).toEqual([true, true]);

    const { item, position, updatedAt } = sam.last('state')!.state;
    sam.send({ t: 'pause', position: position + (Date.now() - updatedAt) / 1000, at: Date.now() });
    await until('both stop', () => [alex, kim].every((p) => p.page!.state === 2 && p.gap < 1));
    expect(kim.room.last).toMatchObject({ action: 'pause', by: { name: 'Sam' } });
    kim.session.play();
    await together('Kim starts it again for everybody');
    expect(alex.room.last).toMatchObject({ action: 'play', by: { name: 'Kim' } });

    await sleep(1500);
    alex.page!.jump(200);
    await until('Alex jumps, all follow', () => kim.page!.time > 199 && kim.gap < 1 && alex.gap < 1);
    sam.send({ t: 'enqueue', media: youtube(B) });
    sam.send({ t: 'enqueue', media: youtube(C) });
    await until('the queue', () => alex.room.queue.length === 2);
    alex.session.send({ t: 'vote', id: alex.room.queue[1]!.id, up: true });
    await until('one vote', () => kim.room.queue.some((q) => (q.votes ?? 0) > 0));
    alex.session.send({ t: 'dequeue', id: alex.room.queue.find((q) => q.media.kind === 'youtube' && q.media.id === C)!.id });
    await until('one left', () => kim.room.queue.length === 1);
    kim.session.send({ t: 'next', from: item!.id });
    await until('the next video', () => [alex, kim].every((p) => p.page!.video === B));
    await together('the next video plays everywhere');
    await sleep(2500);
    expect([alex.page!.state, kim.page!.state, sam.last('state')!.state.paused]).toEqual([1, 1, false]);
  });

  it('only the host steers: what a guest does in the player is undone at once', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex');
    await inside(alex);
    const kim = phone(id, 'Kim');
    await inside(kim);
    alex.session.send({ t: 'settings', hostOnly: true });
    alex.session.send({ t: 'load', media: youtube(A) });
    await until('it plays', () => [alex, kim].every((p) => p.page?.state === 1 && p.gap < 1), 12_000);
    await sleep(2500);
    kim.page!.become(2);
    await until('Kim is told', () => kim.room.notice?.code === 'not_host');
    await until('and plays on', () => kim.page!.state === 1 && kim.gap < 1, 1500);
    kim.page!.jump(300);
    await until('a jump too', () => kim.gap < 1 && kim.page!.time < 100, 3000);
    expect([alex.page!.state, alex.gap < 1]).toEqual([1, true]);
  });

  it('a room with a door: the newcomer waits, the host lets them in, or not', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex');
    await inside(alex);
    alex.session.send({ t: 'settings', knock: true });
    await until('the door', () => alex.room.settings.knock);
    const kim = phone(id, 'Kim');
    await until('Kim waits', () => kim.room.place === 'door' && kim.room.hostHere && alex.room.knocks.length === 1);
    expect(kim.room.members).toEqual([]);
    alex.session.send({ t: 'knock-answer', id: alex.room.knocks[0]!.id, allow: true });
    await inside(kim);
    const max = phone(id, 'Max');
    await until('Max waits', () => alex.room.knocks.length === 1 && alex.room.knocks[0]!.name === 'Max');
    alex.session.send({ t: 'knock-answer', id: alex.room.knocks[0]!.id, allow: false });
    await until('Max is refused', () => max.room.ended === 'removed');
  });

  it('a locked phone keeps its place and its role, and comes back to where the room is', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex');
    await inside(alex);
    const kim = phone(id, 'Kim');
    await inside(kim);
    kim.session.send({ t: 'load', media: youtube(A) });
    await until('it plays', () => [alex, kim].every((p) => p.page?.state === 1 && p.gap < 1), 12_000);
    await sleep(1500);
    const seat = alex.seat;
    alex.session.away(true);
    await until('Kim sees the moon', () => kim.room.members.some((m) => m.id === seat && m.away));
    await until('its video stands still', () => alex.page!.state === 2, 500);
    await sleep(3000);
    expect([kim.page!.state, kim.room.playback!.paused, kim.gap < 1]).toEqual([1, false, true]);
    alex.session.away(false);
    await until('Alex is back', () => alex.page!.state === 1 && alex.gap < 1 && kim.room.members.every((m) => !m.away));
    expect([alex.seat, alex.room.hostId, kim.room.hostId]).toEqual([seat, seat, seat]);
    // Nothing of it was worth a line in the chat.
    expect(kim.lines()).toEqual(['opened Kim']);

    // Locked and unlocked in a hurry.
    for (let i = 0; i < 4; i++) { alex.session.away(true); await sleep(150); alex.session.away(false); await sleep(150); }
    await until('one Alex, here', () => alex.room.link === 'open' && kim.room.members.length === 2 && kim.room.members.every((m) => !m.away) && alex.page!.state === 1 && alex.gap < 1);
    await sleep(1500);
    expect([alex.seat, kim.room.members.length, kim.page!.state, kim.lines()]).toEqual([seat, 2, 1, ['opened Kim']]);
  });

  it('a game takes the video away: the room plays on, and the phone comes back to where it is without moving it', async () => {
    const id = `app${random()}`;
    const sam = site(id, 'Sam');
    await until('Sam is in', () => sam.id());
    const alex = phone(id, 'Alex');
    const kim = phone(id, 'Kim');
    await Promise.all([inside(alex), inside(kim)]);
    sam.send({ t: 'load', media: youtube(A) });
    await until('it plays', () => [alex, kim].every((p) => p.page?.state === 1 && p.gap < 1), 12_000);
    const before = sam.saw();
    alex.rest(true);
    expect(alex.page).toBeNull();
    await sleep(3000);
    expect([kim.page!.state, kim.gap < 1, kim.room.playback!.paused, kim.room.waiting]).toEqual([1, true, false, []]);
    // Once more in a hurry: there and back again before the page is even up.
    for (const on of [false, true, false]) { alex.rest(on); await sleep(200); }
    await until('Alex is with the room again', () => alex.page?.state === 1 && alex.gap < 1);
    // Somebody pauses meanwhile: the page comes back standing still.
    alex.rest(true);
    const { position, updatedAt } = sam.last('state')!.state;
    sam.send({ t: 'pause', position: position + (Date.now() - updatedAt) / 1000, at: Date.now() });
    await until('Kim stands', () => kim.page!.state === 2);
    const stands = kim.room.playback!.position;
    alex.rest(false);
    await until('Alex has the page', () => alex.page);
    await sleep(2500);
    expect([alex.page!.state === 1, kim.room.playback!.paused, kim.room.playback!.position]).toEqual([false, true, stands]);
    // What the room heard: the pause, and nothing from the phone at the table.
    expect(sam.saw()).toEqual([...before, 'pause by Sam']);
  }, 30_000);

  it('slow phones move nobody: one comes late into a playing room, one into a paused room, one is locked for a blink', async () => {
    const id = `app${random()}`;
    const sam = site(id, 'Sam');
    await until('Sam is in', () => sam.id());
    const slow = { there: 150, back: 100, inner: 60, delay: 1500 };
    sam.send({ t: 'settings', waitForAll: false });
    sam.send({ t: 'load', media: youtube(A) });
    await until('it is on', () => sam.last('state'));
    sam.send({ t: 'seek', position: 200.9, at: Date.now() });
    const late = phone(id, 'Alex', { ...slow, up: 6000 });
    await until('the late one is with the room', () => late.page?.state === 1 && late.gap < 1, 14_000);
    for (const hold of [80, 200]) { late.session.away(true); await sleep(hold); late.session.away(false); await sleep(3000); }
    await until('it is still with the room', () => late.page!.state === 1 && late.gap < 1);
    const { position, updatedAt } = sam.last('state')!.state;
    sam.send({ t: 'pause', position: position + (Date.now() - updatedAt) / 1000, at: Date.now() });
    await until('paused', () => late.page!.state === 2);
    const kim = phone(id, 'Kim', slow);
    await until('Kim sees the video', () => kim.page);
    await sleep(5000);
    expect([late.page!.state, kim.page!.state, sam.last('state')!.state.paused]).toEqual([2, 5, true]);
    expect(sam.saw()).toEqual(['load by Sam', 'seek by Sam', 'pause by Sam']);
  }, 45_000);

  it('Shorts: everybody swipes, somebody goes back, nobody is lost', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex', { create: 'Friday crew', delay: 500 });
    await inside(alex);
    const kim = phone(id, 'Kim', { delay: 900, there: 80, back: 80 });
    await inside(kim);
    const sam = site(id, 'Sam');
    await until('Sam is in', () => alex.room.members.length === 3);
    const short = (n: number) => ({ kind: 'youtube' as const, id: `short-${String(n).padStart(5, '0')}`, short: true as const });
    for (let n = 0; n < 8; n++) { sam.send({ t: 'enqueue', media: short(n) }); await sleep(300); }
    const on = (p: Phone) => p.room.playback?.item?.id;
    await until('the first one plays', () => alex.page?.state === 1 && kim.page?.state === 1);
    const first = on(alex);
    for (const who of ['alex', 'kim', 'sam', 'both', 'alex'] as const) {
      const before = on(alex)!;
      if (who === 'alex' || who === 'both') expect(alex.session.next()).toBe(true);
      if (who === 'kim' || who === 'both') expect(kim.session.next()).toBe(true);
      if (who === 'sam') sam.send({ t: 'next', from: before });
      await until(`${who} went on`, () => on(alex) !== before && on(kim) === on(alex));
      await until('it plays', () => alex.page!.state === 1 && kim.page!.state === 1, 4000);
      await sleep(1500);
      expect(Math.max(alex.gap, kim.gap), who).toBeLessThan(1);
      expect([alex.page!.video, kim.page!.video]).toEqual(Array(2).fill((alex.room.playback!.item!.media as { id: string }).id));
    }
    // Two at once were one step: five moves, five further.
    expect(alex.room.queue).toHaveLength(2);
    for (let i = 0; i < 5; i++) {
      const before = on(kim);
      expect(kim.session.prev(true)).toBe(true);
      await until('one back', () => on(kim) !== before && on(alex) === on(kim));
      await sleep(300);
    }
    expect(on(alex)).toBe(first);
    // Nothing before that: the server is silent, and the video goes on where the room is.
    expect(alex.session.prev(true)).toBe(true);
    await until('it goes on', () => alex.room.player.moving === null && alex.page!.state === 1, 5000);
    // Six steps in two seconds: a slow phone may need a moment to be where the room is.
    await until('both are where the room is', () => alex.gap < 1 && kim.gap < 1);
    await sleep(1500);
    expect([on(alex), alex.gap < 1, kim.gap < 1]).toEqual([first, true, true]);
  }, 60_000);

  it('a row of Shorts: a phone starts it, a friend goes on with it, and it stops', async () => {
    const id = `app${random()}`;
    const page = (from: number) => ({ items: Array.from({ length: 12 }, (_, i) => ({ id: `row-${String(from + i).padStart(7, '0')}`, title: 'A Short', channel: 'Lab', duration: 20, live: false, short: true })), next: String(from + 12) });
    const asks: string[] = [];
    const feed = (name: string) => async (_source: unknown, _kind: unknown, at: string | null) => { asks.push(name); return page(Number(at ?? 0)); };
    const alex = phone(id, 'Alex', { feed: feed('Alex') });
    await inside(alex);
    const kim = phone(id, 'Kim', { feed: feed('Kim') });
    await inside(kim);
    expect(alex.session.feed.start('Animals', { kind: 'pool', pool: 'animals' })).toBe(true);
    await until('the first one plays and more wait', () => kim.room.playback?.item && kim.room.queue.length === 7, 15_000);
    expect([kim.room.feed?.label, kim.room.feed?.by, asks]).toEqual(['Animals', alex.seat, ['Alex']]);
    const seen = new Set([alex.room.playback!.item!, ...alex.room.queue].map((i) => (i.media as { id: string }).id));
    alex.session.leave();
    await until('Kim runs it', () => kim.room.feed?.by === kim.seat, 6000);
    for (let i = 0; i < 5; i++) { const before = kim.room.playback!.item!.id; kim.session.next(); await until('on', () => kim.room.playback!.item!.id !== before); await sleep(400); }
    await until('filled up again', () => kim.room.queue.length > 5, 15_000);
    expect(asks).toContain('Kim');
    const waiting = kim.room.queue.map((i) => (i.media as { id: string }).id);
    expect(new Set(waiting).size).toBe(waiting.length);
    expect(waiting.filter((v) => seen.has(v)).length).toBeLessThanOrEqual(2);
    expect(kim.session.feed.stop()).toBe(true);
    await until('stopped', () => kim.room.feed === null);
    const left = kim.room.queue.length;
    await sleep(3000);
    expect(kim.room.queue.length).toBe(left);
  }, 60_000);

  it('an app that was closed and opened again gets its seat and its room back', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex', { create: 'Friday crew' });
    await inside(alex);
    const kim = phone(id, 'Kim');
    await inside(kim);
    // Locked first; then the phone throws the app out of its memory, and nothing more comes from it.
    alex.session.away(true);
    await until('away', () => kim.room.members.some((m) => m.id === alex.seat && m.away));
    const again = phone(id, 'Alex', { cid: alex.cid, prev: alex.seat });
    await inside(again);
    await until('Kim sees one Alex', () => kim.room.members.length === 2 && kim.room.members.every((m) => !m.away));
    expect([again.seat, again.room.owner, kim.room.hostId]).toEqual([alex.seat, true, alex.seat]);
    expect(kim.lines()).toEqual([]);
  });

  it('removed by the host: over, and the door stays shut', async () => {
    const id = `app${random()}`;
    const alex = phone(id, 'Alex');
    await inside(alex);
    const kim = phone(id, 'Kim');
    await inside(kim);
    alex.session.send({ t: 'kick', id: kim.seat });
    await until('Kim is out', () => kim.room.ended === 'removed');
    await until('Alex reads it', () => alex.lines().includes('removed Kim') && alex.room.members.length === 1);
    expect(alex.lines()).not.toContain('left Kim');
    const again = phone(id, 'Kim', { cid: kim.cid });
    await until('no way back', () => again.room.ended === 'removed');
  });
});
