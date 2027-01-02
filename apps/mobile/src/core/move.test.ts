import { decodeMove, encodeMove, packMove, type MoveKey } from '@swm/shared/move';
import { beforeEach, describe, expect, it } from 'vitest';
import { createEmojis } from './emojis.ts';
import { createMover, myThings, type Mover } from './move.ts';
import { profile } from './profile.ts';
import { savedRooms } from './saved-rooms.ts';
import type { PlainStore } from './stores.ts';

const A = 'abcdefghij', B = 'bbcdefghij';
const emoji = (n: number) => `data:image/png;base64,${'iVBORw0KGgo'}${String(n).padStart(5, 'A')}`;

function phone(entries: Record<string, string> = {}) {
  const kept = new Map(Object.entries(entries));
  const plain: PlainStore = { get: (key) => kept.get(key) ?? null, set: (key, value) => { kept.set(key, value); }, clear: () => kept.clear() };
  const parts = { rooms: savedRooms(plain), mine: profile(plain), emojis: createEmojis(plain), plain, nameOf: (room: { id: string; name: string | null }) => room.name ?? `Room ${room.id[0]}` };
  return { kept, ...parts, things: myThings(parts) };
}
const full = () => {
  const old = phone({ identity: 'secret', blocks: 'who', evenings: 'tickets', 'knows-voice': '1', fiveFrames: JSON.stringify({ stats: { en: { played: 3 } } }) });
  old.mine.set('Alex', 'chef');
  old.rooms.seen({ id: A, name: 'Friday crew', at: 50, me: 'member-1', face: 'robot', mine: true, film: 9e12 });
  old.rooms.remind(A, true);
  old.rooms.seen({ id: B, name: null, at: 70 });
  old.emojis.keep(emoji(1));
  old.emojis.keep(emoji(2));
  return old;
};

describe('what goes', () => {
  it('is only the website\'s seven things, in its shape', () => {
    const blob = packMove(full().things.get, 1);
    expect(Object.keys(blob.items).sort()).toEqual(['avatar', 'fiveFrames', 'name', 'savedRooms', 'stickerCollection']);
    expect(blob.items).toMatchObject({ name: 'Alex', avatar: 'chef' });
    expect(JSON.parse(blob.items.savedRooms!)).toEqual([{ id: B, name: 'Room b', at: 70 }, { id: A, name: 'Friday crew', at: 50, mine: true }]);
    expect(JSON.parse(blob.items.stickerCollection!)).toEqual([emoji(1), emoji(2)]);
  });

  it('never carries the phone\'s secret, who I am in a room, whom I blocked, my tickets or what I have been told', () => {
    const text = encodeMove(packMove(full().things.get));
    for (const word of ['secret', 'member-1', 'who', 'tickets', 'knows', 'remind', 'robot']) expect(text, word).not.toContain(word);
  });

  it('is nothing where there is nothing', () => expect(packMove(phone().things.get).items).toEqual({}));
});

/** A line to the server, and what it was told. */
function table(things = full().things, codes = ['123456', '234567', '345678', '456789']) {
  const lines: { address: string; said: { t: string; data?: string }[]; closed: boolean; hear(m: unknown): void; drop(code: number): void }[] = [];
  const mover: Mover = createMover({
    origin: 'https://rooms.example.com', things, code: () => codes.shift()!,
    open(address) {
      const line = {
        onmessage: null as ((event: { data?: unknown }) => void) | null, onclose: null as ((event: { code?: number }) => void) | null, address, said: [] as { t: string; data?: string }[], closed: false,
        send: (text: string) => { line.said.push(JSON.parse(text)); }, close: () => { line.closed = true; },
        hear: (m: unknown) => line.onmessage?.({ data: typeof m === 'string' ? m : JSON.stringify(m) }), drop: (code: number) => line.onclose?.({ code }),
      };
      lines.push(line);
      return line;
    },
  });
  return { mover, lines, last: () => lines.at(-1)! };
}

describe('sending', () => {
  it('sends only after my yes, and once', () => {
    const { mover, last } = table();
    mover.send();
    expect(last().address).toBe('wss://rooms.example.com/api/move/123456/ws?role=send');
    expect(mover.get()).toEqual({ at: 'opening', way: 'send', code: '123456' });
    last().hear({ t: 'waiting', ttl: 1 });
    mover.answer(true);
    expect(last().said).toEqual([]);
    last().hear({ t: 'asking' });
    expect(mover.get().at).toBe('asking');
    mover.answer(true);
    mover.answer(true);
    expect(last().said.map(({ t }) => t)).toEqual(['send']);
    expect(decodeMove(last().said[0]!.data)?.items.name).toBe('Alex');
    last().hear({ t: 'sent' });
    last().drop(1000);
    expect(mover.get().at).toBe('sent');
  });

  it('a no sends nothing and ends the code', () => {
    const { mover, last } = table();
    mover.send();
    last().hear({ t: 'asking' });
    mover.answer(false);
    expect(last().said).toEqual([{ t: 'refuse' }]);
    expect(last().closed).toBe(true);
    expect(mover.get().at).toBe('refused');
  });

  it('makes another code when somebody has the same, and says when it ran out or the line broke', () => {
    const { mover, lines, last } = table();
    mover.send();
    last().hear({ t: 'taken' });
    expect(mover.get()).toMatchObject({ at: 'opening', code: '234567' });
    lines[0]!.drop(4009);
    expect(mover.get().at).toBe('opening');
    last().hear({ t: 'waiting' });
    last().drop(4010);
    expect(mover.get()).toEqual({ at: 'over', way: 'send', why: 'expired' });
    mover.send();
    last().drop(1006);
    expect(mover.get()).toEqual({ at: 'over', way: 'send', why: 'failed' });
  });

  it('whoever leaves the page takes the code along', () => {
    const { mover, last } = table();
    mover.send();
    mover.stop();
    expect(last().closed).toBe(true);
    last().hear({ t: 'asking' });
    expect(mover.get()).toEqual({ at: 'start' });
  });
});

