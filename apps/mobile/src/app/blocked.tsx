import { friendlyRoomName } from '@swm/shared/room-id';
import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { blocks, rooms, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import { Face } from '../ui/face.tsx';
import { Group, Item, PlainPage, PlainWords } from '../ui/plain.tsx';
import { useWorn } from '../ui/use-worn.ts';

/** Everybody I no longer see, in all rooms. A tap asks whether they may be seen again. */
export default function Blocked() {
  const language = useLanguage();
  useWorn();
  const list = useSyncExternalStore(blocks.subscribe, blocks.list);
  const roomOf = (id: string) => rooms.list().find((room) => room.id === id)?.name ?? friendlyRoomName(id, language);
  return (
    <PlainPage title={t('blocked.title')} back={t('settings.title')} onBack={() => router.back()}>
      {list.length === 0 ? <PlainWords>{t('blocked.none')}</PlainWords> : (
        <Group note={t('blocked.note')}>
          {list.map((one) => (
            <Item
              key={`${one.room} ${one.keys[0]}`}
              title={one.name}
              body={t('blocked.room', { room: roomOf(one.room) })}
              end={t('blocked.yes')}
              lead={<Face avatar={one.avatar} name={one.name} size={40} />}
              onPress={() => ask(t('blocked.ask', { name: one.name }), t('blocked.ask.body', { room: roomOf(one.room) }), { text: t('blocked.yes'), onPress: () => blocks.remove(one) })}
            />
          ))}
        </Group>
      )}
    </PlainPage>
  );
}
