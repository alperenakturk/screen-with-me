// 🌱 Window Garden: the cozy solo collection game played beside the video (docs/internal/archive/cards-done.md "Window Garden"). Pure rules, no
// DOM and no network: the page ticks it with the time somebody else was in the room and keeps it in `localStorage` as
// one versioned JSON (`GARDEN_KEY`).
//
// Rules (owner, 2 Nov 2026: "basic but meaningful, a collection feel, sweet and cozy"):
// - Plants in pots on a windowsill grow only while somebody else is in the room, film or not (GAMES-TIME, owner,
//   1 Jan 2027: nobody is rewarded for watching), faster when they were watered. "Together" time below is that time.
// - Only in a room (owner, 4 Nov 2026): it moves only while its window is open (or minimized) in a room; nothing grows,
//   dries or seeds while the person is away or alone.
// - Nothing ever dies: a dry pot only grows slower until it is watered again.
// - Seeds: a common one every 30 minutes together, a better one every hour, a rare one after a full evening (90 min).
// - Stub the grow lamp (owner's pick 9, 4 Nov 2026): Stub shines on one pot for an hour together, +25 % growth; then
//   he can be placed again.
// - Hybrid colours (owner's pick 7): a plant that blooms beside another plant in bloom may drop a colour seed; each
//   plant has two colours (`HYBRID_COLORS`), each a new album entry (`plant:colour`), 24 finds in all.
// - Memories (owner's pick 10): each album entry remembers the film it bloomed during and who was in the room.
// - Decorations (owner's pick 6): looks only, bought with petals (1 per pick, 3 for a new album entry); the fairy
//   lights and the lantern bring night visitors (a moth, a firefly) that go into the album when first seen.
// - A plant in bloom is picked into the album (every plant found, with how many times): the collection. Three pots.

export const GARDEN_KEY = 'windowGarden';
export const GARDEN_VERSION = 1;

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';
export const RARITIES: readonly Rarity[] = ['common', 'uncommon', 'rare', 'legendary'];

/** Minutes together from seed to bloom (watered all the way). */
export const GROW_MINUTES: Record<Rarity, number> = { common: 20, uncommon: 45, rare: 90, legendary: 180 };

/**
 * Our own plants, the Design session's first album (`docs/internal/design/side-games/garden/plants/<id>.svg`). The
 * album shows them in this order; more can join later (an id never changes, saves keep counting it).
 */
export const PLANTS: Record<Rarity, readonly string[]> = {
  common: ['fern', 'mint', 'sunbell'],
  uncommon: ['night-tulip', 'lantern-cactus'],
  rare: ['moonbloom', 'reel-vine'],
  legendary: ['popcorn-shrub'],
};
export type PlantId = string;
export const PLANT_IDS: readonly PlantId[] = RARITIES.flatMap((r) => PLANTS[r]);
export const rarityOf = (plant: PlantId): Rarity | null => RARITIES.find((r) => PLANTS[r].includes(plant)) ?? null;

/** Growth stages a plant shows: seed → sprout → leaves → bud → bloom. */
export const STAGES = 5;
/** A full watering lasts this many seconds together; a dry pot grows at `DRY_SPEED`. */
export const WATER_LAST_S = 25 * 60;
export const DRY_SPEED = 0.25;
/** A common seed every this many seconds together. */
export const SEED_EVERY_S = 30 * 60;
/** A better seed (uncommon, sometimes rare) every this many seconds together. */
export const HOUR_SEED_S = 60 * 60;
/** Together this long in one evening → a rare seed (once per evening). */
export const EVENING_S = 90 * 60;
/** A break this long starts a new evening. */
export const EVENING_GAP_MS = 4 * 3600_000;
/** Pots on the sill (the scene has three slots). */
export const POTS = 3;
/** Ticks longer than this are ignored (a sleeping laptop is not here). */
export const MAX_TICK_S = 5;
/** Stub's lamp: this much faster growth for the pot it shines on, for `LAMP_S` seconds together. */
export const LAMP_BONUS = 0.25;
export const LAMP_S = 60 * 60;
/** Seeds kept at most per rarity (an old forgotten tab cannot pile up thousands). */
export const SEEDS_MAX = 99;

