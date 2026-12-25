import { t } from '../../texts/index.ts';
import { Tabs } from '../../ui/tabs.tsx';
import type { SheetPart } from './types.ts';

/** What can be put on in a room: a video, or a game. Both halves of "Add" wear it, so neither needs a button of its own in the room. */
export function AddTabs({ now, whole, onOpen }: { now: 'find' | 'games' } & Pick<SheetPart, 'whole' | 'onOpen'>) {
  return <Tabs look={whole ? 'raise' : 'night'} now={now} tabs={[{ name: 'find', label: t('add.video') }, { name: 'games', label: t('add.games') }]} onChange={(name) => onOpen(name, undefined, true)} />;
}
