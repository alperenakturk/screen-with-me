import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { Linking } from 'react-native';
import { LOUDNESS } from '../core/chimes.ts';
import { goHome, toAbout, toMe } from '../go.ts';
import { canChime, canSoften, canTalk } from '../native.ts';
import { blocks, chooseLanguage, deletion, flying, glow, hands, mine, ORIGIN, pushed, quieter, rooms, sounds, tryChime, unfelt, useFlying, useGlow, useHandsOn, useLanguage, usePushed, useQuieter, useSounds, visits } from '../phone.ts';
import { LANGUAGES, t } from '../texts/index.ts';
import { ask, tell } from '../ui/ask.ts';
import { Face } from '../ui/face.tsx';
import { Group, Item, PlainPage, PlainSteps, PlainSwitch } from '../ui/plain.tsx';
import { useWorn } from '../ui/use-worn.ts';

/** What belongs to this phone and not to one room. It opens from the first screen and from my own line in a room, which goes on behind it. */
export default function Settings() {
  const language = useLanguage();
  const { look, letters } = useWorn();
  const glows = useGlow();
  const flies = useFlying();
  const holds = useHandsOn();
  const heard = useSounds();
  const softer = useQuieter();
  const pushes = usePushed();
  const [me, setMe] = useState(mine.get);
  const [ticks, setTicks] = useState(() => !unfelt.get());
  const [inRoom, setInRoom] = useState(() => visits.current() !== null);
  useFocusEffect(useCallback(() => { setMe(mine.get()); setInRoom(visits.current() !== null); }, []));
  const blocked = useSyncExternalStore(blocks.subscribe, blocks.list);
  const busy = useSyncExternalStore(deletion.subscribe, deletion.busy);
  // Deleting leaves the room; the way back then goes to the first screen, not into a room that is over.
  const goBack = () => { if (visits.current()) router.back(); else goHome(); };

  const page = (file: string) => void Linking.openURL(`${ORIGIN}/${file}?lang=${language}`).catch(() => {});

  const start = async (kept: number) => {
    setInRoom(false);
    const end = await deletion.start((failed) => new Promise((resolve) => ask(
      t(failed === 1 ? 'delete.left.one' : 'delete.left', { n: failed }),
      [t(failed === 1 ? 'delete.left.one.body' : 'delete.left.body'), kept > failed && t('delete.left.rest')].filter(Boolean).join('\n\n'),
      { text: t('delete.anyway'), onPress: () => resolve(true) }, { text: t('delete.later'), onPress: () => resolve(false) },
    )));
    if (end === 'done') { goHome(); tell(t('delete.done'), undefined, t('ok')); }
    if (end === 'kept') tell(t('delete.not'), t('delete.not.body'), t('ok'));
  };
  const mayDelete = () => {
    const kept = rooms.list().filter((room) => room.mine).length;
    const body = [t('delete.body'), kept > 0 && t(kept === 1 ? 'delete.rooms.one' : 'delete.rooms', { n: kept }), t('delete.stays'), inRoom && t('delete.leave')].filter(Boolean).join('\n\n');
    ask(t('delete.ask'), body, { text: t('delete.yes'), onPress: () => void start(kept) });
  };

  return (
    <PlainPage title={t('settings.title')} back={t(inRoom ? 'back' : 'settings.home')} onBack={goBack}>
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
        <Item title={t('looks.title')} body={t('looks.now', { look: t(`look.${look}`), letters: t(`letters.${letters}`) })} onPress={() => router.navigate('/looks')} />
      </Group>
      <Group title={t('settings.room')}>
        <PlainSwitch title={t('settings.ticks')} value={ticks} onChange={(on) => { unfelt.set(!on); setTicks(on); }} />
        {canChime && <PlainSteps title={t('settings.sounds')} body={t('settings.sounds.body')} steps={LOUDNESS.map((step) => [step, t(`settings.sounds.${step}`)])} value={heard} onChange={(step) => { sounds.set(step); tryChime(step); }} />}
        {canSoften && <PlainSwitch title={t('settings.quieter')} body={t('settings.quieter.body')} value={softer} onChange={quieter.set} />}
        {canTalk && <PlainSwitch title={t('settings.pushed')} body={t('settings.pushed.body')} value={pushes} onChange={pushed.set} />}
        <PlainSwitch title={t('settings.hand')} body={t('settings.hand.body')} value={holds} onChange={hands.set} />
        <PlainSwitch title={t('settings.flying')} body={t('settings.flying.body')} value={flies} onChange={flying.set} />
        <PlainSwitch title={t('settings.party')} body={t('settings.party.body')} value={glows} onChange={glow.set} />
      </Group>
      <Group title={t('settings.safe')}>
        <Item title={t('blocked.title')} end={blocked.length ? String(blocked.length) : ''} onPress={() => router.navigate('/blocked')} />
        <Item title={t('settings.privacy')} onPress={() => page('privacy.html')} />
        <Item title={t('settings.terms')} onPress={() => page('terms.html')} />
      </Group>
      <Group>
        <Item title={t('move.title')} body={t('move.item')} onPress={() => router.navigate('/move')} />
      </Group>
      <Group title={t('settings.about')}>
        <Item title={t('what.title')} onPress={toAbout} />
        <Item title={t('help.title')} onPress={() => router.navigate('/help')} />
        <Item title={t('settings.guide')} onPress={() => page('help.html')} />
        <Item title={t('settings.notices')} onPress={() => page('app-notices.txt')} />
      </Group>
      <Group>
        <Item title={t(busy ? 'delete.busy' : 'delete.title')} look="danger" disabled={busy} onPress={mayDelete} />
      </Group>
    </PlainPage>
  );
}