/** Each plant's two hybrid colours; which one comes depends on the neighbour (rarer neighbour → the second). */
export type HybridColor = 'gold' | 'rose' | 'sky' | 'violet';
export const HYBRID_COLORS: Record<PlantId, readonly [HybridColor, HybridColor]> = {
  fern: ['gold', 'violet'],
  mint: ['rose', 'sky'],
  sunbell: ['rose', 'violet'],
  'night-tulip': ['gold', 'sky'],
  'lantern-cactus': ['rose', 'sky'],
  moonbloom: ['gold', 'rose'],
  'reel-vine': ['sky', 'violet'],
  'popcorn-shrub': ['rose', 'sky'],
};
/** A bloom beside a bloom drops a colour seed this often. */
export const HYBRID_CHANCE = 0.5;
export const COLOR_SEEDS_MAX = 9;
/** Every album entry: the plants, then each plant's colours (`plant:colour`). */
export const ALBUM_IDS: readonly string[] = [...Object.keys(HYBRID_COLORS), ...Object.entries(HYBRID_COLORS).flatMap(([id, colors]) => colors.map((c) => `${id}:${c}`))];
export const albumId = (plant: PlantId, color?: HybridColor | null): string => (color ? `${plant}:${color}` : plant);

export type GardenDecorId = 'curtains' | 'fairy-lights' | 'cat' | 'lantern';
export const GARDEN_DECOR: readonly { id: GardenDecorId; cost: number }[] = [
  { id: 'curtains', cost: 2 },
  { id: 'fairy-lights', cost: 4 },
  { id: 'cat', cost: 6 },
  { id: 'lantern', cost: 8 },
];
/** WG2: what the window looks out on (free to pick; `lights` = the first scene's scattered city lights). */
export const GARDEN_VIEWS = ['lights', 'sea', 'hills', 'city'] as const;
export type GardenView = (typeof GARDEN_VIEWS)[number];
/** WG2: the pots' colour (free to pick; `clay` = terracotta). */
export const POT_COLORS = ['clay', 'sky', 'cream', 'sage'] as const;
export type PotColor = (typeof POT_COLORS)[number];
/** WG2: petals a compost turns into one common seed. */
export const COMPOST_PETALS = 5;
export type VisitorId = 'moth' | 'firefly';
/** Which decoration brings which visitor (only at dusk and at night). */
export const VISITORS: readonly { id: VisitorId; decor: GardenDecorId }[] = [
  { id: 'moth', decor: 'fairy-lights' },
  { id: 'firefly', decor: 'lantern' },
];
/** Each minute together at dusk or night, a visitor comes this often (when its decoration is there). */
export const VISITOR_CHANCE = 0.12;
export const PETALS_PICK = 1;
export const PETALS_NEW = 3;

export interface ColorSeed {
  plant: PlantId;
  color: HybridColor;
}
/** What a bloom remembers (and the album keeps for its first find). */
export interface Memory {
  /** The film that was on ('' when none or unknown). */
  title: string;
  /** Others in the room then (names, at most 6). */
  with: string[];
  /** When (ms). */
  at: number;
}

export interface Pot {
  plant: PlantId;
  /** 0 → 1 (bloom). */
  growth: number;
  /** 0 (dry) → 1 (just watered). */
  water: number;
  /** A hybrid colour, from a colour seed. */
  color?: HybridColor;
  /** Where it bloomed (set when it blooms). */
  bloomed?: Memory;
  /** A cutting of this bloom went to a friend already (one per bloom). */
  gifted?: boolean;
}

/** A cutting a friend gave me (pick 8): plants that plant, with the giver's name. */
export interface GiftSeed {
  plant: PlantId;
  from: string;
}
export const GIFT_SEEDS_MAX = 9;

