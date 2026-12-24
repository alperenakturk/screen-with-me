import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, Linking } from 'react-native';
import { deleteMine, leaveAll, reachRooms, toMe } from '../go.ts';
import { blocks, chooseLanguage, mine, ORIGIN, rooms, useLanguage, visits } from '../phone.ts';
import { LANGUAGES, t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import { Face } from '../ui/face.tsx';
import { Group, Item, PlainPage } from '../ui/plain.tsx';

/** What belongs to this phone and not to one room. It opens from the first screen and from my own line in a room, which goes on behind it. */
export default function Settings() {
  const language = useLanguage();
  const [me, setMe] = useState(mine.get);
  const [inRoom, setInRoom] = useState(() => visits.current() !== null);
  useFocusEffect(useCallback(() => { setMe(mine.get()); setInRoom(visits.current() !== null); }, []));
  const blocked = useSyncExternalStore(blocks.subscribe, blocks.list);
  const [busy, setBusy] = useState(false);
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);

  const page = (file: string) => void Linking.openURL(`${ORIGIN}/${file}?lang=${language}`).catch(() => {});

  const wipe = () => deleteMine().catch(() => {
    setBusy(false);
    Alert.alert(t('delete.not'), t('delete.not.body'));
  });
  const start = async () => {
    setBusy(true);
    leaveAll();
    setInRoom(false);
    const failed = await reachRooms();
    if (failed === 0) return wipe();
    ask(
      t(failed === 1 ? 'delete.left.one' : 'delete.left', { n: failed }), t('delete.left.body'),
      { text: t('delete.anyway'), style: 'destructive', onPress: () => void wipe() }, { text: t('delete.later'), onPress: () => setBusy(false) },
    );
  };
  const mayDelete = () => {
    const kept = rooms.list().filter((room) => room.mine).length;
    const body = [t('delete.body'), kept > 0 && t(kept === 1 ? 'delete.rooms.one' : 'delete.rooms', { n: kept }), t('delete.stays'), inRoom && t('delete.leave')].filter(Boolean).join('\n\n');
    ask(t('delete.ask'), body, { text: t('delete.yes'), style: 'destructive', onPress: () => void start() });
  };

  return (
    <PlainPage title={t('settings.title')} back={t(inRoom ? 'back' : 'settings.home')} onBack={() => router.back()}>
      <Group>
        <Item
          title={me?.name ?? t('me.edit')}
          body={t(inRoom ? 'settings.me.here' : 'settings.me')}
          {...(me ? { lead: <Face avatar={me.avatar} name={me.name} size={46} />, say: `${me.name}. ${t('me.edit')}` } : {})}
          onPress={toMe}
        />
      </Group>
      <Group title={t('me.language')}>
        {LANGUAGES.map(([code, name]) => <Item key={code} title={name} chosen={code === language} onPress={() => chooseLanguage(code)} />)}
      </Group>
      <Group>
        <Item title={t('blocked.title')} end={blocked.length ? String(blocked.length) : ''} onPress={() => router.navigate('/blocked')} />
        <Item title={t('settings.privacy')} onPress={() => page('privacy.html')} />
        <Item title={t('settings.terms')} onPress={() => page('terms.html')} />
        <Item title={t('help.title')} onPress={() => router.navigate('/help')} />
      </Group>
      <Group>
        <Item title={t(busy ? 'delete.busy' : 'delete.title')} look="danger" disabled={busy} onPress={mayDelete} />
      </Group>
    </PlainPage>
  );
}
