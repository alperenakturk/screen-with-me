import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BADGES, freshSnack, loadSnack, RECIPE_IDS, seasonWeek, dayNumber, SHIFT_S, SNACK_KEY, STAND_IDS, type SnackSave } from '@swm/shared/games/snack-bar';
import type { Avatar } from '@swm/shared/protocol';
import type { Rect } from '../../../layout/room-layout.ts';
import { tableFrame } from '../../table-layout.ts';
import { SIGN, snackNeeds, snackPlaces, TAG } from './snack-layout.ts';
import { canBuy, createSnack, type Company, type SnackOptions, type TipJar } from './snack-store.ts';
import { say } from './words.ts';

const SOME = { ...freshSnack().levels, popcorn: 10, soda: 3 };
const FACES: readonly Avatar[] = ['wizard', 'elf', 'diva', 'captain'];
function open(part: Partial<SnackSave> = {}, options: Partial<SnackOptions> = {}) {
  const kept: Record<string, string> = { [SNACK_KEY]: JSON.stringify({ ...freshSnack(), levels: SOME, ...part }) };
  const plain = { get: (key: string) => kept[key] ?? null, set: (key: string, value: string) => { kept[key] = value; }, clear: () => {} };
  let here: Company = { others: 1, talking: 0 };
  let jar: TipJar | null = null;
  let tips = 0;
  const it = createSnack({ plain, company: () => here, jar: () => jar, tip: () => { tips++; }, faces: () => FACES, random: () => 0, ...options });
  return { it, kept, save: () => loadSnack(kept[SNACK_KEY]), people: (next: Company) => { here = next; }, fill: (next: TipJar) => { jar = next; }, tips: () => tips, now: () => it.store.get() };
}

describe('Snack Bar alone', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 2, 21)); });
  afterEach(() => { vi.useRealTimers(); });

  it('earns with the time spent with somebody, and only then; also behind the room once it was opened', () => {
    const bar = open({ badges: BADGES.map((b) => b.id) });
    vi.advanceTimersByTime(60_000);
    expect(bar.now().save.watched).toBe(0);
    bar.it.show(true);
    vi.advanceTimersByTime(60_000);
    const { coins } = bar.now().save;
    expect(coins).toBeCloseTo(60 * bar.now().rate, 3);
    bar.it.show(false);
    vi.advanceTimersByTime(60_000);
    bar.it.show(true);
    expect(bar.now().save.coins).toBeCloseTo(2 * coins, 3);
    bar.people({ others: 0, talking: 0 });
    vi.advanceTimersByTime(60_000);
    expect(bar.now().save.coins).toBeCloseTo(2 * coins, 3);
    expect(bar.now()).toMatchObject({ rate: 0, guests: [] });
    expect(bar.it.tap('popcorn')).toBe(false);
    bar.it.close();
    expect(bar.save().coins).toBeCloseTo(2 * coins, 3);
  });
  it('a phone that slept did not spend that time together', () => {
    let at = 0;
    const bar = open({}, { now: () => at });
    bar.it.show(true);
    at = 3_600_000;
    vi.advanceTimersByTime(1000);
    expect(bar.now().save.watched).toBe(0);
  });
  it('more friends, talking and a full jar make it faster', () => {
    const bar = open();
    bar.it.show(true);
    const rate = (company: Company) => { bar.people(company); vi.advanceTimersByTime(1000); return bar.now().rate; };
    const one = rate({ others: 1, talking: 0 });
    expect(rate({ others: 2, talking: 0 }) / one).toBeCloseTo(1.2 / 1.1);
    expect(rate({ others: 2, talking: 1 }) / one).toBeCloseTo(1.25 / 1.1);
    bar.fill({ fill: 0, size: 100, until: Date.now() + 60_000 });
    expect(rate({ others: 1, talking: 0 }) / one).toBeCloseTo(1.1);
    expect(bar.now()).toMatchObject({ boost: true, news: { what: 'jar' } });
    vi.advanceTimersByTime(61_000);
    expect(bar.now().boost).toBe(false);
  });
  it('guests come one by one, want what there is, and wait', () => {
    const bar = open();
    bar.it.show(true);
    vi.advanceTimersByTime(7000);
    expect(bar.now().guests).toMatchObject([{ seat: 1, who: 'wizard', wish: 'popcorn' }]);
    vi.advanceTimersByTime(600_000);
    const { guests } = bar.now();
    expect(new Set(guests.map((g) => g.seat))).toEqual(new Set([0, 1, 2]));
    expect(new Set(guests.map((g) => g.who)).size).toBe(3);
    bar.it.serve(guests[0]!.key);
    expect(bar.now().guests).toHaveLength(2);
    expect(bar.now().save.stats.customers).toBe(1);
  });
  it('a tap on a stand serves whoever wants it, else the counter; both are a tip for the room', () => {
    const bar = open();
    bar.it.show(true);
    vi.advanceTimersByTime(7000);
    expect(bar.it.tap('soda')).toBe(true);
    expect(bar.now()).toMatchObject({ gave: { at: 'soda' }, save: { stats: { served: 1, customers: 0 } }, guests: [{}] });
    const plain = bar.now().gave!.coins;
    expect(bar.it.tap('popcorn')).toBe(true);
    expect(bar.now()).toMatchObject({ gave: { at: 1 }, save: { stats: { served: 2, customers: 1 } }, guests: [] });
    expect(bar.now().gave!.coins).toBeGreaterThan(plain);
    expect(bar.tips()).toBe(2);
    expect(bar.it.tap('arcade')).toBe(false);
  });
  it('the usher serves who waited long enough', () => {
    const bar = open({ staff: ['usher'] });
    bar.it.show(true);
    vi.advanceTimersByTime(20_000);
    expect(bar.now()).toMatchObject({ guests: [], save: { stats: { customers: 1 } } });
  });
  it('buys one level, ten, or as many as there are coins for, and writes each down at once', () => {
    const bar = open({ coins: 1e6 });
    bar.it.show(true);
    expect(bar.it.buy('popcorn')).toBe(true);
    bar.it.counting(10);
    bar.it.buy('popcorn');
    expect(bar.save().levels.popcorn).toBe(21);
    bar.it.counting('max');
    bar.it.buy('soda');
    expect(bar.save().levels.soda).toBeGreaterThan(20);
    expect(bar.it.buy('soda')).toBe(false);
    expect(bar.it.buy('arcade')).toBe(false);
  });
  it('recipes, staff, decorations and this week’s stand', () => {
    const bar = open({ coins: 1e9 });
    bar.it.show(true);
    expect(canBuy(bar.now())).toBe(true);
    bar.it.recipe('popcorn:1'); bar.it.recipe('popcorn:3'); bar.it.hire('manager'); bar.it.decorate('neon'); bar.it.season();
    expect(bar.save()).toMatchObject({ recipes: ['popcorn:1'], staff: ['manager'], decor: ['neon'], season: { week: seasonWeek(dayNumber(Date.now())), level: 1 } });
    expect(canBuy(open().now())).toBe(false);
  });
  it('a new cinema starts over and keeps the stars', () => {
    const bar = open({ coins: 5, earned: 1e11, badges: ['first-sale'] });
    bar.it.show(true);
    bar.it.move();
    expect(bar.save()).toMatchObject({ coins: 0, cinemas: 1, levels: { soda: 0 } });
    expect(bar.save().stars).toBeGreaterThan(0);
    expect(bar.save().badges).toContain('first-sale');
  });
  it('after an hour together there is a golden bucket, and the next hour begins with it', () => {
    const bar = open();
    bar.it.show(true);
    vi.advanceTimersByTime(SHIFT_S * 1000 + 1000);
    const { receipt, save } = bar.now();
    expect(receipt!.bucket).toBeGreaterThan(0);
    bar.it.collect();
    expect(bar.now().receipt).toBeNull();
    expect(bar.now().save.coins).toBeCloseTo(save.coins + receipt!.bucket);
  });
  it('the website’s save is read and written as it is', () => {
    const bar = open({ coins: 12, cinemas: 2, stars: 3, decor: ['rope'] });
    bar.it.show(true);
    bar.it.close();
    expect(bar.save()).toMatchObject({ coins: 12, cinemas: 2, stars: 3, decor: ['rope'] });
  });
  it('every stand, recipe and badge has words', () => {
    for (const id of STAND_IDS) expect(say(`stand.${id}`)).not.toMatch(/^stand\./);
    for (const id of RECIPE_IDS) expect(say(`recipe.${id}`)).toBeTruthy();
    for (const { id } of BADGES) { expect(say(`badge.${id}` as 'badge.regular')).toBeTruthy(); expect(say(`get.${id}` as 'get.regular')).toBeTruthy(); }
  });
});

