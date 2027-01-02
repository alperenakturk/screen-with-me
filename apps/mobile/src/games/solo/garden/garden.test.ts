import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { freshGarden, GARDEN_KEY, loadGarden, PLANT_IDS, type GardenSave } from '@swm/shared/games/garden';
import type { Rect } from '../../../layout/room-layout.ts';
import { tableFrame } from '../../table-layout.ts';
import { CAN_UP, gardenNeeds, gardenPlaces, SILL, spoutAt, turned, wetPot } from './garden-layout.ts';
import { createGarden, type Friend, type GardenOptions } from './garden-store.ts';
import { plantName } from './words.ts';

const sam: Friend = { id: 's', name: 'Sam' };
const pot = (plant: string, growth: number, water = 1) => ({ plant, growth, water });
function open(part: Partial<GardenSave> = {}, options: Partial<GardenOptions> = {}) {
  const kept: Record<string, string> = { [GARDEN_KEY]: JSON.stringify({ ...freshGarden(), ...part }) };
  const plain = { get: (key: string) => kept[key] ?? null, set: (key: string, value: string) => { kept[key] = value; }, clear: () => {} };
  let here: Friend[] = [sam];
  const sent: string[] = [];
  const it = createGarden({ plain, friends: () => here, send: (to, plant) => { sent.push(`${to} ${plant}`); return true; }, random: () => 0.99, ...options });
  return { it, kept, sent, save: () => loadGarden(kept[GARDEN_KEY]), people: (list: Friend[]) => { here = list; }, garden: () => it.store.get().garden };
}

describe('Window Garden alone', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 2, 21)); });
  afterEach(() => { vi.useRealTimers(); });

  it('grows with the time spent with somebody, and only then', () => {
    const g = open({ pots: [pot('fern', 0), null, null] });
    vi.advanceTimersByTime(60_000);
    expect(g.garden().watched).toBe(0);
    g.it.show(true);
    vi.advanceTimersByTime(600_000);
    expect(g.garden().pots[0]!.growth).toBeCloseTo(0.5, 2);
    g.people([]);
    vi.advanceTimersByTime(600_000);
    expect(g.garden().pots[0]!.growth).toBeCloseTo(0.5, 2);
  });
  it('goes on behind the room once it was opened, until the room is left', () => {
    const g = open({ pots: [pot('fern', 0), null, null] });
    g.it.show(true);
    g.it.show(false);
    vi.advanceTimersByTime(600_000);
    g.it.show(true);
    expect(g.garden().pots[0]!.growth).toBeCloseTo(0.5, 2);
    g.it.close();
    const { watched } = g.save();
    expect(watched).toBeCloseTo(600, 0);
    vi.advanceTimersByTime(600_000);
    expect(g.save().watched).toBe(watched);
  });
  it('a phone that slept did not spend that time together', () => {
    let at = 0;
    const g = open({ pots: [pot('fern', 0), null, null] }, { now: () => at });
    g.it.show(true);
    at = 3_600_000;
    vi.advanceTimersByTime(2000);
    expect(g.garden().watched).toBe(0);
  });
  it('remembers with whom a plant bloomed, never what was on', () => {
    const g = open({ pots: [pot('fern', 0.999), null, null] });
    g.it.show(true);
    vi.advanceTimersByTime(4000);
    expect(g.it.store.get().news).toMatchObject({ what: 'bloom' });
    g.it.pick(0);
    expect(g.it.store.get().news).toMatchObject({ what: 'picked', plant: 'fern', first: true });
    expect(g.save()).toMatchObject({ pots: [null, null, null], album: { fern: 1 }, petals: 3, memories: { fern: { title: '', with: ['Sam'] } } });
  });
  it('water, seeds, the lamp and what the window wears are written down at once', () => {
    const g = open({ pots: [pot('fern', 0.3, 0.1), pot('mint', 0.3, 0.2), null], petals: 7 });
    expect([g.it.water(0), g.it.water(0)]).toEqual([true, false]);
    g.it.waterAll();
    g.it.plant(2, { kind: 'common' });
    g.it.plant(2, { kind: 'rare' });
    g.it.lamp(0);
    g.it.buy('curtains');
    g.it.compost();
    g.it.dress({ view: 'sea', potColor: 'sage' });
    expect(g.save()).toMatchObject({ pots: [{ water: 1 }, { water: 1 }, { growth: 0 }], seeds: { common: 1 }, petals: 0, decor: ['curtains'], view: 'sea', potColor: 'sage', lamp: { pot: 0 } });
  });
  it('a cutting goes once; without a line it is not lost', () => {
    let line = false;
    const g = open({ pots: [pot('moonbloom', 1), null, null] }, { send: () => line });
    g.it.give(0, sam);
    expect([g.it.store.get().news?.what, g.garden().pots[0]!.gifted]).toEqual(['unsent', undefined]);
    line = true;
    g.it.give(0, sam);
    expect([g.it.store.get().news?.what, g.save().pots[0]!.gifted]).toEqual(['sent', true]);
  });
  it("a friend's cutting is kept, and planted as that plant", () => {
    const g = open({ pots: [null, null, null] });
    g.it.receive('reel-vine', 'Sam');
    expect(g.save().giftSeeds).toEqual([{ plant: 'reel-vine', from: 'Sam' }]);
    g.it.plant(1, { gift: 0 });
    expect(g.save()).toMatchObject({ giftSeeds: [], pots: [null, { plant: 'reel-vine' }, null] });
  });
  it('what another phone brings meanwhile counts, and is not written over', () => {
    const g = open();
    g.it.show(true);
    g.kept[GARDEN_KEY] = JSON.stringify({ ...freshGarden(), petals: 42 });
    vi.advanceTimersByTime(40_000);
    expect(g.save()).toMatchObject({ petals: 42 });
    expect(g.save().watched).toBeGreaterThan(20);
  });
  it('a guest comes only while somebody looks', () => {
    const g = open({ decor: ['lantern'] }, { random: () => 0 });
    g.it.show(true); g.it.show(false);
    vi.advanceTimersByTime(300_000);
    expect(g.garden().visitors).toEqual([]);
    g.it.show(true);
    vi.advanceTimersByTime(62_000);
    expect(g.garden().visitors).toEqual(['firefly']);
  });
  it('every plant has a name', () => { for (const id of PLANT_IDS) expect(plantName(id, 'rose'), id).toMatch(/\w+ in rose$/); });
});

