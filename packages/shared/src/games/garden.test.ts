import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DRY_SPEED, EVENING_GAP_MS, EVENING_S, GARDEN_VERSION, HOUR_SEED_S, LAMP_S, PLANTS, PLANT_IDS, POTS,
  SEEDS_MAX, SEED_EVERY_S, WATER_LAST_S,
  ALBUM_IDS, COLOR_SEEDS_MAX, PETALS_NEW, PETALS_PICK, buyGardenDecor, seeVisitor, visitorFor, HYBRID_COLORS, LAMP_BONUS, plantColor, found, freshGarden, lampFree, placeLamp, inBloom, loadGarden, minutesLeft, pick, plant, rarityOf, saveGarden,
  stageOf, tickGarden, water, type GardenSave, nextStageAt, secondsTo, waterSecondsLeft,
} from './garden.ts';

const alone = { others: 0 };
const withFriend = { others: 1 };
/** Runs `seconds` with a friend in the room in 5 s ticks (the page ticks about once a second). */
function stay(garden: GardenSave, seconds: number, ctx = withFriend, start = 1_000_000): void {
  for (let s = 0; s < seconds; s += 5) tickGarden(garden, Math.min(5, seconds - s), ctx, start + s * 1000);
}
const seq = (...values: number[]) => () => values.shift() ?? 0;
afterEach(() => void vi.restoreAllMocks());

describe('Window Garden growth', () => {
  it('starts with a growing fern, a seed and three pots', () => {
    const garden = freshGarden();
    expect(garden.pots).toHaveLength(POTS);
    expect(garden.pots[0]).toMatchObject({ plant: 'fern' });
    expect(garden.seeds.common).toBe(1);
  });

  it('grows only while somebody else is in the room, film or not; a watered common plant blooms in 20 min', () => {
    const garden = freshGarden();
    garden.pots[0] = { plant: 'mint', growth: 0, water: 1 };
    tickGarden(garden, 5, { ...alone, item: { title: 'Night Train' } });
    expect(garden.pots[0]!.growth).toBe(0);
    expect(garden.watched).toBe(0);
    stay(garden, 10 * 60);
    expect(garden.pots[0]!.growth).toBeCloseTo(0.5);
    expect(stageOf(garden.pots[0]!)).toBe(2);
    expect(minutesLeft(garden.pots[0]!)).toBe(10);
    garden.pots[0]!.water = 1;
    stay(garden, 10 * 60);
    expect(inBloom(garden.pots[0]!)).toBe(true);
    expect(stageOf(garden.pots[0]!)).toBe(4);
  });

  it('a dry pot never dies, it only grows slower; watering brings full speed back', () => {
    const garden = freshGarden();
    garden.pots[0] = { plant: 'night-tulip', growth: 0, water: 0 };
    stay(garden, 600);
    expect(garden.pots[0]!.growth).toBeCloseTo((600 * DRY_SPEED) / (45 * 60));
    expect(garden.pots[0]!.water).toBe(0);
    expect(water(garden, 0)).toBe(true);
    expect(water(garden, 0)).toBe(false);
    expect(water(garden, 1)).toBe(false);
    const before = garden.pots[0]!.growth;
    stay(garden, 600);
    expect(garden.pots[0]!.growth - before).toBeCloseTo(600 / (45 * 60));
    expect(garden.pots[0]!.water).toBeCloseTo(1 - 600 / WATER_LAST_S);
  });

  it('a tick that runs out of water half-way grows partly fast, partly slow', () => {
    const garden = freshGarden();
    garden.pots[0] = { plant: 'mint', growth: 0, water: 2 / WATER_LAST_S };
    tickGarden(garden, 4, withFriend);
    expect(garden.pots[0]!.growth).toBeCloseTo((2 + 2 * DRY_SPEED) / (20 * 60));
    expect(garden.pots[0]!.water).toBe(0);
  });

  it('ignores long ticks and bad numbers', () => {
    const garden = freshGarden();
    const growth = garden.pots[0]!.growth;
    tickGarden(garden, 60, withFriend);
    tickGarden(garden, Number.NaN, withFriend);
    tickGarden(garden, -3, withFriend);
    expect(garden.pots[0]!.growth).toBe(growth);
    expect(garden.watched).toBe(0);
  });
});