const inside = (a: Rect, b: Rect) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
describe('where the bar stands', () => {
  const stageOf = (width: number, height: number, keep: boolean) => tableFrame({ width, height, insets: { top: 24, bottom: 0, left: 0, right: 0 }, keyboard: 0, textScale: 1 }, { ...snackNeeds(width), keep });
  it('apart and inside on every window; stands and guests large enough to tap', () => {
    const wrong: string[] = [];
    for (let width = 320; width <= 1400; width += 27) for (let height = 320; height <= 1400; height += 27) for (const keep of [false, true]) {
      if (height < 480 && width < 560) continue;
      const { stage } = stageOf(width, height, keep);
      const p = snackPlaces(stage);
      const check = (what: string, fine: boolean) => { if (!fine) wrong.push(`${what} ${JSON.stringify({ width, height, keep, stage, p })}`); };
      for (const r of [p.scene, p.counter, p.shelves, p.foot]) check('inside', inside(r, stage));
      check('the foot below the shelves', p.foot.y >= p.shelves.y + p.shelves.h);
      check('the shelves below or beside', p.shelves.x >= p.scene.x + p.scene.w || p.shelves.y >= p.counter.y + p.counter.h);
      check('stands', p.cell.art >= 44 && p.cell.w >= 64 && p.cell.h - p.cell.art === TAG);
      check('no guest behind the sign', p.guest >= 60 && p.guest <= p.scene.h - SIGN.h);
      check('no guest before another', p.seats[1]! - p.seats[0]! >= p.guest);
    }
    expect(wrong.slice(0, 3)).toEqual([]);
  });
  it('the film stays above them on a usual phone', () => {
    for (const [w, h] of [[390, 844], [412, 915], [360, 780]] as const) expect(stageOf(w, h, true).video, `${w} ${h}`).not.toBeNull();
  });
});
