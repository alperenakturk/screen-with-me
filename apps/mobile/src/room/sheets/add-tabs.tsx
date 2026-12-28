import { t } from '../../texts/index.ts';
import { Tabs } from '../../ui/tabs.tsx';
import type { SheetPart } from './types.ts';

/** What can be put on in a room: a video, a game, or what all want. Every page of "Add" wears it, so none needs a button of its own in the room. `both`: whether there is something to pick for me. */
export function AddTabs({ now, both, whole, onOpen }: { now: 'find' | 'games' | 'both'; both: boolean } & Pick<SheetPart, 'whole' | 'onOpen'>) {
  const tabs = [{ name: 'find' as const, label: t('add.video') }, { name: 'games' as const, label: t('add.games') }, ...(both ? [{ name: 'both' as const, label: t('add.both') }] : [])];
  return <Tabs look={whole ? 'raise' : 'night'} now={now} tabs={tabs} onChange={(name) => onOpen(name, undefined, true)} />;
}