describe('Window Garden only in a room', () => {
  it('time away neither grows nor dries anything, and gives no seed', () => {
    const garden = freshGarden();
    garden.pots[0] = { plant: 'mint', growth: 0.3, water: 0.6 };
    garden.seen = 1_000_000;
    const seeds = { ...garden.seeds };
    // The first tick after a day away: the page measures from its own clock, so a whole day is never one tick.
    tickGarden(garden, 24 * 3600, withFriend, 1_000_000 + 24 * 3600_000);
    expect(garden.pots[0]).toEqual({ plant: 'mint', growth: 0.3, water: 0.6 });
    expect(garden.seeds).toEqual(seeds);
    expect(garden.watched).toBe(0);
  });
});

describe('Window Garden: Stub the grow lamp', () => {
  it('+25 % growth for its pot for an hour together, then it can be placed again', () => {
    const garden = freshGarden();
    garden.pots[0] = { plant: 'mint', growth: 0, water: 1 };
    garden.pots[1] = { plant: 'fern', growth: 0, water: 1 };
    expect(placeLamp(garden, 2)).toBe(false); // an empty pot
    expect(placeLamp(garden, 0)).toBe(true);
    expect(placeLamp(garden, 1)).toBe(false); // one lamp at a time
    tickGarden(garden, 4, withFriend);
    expect(garden.pots[0]!.growth).toBeCloseTo((4 * (1 + LAMP_BONUS)) / (20 * 60));
    expect(garden.pots[1]!.growth).toBeCloseTo(4 / (20 * 60));
    // Time alone does not use it up.
    tickGarden(garden, 4, alone);
    expect(garden.lamp).toEqual({ pot: 0, left: LAMP_S - 4 });
    expect(loadGarden(saveGarden(garden)).lamp).toEqual({ pot: 0, left: LAMP_S - 4 });
    // Its last second, then it is off and free again.
    garden.lamp = { pot: 0, left: 1 };
    tickGarden(garden, 1, withFriend);
    expect(garden.lamp).toBeNull();
    expect(lampFree(garden)).toBe(true);
    const before = garden.pots[0]!.growth;
    tickGarden(garden, 4, withFriend);
    expect(garden.pots[0]!.growth - before).toBeCloseTo(4 / (20 * 60));
  });

  it('a lamp saved by the old rule (until its film ended) shines its hour; a broken one goes', () => {
    const garden = freshGarden();
    expect(loadGarden({ ...garden, lamp: { pot: 1, item: 'film-a' } }).lamp).toEqual({ pot: 1, left: LAMP_S });
    expect(loadGarden({ ...garden, lamp: { pot: 9, left: 20 } }).lamp).toBeNull();
    expect(loadGarden({ ...garden, lamp: { pot: 0, left: 0 } }).lamp).toBeNull();
    expect(loadGarden({ ...garden, lamp: { pot: 0, left: 1e9 } }).lamp).toEqual({ pot: 0, left: LAMP_S });
  });
});

