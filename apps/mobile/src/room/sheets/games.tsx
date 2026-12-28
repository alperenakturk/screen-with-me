import { useSyncExternalStore } from 'react';
import { Hall } from '../../games/hall.tsx';
import { t } from '../../texts/index.ts';
import { Sheet } from '../../ui/sheet.tsx';
import { mayOf } from '../words.ts';
import { AddTabs } from './add-tabs.tsx';
import type { SheetPart } from './types.ts';

/** All games: the tables that are open here, then what can be opened. It closes when a table comes to the front. */
export function Games({ desk, state, place, whole, floating, safe, still, onClose, onOpen }: SheetPart) {
  const { opening } = useSyncExternalStore(desk.subscribe, desk.get);
  const { steer, queue } = mayOf(state);
  return (
    <Sheet title={t('add.play')} place={place} whole={whole} floating={floating} safe={safe} still={still} onClose={onClose}>
      {(steer || queue) && <AddTabs now="games" both={steer || state.both !== null} whole={whole} onOpen={onOpen} />}
      <Hall tables={state.tables} members={state.members} width={place.w} busy={opening} onStart={desk.start} onJoin={desk.join} />
    </Sheet>
  );
}
