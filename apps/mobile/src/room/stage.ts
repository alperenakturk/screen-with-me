/**
 * Who is seen while cameras are on (card APP38). More than four moving pictures make a phone warm and are too small to
 * know anybody by, so there are at most four places; everybody else is a number behind them.
 */
const MOST = 4;
/** One row of three beside each other; a second row would be the chat's place, so it comes only with a fourth camera. */
export const placesOf = (people: number, cams: number, big = false): number => Math.min(people, big || cams >= MOST ? MOST : 3);
/** Whoever has just come stays at least so long: pictures that jump about are worse than a voice without one. */
const KEEP_MS = 5000;

/** Which picture carries the number of the people who have none: the last friend's, for my own has a button in its corner. */
export const countOn = (shown: readonly string[], me: string | null): string | undefined => shown.findLast((id) => id !== me) ?? shown.at(-1);

/** `big`: I made this picture large. It stays, whoever talks. */
export interface Actor { id: string; cam: boolean; big?: boolean }
export interface Stage {
  /** From the left; the large one is the first, I am the last. */
  shown: readonly string[];
  more: number;
  /** In so many ms somebody may change places who may not yet; `null`: nobody waits. */
  again: number | null;
}

/** Remembers who stands there: nobody changes places without a reason. */
export function createStage(): (people: readonly Actor[], me: string | null, talking: readonly string[], now: number, room?: number) => Stage {
  let held: { id: string; since: number }[] = [];
  let before: readonly string[] = [];
  const spoke = new Map<string, number>();
  return (people, me, talking, now, room = MOST) => {
    for (const id of [...before, ...talking]) spoke.set(id, now);
    before = talking;
    const actors = new Map(people.map((one) => [one.id, one]));
    /** My own camera always has a place; without one I need none. */
    const rank = (id: string) => (actors.get(id)!.big ? 20 : id === me ? (actors.get(id)!.cam ? 9 : -1) : (actors.get(id)!.cam ? 2 : 0) + (talking.includes(id) ? 1 : 0));
    const places = Math.min(room, placesOf(people.length, people.filter(({ cam }) => cam).length, people.some(({ big }) => big)));
    /** Who goes first: without a camera before with one, and of those whoever has been silent longest. */
    const least = () => held.reduce((a, b) => (rank(b.id) < rank(a.id) || (rank(b.id) === rank(a.id) && (spoke.get(b.id) ?? 0) < (spoke.get(a.id) ?? 0)) ? b : a));
    held = held.filter(({ id }) => actors.has(id));
    while (held.length > places) held.splice(held.lastIndexOf(least()), 1);
    const waiting = people.map(({ id }) => id).filter((id) => held.every((one) => one.id !== id));
    waiting.sort((a, b) => rank(b) - rank(a));
    const free = waiting.splice(0, places - held.length);
    held.push(...people.filter(({ id }) => free.includes(id)).map(({ id }) => ({ id, since: now })));

    let again: number | null = null;
    for (const id of waiting) {
      const quiet = least();
      if (rank(id) <= rank(quiet.id)) break;
      const left = actors.get(id)!.big || (rank(id) >= 2 && rank(quiet.id) < 2) ? 0 : quiet.since + KEEP_MS - now;
      if (left > 0) { again = Math.min(again ?? left, left); continue; }
      held[held.indexOf(quiet)] = { id, since: now };
    }
    const shown = held.map(({ id }) => id);
    const place = (id: string) => (actors.get(id)!.big ? 0 : id === me ? 2 : 1);
    return { shown: shown.sort((a, b) => place(a) - place(b)), more: people.length - shown.length, again };
  };
}