describe('Window Garden seeds', () => {
  it('a common seed every 30 minutes together', () => {
    const garden = freshGarden();
    stay(garden, SEED_EVERY_S - 5);
    expect(garden.seeds.common).toBe(1);
    expect(tickGarden(garden, 5, withFriend).seeds).toEqual([{ rarity: 'common', why: 'time' }]);
    expect(garden.seeds.common).toBe(2);
    expect(garden.seedClock).toBe(0);
  });

  it('a rare seed once per evening together; a long break starts a new evening', () => {
    // (The hour's seed is never the rare one here.)
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const garden = freshGarden();
    stay(garden, EVENING_S + 5, alone);
    expect(garden.seeds).toEqual({ common: 1, uncommon: 0, rare: 0, legendary: 0 });
    stay(garden, EVENING_S - 5, withFriend);
    expect(garden.seeds.rare).toBe(0);
    expect(tickGarden(garden, 5, withFriend, 2_000_000).seeds).toContainEqual({ rarity: 'rare', why: 'evening' });
    stay(garden, EVENING_S, withFriend, 2_000_000);
    expect(garden.seeds.rare).toBe(1);
    // Next evening.
    tickGarden(garden, 1, withFriend, 2_000_000 + EVENING_S * 1000 + EVENING_GAP_MS + 10_000);
    expect(garden.eveningSeed).toBe(false);
    expect(garden.together).toBe(1);
  });

  it('every hour together gives a better seed: uncommon, or rare one time in five', () => {
    const garden = freshGarden();
    garden.hourClock = HOUR_SEED_S - 1;
    expect(tickGarden(garden, 1, alone, 1_000, seq(0.9)).seeds).toEqual([]);
    expect(tickGarden(garden, 1, withFriend, 2_000, seq(0.9)).seeds).toEqual([{ rarity: 'uncommon', why: 'hour' }]);
    expect(garden.hourClock).toBe(0);
    garden.hourClock = HOUR_SEED_S - 1;
    expect(tickGarden(garden, 1, withFriend, 3_000, seq(0.1)).seeds).toEqual([{ rarity: 'rare', why: 'hour' }]);
    expect(garden.seeds).toMatchObject({ uncommon: 1, rare: 1 });
    expect(loadGarden({ ...garden, hourClock: 12 }).hourClock).toBe(12);
    expect(loadGarden({ ...garden, hourClock: 1e9 }).hourClock).toBe(HOUR_SEED_S);
    // A save from before the rule has no clock: it starts at 0 (and its list of ended films is dropped).
    const { hourClock: _, ...old } = garden;
    const back = loadGarden({ ...old, ended: ['a', 'b'] });
    expect(back.hourClock).toBe(0);
    expect('ended' in back).toBe(false);
  });

  it('seeds stop piling up at the cap', () => {
    const garden = freshGarden();
    garden.seeds.common = SEEDS_MAX;
    stay(garden, SEED_EVERY_S);
    expect(garden.seeds.common).toBe(SEEDS_MAX);
  });
});

describe('Window Garden planting and the album', () => {
  it('plants a seed in an empty pot, preferring plants not found yet', () => {
    const garden = freshGarden();
    garden.album = { fern: 1, mint: 2 };
    expect(plant(garden, 0, 'common')).toBeNull(); // pot 0 is taken
    expect(plant(garden, 9, 'common')).toBeNull();
    expect(plant(garden, 1, 'rare')).toBeNull(); // no rare seed
    // random: 0.5 → fresh pool (< 0.75), 0 → its first plant.
    expect(plant(garden, 1, 'common', seq(0.5, 0))).toBe('sunbell');
    expect(garden.seeds.common).toBe(0);
    expect(garden.pots[1]).toEqual({ plant: 'sunbell', growth: 0, water: 1 });
    expect(plant(garden, 2, 'common')).toBeNull(); // out of seeds
  });

  it('a rare seed sometimes turns legendary', () => {
    const garden = freshGarden();
    garden.seeds.rare = 2;
    expect(rarityOf(plant(garden, 1, 'rare', seq(0.05, 0.5, 0))!)).toBe('legendary');
    expect(rarityOf(plant(garden, 2, 'rare', seq(0.5, 0.5, 0.99))!)).toBe('rare');
  });

  it('picking a plant in bloom fills the album and frees the pot', () => {
    const garden = freshGarden();
    expect(pick(garden, 0)).toBeNull(); // not in bloom yet
    expect(pick(garden, 1)).toBeNull(); // empty
    garden.pots[0]!.growth = 1;
    expect(pick(garden, 0)).toEqual({ plant: 'fern', first: true });
    expect(garden.pots[0]).toBeNull();
    garden.pots[0] = { plant: 'fern', growth: 1, water: 0 };
    expect(pick(garden, 0)).toEqual({ plant: 'fern', first: false });
    expect(garden.album.fern).toBe(2);
    expect(found(garden)).toBe(1);
    expect(garden.pots).toHaveLength(POTS);
  });

  it('every plant has one rarity and a unique id', () => {
    expect(new Set(PLANT_IDS).size).toBe(PLANT_IDS.length);
    for (const id of PLANT_IDS) expect(rarityOf(id)).not.toBeNull();
    expect(rarityOf('nope')).toBeNull();
    expect(PLANTS.legendary.length).toBeGreaterThan(0);
  });
});

