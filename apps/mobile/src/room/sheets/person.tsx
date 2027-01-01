import type { Member } from '@swm/shared/protocol';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { blocks } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { ask } from '../../ui/ask.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { louder, quieter } from '../mic.ts';
import { presentOf } from '../people.ts';
import { mayOf, mayRemove, stateWords } from '../words.ts';
import type { SheetPart } from './types.ts';

type Say = SheetPart['onSay'];

/** Where they are now, not when the question came up: the server is silent about somebody who is no longer there. */
function onNow(session: SheetPart['session'], who: Member, act: (id: string) => void, say: Say, mayBeAway: boolean): void {
  const now = presentOf(session.store.get().members, who);
  if (now && (mayBeAway || !now.away)) act(now.id); else say(t('person.left', { name: who.name }));
}

/** Asks once more, then takes this person out. */
export function askRemove(session: SheetPart['session'], who: Member, after: () => void, say: Say): void {
  ask(t('person.remove.ask', { name: who.name }), t('person.remove.body'), {
    text: t('person.remove.yes'), onPress: () => { onNow(session, who, (id) => { session.send({ t: 'kick', id }); }, say, true); after(); },
  });
}

/** How loud I have this friend; nobody else hears a difference. */
function Loud({ session: { voice }, who }: { session: SheetPart['session']; who: Member }) {
  if (!voice) return null;
  const now = voice.volumeOf(who);
  const [less, more] = [quieter(now), louder(now)];
  const words = now === 0 ? t('person.volume.none') : `${Math.round(now * 100)}%`;
  return (
    <View style={styles.loud}>
      <Words kind="bold" lines={2} max={1.4} style={styles.words}>{t('person.volume')}</Words>
      <Round icon="minus" look="night" label={t('person.quieter')} disabled={less === null} onPress={() => { if (less !== null) voice.volume(who, less); }} />
      <Words kind="smallStrong" center live max={1.3} style={styles.much}>{words}</Words>
      <Round icon="plus" look="night" label={t('person.louder')} disabled={more === null} onPress={() => { if (more !== null) voice.volume(who, more); }} />
    </View>
  );
}

/** How I see this friend's camera; nobody else sees a difference, and they are not told. */
function Camera({ name, large, covered, onSize, onWhole, onCover }: { name: string; large: boolean; covered: boolean; onSize: (() => void) | null; onWhole: () => void; onCover: () => void }) {
  // Beside three buttons the words would break apart.
  const roomless = useWindowDimensions().fontScale > 1.3 || (!covered && onSize !== null);
  const only = t('person.cam.hide.body', { name });
  return (
    <View style={[styles.loud, roomless && styles.stack]}>
      <Words kind="bold" lines={2} max={1.4} style={!roomless && styles.words}>{t('person.cam')}</Words>
      <View style={styles.pair}>
        {!covered && onSize && <Button small look="night" label={t(large ? 'person.cam.small' : 'person.cam.big')} say={t(large ? 'person.cam.small.say' : 'person.cam.big.say')} onPress={onSize} />}
        {!covered && <Button small look="night" label={t('person.cam.whole')} say={t('cam.whole', { name })} onPress={onWhole} />}
        <Button small look="night" label={t(covered ? 'person.cam.show' : 'person.cam.hide')} say={covered ? t('person.cam.show.say') : `${t('person.cam.hide.say')}. ${only}`} onPress={onCover} />
      </View>
    </View>
  );
}

/** What can be done about one person. Somebody who has left can still be blocked and reported. */
export function Person({ who, session, state, voice, live, roomId, place, whole, floating, safe, big, onBig, onWhole, onClose, onOpen, onWrite, onWatch, onSay }: SheetPart) {
  // Beside the button there is no room left for large letters.
  const roomless = useWindowDimensions().fontScale > 1.3;
  if (!who) return null;
  const here = presentOf(state.members, who);
  const person = here ?? who;
  const { name } = person;
  const mine = blocks.room(roomId);
  const blocked = mine.has(person);
  const handOver = () => ask(t('person.host.ask', { name }), t('person.host.body', { name }), {
    text: t('person.host'), onPress: () => { onNow(session, person, (id) => { session.send({ t: 'make-host', id }); }, onSay, false); onClose(); },
  });
  const { host } = mayOf(state);
  const films = here?.voice?.cam === true && voice?.on === 'yes' && !blocked && here.id !== state.me;
  const covered = films && session.voice?.isCovered(here) === true;
  const large = big !== null && big === here?.id;
  return (
    <Sheet title={name} note={here ? stateWords(here, state, voice) : t('person.gone')} lead={<Face avatar={person.avatar} name={name} size={48} />} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 16 }]}>
        {blocked && (
          <View style={[styles.done, roomless && styles.under]}>
            <Words kind="small" live style={!roomless && styles.words}>{t('person.blocked', { name })}</Words>
            <Button small look="raise" label={t('person.undo')} say={t('person.undo.say', { name })} onPress={() => mine.remove(person)} />
          </View>
        )}
        {here?.voice && voice?.on === 'yes' && !blocked && here.id !== state.me && <Loud session={session} who={here} />}
        {films && <Camera name={name} large={large} covered={covered} onSize={onBig && (() => { onBig(large ? null : here.id); onClose(); })} onWhole={() => { onClose(); onWhole(here.id); }} onCover={() => { session.voice?.cover(here, !covered); onClose(); }} />}
        <Rows>
          {here && live?.who === here.id && live.on === 'no' && live.mine === 'no' && <Row icon="play" title={t(live.what === 'camera' ? 'person.watch.cam' : 'person.watch')} onPress={() => { onClose(); onWatch(); }} />}
          {here && !blocked && <Row icon="lock" title={t('person.message')} onPress={() => onWrite(here)} />}
          {!blocked && <Row icon="hide" title={t('person.block')} body={t('person.block.body', { name })} onPress={() => mine.add(person)} />}
          <Row icon="flag" more title={t('person.report')} onPress={() => onOpen('report', person)} />
          {here && host && state.owner && !here.away && !blocked && <Row icon="crown" title={t('person.host')} onPress={handOver} />}
          {here?.live && host && here.id !== state.me && <Row icon="x" title={t('person.live.stop')} onPress={() => { session.send({ t: 'live-stop' }); onClose(); }} />}
          {here && host && mayRemove(here) && <Row icon="out" title={t('person.remove')} onPress={() => askRemove(session, here, onClose, onSay)} />}
        </Rows>
      </ScrollView>
    </Sheet>
  );
}

const styles = sheet(() => ({
  body: { paddingHorizontal: 22 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.night, borderRadius: 20, paddingLeft: 16, paddingRight: 8, paddingVertical: 8, marginTop: 6, marginBottom: 6 },
  words: { flex: 1 },
  loud: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 60, paddingVertical: 6 },
  much: { width: 76 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stack: { flexDirection: 'column', alignItems: 'flex-start' },
  under: { flexDirection: 'column', alignItems: 'stretch', paddingRight: 16, paddingVertical: 12 },
}));
