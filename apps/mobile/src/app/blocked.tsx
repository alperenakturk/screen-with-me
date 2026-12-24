import { friendlyRoomName } from '@swm/shared/room-id';
import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Alert } from 'react-native';
import { blocks, rooms, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Face } from '../ui/face.tsx';
import { Group, Item, PlainPage, PlainWords } from '../ui/plain.tsx';

/** Everybody I no longer see, in all rooms. A tap asks whether they may be seen again. */
export default function Blocked() {
  const language = useLanguage();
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
              lead={<Face avatar={one.avatar} name={one.name} size={40} />}
              onPress={() => Alert.alert(t('blocked.ask', { name: one.name }), t('blocked.ask.body', { name: one.name }), [
                { text: t('cancel'), style: 'cancel' },
                { text: t('blocked.yes'), onPress: () => blocks.remove(one) },
              ], { cancelable: true })}
            />
          ))}
        </Group>
      )}
    </PlainPage>
  );
}
