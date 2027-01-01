// Cuttings friends gave me (side games 2, pick 8): the room page notes each one here even with Window Garden closed
// (`rememberGift`), and the garden takes them when it opens (`takeGifts`). Tiny on purpose: it lives in the room's chunk.

import { load, save } from '../storage.ts';

const GIFTS_KEY = 'windowGarden:gifts';
export function rememberGift(plant: string, from: string): void {
  const list = takeGifts(false);
  save(GIFTS_KEY, JSON.stringify([...list, { plant, from: from.slice(0, 40) }].slice(-9)));
}
export function takeGifts(clear = true): { plant: string; from: string }[] {
  let list: { plant: string; from: string }[] = [];
  try {
    const raw = JSON.parse(load(GIFTS_KEY) || '[]') as unknown;
    if (Array.isArray(raw)) list = raw.filter((g): g is { plant: string; from: string } => !!g && typeof g.plant === 'string' && typeof g.from === 'string');
  } catch {
    // nothing kept
  }
  if (clear && list.length) save(GIFTS_KEY, '[]');
  return list;
}