describe('bringing it here', () => {
  let here: ReturnType<typeof phone>;
  beforeEach(() => { here = phone(); });
  const data = () => encodeMove(packMove(full().things.get));

  it('writes nothing before my yes', () => {
    const { mover, last } = table(here.things);
    mover.type();
    mover.ask('12345');
    expect(mover.get().at).toBe('type');
    mover.ask('123456');
    expect(last().address).toBe('wss://rooms.example.com/api/move/123456/ws?role=get');
    last().hear({ t: 'blob', data: data() });
    expect(mover.get()).toEqual({ at: 'offer', way: 'get', keys: ['fiveFrames', 'savedRooms', 'stickerCollection', 'name', 'avatar'] });
    expect(here.kept.size).toBe(0);
    mover.take(false);
    expect(mover.get().at).toBe('kept');
    mover.take(true);
    expect(here.kept.size).toBe(0);
  });

  it('then everything is here, and a room I hosted is not mine on this phone', () => {
    const { mover, last } = table(here.things);
    mover.ask('123456');
    last().hear({ t: 'blob', data: data() });
    mover.take(true);
    expect(mover.get().at).toBe('done');
    expect(here.mine.get()).toEqual({ name: 'Alex', avatar: 'chef' });
    expect(here.rooms.list()).toEqual([{ id: B, name: null, at: 70 }, { id: A, name: 'Friday crew', at: 50 }]);
    expect(here.emojis.get()).toEqual([emoji(2), emoji(1)]);
    expect(here.kept.get('fiveFrames')).toContain('3');
    mover.ask('123456');
    last().hear({ t: 'blob', data: data() });
    expect(mover.get().at).toBe('nothing');
  });

  it('keeps my name, what this phone knows of a room, and the game that got further', () => {
    here.mine.set('Sam', 'robot');
    here.rooms.seen({ id: A, name: 'Our crew', at: 10, me: 'member-9', mine: true });
    here.kept.set('fiveFrames', JSON.stringify({ stats: { en: { played: 8 } } }));
    const { mover, last } = table(here.things);
    mover.ask('123456');
    last().hear({ t: 'blob', data: data() });
    mover.take(true);
    expect(here.mine.get()?.name).toBe('Sam');
    expect(here.rooms.list().find(({ id }) => id === A)).toEqual({ id: A, name: 'Our crew', at: 50, me: 'member-9', mine: true });
    expect(here.kept.get('fiveFrames')).toContain('8');
  });

  it('takes nothing strange', () => {
    const { mover, last } = table(here.things);
    const give = (items: Partial<Record<MoveKey | 'identity', unknown>>) => { mover.ask('123456'); last().hear({ t: 'blob', data: JSON.stringify({ v: 1, at: 1, items }) }); mover.take(true); };
    give({ identity: 'theirs', savedRooms: JSON.stringify([{ id: '../admin', name: 'x', at: 1 }]), stickerCollection: JSON.stringify(['data:image/svg+xml;base64,AAAA', 'https://evil.example/a.png']), name: 'Only a name' });
    expect(here.kept.get('identity')).toBeUndefined();
    expect(here.rooms.list()).toEqual([]);
    expect(here.emojis.get()).toEqual([]);
    expect(here.mine.get()).toBeNull();
    give({ fiveFrames: JSON.stringify({ stats: { en: { played: 9 } }, more: 'x'.repeat(60_000) }) });
    expect(here.kept.get('fiveFrames')).toBeUndefined();
    mover.ask('123456');
    last().hear('no json');
    last().hear({ t: 'blob', data: '<html>' });
    expect(mover.get()).toEqual({ at: 'over', way: 'get', why: 'bad' });
  });

  it('says why nothing came', () => {
    const { mover, last } = table(here.things);
    for (const why of ['none', 'busy', 'refused'] as const) {
      mover.ask('123456');
      last().hear({ t: 'waiting' });
      last().hear({ t: why });
      expect(mover.get()).toEqual({ at: 'over', way: 'get', why });
    }
    mover.ask('123456');
    last().drop(1006);
    expect(mover.get()).toEqual({ at: 'over', way: 'get', why: 'failed' });
  });
});