describe('Window Garden save', () => {
  it('round-trips as one versioned JSON', () => {
    const garden = freshGarden();
    garden.album = { fern: 2, moonbloom: 1, mint: 1 };
    garden.pots[2] = { plant: 'reel-vine', growth: 0.4, water: 0.5 };
    garden.seeds.rare = 3;
    garden.hourClock = 75;
    const text = saveGarden(garden);
    expect(JSON.parse(text).v).toBe(GARDEN_VERSION);
    expect(loadGarden(text)).toEqual(garden);
  });

  it('broken, missing or unknown versions start a fresh garden', () => {
    for (const raw of [null, undefined, '', '{', 7, [], { v: 2 }, { pots: [] }]) expect(loadGarden(raw)).toEqual(freshGarden());
  });

  it('cleans wrong fields one by one', () => {
    const garden = loadGarden({
      v: GARDEN_VERSION,
      pots: [{ plant: 'fern', growth: 7, water: -1 }, { plant: 'weed', growth: 0.5, water: 1 }, 'x', { plant: 'mint' }],
      seeds: { common: 1e9, rare: 'two', legendary: 1.7 },
      album: { fern: 3, fake: 9, mint: -1 },
      watched: -5,
      seedClock: 1e9,
      together: 'long',
      eveningSeed: 'yes',
      seen: 99,
    });
    expect(garden.pots).toEqual([{ plant: 'fern', growth: 1, water: 0 }, null, null]);
    expect(garden.seeds).toEqual({ common: SEEDS_MAX, uncommon: 0, rare: 0, legendary: 1 });
    expect(garden.album).toEqual({ fern: 3 });
    expect(garden.watched).toBe(0);
    expect(garden.seedClock).toBe(SEED_EVERY_S);
    expect(garden.together).toBe(0);
    expect(garden.eveningSeed).toBe(false);
    expect(garden.seen).toBe(99);
  });
});

describe('Window Garden: hybrid colours and memories (side games 2)', () => {
  const film = { others: 1, item: { title: 'Night Train' }, names: ['Sam'] };
  const always = () => 0;

  it('a bloom beside a bloom drops a colour seed; the rarer neighbour gives the second colour', () => {
    const garden = freshGarden();
    garden.pots = [
      { plant: 'mint', growth: 1, water: 1 },
      { plant: 'fern', growth: 0.9999, water: 1 },
      { plant: 'moonbloom', growth: 1, water: 1 },
    ];
    const result = tickGarden(garden, 1, film, 1_000_000, always);
    expect(result.bloomed).toEqual([1]);
    // Fern's left neighbour (mint, common) is found first: same rank → the first colour.
    expect(result.hybrids).toEqual([{ plant: 'fern', color: HYBRID_COLORS.fern![0] }]);
    expect(garden.pots[1]!.bloomed).toEqual({ title: 'Night Train', with: ['Sam'], at: 1_000_000 });
    // Nothing more drops while nothing new blooms.
    expect(tickGarden(garden, 1, film, 1_001_000, always).hybrids).toEqual([]);
  });

  it('a colour seed grows a coloured plant; picking it adds a new album entry with its memory', () => {
    const garden = freshGarden();
    garden.pots = [null, null, null];
    garden.colorSeeds = [{ plant: 'mint', color: 'sky' }];
    expect(plantColor(garden, 0, 0)).toEqual({ plant: 'mint', color: 'sky' });
    expect(garden.colorSeeds).toEqual([]);
    garden.pots[0]!.growth = 0.9999;
    tickGarden(garden, 1, film, 5_000, always);
    const got = pick(garden, 0)!;
    expect(got).toEqual({ plant: 'mint', color: 'sky', first: true });
    expect(garden.album['mint:sky']).toBe(1);
    expect(garden.memories['mint:sky']).toMatchObject({ title: 'Night Train', with: ['Sam'] });
    expect(found(garden)).toBe(1);
    expect(ALBUM_IDS).toHaveLength(24);
  });

  it('colour seeds stop at the cap and round-trip; bad colours are dropped', () => {
    const garden = freshGarden();
    garden.colorSeeds = Array.from({ length: COLOR_SEEDS_MAX }, () => ({ plant: 'fern', color: 'gold' as const }));
    garden.pots = [{ plant: 'mint', growth: 1, water: 1 }, { plant: 'fern', growth: 0.9999, water: 1 }, null];
    expect(tickGarden(garden, 1, film, 1, always).hybrids).toEqual([]);
    const back = loadGarden({ ...JSON.parse(saveGarden(garden)), colorSeeds: [{ plant: 'fern', color: 'rose' }, { plant: 'fern', color: 'gold' }], pots: [{ plant: 'fern', growth: 0.5, water: 1, color: 'sky' }] });
    expect(back.colorSeeds).toEqual([{ plant: 'fern', color: 'gold' }]);
    expect(back.pots[0]!.color).toBeUndefined();
  });
});

