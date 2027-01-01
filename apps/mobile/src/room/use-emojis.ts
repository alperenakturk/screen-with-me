import { useMemo, useSyncExternalStore } from 'react';
import { ownPages, type OwnCell } from '../core/emojis.ts';
import type { RoomSession } from '../core/room-session.ts';
import type { RoomState } from '../core/room-store.ts';
import { canPick } from '../native.ts';
import { emojis } from '../phone.ts';
import { t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import type { OwnPart } from './react-tray.tsx';

/** What the tray shows of this room's own emojis and of mine (card APP56). `null`: there is nothing, and none can be made here. */
export function useEmojis(session: RoomSession, { stickers, lines }: Pick<RoomState, 'stickers'> & { lines: boolean }, host: boolean, say: (words: string) => void, onAdd: () => void): OwnPart | null {
  const kept = useSyncExternalStore(emojis.subscribe, emojis.get);
  const add = canPick && !lines;
  const pages = useMemo(() => ownPages(stickers, kept, { me: host, add }), [stickers, kept, host, add]);
  return useMemo(() => pages.length === 0 ? null : {
    pages,
    bare: pages.length === 1 && pages[0]!.length === 1 && pages[0]![0]!.kind === 'add',
    onAdd,
    onUse(data) { if (!session.send({ t: 'sticker-add', data })) say(t('chat.off')); },
    onDrop(cell: Exclude<OwnCell, { kind: 'add' }>) {
      if (cell.kind === 'kept') return ask(t('own.drop.kept'), undefined, { text: t('own.drop.yes'), onPress: () => emojis.drop(cell.data) });
      ask(t('own.drop.room'), t('own.drop.room.body'), { text: t('own.drop.yes'), onPress: () => { if (!session.send({ t: 'sticker-remove', id: cell.id })) say(t('chat.off')); } });
    },
  }, [pages, onAdd, session, say]);
}