export interface GardenSave {
  v: typeof GARDEN_VERSION;
  /** `null` = an empty pot. Length = the pots I have. */
  pots: (Pot | null)[];
  seeds: Record<Rarity, number>;
  /** Every plant picked so far, with how many times. */
  album: Record<PlantId, number>;
  /** Seconds together in all (the key keeps its old name), toward the next common seed and toward the hour's seed. */
  watched: number;
  seedClock: number;
  hourClock: number;
  /** This evening: seconds together, and whether its rare seed was given. */
  together: number;
  eveningSeed: boolean;
  /** Wall-clock ms of the last tick (0 = never). */
  seen: number;
  /** Stub's lamp: the pot it shines on and the seconds together it still lasts; null = off, free to place. */
  lamp: { pot: number; left: number } | null;
  /** Colour seeds waiting to be planted. */
  colorSeeds: ColorSeed[];
  /** The memory of each album entry's first find. */
  memories: Record<string, Memory>;
  /** Petals to spend on decorations. */
  petals: number;
  decor: GardenDecorId[];
  /** Night visitors seen (album extras). */
  visitors: VisitorId[];
  /** Cuttings from friends, waiting to be planted. */
  giftSeeds: GiftSeed[];
  /** WG2: the window's view and the pots' colour. */
  view: GardenView;
  potColor: PotColor;
}

export interface GardenContext {
  /** Other people in the room (by person, not tabs): the garden moves only while there is one. */
  others: number;
  /** The room's item now (its title goes into memories). */
  item?: { title?: string } | null;
  /** Others' names (for memories). */
  names?: string[];
}

export type Random = () => number;

export function freshGarden(): GardenSave {
  const pots: (Pot | null)[] = Array.from({ length: POTS }, () => null);
  pots[0] = { plant: 'fern', growth: 0.1, water: 1 };
  return {
    v: GARDEN_VERSION,
    pots,
    seeds: { common: 1, uncommon: 0, rare: 0, legendary: 0 },
    album: {},
    watched: 0,
    seedClock: 0,
    hourClock: 0,
    together: 0,
    eveningSeed: false,
    seen: 0,
    lamp: null,
    colorSeeds: [],
    memories: {},
    petals: 0,
    decor: [],
    visitors: [],
    giftSeeds: [],
    view: 'lights',
    potColor: 'clay',
  };
}

const num = (value: unknown, max = Number.MAX_VALUE): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.min(value, max) : 0;
const unit = (value: unknown): number => num(value, 1);

/**
 * Reads a saved garden: anything broken or from an unknown (newer) version gives a fresh one, wrong fields are cleaned
 * one by one, unknown plants dropped. Older versions are migrated step by step here (none yet).
 */
