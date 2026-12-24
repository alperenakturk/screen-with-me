import { useSyncExternalStore } from 'react';
import { Hall } from '../../games/hall.tsx';
import { say } from '../../games/texts/common.ts';
import { Sheet } from '../../ui/sheet.tsx';
import type { SheetPart } from './types.ts';

/** All games: the tables that are open here, then what can be opened. It closes when a table comes to the front. */
export function Games({ desk, state, place, whole, floating, safe, onClose }: SheetPart) {
  const { opening } = useSyncExternalStore(desk.subscribe, desk.get);
  return (
    <Sheet title={say('hall')} place={place} whole={whole} floating={floating} safe={safe} onClose={onClose}>
      <Hall tables={state.tables} members={state.members} width={place.w} busy={opening} onStart={desk.start} onJoin={desk.join} />
    </Sheet>
  );
}
