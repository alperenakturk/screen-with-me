import { describe, expect, it } from 'vitest';
import { behind, doorKey, outsideOf } from './outside.ts';
import type { SavedRoom } from './saved-rooms.ts';

const room = (id: string, more: Partial<SavedRoom> = {}): SavedRoom => ({ id, name: `Room ${id}`, at: 1, ...more });
const nameOf = (one: SavedRoom) => one.name ?? 'Cosy Corner';

describe('what the phone shows outside the app', () => {
  it('names the newest rooms by a key that does not open them', () => {
    const list = ['one1', 'two2', 'three3', 'four4'].map((id) => room(id));
    const { rooms, known } = outsideOf([{ ...list[0]!, name: null }, ...list.slice(1)], 1000, nameOf);
    expect(rooms.map((r) => r.name)).toEqual(['Cosy Corner', 'Room two2', 'Room three3']);
    expect(rooms[0]!.key).toBe(doorKey('one1'));
    // Every room of the list keeps its own icon on the home screen, not only the three newest.
    expect(known).toEqual(list.map((r) => doorKey(r.id)));
    // A room's id lets anybody in: nothing outside the app may carry it.
    expect(JSON.stringify(outsideOf(list, 1000, () => 'x'))).not.toMatch(/one1|two2|three3|four4/);
    expect(new Set(known).size).toBe(4);
    expect(doorKey('one1')).toMatch(/^[\w-]{16}$/);
  });

  it('knows the films that are still to come, the next one first', () => {
    const { films } = outsideOf([room('a1', { film: 9000 }), room('b2', { film: 500, remind: true }), room('c3', { film: 4000, remind: true }), room('d4')], 1000, nameOf);
    expect(films).toEqual([
      { key: doorKey('c3'), name: 'Room c3', at: 4000, remind: true },
      { key: doorKey('a1'), name: 'Room a1', at: 9000, remind: false },
    ]);
  });
});

describe('coming in from outside', () => {
  const list = [room('one1'), room('two2')];
  it('goes straight into a room of the list, or makes a new one', () => {
    expect(behind({ key: doorKey('two2'), shared: false }, null, list)).toEqual({ way: 'in', to: { room: 'two2' } });
    expect(behind({ key: 'new', shared: false }, null, list)).toEqual({ way: 'in', to: 'new' });
  });
  it('asks at the door when another app stands behind it: any app can share', () => {
    expect(behind({ key: doorKey('two2'), shared: true }, null, list)).toEqual({ way: 'ticket', to: { room: 'two2' } });
    expect(behind({ key: 'new', shared: true }, null, list)).toBeNull();
  });
  it('takes nobody out of a room without a question', () => {
    expect(behind({ key: doorKey('two2'), shared: false }, 'one1', list)).toEqual({ way: 'ask', to: { room: 'two2' } });
    expect(behind({ key: 'new', shared: false }, 'one1', list)).toEqual({ way: 'ask', to: 'new' });
    expect(behind({ key: doorKey('two2'), shared: true }, 'one1', list)).toEqual({ way: 'ask', to: { room: 'two2' } });
    expect(behind({ key: doorKey('one1'), shared: false }, 'one1', list)).toBeNull();
  });
  it('leads nowhere for a room that was forgotten', () => {
    expect(behind({ key: doorKey('gone'), shared: false }, null, list)).toBeNull();
  });
});
