import {
  buyGardenDecor, compost, GARDEN_KEY, giveCutting, inBloom, loadGarden, pick, placeLamp, plant, plantColor, plantGift, receiveCutting, seeVisitor, tickGarden, visitorFor, water, waterAll,
  type GardenDecorId, type GardenSave, type GardenView, type HybridColor, type PlantId, type PotColor, type Rarity, type SeedNews, type VisitorId,
} from '@swm/shared/games/garden';
import type { Avatar } from '@swm/shared/protocol';
import { keep } from '../kept.ts';
import type { PlainStore } from '../../../core/stores.ts';

/** A pot with less water than this is thirsty (the website's line). */
export const THIRSTY = 0.25;
/** So often the garden moves on; the shared rules leave out steps longer than 5 seconds (the phone slept). */
export const STEP_MS = 2000;
const SAVE_MS = 30_000;
/** The last news stands this long. */
const NEWS_MS = 6000;

/** A seed on the shelf: of a kind, with a colour, or from a friend (the `index`th of them). */
export type Seed = { kind: Rarity } | { color: number } | { gift: number };
export type GardenNews =
  | { what: 'seed'; rarity: Rarity; why: SeedNews['why'] }
  | { what: 'color'; plant: PlantId; color: HybridColor }
  | { what: 'bloom' | 'compost' }
  | { what: 'picked'; plant: PlantId; color: HybridColor | undefined; first: boolean }
  | { what: 'visitor'; id: VisitorId }
  | { what: 'gift' | 'full'; plant: PlantId; from: string }
  | { what: 'sent' | 'unsent'; plant: PlantId; to: string };

export interface Friend { id: string; name: string; avatar?: Avatar | undefined }
export interface GardenState {
  garden: GardenSave;
  /** Who else is here: without somebody nothing grows and nothing dries. */
  friends: readonly Friend[];
  /** `key` changes each time. */
  news: (GardenNews & { key: number }) | null;
}

export interface GardenSession {
  store: { get(): GardenState; subscribe(listener: () => void): () => void };
  /** True: it could drink. */
  water(pot: number): boolean;
  /** Every thirsty pot at once. */
  waterAll(): void;
  pick(pot: number): void;
  plant(pot: number, seed: Seed): void;
  lamp(pot: number): void;
  /** A cutting of this bloom for a friend. */
  give(pot: number, to: Friend): void;
  compost(): void;
  buy(id: GardenDecorId): void;
  dress(part: { view?: GardenView; potColor?: PotColor }): void;
  /** A friend's cutting has come. */
  receive(plant: PlantId, from: string): void;
  /** It fills the screen, or stands behind the room: it goes on there, as the website's garden does when it is put away. */
  show(on: boolean): void;
  away(on: boolean): void;
  /** The room was left. */
  close(): void;
}

export interface GardenOptions {
  plain: PlainStore;
  /** Who else is in the room now; nobody while the line is down. */
  friends(): readonly Friend[];
  /** Sends a cutting through the room; false: no line. */
  send(to: string, plant: PlantId): boolean;
  now?: () => number;
  random?: () => number;
}

/** Window Garden: the website's rules and its save (`packages/shared/src/games/garden.ts`), without a screen. It never asks what is on. */
export function createGarden({ plain, friends, send, now = Date.now, random = Math.random }: GardenOptions): GardenSession {
  const kept = keep(plain, GARDEN_KEY, loadGarden);
  let state: GardenState = { garden: kept.value(), friends: friends(), news: null };
  let shown = false;
  /** Opened once in this room: from then on it grows. */
  let going = false;
  let key = 0;
  let newsAt = 0;
  let last = now();
  let savedAt = last;
  const listeners = new Set<() => void>();
  const tell = (news?: GardenNews) => {
    if (news) newsAt = now();
    state = { garden: { ...kept.value() }, friends: friends(), news: news ? { ...news, key: ++key } : state.news };
    for (const listener of [...listeners]) listener();
  };
  /** One thing was done: written down at once. */
  const done = (news?: GardenNews) => { kept.save(); tell(news); };

  function step() {
    const at = now();
    const seconds = (at - last) / 1000;
    last = at;
    const garden = kept.value();
    const here = friends();
    const before = Math.floor(garden.watched / 60);
    const { seeds, bloomed, hybrids } = tickGarden(garden, seconds, { others: here.length, names: here.map((f) => f.name) }, at, random);
    const visitor = shown && here.length > 0 && Math.floor(garden.watched / 60) !== before ? visitorFor(garden, 'dusk', random) : null;
    const fresh = visitor !== null && seeVisitor(garden, visitor);
    const [seed] = seeds.slice(-1);
    const [color] = hybrids;
    const news: GardenNews | undefined = fresh ? { what: 'visitor', id: visitor } : color ? { what: 'color', ...color } : bloomed.length ? { what: 'bloom' } : seed && { what: 'seed', ...seed };
    if (news || at - savedAt > SAVE_MS) { savedAt = at; kept.save(); }
    if (!shown) return;
    if (!news && state.news && at - newsAt > NEWS_MS) state = { ...state, news: null };
    tell(news);
  }
  let timer: ReturnType<typeof setInterval> | null = null;

  return {
    store: { get: () => state, subscribe(listener) { listeners.add(listener); return () => void listeners.delete(listener); } },
    water(pot) {
      const drank = water(kept.value(), pot);
      if (drank) done();
      return drank;
    },
    waterAll() { if (waterAll(kept.value(), THIRSTY)) done(); },
    pick(pot) {
      const found = pick(kept.value(), pot);
      if (found) done({ what: 'picked', plant: found.plant, color: found.color, first: found.first });
    },
    plant(pot, seed) {
      const garden = kept.value();
      if ('kind' in seed ? plant(garden, pot, seed.kind, random) : 'color' in seed ? plantColor(garden, pot, seed.color) : plantGift(garden, pot, seed.gift)) done();
    },
    lamp(pot) { if (placeLamp(kept.value(), pot)) done(); },
    give(pot, to) {
      const garden = kept.value();
      const bloom = garden.pots[pot];
      if (!bloom || !inBloom(bloom) || bloom.gifted) return;
      if (!send(to.id, bloom.plant)) return tell({ what: 'unsent', plant: bloom.plant, to: to.name });
      giveCutting(garden, pot);
      done({ what: 'sent', plant: bloom.plant, to: to.name });
    },
    compost() { if (compost(kept.value())) done({ what: 'compost' }); },
    buy(id) { if (buyGardenDecor(kept.value(), id)) done(); },
    dress(part) { Object.assign(kept.value(), part); done(); },
    receive(id, from) {
      const got = receiveCutting(kept.value(), id, from);
      done({ what: got ? 'gift' : 'full', plant: id, from });
    },
    show(on) {
      shown = on;
      if (on && !going) { going = true; last = now(); timer = setInterval(step, STEP_MS); }
      if (on) state = { ...state, news: null };
      if (going) done();
    },
    away(on) { if (on && going) kept.save(); },
    close() {
      if (timer) clearInterval(timer);
      timer = null;
      if (going) kept.save();
      going = false;
    },
  };
}