export function loadGarden(raw: unknown): GardenSave {
  let data: unknown = raw;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return freshGarden();
    }
  }
  if (!data || typeof data !== 'object' || (data as { v?: unknown }).v !== GARDEN_VERSION) return freshGarden();
  const record = data as Record<string, unknown>;
  const garden = freshGarden();
  const album = (record.album && typeof record.album === 'object' ? record.album : {}) as Record<string, unknown>;
  garden.album = {};
  for (const id of ALBUM_IDS) {
    const count = Math.floor(num(album[id], 1_000_000));
    if (count > 0) garden.album[id] = count;
  }
  const memories = (record.memories && typeof record.memories === 'object' ? record.memories : {}) as Record<string, unknown>;
  for (const id of ALBUM_IDS) {
    const memory = cleanMemory(memories[id]);
    if (memory) garden.memories[id] = memory;
  }
  garden.petals = Math.floor(num(record.petals, 9_999));
  garden.decor = Array.isArray(record.decor) ? [...new Set(record.decor.filter((id): id is GardenDecorId => GARDEN_DECOR.some((d) => d.id === id)))] : [];
  // WG2 (older saves have neither: the defaults).
  if ((GARDEN_VIEWS as readonly unknown[]).includes(record.view)) garden.view = record.view as GardenView;
  if ((POT_COLORS as readonly unknown[]).includes(record.potColor)) garden.potColor = record.potColor as PotColor;
  garden.visitors = Array.isArray(record.visitors) ? [...new Set(record.visitors.filter((id): id is VisitorId => VISITORS.some((v) => v.id === id)))] : [];
  garden.giftSeeds = (Array.isArray(record.giftSeeds) ? record.giftSeeds : [])
    .filter((g): g is GiftSeed => !!g && typeof g === 'object' && typeof (g as GiftSeed).plant === 'string' && !!rarityOf((g as GiftSeed).plant) && typeof (g as GiftSeed).from === 'string')
    .map((g) => ({ plant: g.plant, from: g.from.slice(0, 40) }))
    .slice(0, GIFT_SEEDS_MAX);
  garden.colorSeeds = (Array.isArray(record.colorSeeds) ? record.colorSeeds : [])
    .filter((c): c is ColorSeed => !!c && typeof c === 'object' && isColor((c as ColorSeed).plant, (c as ColorSeed).color))
    .map((c) => ({ plant: c.plant, color: c.color }))
    .slice(0, COLOR_SEEDS_MAX);
  const pots = Array.isArray(record.pots) ? record.pots : [];
  garden.pots = Array.from({ length: POTS }, (_, i) => {
    const pot = pots[i] as Record<string, unknown> | null | undefined;
    if (!pot || typeof pot !== 'object' || typeof pot.plant !== 'string' || !rarityOf(pot.plant)) return null;
    const clean: Pot = { plant: pot.plant, growth: unit(pot.growth), water: unit(pot.water) };
    if (isColor(pot.plant, pot.color)) clean.color = pot.color as HybridColor;
    if (pot.gifted === true) clean.gifted = true;
    const memory = cleanMemory(pot.bloomed);
    if (memory) clean.bloomed = memory;
    return clean;
  });
  const seeds = (record.seeds && typeof record.seeds === 'object' ? record.seeds : {}) as Record<string, unknown>;
  for (const r of RARITIES) garden.seeds[r] = Math.floor(num(seeds[r], SEEDS_MAX));
  garden.watched = num(record.watched);
  garden.seedClock = num(record.seedClock, SEED_EVERY_S);
  garden.hourClock = num(record.hourClock, HOUR_SEED_S);
  garden.together = num(record.together, EVENING_S);
  garden.eveningSeed = record.eveningSeed === true;
  garden.seen = num(record.seen);
  const lamp = record.lamp as Record<string, unknown> | null | undefined;
  if (lamp && typeof lamp === 'object' && Number.isInteger(lamp.pot) && (lamp.pot as number) >= 0 && (lamp.pot as number) < POTS) {
    // A lamp from before GAMES-TIME shone "until its film ended" (`item`): it gets its hour.
    const left = typeof lamp.item === 'string' ? LAMP_S : num(lamp.left, LAMP_S);
    if (left > 0) garden.lamp = { pot: lamp.pot as number, left };
  }
  return garden;
}

export const saveGarden = (garden: GardenSave): string => JSON.stringify(garden);

const isColor = (plant: unknown, color: unknown): boolean =>
  typeof plant === 'string' && typeof color === 'string' && !!HYBRID_COLORS[plant]?.includes(color as HybridColor);
function cleanMemory(raw: unknown): Memory | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  const title = typeof m.title === 'string' ? m.title.slice(0, 120) : '';
  const names = Array.isArray(m.with) ? m.with.filter((n): n is string => typeof n === 'string').map((n) => n.slice(0, 40)).slice(0, 6) : [];
  return { title, with: names, at: num(m.at) };
}

/** Different plants found so far. */
export const found = (garden: GardenSave): number => Object.keys(garden.album).length;

const addSeed = (garden: GardenSave, rarity: Rarity): void => {
  garden.seeds[rarity] = Math.min(SEEDS_MAX, garden.seeds[rarity] + 1);
};

/** A plant's stage now: 0 seed … 4 bloom. */
export function stageOf(pot: Pot): number {
  return pot.growth >= 1 ? STAGES - 1 : Math.min(STAGES - 2, Math.floor(pot.growth * (STAGES - 1) + 1e-9));
}
export const inBloom = (pot: Pot | null): boolean => pot !== null && pot.growth >= 1;