describe('Window Garden: decorations and night visitors (side games 2)', () => {
  it('petals come from picking; decorations are bought once', () => {
    const garden = freshGarden();
    garden.pots = [{ plant: 'fern', growth: 1, water: 1 }, { plant: 'fern', growth: 1, water: 1 }, null];
    pick(garden, 0);
    pick(garden, 1);
    expect(garden.petals).toBe(PETALS_NEW + PETALS_PICK);
    expect(buyGardenDecor(garden, 'lantern')).toBe(false);
    expect(buyGardenDecor(garden, 'curtains')).toBe(true);
    expect(buyGardenDecor(garden, 'curtains')).toBe(false);
    expect(garden.petals).toBe(PETALS_NEW + PETALS_PICK - 2);
  });

  it('visitors only come at dusk or night, and only with their decoration', () => {
    const garden = freshGarden();
    const lucky = () => 0;
    expect(visitorFor(garden, 'night', lucky)).toBeNull();
    garden.decor = ['lantern'];
    expect(visitorFor(garden, 'day', lucky)).toBeNull();
    expect(visitorFor(garden, 'night', lucky)).toBe('firefly');
    expect(visitorFor(garden, 'night', () => 0.99)).toBeNull();
    expect(seeVisitor(garden, 'firefly')).toBe(true);
    expect(seeVisitor(garden, 'firefly')).toBe(false);
    expect(loadGarden({ ...JSON.parse(saveGarden(garden)), visitors: ['firefly', 'dragon'], decor: ['lantern', 'pool'] })).toMatchObject({ visitors: ['firefly'], decor: ['lantern'] });
  });
});

describe('cuttings for friends (side games 2, pick 8)', () => {
  it('gives one cutting per bloom, and a friend plants it', async () => {
    const { canGift, giveCutting, plantGift, receiveCutting, GIFT_SEEDS_MAX } = await import('./garden.ts');
    const garden = freshGarden();
    garden.pots[0] = { plant: 'mint', growth: 1, water: 1 };
    expect(canGift(garden, 0)).toBe(true);
    expect(giveCutting(garden, 0)).toBe('mint');
    expect(canGift(garden, 0)).toBe(false);
    expect(giveCutting(garden, 0)).toBeNull();
    garden.pots[1] = { plant: 'mint', growth: 0.5, water: 1 };
    expect(canGift(garden, 1)).toBe(false);

    const friend = freshGarden();
    expect(receiveCutting(friend, 'mint', 'Alex')).toBe(true);
    expect(receiveCutting(friend, 'dragon' as never, 'Alex')).toBe(false);
    expect(plantGift(friend, 0, 0)).toBeNull();
    expect(plantGift(friend, 1, 0)).toEqual({ plant: 'mint', from: 'Alex' });
    expect(friend.pots[1]).toMatchObject({ plant: 'mint', growth: 0 });
    expect(friend.giftSeeds).toEqual([]);
    for (let i = 0; i < GIFT_SEEDS_MAX + 2; i++) receiveCutting(friend, 'fern', 'Sam');
    expect(friend.giftSeeds).toHaveLength(GIFT_SEEDS_MAX);
    const loaded = loadGarden({ ...JSON.parse(saveGarden(garden)), giftSeeds: [{ plant: 'fern', from: 'Sam' }, { plant: 'x', from: 1 }] });
    expect(loaded.giftSeeds).toEqual([{ plant: 'fern', from: 'Sam' }]);
    expect(loaded.pots[0]?.gifted).toBe(true);
  });
});

