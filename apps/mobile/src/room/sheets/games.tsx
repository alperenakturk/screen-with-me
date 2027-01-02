import { useSyncExternalStore } from 'react';
import type { RoomGame } from '@swm/shared/protocol';
import { mayShut, peopleAt } from '../../games/desk.ts';
import { Hall } from '../../games/hall.tsx';
import { say } from '../../games/texts/common.ts';
import { t } from '../../texts/index.ts';
import { ask } from '../../ui/ask.ts';
import { Sheet } from '../../ui/sheet.tsx';
import { mayOf } from '../words.ts';
import { AddTabs } from './add-tabs.tsx';
import type { SheetPart } from './types.ts';

/** All games: the tables that are open here, then what can be opened. It closes when a table comes to the front. */
export function Games({ desk, state, place, whole, floating, safe, still, onClose, onOpen }: SheetPart) {
  const { opening } = useSyncExternalStore(desk.subscribe, desk.get);
  const { steer, queue } = mayOf(state);
  /** Nobody is asked about a table nobody else is at. */
  const shutOf = (table: RoomGame) => (!mayShut(table, state) ? null : () => {
    const shut = () => desk.shut(table.id);
    if (peopleAt(state.members, table.id).some((m) => m.id !== state.me)) ask(say('shut.ask'), say('shut.body'), { text: say('shut'), onPress: shut });
    else shut();
  });
  return (
    <Sheet title={t('add.play')} place={place} whole={whole} floating={floating} safe={safe} still={still} onClose={onClose}>
      {(steer || queue) && <AddTabs now="games" both={steer || state.both !== null} whole={whole} onOpen={onOpen} />}
      <Hall tables={state.tables} members={state.members} width={place.w} busy={opening} onStart={desk.start} onJoin={desk.join} onAlone={desk.alone} shutOf={shutOf} />
    </Sheet>
  );
}
