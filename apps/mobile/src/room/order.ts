/** Where a row of the queue goes when a finger takes it along. `heights`: of the rows as they stand, `gap` between them. */
export function placeOf(heights: readonly number[], from: number, dy: number, gap: number): number {
  'worklet';
  const way = dy < 0 ? -1 : 1;
  let to = from;
  let left = Math.abs(dy);
  while (heights[to + way] !== undefined) {
    const next = heights[to + way]! + gap;
    if (left <= next / 2) break;
    left -= next;
    to += way;
  }
  return to;
}

/** How far row `at` stands from its place while row `from` is over `to`; the moving one: where it comes to rest. */
export function shiftOf(heights: readonly number[], from: number, to: number, at: number, gap: number): number {
  'worklet';
  if (from === to) return 0;
  if (at === from) {
    let sum = 0;
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) if (i !== from) sum += heights[i]! + gap;
    return to > from ? sum : -sum;
  }
  const high = heights[from]! + gap;
  if (at > from && at <= to) return -high;
  return at < from && at >= to ? high : 0;
}

export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
