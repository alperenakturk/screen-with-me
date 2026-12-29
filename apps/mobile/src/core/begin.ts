import type { RoomStore } from './room-store.ts';

/** Something a new room begins with: once, as soon as I am in. Where something is on already, or waits, it is left alone. */
export function onceIn(store: Pick<RoomStore, 'get' | 'subscribe'>, act: () => void): void {
  let stop = () => {};
  let over = false;
  const look = () => {
    const { place, playback, queue } = store.get();
    if (over || place === 'joining' || place === 'door') return;
    over = true;
    stop();
    if (place === 'in' && !playback?.item && queue.length === 0) act();
  };
  stop = store.subscribe(look);
  look();
}