/** A seed that came, and why: every half hour, every hour, or the evening's. */
export interface SeedNews {
  rarity: Rarity;
  why: 'time' | 'hour' | 'evening';
}
export interface TickResult {
  /** Seeds that came this tick (the page can show a little "a seed!" note). */
  seeds: SeedNews[];
  /** Pots that bloomed this tick. */
  bloomed: number[];
  /** Colour seeds that dropped this tick. */
  hybrids: ColorSeed[];
}

/** Moves the garden on by `seconds` of wall time; nothing moves while I am alone in the room. */
export function tickGarden(garden: GardenSave, seconds: number, ctx: GardenContext, now = Date.now(), random: Random = Math.random): TickResult {
  const result: TickResult = { seeds: [], bloomed: [], hybrids: [] };
  // A long break starts a new evening.
  if (garden.seen && now - garden.seen > EVENING_GAP_MS) {
    garden.together = 0;
    garden.eveningSeed = false;
  }
  garden.seen = now;
  if (!(seconds > 0) || seconds > MAX_TICK_S || !(ctx.others > 0)) return result;
  garden.watched += seconds;
  garden.pots.forEach((pot, i) => {
    if (!pot || pot.growth >= 1) return;
    // Watered time grows at full speed, the rest at the dry speed.
    const wet = Math.min(seconds, pot.water * WATER_LAST_S);
    const grow = (wet + (seconds - wet) * DRY_SPEED) * (lampOn(garden, i) ? 1 + LAMP_BONUS : 1);
    pot.water = Math.max(0, pot.water - seconds / WATER_LAST_S);
    const next = pot.growth + grow / (GROW_MINUTES[rarityOf(pot.plant) ?? 'common'] * 60);
    // Many small ticks add up a hair short of 1: count that as bloom.
    pot.growth = next > 1 - 1e-9 ? 1 : next;
    if (pot.growth >= 1) {
      result.bloomed.push(i);
      pot.bloomed = { title: (ctx.item?.title ?? '').slice(0, 120), with: (ctx.names ?? []).slice(0, 6), at: now };
    }
  });
  if (garden.lamp) {
    garden.lamp.left -= seconds;
    if (garden.lamp.left <= 1e-9) garden.lamp = null;
  }
  // A bloom beside a bloom may drop a colour seed (once per new bloom).
  for (const i of result.bloomed) {
    const pot = garden.pots[i]!;
    const neighbour = [garden.pots[i - 1], garden.pots[i + 1]].find((p) => p && p.growth >= 1);
    if (!neighbour || garden.colorSeeds.length >= COLOR_SEEDS_MAX || random() >= HYBRID_CHANCE) continue;
    const rank = (p: Pot) => RARITIES.indexOf(rarityOf(p.plant) ?? 'common');
    const color = HYBRID_COLORS[pot.plant]![rank(neighbour) > rank(pot) ? 1 : 0];
    const seed = { plant: pot.plant, color };
    garden.colorSeeds.push(seed);
    result.hybrids.push(seed);
  }
  garden.seedClock += seconds;
  if (garden.seedClock >= SEED_EVERY_S) {
    garden.seedClock -= SEED_EVERY_S;
    addSeed(garden, 'common');
    result.seeds.push({ rarity: 'common', why: 'time' });
  }
  garden.hourClock += seconds;
  if (garden.hourClock >= HOUR_SEED_S) {
    garden.hourClock -= HOUR_SEED_S;
    const rarity: Rarity = random() < 0.2 ? 'rare' : 'uncommon';
    addSeed(garden, rarity);
    result.seeds.push({ rarity, why: 'hour' });
  }
  if (!garden.eveningSeed) {
    garden.together += seconds;
    if (garden.together >= EVENING_S) {
      garden.together = EVENING_S;
      garden.eveningSeed = true;
      addSeed(garden, 'rare');
      result.seeds.push({ rarity: 'rare', why: 'evening' });
    }
  }
  return result;
}

