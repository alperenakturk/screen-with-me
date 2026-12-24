import { describe, expect, it } from 'vitest';
import { aim } from './aim.ts';
import { EMPTY, lift, press, slide, type Grip } from './hold.ts';

// Three places in a row, 40 apart: 0 can go to 1 and 2, 3 can go to 2.
const spots = [0, 1, 2, 3].map((id) => ({ id, x: id * 40, y: 0 }));
const grip: Grip = { moves: new Map([[0, [1, 2]], [3, [2]]]), hit: (ids, x, y) => aim(spots.filter((s) => ids.includes(s.id)), x, y) };
const tap = (hold = EMPTY, x = 0) => lift(press(grip, hold, x, 0));

describe('moving a piece', () => {
  it('two taps: pick up, put down', () => {
    const first = tap();
    expect([first.hold.picked, first.play]).toEqual([0, null]);
    expect(tap(first.hold, 78)).toEqual({ hold: EMPTY, play: { from: 0, to: 2 } });
  });

  it('a second tap on the piece, or one on nothing, puts it back; one on another piece takes that', () => {
    const { hold } = tap();
    expect(tap(hold).hold).toEqual(EMPTY);
    expect(tap(hold, 400).hold).toEqual(EMPTY);
    expect(tap(hold, 122).hold.picked).toBe(3);
  });

  it('dragging: it goes along, says where it would land, and lands there', () => {
    let hold = press(grip, EMPTY, 2, 0);
    hold = slide(grip, hold, 6, 0);
    expect(hold.drag).toBeNull();
    hold = slide(grip, hold, 45, 5);
    expect([hold.drag, hold.over]).toEqual([{ x: 45, y: 5 }, 1]);
    expect(lift(hold).play).toEqual({ from: 0, to: 1 });
  });

  it('let go beside every goal, it returns and stays picked up', () => {
    const hold = slide(grip, press(grip, EMPTY, 0, 0), 60, 90);
    expect(lift(hold)).toEqual({ hold: { ...EMPTY, picked: 0 }, play: null });
  });

  it('a finger that slides off a goal takes the move back', () => {
    const { hold } = tap();
    const away = slide(grip, press(grip, hold, 80, 0), 80, 120);
    expect(lift(away).play).toBeNull();
  });
});