describe('Window Garden extras (WG2)', () => {
  it('a view and a pot colour, kept in the save; unknown values fall back', async () => {
    const { GARDEN_VIEWS, POT_COLORS } = await import('./garden.ts');
    const g = freshGarden();
    expect(g.view).toBe('lights');
    expect(g.potColor).toBe('clay');
    g.view = 'sea';
    g.potColor = 'sage';
    const back = loadGarden(saveGarden(g));
    expect(back.view).toBe('sea');
    expect(back.potColor).toBe('sage');
    expect(loadGarden(JSON.stringify({ ...JSON.parse(saveGarden(g)), view: 'mars', potColor: 'gold' }))).toMatchObject({ view: 'lights', potColor: 'clay' });
    expect(GARDEN_VIEWS).toContain('hills');
    expect(POT_COLORS).toContain('cream');
  });

  it('compost: 5 petals become a common seed, never below zero', async () => {
    const { COMPOST_PETALS, compost } = await import('./garden.ts');
    const g = freshGarden();
    g.petals = COMPOST_PETALS + 2;
    const seeds = g.seeds.common;
    expect(compost(g)).toBe(true);
    expect(g.petals).toBe(2);
    expect(g.seeds.common).toBe(seeds + 1);
    expect(compost(g)).toBe(false);
    g.petals = 50;
    g.seeds.common = SEEDS_MAX;
    expect(compost(g)).toBe(false);
  });

  it('water all: only the thirsty pots that still grow', async () => {
    const { waterAll } = await import('./garden.ts');
    const g = freshGarden();
    g.pots = [{ plant: 'fern', growth: 0.3, water: 0.1 }, { plant: 'mint', growth: 1, water: 0 }, { plant: 'sunbell', growth: 0.5, water: 0.9 }];
    expect(waterAll(g, 0.25)).toBe(1);
    expect(g.pots[0]!.water).toBe(1);
    expect(g.pots[1]!.water).toBe(0);
    expect(g.pots[2]!.water).toBe(0.9);
  });
});

describe('GP1: time to the next stage and to bloom', () => {
  const pot = (growth: number, waterLevel: number) => ({ plant: 'fern', growth, water: waterLevel });
  it('a watered common plant reaches each stage at full speed', () => {
    // Common = 20 min to bloom: a stage every 5 min.
    expect(nextStageAt(pot(0, 1))).toBe(0.25);
    expect(secondsTo(pot(0, 1), 0.25)).toBeCloseTo(300);
    expect(secondsTo(pot(0.6, 1), nextStageAt(pot(0.6, 1)))).toBeCloseTo(0.15 * 1200);
    expect(nextStageAt(pot(0.8, 1))).toBe(1);
  });
  it('a dry plant grows at the dry speed; water that runs out mid-way counts both', () => {
    expect(secondsTo(pot(0, 0), 0.25)).toBeCloseTo(300 / DRY_SPEED);
    const halfWet = pot(0, 120 / WATER_LAST_S); // 2 min of water left, then dry
    expect(secondsTo(halfWet, 0.25)).toBeCloseTo(120 + 180 / DRY_SPEED);
  });
  it('the lamp speeds it up; the estimate matches the tick', () => {
    expect(secondsTo(pot(0, 1), 0.25, LAMP_S)).toBeCloseTo(300 / (1 + LAMP_BONUS));
    // A lamp with a minute left helps for that minute only.
    expect(secondsTo(pot(0, 1), 0.25, 60)).toBeCloseTo(60 + (300 - 60 * (1 + LAMP_BONUS)));
    // The water (2 min) runs out before the lamp (4 min).
    expect(secondsTo(pot(0, 120 / WATER_LAST_S), 0.25, 240)).toBeCloseTo(240 + (300 - 120 * (1 + LAMP_BONUS) - 120 * (1 + LAMP_BONUS) * DRY_SPEED) / DRY_SPEED);
    const g = freshGarden();
    g.pots[0] = pot(0, 0.1);
    const want = secondsTo(g.pots[0], 0.25);
    stay(g, Math.round(want));
    expect(g.pots[0]!.growth).toBeCloseTo(0.25, 2);
    expect(waterSecondsLeft(g.pots[0]!)).toBe(0);
  });
});