/** Stub shines on this pot now. */
export const lampOn = (garden: GardenSave, pot: number): boolean => garden.lamp?.pot === pot;

/** The lamp can be placed (it shines on one pot at a time, for `LAMP_S` seconds together). */
export const lampFree = (garden: GardenSave): boolean => garden.lamp === null;

/** Puts Stub over a growing plant for an hour together. False while he shines elsewhere or nothing grows there. */
export function placeLamp(garden: GardenSave, pot: number): boolean {
  const target = garden.pots[pot];
  if (!lampFree(garden) || !target || target.growth >= 1) return false;
  garden.lamp = { pot, left: LAMP_S };
  return true;
}

/** WG2 compost: `COMPOST_PETALS` petals become one common seed (while the seed tray has room). */
export function compost(garden: GardenSave): boolean {
  if (garden.petals < COMPOST_PETALS || garden.seeds.common >= SEEDS_MAX) return false;
  garden.petals -= COMPOST_PETALS;
  garden.seeds.common += 1;
  return true;
}

/** WG2: waters every thirsty pot that is still growing; how many it watered. */
export function waterAll(garden: GardenSave, thirsty: number): number {
  let n = 0;
  garden.pots.forEach((p, i) => {
    if (p && p.growth < 1 && p.water < thirsty && water(garden, i)) n++;
  });
  return n;
}

export function water(garden: GardenSave, pot: number): boolean {
  const target = garden.pots[pot];
  if (!target || target.growth >= 1 || target.water >= 1) return false;
  target.water = 1;
  return true;
}

/**
 * Plants a seed of this rarity in an empty pot. The plant is picked at random, preferring ones not in the album yet
 * (three times out of four when there are any). A rare seed blooms legendary one time in ten.
 */
export function plant(garden: GardenSave, pot: number, rarity: Rarity, random: Random = Math.random): PlantId | null {
  if (pot < 0 || pot >= garden.pots.length || garden.pots[pot] || garden.seeds[rarity] < 1) return null;
  const kind: Rarity = rarity === 'rare' && random() < 0.1 ? 'legendary' : rarity;
  const all = PLANTS[kind];
  const fresh = all.filter((id) => !garden.album[id]);
  const pool = fresh.length && random() < 0.75 ? fresh : all;
  const id = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]!;
  garden.seeds[rarity]--;
  garden.pots[pot] = { plant: id, growth: 0, water: 1 };
  return id;
}

/** Picks a plant in bloom into the album. `first`: a new album entry (its memory is kept). */
export function pick(garden: GardenSave, pot: number): { plant: PlantId; color?: HybridColor; first: boolean } | null {
  const target = garden.pots[pot];
  if (!target || target.growth < 1) return null;
  const id = albumId(target.plant, target.color);
  const first = !garden.album[id];
  garden.album[id] = (garden.album[id] ?? 0) + 1;
  if (first && target.bloomed) garden.memories[id] = target.bloomed;
  garden.petals = Math.min(9_999, garden.petals + (first ? PETALS_NEW : PETALS_PICK));
  garden.pots[pot] = null;
  return { plant: target.plant, color: target.color, first };
}

/** Plants a colour seed (the `index`th waiting) in an empty pot. */
export function plantColor(garden: GardenSave, pot: number, index: number): ColorSeed | null {
  const seed = garden.colorSeeds[index];
  if (!seed || pot < 0 || pot >= garden.pots.length || garden.pots[pot]) return null;
  garden.colorSeeds.splice(index, 1);
  garden.pots[pot] = { plant: seed.plant, growth: 0, water: 1, color: seed.color };
  return seed;
}

/** Minutes together left until this pot blooms, if it is kept watered. */
export function minutesLeft(pot: Pot): number {
  return Math.max(0, Math.ceil((1 - pot.growth) * GROW_MINUTES[rarityOf(pot.plant) ?? 'common'] - 1e-9));
}

