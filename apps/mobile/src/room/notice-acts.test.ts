import { describe, expect, it, vi } from 'vitest';
import type { Notice } from './notice.ts';
import { actsOf } from './notice-acts.ts';

const session = { send: vi.fn(() => true), play: vi.fn(), next: vi.fn(), retry: vi.fn(), jump: vi.fn() };
const about = { session: session as never, me: 'me', onAdd: null, onSay: vi.fn(), onBoth: vi.fn(), onLater: vi.fn(), onShow: vi.fn(), onRecap: vi.fn() };
const press = (notice: unknown, i = 0, over = {}) => actsOf(notice as Notice, { ...about, ...over })[i]!.onPress();

describe('what can be done about a notice', () => {
  it('the door has two answers, "no" first and quiet, and a refusal is said back', () => {
    const door = { kind: 'door', id: 'k1', name: 'Sam' };
    expect(actsOf(door as Notice, about).map((a) => [a.icon, a.quiet === true])).toEqual([['x', true], ['check', false]]);
    press(door, 0);
    expect(session.send).toHaveBeenLastCalledWith({ t: 'knock-answer', id: 'k1', allow: false });
    expect(about.onSay).toHaveBeenCalledTimes(1);
    press(door, 1);
    expect(session.send).toHaveBeenLastCalledWith({ t: 'knock-answer', id: 'k1', allow: true });
    expect(about.onSay).toHaveBeenCalledTimes(1);
  });

  it('somebody chooses with cards: I join and see them, or say "not now"; my own cards only open', () => {
    const both = { kind: 'both', id: 'r1', by: { id: 's', name: 'Sam' }, more: 0 };
    press(both, 0);
    expect(about.onLater).toHaveBeenLastCalledWith('r1');
    session.send.mockClear();
    press(both, 1);
    expect(session.send).toHaveBeenLastCalledWith({ t: 'both', op: 'join', id: 'r1' });
    expect(about.onBoth).toHaveBeenCalledTimes(1);
    press({ ...both, by: null }, 1);
    expect(session.send).toHaveBeenCalledTimes(1);
    expect(about.onBoth).toHaveBeenCalledTimes(2);
  });

  it('a jump is taken back for everybody, by whoever may steer', () => {
    const jumped = { kind: 'jumped', by: { id: 's', name: 'Sam' }, from: 100, to: 760, mine: true };
    press(jumped);
    expect(session.jump).toHaveBeenLastCalledWith(100);
    expect(actsOf({ ...jumped, mine: false } as Notice, about)).toEqual([]);
  });

  it('a waiting video and a pause with a reason go on with 3-2-1, an ordinary pause at once', () => {
    press({ kind: 'friend', mine: true });
    expect(session.send).toHaveBeenLastCalledWith({ t: 'go' });
    press({ kind: 'held', mine: true, why: 'tea', by: { id: 'me' }, name: 'Kim' });
    expect(session.send).toHaveBeenLastCalledWith({ t: 'go' });
    press({ kind: 'paused', mine: true, own: false, by: null });
    // My phone still asks whether I want this file: that button comes first.
    const paused = { kind: 'paused', mine: true, own: false, by: null } as const;
    expect([actsOf(paused, about)[0]!.quiet === true, actsOf(paused, { ...about, asks: true })[0]!.quiet === true]).toEqual([false, true]);
    expect(session.play).toHaveBeenCalledTimes(1);
  });

  it('whoever may not steer the room gets the words without a button', () => {
    for (const kind of ['friend', 'held', 'paused', 'film'] as const) expect(actsOf({ kind, mine: false } as Notice, about)).toEqual([]);
    expect(actsOf({ kind: 'over', mine: false, next: true } as Notice, about)).toEqual([]);
    expect(actsOf({ kind: 'over', mine: false, next: false } as Notice, about)).toEqual([]);
  });

  it('the last video is over: whoever may steer starts it again, adding one comes first', () => {
    const over = { kind: 'over', mine: true, next: false } as Notice;
    const onAdd = vi.fn();
    expect(actsOf(over, { ...about, onAdd }).map((a) => [a.icon, a.quiet === true])).toEqual([['again', true], ['plus', false]]);
    expect(actsOf(over, about).map((a) => a.icon)).toEqual(['again']);
    expect(actsOf({ ...over, mine: false } as Notice, { ...about, onAdd }).map((a) => a.icon)).toEqual(['plus']);
    session.play.mockClear();
    press(over, 0, { onAdd });
    expect(session.play).toHaveBeenCalledTimes(1);
  });

  it('a lost line can be tried again by anybody, words and 3-2-1 have no button', () => {
    press({ kind: 'lost' });
    expect(session.retry).toHaveBeenCalledTimes(1);
    expect([actsOf({ kind: 'sound' } as Notice, about), actsOf({ kind: 'count', left: 2 } as Notice, about)]).toEqual([[], []]);
  });

  it('a shown screen is watched or not now; my own is ended', () => {
    const shown = { kind: 'shown', by: { id: 's', name: 'Sam' }, what: 'screen' };
    expect(actsOf(shown as Notice, about).map((a) => [a.icon, a.quiet === true])).toEqual([['x', true], ['screen', false]]);
    press(shown, 0);
    expect(about.onShow).toHaveBeenLastCalledWith('later');
    press(shown, 1);
    expect(about.onShow).toHaveBeenLastCalledWith('watch');
    press({ kind: 'showing', viewers: 0 });
    expect(about.onShow).toHaveBeenLastCalledWith('end');
  });
});