const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
describe('where the window, the shelf and the can stand', () => {
  const stageOf = (width: number, height: number, keep: boolean) => tableFrame({ width, height, insets: { top: 24, bottom: 0, left: 0, right: 0 }, keyboard: 0, textScale: 1 }, { ...gardenNeeds(width), keep });
  it('apart and inside on every window; pots large enough to tap, no flower cut off', () => {
    const wrong: string[] = [];
    for (let width = 320; width <= 1400; width += 27) for (let height = 320; height <= 1400; height += 27) for (const keep of [false, true]) {
      if (height < 480 && width < 560) continue;
      const { stage } = stageOf(width, height, keep);
      const p = gardenPlaces(stage);
      const check = (what: string, fine: boolean) => { if (!fine) wrong.push(`${what} ${JSON.stringify({ width, height, keep, stage, p })}`); };
      for (const [a, b] of [[p.window, p.line], [p.window, p.tray], [p.line, p.tray]] as const) check('apart', !touch(a, b));
      for (const r of [p.window, p.line, p.tray]) check('inside', inside(r, stage));
      check('the can on the shelf', inside(p.can, p.tray) && p.can.w >= 44 && p.can.h >= 44);
      check('pots', p.reach.w >= 88 && p.pots[1]! - p.pots[0]! >= p.reach.w);
      check('scale', p.scale >= 0.7 && p.sill >= SILL.tall * p.scale - 1);
    }
    expect(wrong.slice(0, 3)).toEqual([]);
  });
  it('the film stays above them on a usual phone', () => {
    for (const [w, h] of [[390, 844], [412, 915], [360, 780]] as const) expect(stageOf(w, h, true).video, `${w} ${h}`).not.toBeNull();
  });
  it('the can never rises over the film, and every pot can be reached with it', () => {
    const p = gardenPlaces(stageOf(390, 844, true).stage);
    expect(spoutAt(p, p.window.x + 40, 10, 1).y).toBe(CAN_UP);
    expect(p.pots.map((x) => wetPot(p, x, p.sill - 120))).toEqual([0, 1, 2]);
    expect(wetPot(p, p.pots[0]!, p.sill + 40)).toBeNull();
    expect([turned(40, 360), turned(300, 360)]).toEqual([false, true]);
  });
});