/** GP1: the growth a plant needs for its next stage (the bloom after the bud). */
export function nextStageAt(pot: Pot): number {
  const stage = stageOf(pot);
  return stage >= STAGES - 2 ? 1 : (stage + 1) / (STAGES - 1);
}

/**
 * GP1: seconds together until the plant reaches `target` growth if nobody waters it again: full speed while its water
 * lasts, `DRY_SPEED` after that, faster while Stub's lamp shines on it (`lampLeft`: the seconds it still lasts).
 */
export function secondsTo(pot: Pot, target: number, lampLeft = 0): number {
  let need = Math.max(0, target - pot.growth);
  let wet = Math.max(0, pot.water) * WATER_LAST_S;
  let lamp = Math.max(0, lampLeft);
  let time = 0;
  while (need > 0) {
    const rate = ((wet > 0 ? 1 : DRY_SPEED) * (lamp > 0 ? 1 + LAMP_BONUS : 1)) / (GROW_MINUTES[rarityOf(pot.plant) ?? 'common'] * 60);
    // This speed lasts until the water or the lamp runs out.
    const span = Math.min(wet || Infinity, lamp || Infinity);
    if (need <= span * rate) return time + need / rate;
    need -= span * rate;
    time += span;
    wet = Math.max(0, wet - span);
    lamp = Math.max(0, lamp - span);
  }
  return time;
}

/** GP1: seconds together the pot's water still lasts. */
export const waterSecondsLeft = (pot: Pot): number => Math.max(0, pot.water) * WATER_LAST_S;

/** Buys a garden decoration with petals; false when owned or too few petals. */
export function buyGardenDecor(garden: GardenSave, id: GardenDecorId): boolean {
  const item = GARDEN_DECOR.find((d) => d.id === id);
  if (!item || garden.decor.includes(id) || garden.petals < item.cost) return false;
  garden.petals -= item.cost;
  garden.decor.push(id);
  return true;
}

/** A visitor for this minute together (dusk or night, its decoration there, by chance), or null. */
export function visitorFor(garden: GardenSave, sky: 'night' | 'dawn' | 'day' | 'dusk', random: Random = Math.random): VisitorId | null {
  if (sky !== 'night' && sky !== 'dusk') return null;
  const possible = VISITORS.filter((v) => garden.decor.includes(v.decor));
  if (!possible.length || random() >= VISITOR_CHANCE) return null;
  return possible[Math.min(possible.length - 1, Math.floor(random() * possible.length))]!.id;
}

/** A visitor was seen: true when it is new in the album. */
export function seeVisitor(garden: GardenSave, id: VisitorId): boolean {
  if (garden.visitors.includes(id)) return false;
  garden.visitors.push(id);
  return true;
}

/** A bloom whose cutting can still go to a friend. */
export const canGift = (garden: GardenSave, pot: number): boolean => inBloom(garden.pots[pot] ?? null) && !garden.pots[pot]!.gifted;

/** Marks the cutting of this bloom as given; returns its plant (null when it cannot be given). */
export function giveCutting(garden: GardenSave, pot: number): PlantId | null {
  if (!canGift(garden, pot)) return null;
  garden.pots[pot]!.gifted = true;
  return garden.pots[pot]!.plant;
}

/** A friend's cutting arrived (false when the tray is full or the plant unknown). */
export function receiveCutting(garden: GardenSave, plant: PlantId, from: string): boolean {
  if (!rarityOf(plant) || garden.giftSeeds.length >= GIFT_SEEDS_MAX) return false;
  garden.giftSeeds.push({ plant, from: from.slice(0, 40) });
  return true;
}

/** Plants a friend's cutting (the `index`th waiting) in an empty pot. */
export function plantGift(garden: GardenSave, pot: number, index: number): GiftSeed | null {
  const seed = garden.giftSeeds[index];
  if (!seed || pot < 0 || pot >= garden.pots.length || garden.pots[pot]) return null;
  garden.giftSeeds.splice(index, 1);
  garden.pots[pot] = { plant: seed.plant, growth: 0, water: 1 };
  return seed;
}
